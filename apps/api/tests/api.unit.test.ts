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
import {
  authCredentialsSchema,
  completeLessonBodySchema,
  lessonIdSchema,
  preferencesBodySchema,
} from '../src/validation'

describe('Backend API unit tests (auth, validation, boundary guards)', () => {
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

  it('validates and normalizes credentials, lesson IDs, completion timestamps, and preferences with Zod', () => {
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
      preferencesBodySchema.safeParse({ showRomanization: false, audioSpeed: 1, textScale: 'xl' }).success,
    ).toBe(false)
  })

  it('rejects unauthenticated requests cleanly before writing state', async () => {
    const unusedPool = {
      async query() {
        return { rows: [] }
      },
    } as unknown as Pool

    const app = createApiServer({
      pool: unusedPool,
      authSecret: 'unit-test-secret-0123456789abcdef',
    })

    const progressRes = await app.inject({ method: 'GET', url: '/progress' })
    expect(progressRes.statusCode).toBe(401)

    const prefsRes = await app.inject({
      method: 'PUT',
      url: '/preferences',
      payload: { showRomanization: false, audioSpeed: 1, textScale: 'default' },
    })
    expect(prefsRes.statusCode).toBe(401)

    await app.close()
  })
})
