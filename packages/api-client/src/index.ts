import { dictionaryResponse } from './dictionary-schema'
import { checkpointSchema, checkpointResponse, checkpointsResponse, viewedResponse } from './study-schema'
import type { StudyDraft, StudyModule, StudyCheckpoint, StudyRepository } from '@haru/learning'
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
  readonly timeoutMs?: number
  readonly slowAfterMs?: number
  readonly onSlowRequestChange?: (delta: number) => void
}) {
  const baseUrl = options.baseUrl.replace(/\/+$/, '')
  const getToken = options.getToken ?? (() => null)
  const fetchFn = options.fetchImpl ?? ((...args: Parameters<typeof fetch>) => fetch(...args))

  async function performRequest<T>(path: string, init?: RequestInit): Promise<T> {
    const headers = new Headers(init?.headers)
    if (init?.body !== undefined && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json')
    }
    const token = getToken()
    if (token && !headers.has('Authorization')) {
      headers.set('Authorization', `Bearer ${token}`)
    }

    const controller = new AbortController()
    let slow = false
    let timedOut = false
    const slowTimer = setTimeout(() => {
      slow = true
      options.onSlowRequestChange?.(1)
    }, options.slowAfterMs ?? 8_000)
    let timeoutTimer: ReturnType<typeof setTimeout> | undefined
    const timeout = new Promise<never>((_resolve, reject) => {
      timeoutTimer = setTimeout(() => {
        timedOut = true
        controller.abort()
        reject(new ApiRequestError('Máy chủ phản hồi quá lâu. Yêu cầu có thể đã được xử lý; hãy kiểm tra lại trước khi gửi lại.', 0, 'TIMEOUT'))
      }, options.timeoutMs ?? 75_000)
    })
    async function execute(): Promise<T> {
      const response = await fetchFn(`${baseUrl}${path}`, { ...init, headers, signal: controller.signal })
      const payload = (await response.json().catch(() => null)) as { message?: string; error?: string } | null
      if (!response.ok) {
        throw new ApiRequestError(payload?.message || 'Máy chủ không xử lý được yêu cầu.', response.status, payload?.error || 'API_ERROR')
      }
      if (!payload) throw new ApiRequestError('Phản hồi máy chủ không đầy đủ. Hãy kiểm tra lại trạng thái trước khi gửi lại.', 0, 'INVALID_RESPONSE')
      return payload as T
    }
    try {
      return await Promise.race([execute(), timeout])
    } catch (error) {
      if (error instanceof ApiRequestError) throw error
      if (timedOut) throw new ApiRequestError('Máy chủ phản hồi quá lâu. Hãy kiểm tra lại trạng thái trước khi gửi lại.', 0, 'TIMEOUT')
      throw new ApiRequestError('Không thể kết nối máy chủ Haru. Hãy kiểm tra mạng rồi thử lại.', 0, 'NETWORK_ERROR')
    } finally {
      clearTimeout(timeoutTimer)
      clearTimeout(slowTimer)
      if (slow) options.onSlowRequestChange?.(-1)
    }
  }

  // Coalesce simultaneous reads (e.g. StrictMode effects); never replay/coalesce writes.
  const pendingReads = new Map<string, Promise<unknown>>()
  function request<T>(path: string, init?: RequestInit): Promise<T> {
    if (init?.method && init.method !== 'GET') return performRequest<T>(path, init)
    const key = `${getToken() ?? ''}:${path}`
    const pending = pendingReads.get(key)
    if (pending) return pending as Promise<T>
    const task = performRequest<T>(path, init).finally(() => {
      if (pendingReads.get(key) === task) pendingReads.delete(key)
    })
    pendingReads.set(key, task)
    return task
  }

  return {
    async searchDictionary(query:string,page=1) { return dictionaryResponse.parse(await request(`/dictionary?q=${encodeURIComponent(query)}&page=${page}`)) },
    async getStudyCheckpoint(module: StudyModule, lessonId: string): Promise<StudyCheckpoint | null> { return checkpointResponse.parse(await request(`/study/checkpoints/${module}/${encodeURIComponent(lessonId)}`)).checkpoint },
    async getStudyResume(): Promise<StudyCheckpoint|null> { return checkpointResponse.parse(await request('/study/resume')).checkpoint },
    async listStudyCheckpoints(): Promise<readonly StudyCheckpoint[]> { return checkpointsResponse.parse(await request('/study/checkpoints')).checkpoints },
    async saveStudyCheckpoint(draft: StudyDraft, revision:number, mutationId:string): Promise<StudyCheckpoint> { return checkpointSchema.parse(checkpointResponse.parse(await request('/study/checkpoints',{method:'PUT',body:JSON.stringify({draft,revision,mutationId})})).checkpoint) },
    async getViewedGrammar(unitId:string): Promise<readonly string[]> { return viewedResponse.parse(await request(`/study/grammar/${encodeURIComponent(unitId)}`)).viewed },
    async markGrammarViewed(unitId:string,pointId:string): Promise<readonly string[]> { return viewedResponse.parse(await request(`/study/grammar/${encodeURIComponent(unitId)}/${encodeURIComponent(pointId)}`,{method:'PUT',body:'{}'})).viewed },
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
    changePassword(currentPassword: string, newPassword: string): Promise<{ ok: boolean }> {
      return request('/auth/change-password', { method: 'POST', body: JSON.stringify({ currentPassword, newPassword }) })
    },
    logoutOtherSessions(): Promise<{ ok: boolean }> {
      return request('/auth/logout-others', { method: 'POST', body: '{}' })
    },
    deleteAccount(password: string, confirmation: string): Promise<{ ok: boolean }> {
      return request('/auth/delete-account', { method: 'POST', body: JSON.stringify({ password, confirmation }) })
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

export function createHttpStudyRepository(client: HaruApiClient): StudyRepository { return { get:client.getStudyCheckpoint, latest:client.getStudyResume, list:client.listStudyCheckpoints, save:client.saveStudyCheckpoint, viewed:client.getViewedGrammar, markViewed:client.markGrammarViewed } }
