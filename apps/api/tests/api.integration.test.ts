import { mkdtemp, copyFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Pool } from 'pg'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { createApiServer, purgeExpiredSessions } from '../src/app'
import { loadCatalogIndex } from '../src/catalog-ids'
import { runMigrations } from '../src/migrate'
import { startTemporaryPostgresCluster, type TempPostgresCluster } from './pg-test-cluster'

const TEST_AUTH_SECRET = 'haru-integration-test-secret-0123456789abcdef'

describe('Backend API PostgreSQL integration tests', () => {
  let cluster: TempPostgresCluster
  let pool: Pool
  let app: ReturnType<typeof createApiServer>

  it('persists appearance, preserves it for legacy clients, isolates users and rejects invalid values', async () => {
    const a = (await app.inject({ method: 'POST', url: '/auth/guest' })).json()
    const b = (await app.inject({ method: 'POST', url: '/auth/guest' })).json()
    const headers = { authorization: `Bearer ${a.token}` }
    const fields = { showRomanization: true, audioSpeed: 1, textScale: 'default' }
    const saved = await app.inject({ method: 'PUT', url: '/preferences', headers, payload: { ...fields, theme: 'dark', accentColor: 'purple', interfaceFont: 'itim' } })
    expect(saved.statusCode).toBe(200)
    expect(saved.json().preferences).toMatchObject({ theme: 'dark', accentColor: 'purple', interfaceFont: 'itim' })
    const legacy = await app.inject({ method: 'PUT', url: '/preferences', headers, payload: fields })
    expect(legacy.json().preferences).toMatchObject({ theme: 'dark', accentColor: 'purple', interfaceFont: 'itim' })
    const other = await app.inject({ method: 'GET', url: '/preferences', headers: { authorization: `Bearer ${b.token}` } })
    expect(other.json().preferences).toMatchObject({ theme: 'light', accentColor: 'cyan', interfaceFont: 'noto' })
    for (const invalid of [{ theme: 'nope' }, { accentColor: '#123' }, { interfaceFont: 'script' }]) {
      expect((await app.inject({ method: 'PUT', url: '/preferences', headers, payload: { ...fields, ...invalid } })).statusCode).toBe(400)
    }
  })

  beforeAll(async () => {
    cluster = await startTemporaryPostgresCluster('haru_api_integration')
    pool = new Pool({ connectionString: cluster.databaseUrl })
    const oldDir=await mkdtemp(join(tmpdir(),'haru-schema-before-study-'))
    for(const name of ['001_initial.sql','002_vocab_and_review.sql','003_textbook_and_grammar.sql']) await copyFile(new URL(`../migrations/${name}`,import.meta.url),join(oldDir,name))
    const appliedFirst = await runMigrations(pool,oldDir)
    await pool.query("INSERT INTO users(id,is_guest) VALUES('00000000-0000-4000-8000-000000000001',true)")
    await pool.query("INSERT INTO lesson_progress(user_id,lesson_id) VALUES('00000000-0000-4000-8000-000000000001','hangeul-basic-vowels')")
    expect(await runMigrations(pool)).toContain('004_study_checkpoints.sql')
    expect((await pool.query("SELECT lesson_id FROM lesson_progress WHERE user_id='00000000-0000-4000-8000-000000000001'")).rows[0].lesson_id).toBe('hangeul-basic-vowels')
    expect((await pool.query('SELECT COUNT(*)::int AS count FROM study_checkpoints')).rows[0].count).toBe(0)
    await rm(oldDir,{recursive:true,force:true})
    expect(appliedFirst).toContain('001_initial.sql')
    expect(appliedFirst).toContain('002_vocab_and_review.sql')

    // Verify migrations are completely idempotent when run repeatedly
    const appliedSecond = await runMigrations(pool)
    expect(appliedSecond).toEqual([])

    app = createApiServer({
      pool,
      authSecret: TEST_AUTH_SECRET,
      corsOrigins: ['http://localhost:5173'],
      allowClientTimestamp: true,
    })
  }, 30_000)

  beforeEach(async () => {
    await pool.query('TRUNCATE TABLE review_records, vocab_progress, lesson_progress, learning_preferences, sessions, users CASCADE')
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

  it('changes passwords atomically, revokes other sessions, and isolates accounts', async () => {
    const register = async (email: string) => (await app.inject({ method: 'POST', url: '/auth/register', payload: { email, password: 'old-password-123' } })).json<{ token: string; user: { id: string } }>()
    const a = await register('security-a@example.test'), b = await register('security-b@example.test')
    const headers = { authorization: `Bearer ${a.token}` }
    const other = (await app.inject({ method: 'POST', url: '/auth/login', payload: { email: 'security-a@example.test', password: 'old-password-123' } })).json<{ token: string }>()
    await app.inject({ method: 'POST', url: '/progress/lessons/hangeul-basic-vowels/complete', headers, payload: {} })
    const change = (currentPassword: string, newPassword: string) => app.inject({ method: 'POST', url: '/auth/change-password', headers, payload: { currentPassword, newPassword } })
    expect((await change('wrong-password', 'new-password-123')).statusCode).toBe(400)
    expect((await change('old-password-123', 'short')).statusCode).toBe(400)
    expect((await change('old-password-123', 'old-password-123')).statusCode).toBe(400)
    const changes = await Promise.all([change('old-password-123', 'new-password-123'), change('old-password-123', 'another-password-123')])
    expect(changes.map((r) => r.statusCode).sort()).toEqual([200, 400])
    expect((await app.inject({ url: '/auth/me', headers: { authorization: `Bearer ${other.token}` } })).statusCode).toBe(401)
    expect((await app.inject({ url: '/auth/me', headers })).statusCode).toBe(200)
    expect((await app.inject({ url: '/auth/me', headers: { authorization: `Bearer ${b.token}` } })).statusCode).toBe(200)
    expect((await app.inject({ url: '/progress', headers })).json().completions).toHaveLength(1)
    expect((await app.inject({ method: 'POST', url: '/auth/login', payload: { email: 'security-a@example.test', password: 'old-password-123' } })).statusCode).toBe(401)
    const winningPassword = changes[0].statusCode === 200 ? 'new-password-123' : 'another-password-123'
    const login = await app.inject({ method: 'POST', url: '/auth/login', payload: { email: 'security-a@example.test', password: winningPassword } })
    expect(login.statusCode).toBe(200)
    expect((await app.inject({ method: 'POST', url: '/auth/logout-others', headers, payload: {} })).statusCode).toBe(200)
    expect((await app.inject({ url: '/auth/me', headers: { authorization: `Bearer ${login.json().token}` } })).statusCode).toBe(401)
    expect((await app.inject({ url: '/auth/me', headers })).statusCode).toBe(200)
  })

  it('rolls back account deletion when a dependent delete fails', async () => {
    const account = (await app.inject({ method: 'POST', url: '/auth/register', payload: { email: 'rollback@example.test', password: 'password-123' } })).json()
    const headers = { authorization: `Bearer ${account.token}` }
    await pool.query("INSERT INTO lesson_progress (user_id, lesson_id) VALUES ($1, 'hangeul-basic-vowels')", [account.user.id])
    await pool.query("CREATE FUNCTION reject_test_delete() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'test delete failure'; END $$")
    await pool.query('CREATE TRIGGER fail_delete BEFORE DELETE ON lesson_progress FOR EACH ROW EXECUTE FUNCTION reject_test_delete()')
    try {
      expect((await app.inject({ method: 'POST', url: '/auth/delete-account', headers, payload: { password: 'password-123', confirmation: 'XÓA' } })).statusCode).toBe(500)
      expect((await app.inject({ url: '/auth/me', headers })).statusCode).toBe(200)
      expect((await app.inject({ url: '/progress', headers })).json().completions).toHaveLength(1)
    } finally {
      await pool.query('DROP TRIGGER fail_delete ON lesson_progress')
      await pool.query('DROP FUNCTION reject_test_delete()')
    }
  })

  it('deletes only a confirmed registered account and cascades all learning data', async () => {
    const guest = (await app.inject({ method: 'POST', url: '/auth/guest', payload: {} })).json()
    expect((await app.inject({ method: 'POST', url: '/auth/delete-account', headers: { authorization: `Bearer ${guest.token}` }, payload: { password: 'password-123', confirmation: 'XÓA' } })).statusCode).toBe(403)
    const a = (await app.inject({ method: 'POST', url: '/auth/register', payload: { email: 'delete@example.test', password: 'password-123' } })).json()
    const headers = { authorization: `Bearer ${a.token}` }
    const id = a.user.id
    await pool.query("INSERT INTO lesson_progress (user_id, lesson_id) VALUES ($1, 'hangeul-basic-vowels')", [id])
    await pool.query("INSERT INTO vocab_progress (user_id, vocab_id, topic_id) VALUES ($1, 'vocab', 'topic')", [id])
    await pool.query("INSERT INTO review_records (user_id, item_type, item_id) VALUES ($1, 'lesson', 'hangeul-basic-vowels')", [id])
    await pool.query("INSERT INTO textbook_unit_progress (user_id, unit_id) VALUES ($1, 'unit')", [id])
    await pool.query("INSERT INTO textbook_vocab_states (user_id, vocab_id, unit_id, status) VALUES ($1, 'word', 'unit', 'known')", [id])
    const remove = (password: string, confirmation: string) => app.inject({ method: 'POST', url: '/auth/delete-account', headers, payload: { password, confirmation } })
    expect((await remove('password-123', 'wrong')).statusCode).toBe(400)
    expect((await remove('wrong-password', 'XÓA')).statusCode).toBe(400)
    expect((await remove('password-123', 'XÓA')).statusCode).toBe(200)
    for (const table of ['sessions', 'lesson_progress', 'vocab_progress', 'review_records', 'textbook_unit_progress', 'textbook_vocab_states', 'learning_preferences']) {
      expect((await pool.query(`SELECT COUNT(*)::int AS count FROM ${table} WHERE user_id = $1`, [id])).rows[0].count).toBe(0)
    }
    expect((await app.inject({ url: '/auth/me', headers })).statusCode).toBe(401)
    expect((await app.inject({ url: '/auth/me', headers: { authorization: `Bearer ${guest.token}` } })).statusCode).toBe(200)
    expect((await app.inject({ method: 'POST', url: '/auth/login', payload: { email: 'delete@example.test', password: 'password-123' } })).statusCode).toBe(401)
  })

  it('persists checkpoints with CAS, idempotency, per-user isolation, grammar views and delete cascade', async()=>{
    const a=(await app.inject({method:'POST',url:'/auth/guest',payload:{}})).json()
    const b=(await app.inject({method:'POST',url:'/auth/guest',payload:{}})).json()
    const headers={authorization:`Bearer ${a.token}`}
    const unit=JSON.parse(await (await import('node:fs/promises')).readFile(new URL('../../../packages/content/data/textbook.json',import.meta.url),'utf8')).units[0]
    const draft={schemaVersion:1,module:'textbook',lessonId:unit.id,mode:'flashcard',intent:'studying',positions:{flashcard:{itemId:unit.vocab[0].id,ordinal:0,seed:5}}}
    const mutationId='00000000-0000-4000-8000-000000000001'
    const send=(revision:number,id:string,data:unknown=draft)=>app.inject({method:'PUT',url:'/study/checkpoints',headers,payload:{draft:data,revision,mutationId:id}})
    const first=await send(0,mutationId);expect(first.statusCode).toBe(200)
    expect(first.json().checkpoint.revision).toBe(1)
    const repeated=await send(0,mutationId);expect(repeated.json().checkpoint).toEqual(first.json().checkpoint)
    const parallel=await Promise.all([send(1,'00000000-0000-4000-8000-000000000002'),send(1,'00000000-0000-4000-8000-000000000003')])
    expect(parallel.map((r)=>r.statusCode).sort()).toEqual([200,409])
    expect((await app.inject({url:'/study/resume',headers:{authorization:`Bearer ${b.token}`}})).json().checkpoint).toBeNull()
    expect((await send(2,'00000000-0000-4000-8000-000000000004',{...draft,positions:{flashcard:{itemId:'foreign-word',ordinal:0}}})).statusCode).toBe(400)
    expect((await send(2,'00000000-0000-4000-8000-000000000004',{...draft,url:'https://evil.example'})).statusCode).toBe(400)
    const point=unit.grammar[0].id
    expect((await app.inject({method:'PUT',url:`/study/grammar/${unit.id}/${point}`,headers,payload:{}})).statusCode).toBe(200)
    expect((await app.inject({method:'PUT',url:`/study/grammar/${unit.id}/${point}`,headers,payload:{}})).json().viewed).toEqual([point])
    expect((await app.inject({method:'PUT',url:`/study/grammar/${unit.id}/foreign`,headers,payload:{}})).statusCode).toBe(400)
    const registered=(await app.inject({method:'POST',url:'/auth/register',headers,payload:{email:'checkpoint@example.test',password:'password-123'}})).json()
    const accountHeaders={authorization:`Bearer ${registered.token}`}
    expect((await app.inject({url:'/study/resume',headers:accountHeaders})).json().checkpoint.lessonId).toBe(unit.id)
    expect((await app.inject({url:'/progress',headers:accountHeaders})).json().completions).toEqual([])
    expect((await app.inject({url:'/textbook/progress',headers:accountHeaders})).json().completions).toEqual([])
    expect((await app.inject({method:'POST',url:'/auth/delete-account',headers:accountHeaders,payload:{password:'password-123',confirmation:'XÓA'}})).statusCode).toBe(200)
    expect((await pool.query('SELECT COUNT(*)::int AS count FROM study_checkpoints WHERE user_id=$1',[a.user.id])).rows[0].count).toBe(0)
    expect((await pool.query('SELECT COUNT(*)::int AS count FROM grammar_views WHERE user_id=$1',[a.user.id])).rows[0].count).toBe(0)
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
        url: '/progress/lessons/hangeul-extended-vowels/complete',
        headers: { authorization: `Bearer ${token}` },
        payload: { completedAt: '2026-11-29T04:00:00.000Z' },
      }),
      app.inject({
        method: 'POST',
        url: '/progress/lessons/hangeul-extended-vowels/complete',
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

  it('rejects unknown catalog IDs, persists vocab/review progress idempotently per user, and purges expired sessions', async () => {
    const userARes = await app.inject({ method: 'POST', url: '/auth/guest' })
    const userBRes = await app.inject({ method: 'POST', url: '/auth/guest' })
    const tokenA = userARes.json<{ token: string }>().token
    const tokenB = userBRes.json<{ token: string }>().token

    // Unknown lesson, vocab, or review target returns 404 without writing DB rows
    const badLesson = await app.inject({
      method: 'POST',
      url: '/progress/lessons/nonexistent-lesson/complete',
      headers: { authorization: `Bearer ${tokenA}` },
      payload: {},
    })
    expect(badLesson.statusCode).toBe(404)

    const badVocab = await app.inject({
      method: 'POST',
      url: '/vocab/nonexistent-word/learn',
      headers: { authorization: `Bearer ${tokenA}` },
      payload: {},
    })
    expect(badVocab.statusCode).toBe(404)

    const badReview = await app.inject({
      method: 'POST',
      url: '/review/submit',
      headers: { authorization: `Bearer ${tokenA}` },
      payload: { itemType: 'vocab', itemId: 'nonexistent-word', isCorrect: true },
    })
    expect(badReview.statusCode).toBe(404)

    // Mark vocab learned idempotently (same earliest learnedAt preserved)
    const learnFirst = await app.inject({
      method: 'POST',
      url: '/vocab/annyeonghaseyo/learn',
      headers: { authorization: `Bearer ${tokenA}` },
      payload: {},
    })
    expect(learnFirst.statusCode).toBe(200)
    expect(learnFirst.json().item).toMatchObject({
      vocabId: 'annyeonghaseyo',
      topicId: 'greetings',
    })

    const learnRepeat = await app.inject({
      method: 'POST',
      url: '/vocab/annyeonghaseyo/learn',
      headers: { authorization: `Bearer ${tokenA}` },
      payload: {},
    })
    expect(learnRepeat.json().item).toEqual(learnFirst.json().item)

    // Submit review streak progression (0 -> 1 -> 2 -> reset 0 on mistake)
    const rev1 = await app.inject({
      method: 'POST',
      url: '/review/submit',
      headers: { authorization: `Bearer ${tokenA}` },
      payload: { itemType: 'vocab', itemId: 'annyeonghaseyo', isCorrect: true },
    })
    expect(rev1.statusCode).toBe(200)
    expect(rev1.json().record.correctStreak).toBe(1)

    const rev2 = await app.inject({
      method: 'POST',
      url: '/review/submit',
      headers: { authorization: `Bearer ${tokenA}` },
      payload: { itemType: 'vocab', itemId: 'annyeonghaseyo', isCorrect: true },
    })
    expect(rev2.json().record.correctStreak).toBe(2)

    const revMiss = await app.inject({
      method: 'POST',
      url: '/review/submit',
      headers: { authorization: `Bearer ${tokenA}` },
      payload: { itemType: 'vocab', itemId: 'annyeonghaseyo', isCorrect: false },
    })
    expect(revMiss.json().record.correctStreak).toBe(0)

    // User B stays completely isolated from User A vocab & review rows
    const vocabB = await app.inject({
      method: 'GET',
      url: '/vocab/progress',
      headers: { authorization: `Bearer ${tokenB}` },
    })
    expect(vocabB.json().learned).toEqual([])

    const reviewB = await app.inject({
      method: 'GET',
      url: '/review/records',
      headers: { authorization: `Bearer ${tokenB}` },
    })
    expect(reviewB.json().records).toEqual([])

    // Expired sessions are removed by purgeExpiredSessions while valid ones remain
    await pool.query(
      "INSERT INTO sessions (id, user_id, token_hash, expires_at) VALUES (gen_random_uuid(), $1, 'expired-hash-test', NOW() - INTERVAL '1 day')",
      [userARes.json<{ user: { id: string } }>().user.id],
    )
    const purgedCount = await purgeExpiredSessions(pool)
    expect(purgedCount).toBe(1)

    const stillActiveA = await app.inject({
      method: 'GET',
      url: '/auth/me',
      headers: { authorization: `Bearer ${tokenA}` },
    })
    expect(stillActiveA.statusCode).toBe(200)
  })

  it('persists textbook unit completion, known/unknown states, review queue sync, and user isolation', async () => {
    const userARes = await app.inject({ method: 'POST', url: '/auth/guest' })
    const userBRes = await app.inject({ method: 'POST', url: '/auth/guest' })
    const tokenA = userARes.json<{ token: string }>().token
    const tokenB = userBRes.json<{ token: string }>().token

    // Unknown unit / vocab ID rejected cleanly with 404
    const badUnit = await app.inject({
      method: 'POST',
      url: '/textbook/units/nonexistent-unit/complete',
      headers: { authorization: `Bearer ${tokenA}` },
      payload: {},
    })
    expect(badUnit.statusCode).toBe(404)

    // Toggle word known -> unknown -> known in PostgreSQL
    const knownRes = await app.inject({
      method: 'PUT',
      url: '/textbook/vocab/sc1-b1-hanguk/state',
      headers: { authorization: `Bearer ${tokenA}` },
      payload: { status: 'known' },
    })
    expect(knownRes.statusCode).toBe(200)
    expect(knownRes.json().entry).toMatchObject({
      vocabId: 'sc1-b1-hanguk',
      unitId: 'so-cap-1-bai-1',
      status: 'known',
    })

    const unknownRes = await app.inject({
      method: 'PUT',
      url: '/textbook/vocab/sc1-b1-hanguk/state',
      headers: { authorization: `Bearer ${tokenA}` },
      payload: { status: 'unknown' },
    })
    expect(unknownRes.statusCode).toBe(200)
    expect(unknownRes.json().entry.status).toBe('unknown')

    // Complete unit idempotently
    const complete1 = await app.inject({
      method: 'POST',
      url: '/textbook/units/so-cap-1-bai-1/complete',
      headers: { authorization: `Bearer ${tokenA}` },
      payload: {},
    })
    const complete2 = await app.inject({
      method: 'POST',
      url: '/textbook/units/so-cap-1-bai-1/complete',
      headers: { authorization: `Bearer ${tokenA}` },
      payload: {},
    })
    expect(complete1.statusCode).toBe(200)
    expect(complete2.json().completion).toEqual(complete1.json().completion)

    // Queue all unit words into SRS review_records
    const queueRes = await app.inject({
      method: 'POST',
      url: '/textbook/units/so-cap-1-bai-1/queue-review',
      headers: { authorization: `Bearer ${tokenA}` },
      payload: {},
    })
    expect(queueRes.statusCode).toBe(200)
    expect(queueRes.json()).toEqual({ queuedCount: loadCatalogIndex().textbookVocabIdsByUnit.get('so-cap-1-bai-1')?.length })

    const reviewSubmit = await app.inject({
      method: 'POST',
      url: '/review/submit',
      headers: { authorization: `Bearer ${tokenA}` },
      payload: { itemType: 'textbook_vocab', itemId: 'sc1-b1-hanguk', isCorrect: true },
    })
    expect(reviewSubmit.statusCode).toBe(200)
    expect(reviewSubmit.json().record.correctStreak).toBe(1)

    // User B remains isolated
    const progressB = await app.inject({
      method: 'GET',
      url: '/textbook/progress',
      headers: { authorization: `Bearer ${tokenB}` },
    })
    expect(progressB.statusCode).toBe(200)
    expect(progressB.json()).toEqual({ completions: [], vocabStates: [] })
  })
})
