import type { Pool } from 'pg'
import { describe, expect, it } from 'vitest'
import { createApiServer } from '../src/app'
import {
  createSessionToken,
  hashPassword,
  hashSessionToken,
  parseBearerToken,
  verifyPassword,
} from '../src/auth'
import { createSlidingWindowRateLimiter } from '../src/rate-limit'
import {
  authCredentialsSchema,
  completeLessonBodySchema,
  lessonIdSchema,
  preferencesBodySchema,
  submitReviewBodySchema,
} from '../src/validation'

describe('Backend API unit tests (auth, validation, rate limit, boundary guards)', () => {
  it('keeps liveness available while database readiness fails', async () => {
    let queries = 0
    const pool = { async query() { queries += 1; throw new Error('database unavailable') } } as unknown as Pool
    const app = createApiServer({ pool, authSecret: 'unit-test-secret-0123456789abcdef' })
    try {
      expect((await app.inject({ method: 'GET', url: '/live' })).statusCode).toBe(200)
      expect(queries).toBe(0)
      expect((await app.inject({ method: 'GET', url: '/health' })).statusCode).toBe(503)
      expect(queries).toBe(1)
    } finally {
      await app.close()
    }
  })

  it('rate limits account-management endpoints and requires a session', async () => {
    const app = createApiServer({ pool: {} as Pool, authSecret: 'unit-secret-0123456789abcdef', rateLimit: { maxRequests: 1, windowMs: 60_000 } })
    try {
      for (const url of ['/auth/change-password', '/auth/logout-others', '/auth/delete-account']) {
        expect((await app.inject({ method: 'POST', url, payload: {} })).statusCode).toBe(401)
        expect((await app.inject({ method: 'POST', url, payload: {} })).statusCode).toBe(429)
      }
    } finally { await app.close() }
  })

  it('hashes passwords with per-user scrypt salts and verifies in constant time', async () => {
    const hashA = await hashPassword('HaruKorean2026!')
    const hashB = await hashPassword('HaruKorean2026!')

    expect(hashA).toMatch(/^scrypt\$[0-9a-f]+\$[0-9a-f]+$/)
    expect(hashA).not.toBe(hashB)
    expect(await verifyPassword('HaruKorean2026!', hashA)).toBe(true)
    expect(await verifyPassword('wrong-password', hashA)).toBe(false)
    expect(await verifyPassword('HaruKorean2026!', 'invalid-format')).toBe(false)
  })

  it('creates unique opaque session tokens and deterministic HMAC hashes', () => {
    const token1 = createSessionToken()
    const token2 = createSessionToken()
    expect(token1).not.toBe(token2)

    const digest1 = hashSessionToken(token1, 'secret-one-0123456789abcdef')
    const digest2 = hashSessionToken(token1, 'secret-two-0123456789abcdef')
    expect(digest1).toMatch(/^[0-9a-f]{64}$/)
    expect(digest1).not.toBe(digest2)
    expect(digest1).toBe(hashSessionToken(token1, 'secret-one-0123456789abcdef'))
  })

  it('parses Authorization Bearer headers strictly', () => {
    expect(parseBearerToken('Bearer tok_123')).toBe('tok_123')
    expect(parseBearerToken('bearer tok_123')).toBe('tok_123')
    expect(parseBearerToken(undefined)).toBeNull()
    expect(parseBearerToken('Basic abc')).toBeNull()
    expect(parseBearerToken('Bearer')).toBeNull()
    expect(parseBearerToken('Bearer tok extra')).toBeNull()
  })

  it('validates credentials, lesson/vocab IDs, preferences, and review submissions with Zod', () => {
    expect(
      authCredentialsSchema.parse({
        email: '  Learner@Haru.Kr ',
        password: 'password123',
      }),
    ).toEqual({
      email: 'learner@haru.kr',
      password: 'password123',
    })

    expect(authCredentialsSchema.safeParse({ email: 'not-email', password: 'password123' }).success).toBe(false)
    expect(authCredentialsSchema.safeParse({ email: 'a@b.co', password: 'short' }).success).toBe(false)

    expect(lessonIdSchema.safeParse('hangeul-basic-vowels').success).toBe(true)
    expect(lessonIdSchema.safeParse('../secret').success).toBe(false)
    expect(lessonIdSchema.safeParse('UPPER_CASE').success).toBe(false)

    expect(completeLessonBodySchema.safeParse({ completedAt: '2026-11-29T01:00:00.000Z' }).success).toBe(true)
    expect(completeLessonBodySchema.safeParse({ completedAt: 'not-a-date' }).success).toBe(false)

    expect(
      preferencesBodySchema.safeParse({ showRomanization: false, audioSpeed: 0.8, textScale: 'large' }).success,
    ).toBe(true)
    expect(
      preferencesBodySchema.safeParse({ showRomanization: false, audioSpeed: 1.5, textScale: 'large' }).success,
    ).toBe(false)

    expect(
      submitReviewBodySchema.safeParse({ itemType: 'vocab', itemId: 'annyeonghaseyo', isCorrect: true }).success,
    ).toBe(true)
    expect(
      submitReviewBodySchema.safeParse({ itemType: 'grammar', itemId: 'x', isCorrect: true }).success,
    ).toBe(false)
  })

  it('enforces sliding-window rate limits cleanly and resets after the window expires', async () => {
    let clockMs = 1_000_000
    const limiter = createSlidingWindowRateLimiter({
      maxRequests: 2,
      windowMs: 10_000,
      now: () => clockMs,
    })

    expect(limiter.consume('ip-1').allowed).toBe(true)
    clockMs += 1_000
    expect(limiter.consume('ip-1').allowed).toBe(true)
    const blocked = limiter.consume('ip-1')
    expect(blocked.allowed).toBe(false)
    expect(blocked.retryAfterSeconds).toBeGreaterThanOrEqual(1)

    clockMs += 10_000
    expect(limiter.consume('ip-1').allowed).toBe(true)
  })

  it('rejects unauthenticated requests and excessive auth bursts cleanly', async () => {
    const unusedPool = {
      async query() {
        return { rows: [] }
      },
    } as unknown as Pool

    const app = createApiServer({
      pool: unusedPool,
      authSecret: 'unit-test-secret-0123456789abcdef',
      rateLimit: { maxRequests: 2, windowMs: 60_000 },
    })

    const progressRes = await app.inject({ method: 'GET', url: '/progress' })
    expect(progressRes.statusCode).toBe(401)

    const vocabRes = await app.inject({ method: 'GET', url: '/vocab/progress' })
    expect(vocabRes.statusCode).toBe(401)

    const reviewRes = await app.inject({ method: 'GET', url: '/review/records' })
    expect(reviewRes.statusCode).toBe(401)

    // First two login validation attempts pass rate limit (400 on bad body), third gets 429
    const login1 = await app.inject({ method: 'POST', url: '/auth/login', payload: {} })
    const login2 = await app.inject({ method: 'POST', url: '/auth/login', payload: {} })
    const login3 = await app.inject({ method: 'POST', url: '/auth/login', payload: {} })
    expect(login1.statusCode).toBe(400)
    expect(login2.statusCode).toBe(400)
    expect(login3.statusCode).toBe(429)
    expect(login3.headers['retry-after']).toBeDefined()

    await app.close()
  })
})
