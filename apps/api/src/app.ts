import { registerDictionaryRoutes } from './dictionary'
import { registerStudyRoutes } from './study-routes'
import { randomUUID } from 'node:crypto'
import cors from '@fastify/cors'
import Fastify, { type FastifyInstance, type FastifyReply, type FastifyRequest } from 'fastify'
import type { Pool, PoolClient } from 'pg'
import {
  computeNextReviewSchedule,
  DEFAULT_LEARNING_PREFERENCES,
  normalizeLearningPreferences,
  type LearningPreferences,
  type LessonCompletion,
  type ReviewItemType,
  type ReviewRecord,
  type TextbookVocabStateEntry,
  type TextbookVocabStatus,
  type UnitProgressEntry,
  type VocabProgressEntry,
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
import { loadCatalogIndex } from './catalog-ids'
import { createSlidingWindowRateLimiter } from './rate-limit'
import {
  authCredentialsSchema,
  changePasswordSchema,
  deleteAccountSchema,
  completeLessonBodySchema,
  lessonIdSchema,
  preferencesBodySchema,
  slugIdSchema,
  submitReviewBodySchema,
  textbookVocabStateBodySchema,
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
  theme: LearningPreferences['theme']
  accent_color: LearningPreferences['accentColor']
  interface_font: LearningPreferences['interfaceFont']
  text_scale: string
  updated_at: Date | string
}

interface VocabProgressRow {
  vocab_id: string
  topic_id: string
  learned_at: Date | string
}

interface ReviewRecordRow {
  item_type: ReviewItemType
  item_id: string
  correct_streak: number
  last_reviewed_at: Date | string
  next_review_at: Date | string
}

interface TextbookUnitProgressRow {
  unit_id: string
  completed_at: Date | string
}

interface TextbookVocabStateRow {
  vocab_id: string
  unit_id: string
  status: TextbookVocabStatus
  updated_at: Date | string
}

export interface CreateApiServerOptions {
  readonly dictionary?: { apiKey?: string; fetchImpl?: typeof fetch }
  readonly pool: Pool
  readonly authSecret: string
  readonly corsOrigins?: readonly string[]
  readonly enableLogging?: boolean
  readonly allowClientTimestamp?: boolean
  readonly rateLimit?: { readonly maxRequests: number; readonly windowMs: number } | false
  readonly validLessonIds?: ReadonlySet<string>
  readonly validVocabTopicById?: ReadonlyMap<string, string>
  readonly validTextbookUnitIds?: ReadonlySet<string>
  readonly validTextbookUnitVocabById?: ReadonlyMap<string, string>
  readonly validTextbookVocabIdsByUnit?: ReadonlyMap<string, readonly string[]>
}

export async function purgeExpiredSessions(pool: Pool): Promise<number> {
  const result = await pool.query('DELETE FROM sessions WHERE expires_at <= NOW()')
  return result.rowCount ?? 0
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
    theme: row.theme,
    accentColor: row.accent_color,
    interfaceFont: row.interface_font,
    updatedAt: toIsoTimestamp(row.updated_at),
  })
}

function mapVocabProgress(row: VocabProgressRow): VocabProgressEntry {
  return {
    vocabId: row.vocab_id,
    topicId: row.topic_id,
    learnedAt: toIsoTimestamp(row.learned_at),
  }
}

function mapReviewRecord(row: ReviewRecordRow): ReviewRecord {
  return {
    itemType: row.item_type,
    itemId: row.item_id,
    correctStreak: Number(row.correct_streak),
    lastReviewedAt: toIsoTimestamp(row.last_reviewed_at),
    nextReviewAt: toIsoTimestamp(row.next_review_at),
  }
}

function mapUnitProgress(row: TextbookUnitProgressRow): UnitProgressEntry {
  return {
    unitId: row.unit_id,
    completedAt: toIsoTimestamp(row.completed_at),
  }
}

function mapTextbookVocabState(row: TextbookVocabStateRow): TextbookVocabStateEntry {
  return {
    vocabId: row.vocab_id,
    unitId: row.unit_id,
    status: row.status,
    updatedAt: toIsoTimestamp(row.updated_at),
  }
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
  const {
    pool,
    authSecret,
    corsOrigins = [],
    enableLogging = false,
    allowClientTimestamp = false,
    rateLimit = { maxRequests: 60, windowMs: 60_000 },
  } = options

  const defaultCatalog = !options.validLessonIds ||
    !options.validVocabTopicById ||
    !options.validTextbookUnitIds ||
    !options.validTextbookUnitVocabById ||
    !options.validTextbookVocabIdsByUnit
    ? loadCatalogIndex()
    : undefined
  const validLessonIds = options.validLessonIds ?? defaultCatalog!.lessonIds
  const validVocabTopicById = options.validVocabTopicById ?? defaultCatalog!.vocabTopicById
  const validTextbookUnitIds = options.validTextbookUnitIds ?? defaultCatalog!.textbookUnitIds
  const validTextbookUnitVocabById =
    options.validTextbookUnitVocabById ?? defaultCatalog!.textbookUnitVocabById
  const validTextbookVocabIdsByUnit =
    options.validTextbookVocabIdsByUnit ?? defaultCatalog!.textbookVocabIdsByUnit

  const limiter = rateLimit ? createSlidingWindowRateLimiter(rateLimit) : null
  const allowedOrigins = new Set(corsOrigins)

  const app = Fastify({
    logger: enableLogging
      ? {
          redact: {
            paths: ['req.headers.authorization', 'req.headers.cookie', 'req.body.password', '*.password', 'req.body.currentPassword', 'req.body.newPassword'],
            censor: '[REDACTED]',
          },
        }
      : false,
  })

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

  app.setErrorHandler((error, request, reply) => {
    if (isConnectionError(error)) {
      request.log.warn({ errCode: 'DATABASE_UNAVAILABLE' }, 'PostgreSQL connection unavailable')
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

    request.log.error({ errName: error instanceof Error ? error.name : 'UnknownError' }, 'Unhandled API error')
    reply.status(500).send({
      error: 'INTERNAL_SERVER_ERROR',
      message: 'Máy chủ gặp lỗi khi xử lý yêu cầu.',
    })
  })

  function enforceRateLimit(request: FastifyRequest, reply: FastifyReply, bucket: string): boolean {
    if (!limiter) return true
    const key = `${bucket}:${request.ip || 'local'}`
    const outcome = limiter.consume(key)
    if (!outcome.allowed) {
      reply.header('Retry-After', String(outcome.retryAfterSeconds))
      reply.status(429).send({
        error: 'RATE_LIMITED',
        message: 'Bạn thao tác quá nhanh. Vui lòng thử lại sau ít phút.',
      })
      return false
    }
    return true
  }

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

  registerDictionaryRoutes(app, options.dictionary)
  registerStudyRoutes(app, pool, requireSession)

  app.get('/live', async () => ({ status: 'ok' }))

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

  app.post('/auth/guest', async (request, reply) => {
    if (!enforceRateLimit(request, reply, 'auth:guest')) return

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
    if (!enforceRateLimit(request, reply, 'auth:register')) return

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
          const account = await lockAccount(client, existingAuth)
          if (!account.is_guest) throw Object.assign(new Error('Phiên này đã được nâng cấp. Hãy đăng nhập bằng tài khoản của bạn.'), { statusCode: 409 })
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
    if (!enforceRateLimit(request, reply, 'auth:login')) return

    const parsed = authCredentialsSchema.safeParse(request.body)
    if (!parsed.success) {
      return reply.status(400).send({
        error: 'VALIDATION_ERROR',
        message: parsed.error.issues[0]?.message ?? 'Email hoặc mật khẩu không hợp lệ.',
      })
    }

    const { email, password } = parsed.data
    const loggedIn = await withTransaction(pool, async (client) => {
      const result = await client.query<{ id: string; email: string; password_hash: string }>(
        'SELECT id, email, password_hash FROM users WHERE email = $1 AND is_guest = FALSE FOR UPDATE', [email])
      const user = result.rows[0]
      const valid = await verifyPassword(password, user?.password_hash ?? await getDummyPasswordHash())
      if (!user || !valid) return null
      const token = await createSessionForUser(client, user.id)
      return { token, user }
    })
    if (!loggedIn) return reply.status(401).send({ error: 'INVALID_CREDENTIALS', message: 'Email hoặc mật khẩu không đúng.' })
    const { token, user: userRow } = loggedIn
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

  async function lockAccount(client: PoolClient, auth: AuthenticatedContext) {
    const result = await client.query<{ password_hash: string; email: string; is_guest: boolean }>('SELECT password_hash, email, is_guest FROM users WHERE id = $1 FOR UPDATE', [auth.user.id])
    const session = await client.query('SELECT id FROM sessions WHERE id = $1 AND user_id = $2 AND expires_at > NOW()', [auth.sessionId, auth.user.id])
    if (!result.rows[0] || !session.rows[0]) {
      throw Object.assign(new Error('Phiên đăng nhập không hợp lệ hoặc đã hết hạn.'), { statusCode: 401 })
    }
    return result.rows[0]
  }

  app.post('/auth/delete-account', async (request, reply) => {
    if (!enforceRateLimit(request, reply, 'auth:delete-account')) return
    const auth = await requireSession(request, reply)
    if (!auth) return
    if (auth.user.isGuest) return reply.status(403).send({ error: 'REGISTER_REQUIRED', message: 'Chỉ tài khoản đã đăng ký mới dùng chức năng này.' })
    const parsed = deleteAccountSchema.safeParse(request.body)
    if (!parsed.success) return reply.status(400).send({ error: 'VALIDATION_ERROR', message: 'Nhập mật khẩu và gõ XÓA để xác nhận.' })
    const deleted = await withTransaction(pool, async (client) => {
      const row = await lockAccount(client, auth)
      if (!(await verifyPassword(parsed.data.password, row.password_hash))) return false
      await client.query('DELETE FROM users WHERE id = $1', [auth.user.id])
      return true
    })
    if (!deleted) return reply.status(400).send({ error: 'INCORRECT_PASSWORD', message: 'Mật khẩu không đúng.' })
    return reply.send({ ok: true })
  })

  app.post('/auth/change-password', async (request, reply) => {
    if (!enforceRateLimit(request, reply, 'auth:change-password')) return
    const auth = await requireSession(request, reply)
    if (!auth) return
    if (auth.user.isGuest) return reply.status(403).send({ error: 'REGISTER_REQUIRED', message: 'Hãy tạo tài khoản trước khi đổi mật khẩu.' })
    const parsed = changePasswordSchema.safeParse(request.body)
    if (!parsed.success) return reply.status(400).send({ error: 'VALIDATION_ERROR', message: parsed.error.issues[0]?.message })
    const changed = await withTransaction(pool, async (client) => {
      // Serialize password changes for this user, including concurrent requests.
      const row = await lockAccount(client, auth)
      if (!row || !(await verifyPassword(parsed.data.currentPassword, row.password_hash))) return false
      await client.query('UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2', [await hashPassword(parsed.data.newPassword), auth.user.id])
      await client.query('DELETE FROM sessions WHERE user_id = $1 AND id <> $2', [auth.user.id, auth.sessionId])
      return true
    })
    if (!changed) return reply.status(400).send({ error: 'INCORRECT_PASSWORD', message: 'Mật khẩu hiện tại không đúng.' })
    return reply.send({ ok: true })
  })

  app.post('/auth/logout-others', async (request, reply) => {
    if (!enforceRateLimit(request, reply, 'auth:logout-others')) return
    const auth = await requireSession(request, reply)
    if (!auth) return
    await withTransaction(pool, async (client) => {
      await lockAccount(client, auth)
      await client.query('DELETE FROM sessions WHERE user_id = $1 AND id <> $2', [auth.user.id, auth.sessionId])
    })
    return reply.send({ ok: true })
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

    const lessonId = parsedLessonId.data
    if (!validLessonIds.has(lessonId)) {
      return reply.status(404).send({
        error: 'UNKNOWN_LESSON',
        message: 'Không tìm thấy bài học hợp lệ.',
      })
    }

    const parsedBody = completeLessonBodySchema.safeParse(request.body)
    if (!parsedBody.success) {
      return reply.status(400).send({
        error: 'VALIDATION_ERROR',
        message: 'Thời điểm hoàn thành bài học không hợp lệ.',
      })
    }

    const completedAt = allowClientTimestamp ? (parsedBody.data?.completedAt ?? null) : null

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
      SELECT show_romanization, audio_speed, text_scale, theme, accent_color, interface_font, updated_at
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

    const { showRomanization, audioSpeed, textScale, theme, accentColor, interfaceFont } = parsed.data
    const result = await pool.query<PreferencesRow>(
      `
      INSERT INTO learning_preferences (user_id, show_romanization, audio_speed, text_scale, theme, accent_color, interface_font, updated_at)
      VALUES ($1, $2, $3, $4, COALESCE($5, 'light'), COALESCE($6, 'cyan'), COALESCE($7, 'noto'), NOW())
      ON CONFLICT (user_id) DO UPDATE
      SET show_romanization = EXCLUDED.show_romanization,
          audio_speed = EXCLUDED.audio_speed,
          text_scale = EXCLUDED.text_scale,
          theme = COALESCE($5, learning_preferences.theme),
          accent_color = COALESCE($6, learning_preferences.accent_color),
          interface_font = COALESCE($7, learning_preferences.interface_font),
          updated_at = NOW()
      RETURNING show_romanization, audio_speed, text_scale, theme, accent_color, interface_font, updated_at
      `,
      [auth.user.id, showRomanization, audioSpeed, textScale, theme ?? null, accentColor ?? null, interfaceFont ?? null],
    )
    return reply.status(200).send({
      preferences: mapPreferences(result.rows[0]),
    })
  })

  app.get('/vocab/progress', async (request, reply) => {
    const auth = await requireSession(request, reply)
    if (!auth) return

    const result = await pool.query<VocabProgressRow>(
      `
      SELECT vocab_id, topic_id, learned_at
      FROM vocab_progress
      WHERE user_id = $1
      ORDER BY learned_at ASC
      `,
      [auth.user.id],
    )
    return reply.status(200).send({
      learned: result.rows.map(mapVocabProgress),
    })
  })

  app.post<{ Params: { vocabId: string } }>('/vocab/:vocabId/learn', async (request, reply) => {
    const auth = await requireSession(request, reply)
    if (!auth) return

    const parsedVocabId = slugIdSchema.safeParse(request.params.vocabId)
    if (!parsedVocabId.success) {
      return reply.status(400).send({
        error: 'VALIDATION_ERROR',
        message: parsedVocabId.error.issues[0]?.message ?? 'Mã từ vựng không hợp lệ.',
      })
    }

    const vocabId = parsedVocabId.data
    const topicId = validVocabTopicById.get(vocabId)
    if (!topicId) {
      return reply.status(404).send({
        error: 'UNKNOWN_VOCAB',
        message: 'Không tìm thấy từ vựng hợp lệ.',
      })
    }

    const item = await withTransaction(pool, async (client) => {
      const inserted = await client.query<VocabProgressRow>(
        `
        INSERT INTO vocab_progress (user_id, vocab_id, topic_id, learned_at)
        VALUES ($1, $2, $3, NOW())
        ON CONFLICT (user_id, vocab_id) DO NOTHING
        RETURNING vocab_id, topic_id, learned_at
        `,
        [auth.user.id, vocabId, topicId],
      )
      if (inserted.rows[0]) {
        return mapVocabProgress(inserted.rows[0])
      }

      const existing = await client.query<VocabProgressRow>(
        `
        SELECT vocab_id, topic_id, learned_at
        FROM vocab_progress
        WHERE user_id = $1 AND vocab_id = $2
        LIMIT 1
        `,
        [auth.user.id, vocabId],
      )
      return mapVocabProgress(existing.rows[0])
    })

    return reply.status(200).send({ item })
  })

  app.get('/review/records', async (request, reply) => {
    const auth = await requireSession(request, reply)
    if (!auth) return

    const result = await pool.query<ReviewRecordRow>(
      `
      SELECT item_type, item_id, correct_streak, last_reviewed_at, next_review_at
      FROM review_records
      WHERE user_id = $1
      ORDER BY next_review_at ASC
      `,
      [auth.user.id],
    )
    return reply.status(200).send({
      records: result.rows.map(mapReviewRecord),
    })
  })

  app.post('/review/submit', async (request, reply) => {
    const auth = await requireSession(request, reply)
    if (!auth) return

    const parsed = submitReviewBodySchema.safeParse(request.body)
    if (!parsed.success) {
      return reply.status(400).send({
        error: 'VALIDATION_ERROR',
        message: 'Dữ liệu kết quả ôn tập không hợp lệ.',
      })
    }

    const { itemType, itemId, isCorrect } = parsed.data
    const existsInCatalog =
      itemType === 'lesson'
        ? validLessonIds.has(itemId)
        : itemType === 'textbook_vocab'
          ? validTextbookUnitVocabById.has(itemId)
          : validVocabTopicById.has(itemId)
    if (!existsInCatalog) {
      return reply.status(404).send({
        error: 'UNKNOWN_REVIEW_ITEM',
        message: 'Không tìm thấy mục ôn tập hợp lệ.',
      })
    }

    const record = await withTransaction(pool, async (client) => {
      const existing = await client.query<{ correct_streak: number }>(
        `
        SELECT correct_streak
        FROM review_records
        WHERE user_id = $1 AND item_type = $2 AND item_id = $3
        FOR UPDATE
        `,
        [auth.user.id, itemType, itemId],
      )
      const previousStreak = existing.rows[0]?.correct_streak ?? 0
      const nowIso = new Date().toISOString()
      const schedule = computeNextReviewSchedule(previousStreak, isCorrect, nowIso)

      const saved = await client.query<ReviewRecordRow>(
        `
        INSERT INTO review_records (user_id, item_type, item_id, correct_streak, last_reviewed_at, next_review_at)
        VALUES ($1, $2, $3, $4, $5::timestamptz, $6::timestamptz)
        ON CONFLICT (user_id, item_type, item_id) DO UPDATE
        SET correct_streak = EXCLUDED.correct_streak,
            last_reviewed_at = EXCLUDED.last_reviewed_at,
            next_review_at = EXCLUDED.next_review_at
        RETURNING item_type, item_id, correct_streak, last_reviewed_at, next_review_at
        `,
        [auth.user.id, itemType, itemId, schedule.nextStreak, nowIso, schedule.nextReviewAt],
      )
      return mapReviewRecord(saved.rows[0])
    })

    return reply.status(200).send({ record })
  })

  app.get('/textbook/progress', async (request, reply) => {
    const auth = await requireSession(request, reply)
    if (!auth) return

    const [completionsResult, vocabStatesResult] = await Promise.all([
      pool.query<TextbookUnitProgressRow>(
        `
        SELECT unit_id, completed_at
        FROM textbook_unit_progress
        WHERE user_id = $1
        ORDER BY completed_at ASC
        `,
        [auth.user.id],
      ),
      pool.query<TextbookVocabStateRow>(
        `
        SELECT vocab_id, unit_id, status, updated_at
        FROM textbook_vocab_states
        WHERE user_id = $1
        ORDER BY updated_at ASC
        `,
        [auth.user.id],
      ),
    ])

    return reply.status(200).send({
      completions: completionsResult.rows.map(mapUnitProgress),
      vocabStates: vocabStatesResult.rows.map(mapTextbookVocabState),
    })
  })

  app.post<{ Params: { unitId: string } }>('/textbook/units/:unitId/complete', async (request, reply) => {
    const auth = await requireSession(request, reply)
    if (!auth) return

    const parsedUnitId = slugIdSchema.safeParse(request.params.unitId)
    if (!parsedUnitId.success) {
      return reply.status(400).send({
        error: 'VALIDATION_ERROR',
        message: parsedUnitId.error.issues[0]?.message ?? 'Mã bài học không hợp lệ.',
      })
    }

    const unitId = parsedUnitId.data
    if (!validTextbookUnitIds.has(unitId)) {
      return reply.status(404).send({
        error: 'UNKNOWN_TEXTBOOK_UNIT',
        message: 'Không tìm thấy bài giáo trình hợp lệ.',
      })
    }

    const completion = await withTransaction(pool, async (client) => {
      const inserted = await client.query<TextbookUnitProgressRow>(
        `
        INSERT INTO textbook_unit_progress (user_id, unit_id, completed_at)
        VALUES ($1, $2, NOW())
        ON CONFLICT (user_id, unit_id) DO NOTHING
        RETURNING unit_id, completed_at
        `,
        [auth.user.id, unitId],
      )
      if (inserted.rows[0]) {
        return mapUnitProgress(inserted.rows[0])
      }

      const existing = await client.query<TextbookUnitProgressRow>(
        `
        SELECT unit_id, completed_at
        FROM textbook_unit_progress
        WHERE user_id = $1 AND unit_id = $2
        LIMIT 1
        `,
        [auth.user.id, unitId],
      )
      return mapUnitProgress(existing.rows[0])
    })

    return reply.status(200).send({ completion })
  })

  app.put<{ Params: { vocabId: string } }>('/textbook/vocab/:vocabId/state', async (request, reply) => {
    const auth = await requireSession(request, reply)
    if (!auth) return

    const parsedVocabId = slugIdSchema.safeParse(request.params.vocabId)
    if (!parsedVocabId.success) {
      return reply.status(400).send({
        error: 'VALIDATION_ERROR',
        message: parsedVocabId.error.issues[0]?.message ?? 'Mã từ vựng không hợp lệ.',
      })
    }

    const parsedBody = textbookVocabStateBodySchema.safeParse(request.body)
    if (!parsedBody.success) {
      return reply.status(400).send({
        error: 'VALIDATION_ERROR',
        message: 'Trạng thái từ vựng phải là known hoặc unknown.',
      })
    }

    const vocabId = parsedVocabId.data
    const unitId = validTextbookUnitVocabById.get(vocabId)
    if (!unitId) {
      return reply.status(404).send({
        error: 'UNKNOWN_TEXTBOOK_VOCAB',
        message: 'Không tìm thấy từ vựng giáo trình hợp lệ.',
      })
    }

    const saved = await pool.query<TextbookVocabStateRow>(
      `
      INSERT INTO textbook_vocab_states (user_id, vocab_id, unit_id, status, updated_at)
      VALUES ($1, $2, $3, $4, NOW())
      ON CONFLICT (user_id, vocab_id) DO UPDATE
      SET status = EXCLUDED.status,
          updated_at = NOW()
      RETURNING vocab_id, unit_id, status, updated_at
      `,
      [auth.user.id, vocabId, unitId, parsedBody.data.status],
    )

    return reply.status(200).send({ entry: mapTextbookVocabState(saved.rows[0]) })
  })

  app.post<{ Params: { unitId: string } }>('/textbook/units/:unitId/queue-review', async (request, reply) => {
    const auth = await requireSession(request, reply)
    if (!auth) return

    const parsedUnitId = slugIdSchema.safeParse(request.params.unitId)
    if (!parsedUnitId.success) {
      return reply.status(400).send({
        error: 'VALIDATION_ERROR',
        message: parsedUnitId.error.issues[0]?.message ?? 'Mã bài học không hợp lệ.',
      })
    }

    const unitId = parsedUnitId.data
    const vocabIds = validTextbookVocabIdsByUnit.get(unitId)
    if (!vocabIds) {
      return reply.status(404).send({
        error: 'UNKNOWN_TEXTBOOK_UNIT',
        message: 'Không tìm thấy bài giáo trình hợp lệ.',
      })
    }

    await withTransaction(pool, async (client) => {
      for (const vocabId of vocabIds) {
        await client.query(
          `
          INSERT INTO review_records (user_id, item_type, item_id, correct_streak, last_reviewed_at, next_review_at)
          VALUES ($1, 'textbook_vocab', $2, 0, NOW(), NOW())
          ON CONFLICT (user_id, item_type, item_id) DO NOTHING
          `,
          [auth.user.id, vocabId],
        )
      }
    })

    return reply.status(200).send({ queuedCount: vocabIds.length })
  })

  return app
}
