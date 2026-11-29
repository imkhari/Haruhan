import assert from 'node:assert/strict'

const api = process.env.HARU_TEST_SUPABASE_URL ?? 'http://127.0.0.1:54321'
const mail = process.env.HARU_TEST_MAILPIT_URL ?? 'http://127.0.0.1:54324'
const key = process.env.HARU_TEST_SUPABASE_PUBLISHABLE_KEY
assert(key, 'Provide the local Supabase publishable key.')
assert(['127.0.0.1', 'localhost'].includes(new URL(api).hostname), 'Use a disposable local Supabase stack.')
assert(['127.0.0.1', 'localhost'].includes(new URL(mail).hostname), 'Use local Mailpit.')

async function request(path, { session, body, method = body ? 'POST' : 'GET' } = {}) {
  return fetch(new URL(path, api), {
    method,
    headers: { apikey: key, 'Content-Type': 'application/json', ...(session && { Authorization: `Bearer ${session.access_token}` }) },
    body: body && JSON.stringify(body),
  })
}

async function signIn(email) {
  const send = await request('/auth/v1/otp', { body: { email, create_user: true } })
  assert(send.ok, `OTP request failed with HTTP ${send.status}.`)
  for (let attempt = 0; attempt < 24; attempt++) {
    const response = await fetch(new URL(`/api/v1/search?query=${encodeURIComponent(`to:${email}`)}`, mail))
    if (response.ok) {
      const { messages } = await response.json()
      if (messages[0]) {
        const message = await fetch(new URL(`/api/v1/message/${messages[0].ID}`, mail)).then((res) => res.json())
        const token = (message.Text + message.HTML).match(/\b\d{6}\b/)?.[0]
        assert(token, 'OTP must appear in the email template.')
        const signIn = await request('/auth/v1/verify', { body: { email, token, type: 'email' } })
        assert(signIn.ok, `OTP verification failed with HTTP ${signIn.status}.`)
        return signIn.json()
      }
    }
    await new Promise((resolve) => setTimeout(resolve, 250))
  }
  throw new Error('Mailpit did not receive the local test OTP.')
}

const lesson = 'integration-lesson'
const earliest = '2021-01-01T00:00:00.000Z'
const later = '2022-01-01T00:00:00.000Z'
const completion = (completed_at, lesson_id = lesson) => ({ lesson_id, completed_at })
const merge = (session, p_completions, p_user_id = session.user.id) => request('/rest/v1/rpc/merge_lesson_progress', {
  session, body: { p_user_id, p_completions },
})
const suffix = Date.now()
const first = await signIn(`haru-first-${suffix}@example.com`)
const second = await signIn(`haru-second-${suffix}@example.com`)
assert.notEqual(first.user.id, second.user.id)

assert.equal((await request('/rest/v1/lesson_progress')).ok, false)
assert.equal((await request('/rest/v1/rpc/merge_lesson_progress', {
  body: { p_user_id: first.user.id, p_completions: [completion(earliest)] },
})).ok, false)
assert.equal((await merge(first, [completion(later)])).ok, true)
for (let repeat = 0; repeat < 2; repeat++) {
  const imported = await merge(first, [completion(later), completion(earliest)])
  assert(imported.ok, `Merge failed with HTTP ${imported.status}.`)
  assert.equal(new Date((await imported.json())[0].completed_at).toISOString(), earliest)
}

const atomic = await merge(first, [completion(earliest, 'must-not-exist'), completion('infinity')])
assert.equal(atomic.ok, false)
const rows = await request('/rest/v1/lesson_progress?select=lesson_id,completed_at', { session: first })
assert(rows.ok)
assert.deepEqual((await rows.json()).map(({ lesson_id }) => lesson_id), [lesson])

const isolated = await request('/rest/v1/lesson_progress?select=lesson_id', { session: second })
assert(isolated.ok)
assert.deepEqual(await isolated.json(), [])
assert.equal((await merge(second, [completion(later)], first.user.id)).ok, false)
assert.equal((await request('/rest/v1/lesson_progress', {
  session: second, body: { user_id: first.user.id, ...completion(later, 'spoofed') },
})).ok, false)
assert.equal((await merge(second, [completion(later)])).ok, true)
const firstAgain = await request('/rest/v1/lesson_progress?select=completed_at', { session: first })
assert.equal(new Date((await firstAgain.json())[0].completed_at).toISOString(), earliest)
console.log('OTP for two accounts, guest denial, RLS, atomic import, earliest timestamp and repeat: passed.')
