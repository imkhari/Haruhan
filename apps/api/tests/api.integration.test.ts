import { Pool } from 'pg'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { createApiServer } from '../src/app'
import { runMigrations } from '../src/migrate'
import { startTemporaryPostgresCluster, type TempPostgresCluster } from './pg-test-cluster'

const TEST_AUTH_SECRET = 'haru-integration-test-secret-0123456789abcdef'

describe('Backend API PostgreSQL integration tests', () => {
  let cluster: TempPostgresCluster
  let pool: Pool
  let app: ReturnType<typeof createApiServer>

  beforeAll(async () => {
    cluster = await startTemporaryPostgresCluster('haru_api_integration')
    pool = new Pool({ connectionString: cluster.databaseUrl })
    const appliedFirst = await runMigrations(pool)
    expect(appliedFirst).toContain('001_initial.sql')

    // Verify migrations are completely idempotent when run repeatedly
    const appliedSecond = await runMigrations(pool)
    expect(appliedSecond).toEqual([])

    app = createApiServer({
      pool,
      authSecret: TEST_AUTH_SECRET,
      corsOrigins: ['http://localhost:5173'],
    })
  }, 30_000)

  beforeEach(async () => {
    await pool.query('TRUNCATE TABLE lesson_progress, learning_preferences, sessions, users CASCADE')
  })

  afterAll(async () => {
    if (app) await app.close()
    if (pool) await pool.end()
    if (cluster) await cluster.stop()
  })

  it('reports live PostgreSQL connection health', async () => {
    const res = await app.inject({ method: 'GET', url: '/health' })
    expect(res.statusCode).toBe(200)
    expect(res.json()).toEqual({ status: 'ok', database: 'connected' })
  })

  it('creates guest session, preserves progress across upgrade to registered account, supports login and logout', async () => {
    const guestRes = await app.inject({ method: 'POST', url: '/auth/guest' })
    expect(guestRes.statusCode).toBe(201)
    const guestPayload = guestRes.json<{ token: string; user: { id: string; email: string | null; isGuest: boolean } }>()
    expect(guestPayload.user.isGuest).toBe(true)
    expect(guestPayload.user.email).toBeNull()

    // Save lesson completion & custom preferences while guest
    const completeRes = await app.inject({
      method: 'POST',
      url: '/progress/lessons/hangeul-basic-vowels/complete',
      headers: { authorization: `Bearer ${guestPayload.token}` },
      payload: { completedAt: '2026-11-29T01:00:00.000Z' },
    })
    expect(completeRes.statusCode).toBe(200)

    const putPrefsRes = await app.inject({
      method: 'PUT',
      url: '/preferences',
      headers: { authorization: `Bearer ${guestPayload.token}` },
      payload: { showRomanization: false, audioSpeed: 0.8, textScale: 'large' },
    })
    expect(putPrefsRes.statusCode).toBe(200)
    expect(putPrefsRes.json().preferences).toMatchObject({
      showRomanization: false,
      audioSpeed: 0.8,
      textScale: 'large',
    })

    // Upgrade guest account to registered email/password account
    const registerRes = await app.inject({
      method: 'POST',
      url: '/auth/register',
      headers: { authorization: `Bearer ${guestPayload.token}` },
      payload: { email: 'Minh@Haru.VN', password: 'haru-password-2026' },
    })
    expect(registerRes.statusCode).toBe(201)
    const registered = registerRes.json<{ token: string; user: { id: string; email: string; isGuest: boolean } }>()
    expect(registered.user).toEqual({
      id: guestPayload.user.id,
      email: 'minh@haru.vn',
      isGuest: false,
    })

    // Duplicate email rejected with 409
    const dupRegisterRes = await app.inject({
      method: 'POST',
      url: '/auth/register',
      payload: { email: 'minh@haru.vn', password: 'another-password-1' },
    })
    expect(dupRegisterRes.statusCode).toBe(409)

    // Prior progress & preferences preserved under the upgraded account
    const meRes = await app.inject({
      method: 'GET',
      url: '/auth/me',
      headers: { authorization: `Bearer ${registered.token}` },
    })
    expect(meRes.statusCode).toBe(200)
    expect(meRes.json().user.email).toBe('minh@haru.vn')

    const progressRes = await app.inject({
      method: 'GET',
      url: '/progress',
      headers: { authorization: `Bearer ${registered.token}` },
    })
    expect(progressRes.statusCode).toBe(200)
    expect(progressRes.json().completions).toEqual([
      { lessonId: 'hangeul-basic-vowels', completedAt: '2026-11-29T01:00:00.000Z' },
    ])

    const prefsRes = await app.inject({
      method: 'GET',
      url: '/preferences',
      headers: { authorization: `Bearer ${registered.token}` },
    })
    expect(prefsRes.statusCode).toBe(200)
    expect(prefsRes.json().preferences).toMatchObject({
      showRomanization: false,
      audioSpeed: 0.8,
      textScale: 'large',
    })

    // Logout revokes token cleanly
    const logoutRes = await app.inject({
      method: 'POST',
      url: '/auth/logout',
      headers: { authorization: `Bearer ${registered.token}` },
    })
    expect(logoutRes.statusCode).toBe(200)

    const revokedRes = await app.inject({
      method: 'GET',
      url: '/progress',
      headers: { authorization: `Bearer ${registered.token}` },
    })
    expect(revokedRes.statusCode).toBe(401)

    // Login verifies scrypt hash and restores access to the same PostgreSQL data
    const wrongPassRes = await app.inject({
      method: 'POST',
      url: '/auth/login',
      payload: { email: 'minh@haru.vn', password: 'wrong-password' },
    })
    expect(wrongPassRes.statusCode).toBe(401)

    const loginRes = await app.inject({
      method: 'POST',
      url: '/auth/login',
      payload: { email: 'minh@haru.vn', password: 'haru-password-2026' },
    })
    expect(loginRes.statusCode).toBe(200)
    const loggedInToken = loginRes.json<{ token: string }>().token
    const loggedInProgress = await app.inject({
      method: 'GET',
      url: '/progress',
      headers: { authorization: `Bearer ${loggedInToken}` },
    })
    expect(loggedInProgress.statusCode).toBe(200)
    expect(loggedInProgress.json().completions).toEqual([
      { lessonId: 'hangeul-basic-vowels', completedAt: '2026-11-29T01:00:00.000Z' },
    ])
  })

  it('keeps the earliest completion timestamp on repeat and concurrent completion requests', async () => {
    const guestRes = await app.inject({ method: 'POST', url: '/auth/guest' })
    const { token } = guestRes.json<{ token: string }>()

    const first = await app.inject({
      method: 'POST',
      url: '/progress/lessons/hangeul-basic-vowels/complete',
      headers: { authorization: `Bearer ${token}` },
      payload: { completedAt: '2026-11-29T01:00:00.000Z' },
    })
    expect(first.statusCode).toBe(200)
    expect(first.json().completion).toEqual({
      lessonId: 'hangeul-basic-vowels',
      completedAt: '2026-11-29T01:00:00.000Z',
    })

    // Repeat with later timestamp stays anchored at 01:00:00Z
    const [concurrentA, concurrentB] = await Promise.all([
      app.inject({
        method: 'POST',
        url: '/progress/lessons/hangeul-basic-vowels/complete',
        headers: { authorization: `Bearer ${token}` },
        payload: { completedAt: '2026-11-29T02:00:00.000Z' },
      }),
      app.inject({
        method: 'POST',
        url: '/progress/lessons/hangeul-basic-vowels/complete',
        headers: { authorization: `Bearer ${token}` },
        payload: { completedAt: '2026-11-29T03:00:00.000Z' },
      }),
    ])

    expect(concurrentA.json().completion).toEqual(first.json().completion)
    expect(concurrentB.json().completion).toEqual(first.json().completion)

    // Simultaneous brand-new inserts resolve identically with exactly one database row
    const [raceA, raceB] = await Promise.all([
      app.inject({
        method: 'POST',
        url: '/progress/lessons/hangeul-second-lesson/complete',
        headers: { authorization: `Bearer ${token}` },
        payload: { completedAt: '2026-11-29T04:00:00.000Z' },
      }),
      app.inject({
        method: 'POST',
        url: '/progress/lessons/hangeul-second-lesson/complete',
        headers: { authorization: `Bearer ${token}` },
        payload: { completedAt: '2026-11-29T05:00:00.000Z' },
      }),
    ])
    expect(raceA.statusCode).toBe(200)
    expect(raceB.statusCode).toBe(200)
    expect(raceA.json().completion).toEqual(raceB.json().completion)

    const countResult = await pool.query<{ count: string }>(
      'SELECT COUNT(*)::text AS count FROM lesson_progress',
    )
    expect(countResult.rows[0]?.count).toBe('2')
  })

  it('isolates User A progress and preferences from User B and rejects forged tokens', async () => {
    const userARes = await app.inject({
      method: 'POST',
      url: '/auth/register',
      payload: { email: 'user-a@haru.vn', password: 'password-user-a' },
    })
    const userBRes = await app.inject({
      method: 'POST',
      url: '/auth/register',
      payload: { email: 'user-b@haru.vn', password: 'password-user-b' },
    })

    const tokenA = userARes.json<{ token: string }>().token
    const tokenB = userBRes.json<{ token: string }>().token

    await app.inject({
      method: 'POST',
      url: '/progress/lessons/hangeul-basic-vowels/complete',
      headers: { authorization: `Bearer ${tokenA}` },
      payload: {},
    })
    await app.inject({
      method: 'PUT',
      url: '/preferences',
      headers: { authorization: `Bearer ${tokenA}` },
      payload: { showRomanization: false, audioSpeed: 1.25, textScale: 'large' },
    })

    const progressB = await app.inject({
      method: 'GET',
      url: '/progress',
      headers: { authorization: `Bearer ${tokenB}` },
    })
    expect(progressB.statusCode).toBe(200)
    expect(progressB.json().completions).toEqual([])

    const prefsB = await app.inject({
      method: 'GET',
      url: '/preferences',
      headers: { authorization: `Bearer ${tokenB}` },
    })
    expect(prefsB.statusCode).toBe(200)
    expect(prefsB.json().preferences).toMatchObject({
      showRomanization: true,
      audioSpeed: 1,
      textScale: 'default',
    })

    const forged = await app.inject({
      method: 'GET',
      url: '/progress',
      headers: { authorization: 'Bearer forged-token-12345' },
    })
    expect(forged.statusCode).toBe(401)
  })
})
