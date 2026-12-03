import { describe, expect, it, vi } from 'vitest'
import {
  ApiRequestError,
  createHttpPreferencesRepository,
  createHttpProgressRepository,
  createHttpReviewRepository,
  createHttpVocabRepository,
  createWebApiClient,
  resolveWebApiBaseUrl,
} from '../src/api'

describe('Web HTTP adapter for PostgreSQL backend', () => {
  it('resolves base URL cleanly and attaches bearer tokens to progress, prefs, vocab, and review calls', async () => {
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

      const pathname = new URL(String(input)).pathname
      if (pathname === '/progress') {
        return new Response(
          JSON.stringify({
            completions: [{ lessonId: 'hangeul-basic-vowels', completedAt: '2026-11-29T01:00:00.000Z' }],
          }),
          { status: 200 },
        )
      }
      if (pathname === '/preferences') {
        return new Response(
          JSON.stringify({
            preferences: { showRomanization: false, audioSpeed: 1.25, textScale: 'large' },
          }),
          { status: 200 },
        )
      }
      if (pathname === '/vocab/progress') {
        return new Response(
          JSON.stringify({
            learned: [{ vocabId: 'annyeonghaseyo', topicId: 'greetings', learnedAt: '2026-11-29T01:00:00.000Z' }],
          }),
          { status: 200 },
        )
      }
      if (pathname === '/review/submit') {
        return new Response(
          JSON.stringify({
            record: {
              itemType: 'vocab',
              itemId: 'annyeonghaseyo',
              correctStreak: 1,
              lastReviewedAt: '2026-11-29T02:00:00.000Z',
              nextReviewAt: '2026-11-30T02:00:00.000Z',
            },
          }),
          { status: 200 },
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
    const vocabRepo = createHttpVocabRepository(client)
    const reviewRepo = createHttpReviewRepository(client)

    expect(await progressRepo.listCompleted()).toEqual([
      { lessonId: 'hangeul-basic-vowels', completedAt: '2026-11-29T01:00:00.000Z' },
    ])
    expect(
      await prefsRepo.savePreferences({
        showRomanization: false,
        audioSpeed: 1.25,
        textScale: 'large',
      }),
    ).toEqual({ showRomanization: false, audioSpeed: 1.25, textScale: 'large', theme: 'light', accentColor: 'cyan', interfaceFont: 'noto' })
    expect(await vocabRepo.listLearned()).toEqual([
      { vocabId: 'annyeonghaseyo', topicId: 'greetings', learnedAt: '2026-11-29T01:00:00.000Z' },
    ])
    expect(
      await reviewRepo.submitReview({
        itemType: 'vocab',
        itemId: 'annyeonghaseyo',
        isCorrect: true,
      }),
    ).toMatchObject({ itemId: 'annyeonghaseyo', correctStreak: 1 })

    expect(calls).toEqual([
      { url: 'http://127.0.0.1:3001/progress', authorization: 'Bearer tok_web_123', method: 'GET' },
      { url: 'http://127.0.0.1:3001/preferences', authorization: 'Bearer tok_web_123', method: 'PUT' },
      { url: 'http://127.0.0.1:3001/vocab/progress', authorization: 'Bearer tok_web_123', method: 'GET' },
      { url: 'http://127.0.0.1:3001/review/submit', authorization: 'Bearer tok_web_123', method: 'POST' },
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
