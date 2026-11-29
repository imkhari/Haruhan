import {
  normalizeLearningPreferences,
  type LearningPreferences,
  type LearningPreferencesInput,
  type LessonCompletion,
  type PreferencesRepository,
  type ProgressRepository,
  type ReviewItemType,
  type ReviewRecord,
  type ReviewRepository,
  type TextbookRepository,
  type TextbookVocabStateEntry,
  type TextbookVocabStatus,
  type UnitProgressEntry,
  type VocabProgressEntry,
  type VocabRepository,
} from '@haru/learning'

export interface ApiUser {
  readonly id: string
  readonly email: string | null
  readonly isGuest: boolean
}

export interface AuthResponse {
  readonly token: string
  readonly user: ApiUser
}

export class ApiRequestError extends Error {
  readonly status: number
  readonly code: string

  constructor(message: string, status: number, code = 'API_ERROR') {
    super(message)
    this.name = 'ApiRequestError'
    this.status = status
    this.code = code
  }
}

export function createHaruApiClient(options: {
  readonly baseUrl: string
  readonly getToken?: () => string | null
  readonly fetchImpl?: typeof fetch
}) {
  const baseUrl = options.baseUrl.replace(/\/+$/, '')
  const getToken = options.getToken ?? (() => null)
  const fetchFn = options.fetchImpl ?? ((...args: Parameters<typeof fetch>) => fetch(...args))

  async function request<T>(path: string, init?: RequestInit): Promise<T> {
    const headers = new Headers(init?.headers)
    if (init?.body !== undefined && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json')
    }
    const token = getToken()
    if (token && !headers.has('Authorization')) {
      headers.set('Authorization', `Bearer ${token}`)
    }

    let response: Response
    try {
      response = await fetchFn(`${baseUrl}${path}`, {
        ...init,
        headers,
      })
    } catch {
      throw new ApiRequestError(
        'Không thể kết nối đến máy chủ Haru hoặc PostgreSQL.',
        0,
        'NETWORK_ERROR',
      )
    }

    const payload = (await response.json().catch(() => null)) as
      | { message?: string; error?: string }
      | null

    if (!response.ok) {
      throw new ApiRequestError(
        payload?.message || 'Máy chủ không xử lý được yêu cầu.',
        response.status,
        payload?.error || 'API_ERROR',
      )
    }

    return payload as T
  }

  return {
    createGuestSession(): Promise<AuthResponse> {
      return request<AuthResponse>('/auth/guest', { method: 'POST', body: '{}' })
    },
    register(email: string, password: string): Promise<AuthResponse> {
      return request<AuthResponse>('/auth/register', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      })
    },
    login(email: string, password: string): Promise<AuthResponse> {
      return request<AuthResponse>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      })
    },
    logout(): Promise<{ ok: boolean }> {
      return request<{ ok: boolean }>('/auth/logout', { method: 'POST', body: '{}' })
    },
    getMe(): Promise<{ user: ApiUser }> {
      return request<{ user: ApiUser }>('/auth/me')
    },
    async listCompleted(): Promise<readonly LessonCompletion[]> {
      const data = await request<{ completions: LessonCompletion[] }>('/progress')
      return data.completions
    },
    async markCompleted(lessonId: string, completedAt?: string): Promise<LessonCompletion> {
      const data = await request<{ completion: LessonCompletion }>(
        `/progress/lessons/${encodeURIComponent(lessonId)}/complete`,
        {
          method: 'POST',
          body: JSON.stringify(completedAt ? { completedAt } : {}),
        },
      )
      return data.completion
    },
    async getPreferences(): Promise<LearningPreferences> {
      const data = await request<{ preferences: LearningPreferences }>('/preferences')
      return normalizeLearningPreferences(data.preferences)
    },
    async savePreferences(input: LearningPreferencesInput): Promise<LearningPreferences> {
      const data = await request<{ preferences: LearningPreferences }>('/preferences', {
        method: 'PUT',
        body: JSON.stringify(input),
      })
      return normalizeLearningPreferences(data.preferences)
    },
    async listLearnedVocab(): Promise<readonly VocabProgressEntry[]> {
      const data = await request<{ learned: VocabProgressEntry[] }>('/vocab/progress')
      return data.learned
    },
    async markVocabLearned(vocabId: string): Promise<VocabProgressEntry> {
      const data = await request<{ item: VocabProgressEntry }>(
        `/vocab/${encodeURIComponent(vocabId)}/learn`,
        { method: 'POST', body: '{}' },
      )
      return data.item
    },
    async listReviewRecords(): Promise<readonly ReviewRecord[]> {
      const data = await request<{ records: ReviewRecord[] }>('/review/records')
      return data.records
    },
    async submitReview(input: {
      readonly itemType: ReviewItemType
      readonly itemId: string
      readonly isCorrect: boolean
    }): Promise<ReviewRecord> {
      const data = await request<{ record: ReviewRecord }>('/review/submit', {
        method: 'POST',
        body: JSON.stringify(input),
      })
      return data.record
    },
    async getTextbookProgress(): Promise<{
      readonly completions: readonly UnitProgressEntry[]
      readonly vocabStates: readonly TextbookVocabStateEntry[]
    }> {
      return request<{
        completions: UnitProgressEntry[]
        vocabStates: TextbookVocabStateEntry[]
      }>('/textbook/progress')
    },
    async completeTextbookUnit(unitId: string): Promise<UnitProgressEntry> {
      const data = await request<{ completion: UnitProgressEntry }>(
        `/textbook/units/${encodeURIComponent(unitId)}/complete`,
        { method: 'POST', body: '{}' },
      )
      return data.completion
    },
    async setTextbookVocabState(
      vocabId: string,
      status: TextbookVocabStatus,
    ): Promise<TextbookVocabStateEntry> {
      const data = await request<{ entry: TextbookVocabStateEntry }>(
        `/textbook/vocab/${encodeURIComponent(vocabId)}/state`,
        {
          method: 'PUT',
          body: JSON.stringify({ status }),
        },
      )
      return data.entry
    },
    async queueTextbookUnitForReview(unitId: string): Promise<{ readonly queuedCount: number }> {
      return request<{ queuedCount: number }>(
        `/textbook/units/${encodeURIComponent(unitId)}/queue-review`,
        { method: 'POST', body: '{}' },
      )
    },
  }
}

export type HaruApiClient = ReturnType<typeof createHaruApiClient>

export function createHttpProgressRepository(client: HaruApiClient): ProgressRepository {
  return {
    listCompleted: () => client.listCompleted(),
    markCompleted: (lessonId, completedAt) => client.markCompleted(lessonId, completedAt),
  }
}

export function createHttpPreferencesRepository(client: HaruApiClient): PreferencesRepository {
  return {
    getPreferences: () => client.getPreferences(),
    savePreferences: (input) => client.savePreferences(input),
  }
}

export function createHttpVocabRepository(client: HaruApiClient): VocabRepository {
  return {
    listLearned: () => client.listLearnedVocab(),
    markLearned: (vocabId) => client.markVocabLearned(vocabId),
  }
}

export function createHttpReviewRepository(client: HaruApiClient): ReviewRepository {
  return {
    listRecords: () => client.listReviewRecords(),
    submitReview: (input) => client.submitReview(input),
  }
}

export function createHttpTextbookRepository(client: HaruApiClient): TextbookRepository {
  return {
    listCompletedUnits: async () => (await client.getTextbookProgress()).completions,
    markUnitCompleted: (unitId) => client.completeTextbookUnit(unitId),
    listVocabStates: async () => (await client.getTextbookProgress()).vocabStates,
    setVocabState: (vocabId, status) => client.setTextbookVocabState(vocabId, status),
    queueUnitForReview: (unitId) => client.queueTextbookUnitForReview(unitId),
  }
}
