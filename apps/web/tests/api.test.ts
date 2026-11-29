import { describe, expect, it, vi } from 'vitest'
import {
  ApiRequestError,
  createHttpPreferencesRepository,
  createHttpProgressRepository,
  createWebApiClient,
  resolveWebApiBaseUrl,
} from '../src/api'

describe('Web HTTP adapter for PostgreSQL backend', () => {
  it('resolves base URL cleanly and attaches bearer tokens to progress and preference calls', async () => {
    expect(resolveWebApiBaseUrl(undefined)).toBe('/api')
    expect(resolveWebApiBaseUrl('http://127.0.0.1:3001/')).toBe('http://127.0.0.1:3001')

    const calls: Array<{ url: string; authorization: string | null; method: string }> = []
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const headers = new Headers(init?.headers)
      calls.push({
        url: String(input),
        authorization: headers.get('Authorization'),
        method: init?.method ?? 'GET',
      })

      if (String(input).endsWith('/progress')) {
        return new Response(
          JSON.stringify({
            completions: [{ lessonId: 'hangeul-basic-vowels', completedAt: '2026-11-29T01:00:00.000Z' }],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        )
      }
      if (String(input).endsWith('/preferences')) {
        return new Response(
          JSON.stringify({
            preferences: { showRomanization: false, audioSpeed: 1.25, textScale: 'large' },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        )
      }
      return new Response(JSON.stringify({ error: 'NOT_FOUND' }), { status: 404 })
    }) as unknown as typeof fetch

    const client = createWebApiClient({
      baseUrl: 'http://127.0.0.1:3001',
      getToken: () => 'tok_web_123',
      fetchImpl: fetchMock,
    })

    const progressRepo = createHttpProgressRepository(client)
    const prefsRepo = createHttpPreferencesRepository(client)

    const completions = await progressRepo.listCompleted()
    expect(completions).toEqual([
      { lessonId: 'hangeul-basic-vowels', completedAt: '2026-11-29T01:00:00.000Z' },
    ])

    const prefs = await prefsRepo.savePreferences({
      showRomanization: false,
      audioSpeed: 1.25,
      textScale: 'large',
    })
    expect(prefs).toEqual({ showRomanization: false, audioSpeed: 1.25, textScale: 'large' })

    expect(calls).toEqual([
      { url: 'http://127.0.0.1:3001/progress', authorization: 'Bearer tok_web_123', method: 'GET' },
      { url: 'http://127.0.0.1:3001/preferences', authorization: 'Bearer tok_web_123', method: 'PUT' },
    ])
  })

  it('surfaces PostgreSQL/API outage errors explicitly instead of falling back locally', async () => {
    const fetchDown = vi.fn(async () => {
      throw new TypeError('Failed to fetch')
    }) as unknown as typeof fetch

    const downClient = createWebApiClient({
      baseUrl: '/api',
      getToken: () => 'tok_web_123',
      fetchImpl: fetchDown,
    })
    await expect(downClient.listCompleted()).rejects.toBeInstanceOf(ApiRequestError)

    const db503Client = createWebApiClient({
      baseUrl: '/api',
      getToken: () => 'tok_web_123',
      fetchImpl: (async () =>
        new Response(JSON.stringify({ message: 'PostgreSQL disconnected' }), {
          status: 503,
        })) as unknown as typeof fetch,
    })
    await expect(db503Client.getPreferences()).rejects.toMatchObject({
      status: 503,
      message: 'PostgreSQL disconnected',
    })
  })
})
