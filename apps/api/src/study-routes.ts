import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify'
import type { Pool } from 'pg'
import { z } from 'zod'

const id = z
  .string()
  .min(1)
  .max(150)
  .regex(/^[a-zA-Z0-9:_-]+$/)
const position = z
  .object({
    itemId: id,
    ordinal: z.number().int().min(0).max(10000),
    filter: z.enum(['all', 'known', 'unknown']).optional(),
    seed: z.number().int().min(0).max(4294967295).optional(),
    direction: z.enum(['ko-to-vi', 'vi-to-ko']).optional(),
  })
  .strict()
const modes = [
  'characters',
  'hangeulQuiz',
  'flashcard',
  'grammar',
  'quiz',
  'typing',
  'listening',
] as const
const draftSchema = z
  .object({
    schemaVersion: z.literal(1),
    module: z.enum(['hangeul', 'textbook']),
    lessonId: id,
    mode: z.enum(modes),
    intent: z.enum(['studying', 'completed']),
    positions: z
      .object(
        Object.fromEntries(modes.map((mode) => [mode, position.optional()])) as Record<
          (typeof modes)[number],
          z.ZodOptional<typeof position>
        >,
      )
      .strict(),
  })
  .strict()
const saveSchema = z
  .object({
    draft: draftSchema,
    revision: z.number().int().min(0).max(2147483646),
    mutationId: z.uuid(),
  })
  .strict()
interface Content {
  id: string
  status: string
  characters?: { id: string }[]
  vocab?: { id: string; audio?: unknown }[]
  grammar?: { id: string }[]
}
function catalog(file: string, field: 'lessons' | 'units'): Content[] {
  return JSON.parse(
    readFileSync(
      fileURLToPath(new URL(`../../../packages/content/data/${file}`, import.meta.url)),
      'utf8',
    ),
  )[field]
}
export function registerStudyRoutes(
  app: FastifyInstance,
  pool: Pool,
  requireSession: (
    request: FastifyRequest,
    reply: FastifyReply,
  ) => Promise<{ user: { id: string } } | null>,
) {
  const lessons = catalog('catalog.json', 'lessons'),
    units = catalog('textbook.json', 'units')
  if (process.env.NODE_ENV !== 'production') {
    const fixture = JSON.parse(
      readFileSync(
        fileURLToPath(
          new URL('../../../packages/content/fixtures/e2e/catalog.json', import.meta.url),
        ),
        'utf8',
      ),
    )
    lessons.push(...fixture.lessons)
  }
  function content(module: string, lessonId: string) {
    return (module === 'hangeul' ? lessons : units).find(
      (c) =>
        c.id === lessonId && (c.status === 'published' || process.env.NODE_ENV !== 'production'),
    )
  }
  function valid(draft: z.infer<typeof draftSchema>) {
    const entry = content(draft.module, draft.lessonId)
    if (!entry || !draft.positions[draft.mode]) return false
    return Object.entries(draft.positions).every(([mode, pos]) => {
      if (!pos) return true
      const size =
        draft.module === 'hangeul'
          ? mode === 'characters'
            ? (entry.characters?.length ?? 0)
            : 1
          : mode === 'grammar'
            ? (entry.grammar?.length ?? 0)
            : (entry.vocab?.filter((w) => mode !== 'listening' || Boolean(w.audio)).length ?? 0)
      if (pos.ordinal >= size) return false
      if (draft.module === 'hangeul')
        return mode === 'characters'
          ? entry.characters?.some((c) => c.id === pos.itemId)
          : mode === 'hangeulQuiz' && pos.itemId === entry.id
      if (mode === 'grammar') return entry.grammar?.some((p) => p.id === pos.itemId)
      if (!['flashcard', 'quiz', 'typing', 'listening'].includes(mode)) return false
      return entry.vocab?.some(
        (w) => w.id === pos.itemId && (mode !== 'listening' || Boolean(w.audio)),
      )
    })
  }
  type Row = {
    payload: z.infer<typeof draftSchema>
    revision: number
    mutation_id: string
    activity_order: string
    updated_at: Date
  }
  const map = (r: Row) => ({
    ...r.payload,
    revision: r.revision,
    mutationId: r.mutation_id,
    activityOrder: Number(r.activity_order),
    updatedAt: r.updated_at.toISOString(),
  })
  app.get('/study/resume', async (req, reply) => {
    const auth = await requireSession(req, reply)
    if (!auth) return
    // Bound query uses the per-user activity index, skipping stale/unpublished entries.
    const result = await pool.query<Row>(
      'SELECT * FROM study_checkpoints WHERE user_id=$1 ORDER BY activity_order DESC LIMIT 64',
      [auth.user.id],
    )
    const row = result.rows.find(
      (r) =>
        draftSchema.safeParse(r.payload).success &&
        Boolean(content(r.payload.module, r.payload.lessonId)),
    )
    return { checkpoint: row ? map(row) : null }
  })
  app.get('/study/checkpoints', async (req, reply) => {
    const auth = await requireSession(req, reply)
    if (!auth) return
    const result = await pool.query<Row>(
      'SELECT * FROM study_checkpoints WHERE user_id=$1 ORDER BY activity_order DESC LIMIT 256',
      [auth.user.id],
    )
    return {
      checkpoints: result.rows
        .filter(
          (r) =>
            draftSchema.safeParse(r.payload).success &&
            Boolean(content(r.payload.module, r.payload.lessonId)),
        )
        .map(map),
    }
  })
  app.get<{ Params: { module: string; lessonId: string } }>(
    '/study/checkpoints/:module/:lessonId',
    async (req, reply) => {
      const auth = await requireSession(req, reply)
      if (!auth) return
      if (
        !['textbook', 'hangeul'].includes(req.params.module) ||
        !content(req.params.module, req.params.lessonId)
      )
        return reply
          .code(404)
          .send({ error: 'UNKNOWN_CONTENT', message: 'Không tìm thấy bài học hợp lệ.' })
      const result = await pool.query<Row>(
        'SELECT * FROM study_checkpoints WHERE user_id=$1 AND module=$2 AND lesson_id=$3',
        [auth.user.id, req.params.module, req.params.lessonId],
      )
      const row = result.rows[0]
      return { checkpoint: row && draftSchema.safeParse(row.payload).success ? map(row) : null }
    },
  )
  app.put('/study/checkpoints', async (req, reply) => {
    const auth = await requireSession(req, reply)
    if (!auth) return
    const parsed = saveSchema.safeParse(req.body)
    if (!parsed.success || !valid(parsed.data.draft))
      return reply
        .code(400)
        .send({
          error: 'INVALID_CHECKPOINT',
          message: 'Vị trí học không hợp lệ hoặc không thuộc bài này.',
        })
    const { draft, revision, mutationId } = parsed.data
    // CAS + transaction-scoped user lock also serialize two first inserts.
    const client = await pool.connect()
    try {
      await client.query('BEGIN')
      await client.query('SELECT id FROM users WHERE id=$1 FOR UPDATE', [auth.user.id])
      const old = await client.query<Row>(
        'SELECT * FROM study_checkpoints WHERE user_id=$1 AND module=$2 AND lesson_id=$3',
        [auth.user.id, draft.module, draft.lessonId],
      )
      if (old.rows[0]?.mutation_id === mutationId) {
        await client.query('COMMIT')
        return { checkpoint: map(old.rows[0]) }
      }
      if ((old.rows[0]?.revision ?? 0) !== revision) {
        await client.query('ROLLBACK')
        return reply
          .code(409)
          .send({
            error: 'CHECKPOINT_CONFLICT',
            message: 'Vị trí học đã được cập nhật trên thiết bị khác.',
          })
      }
      const result = await client.query<Row>(
        `INSERT INTO study_checkpoints(user_id,module,lesson_id,payload,revision,mutation_id) VALUES($1,$2,$3,$4,1,$5) ON CONFLICT(user_id,module,lesson_id) DO UPDATE SET payload=$4,revision=study_checkpoints.revision+1,mutation_id=$5,updated_at=NOW(),activity_order=nextval('study_activity_order_seq') RETURNING *`,
        [auth.user.id, draft.module, draft.lessonId, JSON.stringify(draft), mutationId],
      )
      await client.query('COMMIT')
      return { checkpoint: map(result.rows[0]) }
    } catch (error) {
      await client.query('ROLLBACK')
      throw error
    } finally {
      client.release()
    }
  })
  app.get<{ Params: { unitId: string } }>('/study/grammar/:unitId', async (req, reply) => {
    const auth = await requireSession(req, reply)
    if (!auth) return
    if (!content('textbook', req.params.unitId))
      return reply.code(404).send({ error: 'UNKNOWN_CONTENT' })
    const result = await pool.query<{ point_id: string }>(
      'SELECT point_id FROM grammar_views WHERE user_id=$1 AND unit_id=$2',
      [auth.user.id, req.params.unitId],
    )
    return { viewed: result.rows.map((r) => r.point_id) }
  })
  app.put<{ Params: { unitId: string; pointId: string } }>(
    '/study/grammar/:unitId/:pointId',
    async (req, reply) => {
      const auth = await requireSession(req, reply)
      if (!auth) return
      if (
        !content('textbook', req.params.unitId)?.grammar?.some((p) => p.id === req.params.pointId)
      )
        return reply
          .code(400)
          .send({ error: 'INVALID_GRAMMAR', message: 'Mẫu ngữ pháp không thuộc bài.' })
      await pool.query(
        'INSERT INTO grammar_views(user_id,unit_id,point_id) VALUES($1,$2,$3) ON CONFLICT DO NOTHING',
        [auth.user.id, req.params.unitId, req.params.pointId],
      )
      const result = await pool.query<{ point_id: string }>(
        'SELECT point_id FROM grammar_views WHERE user_id=$1 AND unit_id=$2',
        [auth.user.id, req.params.unitId],
      )
      return { viewed: result.rows.map((r) => r.point_id) }
    },
  )
}
