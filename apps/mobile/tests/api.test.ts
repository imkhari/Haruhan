import { describe, expect, it, vi } from 'vitest'
import {
  ApiRequestError,
  createHttpPreferencesRepository,
  createHttpProgressRepository,
  createHttpReviewRepository,
  createHttpVocabRepository,
  createMobileApiClient,
  resolveMobileApiBaseUrl,
} from '../src/api'

describe('Mobile HTTP adapter for PostgreSQL backend', () => {
  it('resolves Android emulator loopback vs iOS loopback cleanly when EXPO_PUBLIC_API_URL is unset', () => {
    expect(resolveMobileApiBaseUrl('android', undefined)).toBe('http://10.0.2.2:3001')
    expect(resolveMobileApiBaseUrl('ios', undefined)).toBe('http://127.0.0.1:3001')
    expect(resolveMobileApiBaseUrl('android', 'http://192.168.1.50:3001/')).toBe('http://192.168.1.50:3001')
  })

  it('persists lesson, vocab, review, and preference requests via HTTP API with bearer auth', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const headers = new Headers(init?.headers)
      expect(headers.get('Authorization')).toBe('Bearer mob_tok')

      const url = String(input)
      if (url.includes('/complete')) {
        return new Response(
          JSON.stringify({
            completion: { lessonId: 'hangeul-basic-vowels', completedAt: '2026-11-29T02:00:00.000Z' },
          }),
          { status: 200 },
        )
      }
      if (url.includes('/vocab/') && url.endsWith('/learn')) {
        return new Response(
          JSON.stringify({
            item: { vocabId: 'annyeonghaseyo', topicId: 'greetings', learnedAt: '2026-11-29T02:00:00.000Z' },
          }),
          { status: 200 },
        )
      }
      if (url.endsWith('/review/records')) {
        return new Response(JSON.stringify({ records: [] }), { status: 200 })
      }
      return new Response(
        JSON.stringify({
          preferences: { showRomanization: true, audioSpeed: 0.8, textScale: 'large' },
        }),
        { status: 200 },
      )
    }) as unknown as typeof fetch

    const client = createMobileApiClient({
      baseUrl: 'http://10.0.2.2:3001',
      getToken: () => 'mob_tok',
      fetchImpl: fetchMock,
    })

    const progressRepo = createHttpProgressRepository(client)
    const prefsRepo = createHttpPreferencesRepository(client)
    const vocabRepo = createHttpVocabRepository(client)
    const reviewRepo = createHttpReviewRepository(client)

    expect(await progressRepo.markCompleted('hangeul-basic-vowels')).toEqual({
      lessonId: 'hangeul-basic-vowels',
      completedAt: '2026-11-29T02:00:00.000Z',
    })
    expect(await vocabRepo.markLearned('annyeonghaseyo')).toEqual({
      vocabId: 'annyeonghaseyo',
      topicId: 'greetings',
      learnedAt: '2026-11-29T02:00:00.000Z',
    })
    expect(await reviewRepo.listRecords()).toEqual([])
    expect(await prefsRepo.getPreferences()).toEqual({
      theme: 'light', accentColor: 'cyan', interfaceFont: 'noto',
      showRomanization: true,
      audioSpeed: 0.8,
      textScale: 'large',
    })
  })

  it('throws ApiRequestError when backend rejects token or fails', async () => {
    const client = createMobileApiClient({
      baseUrl: 'http://127.0.0.1:3001',
      getToken: () => 'bad_token',
      fetchImpl: (async () =>
        new Response(JSON.stringify({ error: 'UNAUTHORIZED', message: 'Invalid session' }), {
          status: 401,
        })) as unknown as typeof fetch,
    })

    await expect(client.listCompleted()).rejects.toBeInstanceOf(ApiRequestError)
  })
})
