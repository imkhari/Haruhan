import { afterEach, describe, expect, it, vi } from 'vitest'
import { createHaruApiClient } from '../src/index'

afterEach(() => vi.useRealTimers())
function deferred<T>() { let resolve!: (value: T) => void; const promise = new Promise<T>((r) => { resolve = r }); return { promise, resolve } }
describe('bounded HTTP requests', () => {
  it('tracks concurrent slow requests independently and cleans timers', async () => {
    vi.useFakeTimers()
    const a = deferred<Response>(), b = deferred<Response>()
    const fetchImpl = vi.fn<typeof fetch>().mockReturnValueOnce(a.promise).mockReturnValueOnce(b.promise)
    let pending = 0
    const client = createHaruApiClient({ baseUrl: '/api', fetchImpl, slowAfterMs: 10, timeoutMs: 100, onSlowRequestChange: (n) => { pending += n } })
    const first = client.getMe(), second = client.getPreferences()
    await vi.advanceTimersByTimeAsync(11)
    expect(pending).toBe(2)
    a.resolve(Response.json({ user: { id: 'a' } })); await first
    expect(pending).toBe(1)
    b.resolve(Response.json({ preferences: { showRomanization: true, audioSpeed: 1, textScale: 'default' } })); await second
    expect(pending).toBe(0)
    expect(vi.getTimerCount()).toBe(0)
  })
  it('coalesces concurrent reads for the same token but not writes or different users', async () => {
    const response = deferred<Response>()
    const fetchImpl = vi.fn<typeof fetch>().mockReturnValue(response.promise)
    let token = 'a'
    const client = createHaruApiClient({ baseUrl: '/api', fetchImpl, getToken: () => token })
    const first = client.getMe(), same = client.getMe()
    token = 'b'
    const different = client.getMe()
    const write1 = client.logout(), write2 = client.logout()
    expect(fetchImpl).toHaveBeenCalledTimes(4)
    // Each distinct request needs its own Response body.
    response.resolve({ ok: true, json: async () => ({ user: { id: 'test' }, ok: true }) } as Response)
    await Promise.all([first, same, different, write1, write2])
  })
  it('aborts timed out writes without retrying and handles a hung body', async () => {
    vi.useFakeTimers()
    let signal: AbortSignal | null | undefined
    const fetchImpl = vi.fn<typeof fetch>().mockImplementation(async (_url, init) => {
      signal = init?.signal
      return { ok: true, json: () => new Promise(() => {}) } as Response
    })
    const client = createHaruApiClient({ baseUrl: '/api', fetchImpl, timeoutMs: 20 })
    const check = expect(client.changePassword('current-123', 'next-password')).rejects.toMatchObject({ code: 'TIMEOUT' })
    await vi.advanceTimersByTimeAsync(21); await check
    expect(signal?.aborted).toBe(true)
    expect(fetchImpl).toHaveBeenCalledTimes(1)
    expect(vi.getTimerCount()).toBe(0)
  })
  it.each([[401, 'UNAUTHORIZED'], [429, 'RATE_LIMITED'], [503, 'DATABASE_UNAVAILABLE']])('preserves status %s without retries', async (status, code) => {
    const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(Response.json({ error: code, message: code }, { status }))
    const client = createHaruApiClient({ baseUrl: '/api', fetchImpl })
    await expect(client.getMe()).rejects.toMatchObject({ status, code })
    expect(fetchImpl).toHaveBeenCalledTimes(1)
  })
  it('distinguishes a network failure and cleans timers', async () => {
    vi.useFakeTimers()
    const client = createHaruApiClient({ baseUrl: '/api', fetchImpl: vi.fn<typeof fetch>().mockRejectedValue(new TypeError('offline')) })
    await expect(client.register('a@b.test', 'password-123')).rejects.toMatchObject({ code: 'NETWORK_ERROR' })
    expect(vi.getTimerCount()).toBe(0)
  })
})

it('rejects malformed checkpoint responses at the HTTP boundary', async () => {
  const client=createHaruApiClient({baseUrl:'/api',fetchImpl:vi.fn<typeof fetch>().mockResolvedValue(Response.json({checkpoint:{module:'textbook',url:'https://outside.example'}}))})
  await expect(client.getStudyResume()).rejects.toThrow()
})
