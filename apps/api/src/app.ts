import { randomUUID } from 'node:crypto'
import cors from '@fastify/cors'
import Fastify, { type FastifyInstance, type FastifyReply, type FastifyRequest } from 'fastify'
import type { Pool, PoolClient } from 'pg'
import {
  DEFAULT_LEARNING_PREFERENCES,
  normalizeLearningPreferences,
  type LearningPreferences,
  type LessonCompletion,
} from '@haru/learning'
import {
  createSessionToken,
  getDummyPasswordHash,
  hashPassword,
  hashSessionToken,
  parseBearerToken,
  SESSION_TTL_MS,
  verifyPassword,
} from './auth'
import {
  authCredentialsSchema,
  completeLessonBodySchema,
  lessonIdSchema,
  preferencesBodySchema,
} from './validation'

export interface ApiUser {
  readonly id: string
  readonly email: string | null
  readonly isGuest: boolean
}

interface AuthenticatedContext {
  readonly sessionId: string
  readonly user: ApiUser
}

interface SessionUserRow {
  session_id: string
  user_id: string
  email: string | null
  is_guest: boolean
}

interface CompletionRow {
  lesson_id: string
  completed_at: Date | string
}

interface PreferencesRow {
  show_romanization: boolean
  audio_speed: number | string
  text_scale: string
  updated_at: Date | string
}

export interface CreateApiServerOptions {
  readonly pool: Pool
  readonly authSecret: string
  readonly corsOrigins?: readonly string[]
}

function toIsoTimestamp(value: Date | string): string {
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString()
}

function mapCompletion(row: CompletionRow): LessonCompletion {
  return {
    lessonId: row.lesson_id,
    completedAt: toIsoTimestamp(row.completed_at),
  }
}

function mapPreferences(row: PreferencesRow): LearningPreferences {
  return normalizeLearningPreferences({
    showRomanization: row.show_romanization,
    audioSpeed: Number(row.audio_speed) as LearningPreferences['audioSpeed'],
    textScale: row.text_scale as LearningPreferences['textScale'],
    updatedAt: toIsoTimestamp(row.updated_at),
  })
}

async function withTransaction<T>(pool: Pool, fn: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const result = await fn(client)
    await client.query('COMMIT')
    return result
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {})
    throw error
  } finally {
    client.release()
  }
}

function isPgErrorCode(error: unknown, code: string): boolean {
  return typeof error === 'object' && error !== null && 'code' in error && (error as { code?: unknown }).code === code
}

function isConnectionError(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) return false
  const code = 'code' in error ? String((error as { code?: unknown }).code) : ''
  return (
    code === 'ECONNREFUSED' ||
    code === '57P01' ||
    code === '57P02' ||
    code === '57P03' ||
    code === '08006' ||
    code === '08001'
  )
}

export function createApiServer(options: CreateApiServerOptions): FastifyInstance {
  const { pool, authSecret, corsOrigins = [] } = options
  const allowedOrigins = new Set(corsOrigins)
  const app = Fastify({ logger: false })

  app.addContentTypeParser('application/json', { parseAs: 'string' }, (_request, body, done) => {
    const text = typeof body === 'string' ? body.trim() : ''
    if (!text) {
      done(null, undefined)
      return
    }
    try {
      done(null, JSON.parse(text))
    } catch {
      const error = new Error('Nội dung JSON không hợp lệ.') as Error & { statusCode?: number }
      error.statusCode = 400
      done(error)
    }
  })

  app.register(cors, {
    methods: ['GET', 'POST', 'PUT', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    origin(origin, callback) {
      if (!origin || allowedOrigins.has(origin)) {
        callback(null, true)
        return
      }
      callback(null, false)
    },
  })

  app.setErrorHandler((error, _request, reply) => {
    if (isConnectionError(error)) {
      reply.status(503).send({
        error: 'DATABASE_UNAVAILABLE',
        message: 'Không thể kết nối cơ sở dữ liệu PostgreSQL.',
      })
      return
    }

    const statusCode =
      typeof error === 'object' && error !== null && 'statusCode' in error && typeof error.statusCode === 'number'
        ? error.statusCode
        : 500
    if (statusCode >= 400 && statusCode < 500) {
      const message = error instanceof Error ? error.message : 'Yêu cầu không hợp lệ.'
      reply.status(statusCode).send({ error: 'BAD_REQUEST', message })
      return
    }

    reply.status(500).send({
      error: 'INTERNAL_SERVER_ERROR',
      message: 'Máy chủ gặp lỗi khi xử lý yêu cầu.',
    })
  })

  async function resolveSession(request: FastifyRequest): Promise<AuthenticatedContext | null> {
    const rawToken = parseBearerToken(request.headers.authorization)
    if (!rawToken) return null

    const tokenHash = hashSessionToken(rawToken, authSecret)
    const result = await pool.query<SessionUserRow>(
      `
      SELECT s.id AS session_id, u.id AS user_id, u.email, u.is_guest
      FROM sessions s
      JOIN users u ON u.id = s.user_id
      WHERE s.token_hash = $1 AND s.expires_at > NOW()
      LIMIT 1
      `,
      [tokenHash],
    )
    const row = result.rows[0]
    if (!row) return null

    return {
      sessionId: row.session_id,
      user: {
        id: row.user_id,
        email: row.email,
        isGuest: row.is_guest,
      },
    }
  }

  async function requireSession(request: FastifyRequest, reply: FastifyReply): Promise<AuthenticatedContext | null> {
    const auth = await resolveSession(request)
    if (!auth) {
      reply.status(401).send({
        error: 'UNAUTHORIZED',
        message: 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn.',
      })
      return null
    }
    return auth
  }

  async function createSessionForUser(client: PoolClient, userId: string): Promise<string> {
    const sessionId = randomUUID()
    const rawToken = createSessionToken()
    const tokenHash = hashSessionToken(rawToken, authSecret)
    const expiresAt = new Date(Date.now() + SESSION_TTL_MS).toISOString()

    await client.query(
      `
      INSERT INTO sessions (id, user_id, token_hash, expires_at)
      VALUES ($1, $2, $3, $4::timestamptz)
      `,
      [sessionId, userId, tokenHash, expiresAt],
    )
    return rawToken
  }

  app.get('/health', async (_request, reply) => {
    try {
      await pool.query('SELECT 1')
      return reply.status(200).send({ status: 'ok', database: 'connected' })
    } catch {
      return reply.status(503).send({
        status: 'error',
        database: 'disconnected',
        message: 'Không thể kết nối cơ sở dữ liệu PostgreSQL.',
      })
    }
  })

  app.post('/auth/guest', async (_request, reply) => {
    const created = await withTransaction(pool, async (client) => {
      const userId = randomUUID()
      await client.query(
        `
        INSERT INTO users (id, is_guest)
        VALUES ($1, TRUE)
        `,
        [userId],
      )
      await client.query(
        `
        INSERT INTO learning_preferences (user_id, show_romanization, audio_speed, text_scale)
        VALUES ($1, $2, $3, $4)
        `,
        [
          userId,
          DEFAULT_LEARNING_PREFERENCES.showRomanization,
          DEFAULT_LEARNING_PREFERENCES.audioSpeed,
          DEFAULT_LEARNING_PREFERENCES.textScale,
        ],
      )
      const token = await createSessionForUser(client, userId)
      return {
        token,
        user: { id: userId, email: null, isGuest: true } satisfies ApiUser,
      }
    })

    return reply.status(201).send(created)
  })

  app.post('/auth/register', async (request, reply) => {
    const parsed = authCredentialsSchema.safeParse(request.body)
    if (!parsed.success) {
      return reply.status(400).send({
        error: 'VALIDATION_ERROR',
        message: parsed.error.issues[0]?.message ?? 'Thông tin đăng ký không hợp lệ.',
      })
    }

    const { email, password } = parsed.data
    const hasAuthHeader = typeof request.headers.authorization === 'string' && request.headers.authorization.trim().length > 0
    const existingAuth = hasAuthHeader ? await resolveSession(request) : null

    if (hasAuthHeader && !existingAuth) {
      return reply.status(401).send({
        error: 'UNAUTHORIZED',
        message: 'Phiên học hiện tại không hợp lệ hoặc đã hết hạn.',
      })
    }
    if (existingAuth && !existingAuth.user.isGuest) {
      return reply.status(409).send({
        error: 'ALREADY_AUTHENTICATED',
        message: 'Bạn đang đăng nhập bằng một tài khoản đã đăng ký. Hãy đăng xuất trước khi tạo tài khoản mới.',
      })
    }

    const passwordHash = await hashPassword(password)

    try {
      const registered = await withTransaction(pool, async (client) => {
        if (existingAuth?.user.isGuest) {
          await client.query(
            `
            UPDATE users
            SET email = $1, password_hash = $2, is_guest = FALSE, updated_at = NOW()
            WHERE id = $3 AND is_guest = TRUE
            `,
            [email, passwordHash, existingAuth.user.id],
          )
          await client.query('DELETE FROM sessions WHERE id = $1', [existingAuth.sessionId])
          const token = await createSessionForUser(client, existingAuth.user.id)
          return {
            token,
            user: { id: existingAuth.user.id, email, isGuest: false } satisfies ApiUser,
          }
        }

        const userId = randomUUID()
        await client.query(
          `
          INSERT INTO users (id, email, password_hash, is_guest)
          VALUES ($1, $2, $3, FALSE)
          `,
          [userId, email, passwordHash],
        )
        await client.query(
          `
          INSERT INTO learning_preferences (user_id, show_romanization, audio_speed, text_scale)
          VALUES ($1, $2, $3, $4)
          `,
          [
            userId,
            DEFAULT_LEARNING_PREFERENCES.showRomanization,
            DEFAULT_LEARNING_PREFERENCES.audioSpeed,
            DEFAULT_LEARNING_PREFERENCES.textScale,
          ],
        )
        const token = await createSessionForUser(client, userId)
        return {
          token,
          user: { id: userId, email, isGuest: false } satisfies ApiUser,
        }
      })

      return reply.status(201).send(registered)
    } catch (error) {
      if (isPgErrorCode(error, '23505')) {
        return reply.status(409).send({
          error: 'EMAIL_EXISTS',
          message: 'Email này đã được đăng ký.',
        })
      }
      throw error
    }
  })

  app.post('/auth/login', async (request, reply) => {
    const parsed = authCredentialsSchema.safeParse(request.body)
    if (!parsed.success) {
      return reply.status(400).send({
        error: 'VALIDATION_ERROR',
        message: parsed.error.issues[0]?.message ?? 'Email hoặc mật khẩu không hợp lệ.',
      })
    }

    const { email, password } = parsed.data
    const userResult = await pool.query<{
      id: string
      email: string
      password_hash: string
    }>(
      `
      SELECT id, email, password_hash
      FROM users
      WHERE email = $1 AND is_guest = FALSE
      LIMIT 1
      `,
      [email],
    )

    const userRow = userResult.rows[0]
    const targetHash = userRow?.password_hash ?? (await getDummyPasswordHash())
    const valid = await verifyPassword(password, targetHash)

    if (!userRow || !valid) {
      return reply.status(401).send({
        error: 'INVALID_CREDENTIALS',
        message: 'Email hoặc mật khẩu không đúng.',
      })
    }

    const token = await withTransaction(pool, (client) => createSessionForUser(client, userRow.id))
    return reply.status(200).send({
      token,
      user: {
        id: userRow.id,
        email: userRow.email,
        isGuest: false,
      } satisfies ApiUser,
    })
  })

  app.post('/auth/logout', async (request, reply) => {
    const auth = await requireSession(request, reply)
    if (!auth) return

    await pool.query('DELETE FROM sessions WHERE id = $1 AND user_id = $2', [auth.sessionId, auth.user.id])
    return reply.status(200).send({ ok: true })
  })

  app.get('/auth/me', async (request, reply) => {
    const auth = await requireSession(request, reply)
    if (!auth) return
    return reply.status(200).send({ user: auth.user })
  })

  app.get('/progress', async (request, reply) => {
    const auth = await requireSession(request, reply)
    if (!auth) return

    const result = await pool.query<CompletionRow>(
      `
      SELECT lesson_id, completed_at
      FROM lesson_progress
      WHERE user_id = $1
      ORDER BY completed_at ASC
      `,
      [auth.user.id],
    )
    return reply.status(200).send({
      completions: result.rows.map(mapCompletion),
    })
  })

  app.post<{ Params: { lessonId: string } }>('/progress/lessons/:lessonId/complete', async (request, reply) => {
    const auth = await requireSession(request, reply)
    if (!auth) return

    const parsedLessonId = lessonIdSchema.safeParse(request.params.lessonId)
    if (!parsedLessonId.success) {
      return reply.status(400).send({
        error: 'VALIDATION_ERROR',
        message: parsedLessonId.error.issues[0]?.message ?? 'Mã bài học không hợp lệ.',
      })
    }

    const parsedBody = completeLessonBodySchema.safeParse(request.body)
    if (!parsedBody.success) {
      return reply.status(400).send({
        error: 'VALIDATION_ERROR',
        message: 'Thời điểm hoàn thành bài học không hợp lệ.',
      })
    }

    const lessonId = parsedLessonId.data
    const completedAt = parsedBody.data?.completedAt ?? null

    const completion = await withTransaction(pool, async (client) => {
      const inserted = await client.query<CompletionRow>(
        `
        INSERT INTO lesson_progress (user_id, lesson_id, completed_at)
        VALUES ($1, $2, COALESCE($3::timestamptz, NOW()))
        ON CONFLICT (user_id, lesson_id) DO NOTHING
        RETURNING lesson_id, completed_at
        `,
        [auth.user.id, lessonId, completedAt],
      )
      if (inserted.rows[0]) {
        return mapCompletion(inserted.rows[0])
      }

      const existing = await client.query<CompletionRow>(
        `
        SELECT lesson_id, completed_at
        FROM lesson_progress
        WHERE user_id = $1 AND lesson_id = $2
        LIMIT 1
        `,
        [auth.user.id, lessonId],
      )
      return mapCompletion(existing.rows[0])
    })

    return reply.status(200).send({ completion })
  })

  app.get('/preferences', async (request, reply) => {
    const auth = await requireSession(request, reply)
    if (!auth) return

    const result = await pool.query<PreferencesRow>(
      `
      SELECT show_romanization, audio_speed, text_scale, updated_at
      FROM learning_preferences
      WHERE user_id = $1
      LIMIT 1
      `,
      [auth.user.id],
    )
    const preferences = result.rows[0] ? mapPreferences(result.rows[0]) : DEFAULT_LEARNING_PREFERENCES
    return reply.status(200).send({ preferences })
  })

  app.put('/preferences', async (request, reply) => {
    const auth = await requireSession(request, reply)
    if (!auth) return

    const parsed = preferencesBodySchema.safeParse(request.body)
    if (!parsed.success) {
      return reply.status(400).send({
        error: 'VALIDATION_ERROR',
        message: 'Tùy chọn học tập không hợp lệ.',
      })
    }

    const { showRomanization, audioSpeed, textScale } = parsed.data
    const result = await pool.query<PreferencesRow>(
      `
      INSERT INTO learning_preferences (user_id, show_romanization, audio_speed, text_scale, updated_at)
      VALUES ($1, $2, $3, $4, NOW())
      ON CONFLICT (user_id) DO UPDATE
      SET show_romanization = EXCLUDED.show_romanization,
          audio_speed = EXCLUDED.audio_speed,
          text_scale = EXCLUDED.text_scale,
          updated_at = NOW()
      RETURNING show_romanization, audio_speed, text_scale, updated_at
      `,
      [auth.user.id, showRomanization, audioSpeed, textScale],
    )
    return reply.status(200).send({
      preferences: mapPreferences(result.rows[0]),
    })
  })

  return app
}
