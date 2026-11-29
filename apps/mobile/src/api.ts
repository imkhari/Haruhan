import {
  normalizeLearningPreferences,
  type LearningPreferences,
  type LearningPreferencesInput,
  type LessonCompletion,
  type PreferencesRepository,
  type ProgressRepository,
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

export function resolveMobileApiBaseUrl(
  platformOs: string,
  configured = process.env.EXPO_PUBLIC_API_URL,
): string {
  const trimmed = configured?.trim()
  if (trimmed) return trimmed.replace(/\/+$/, '')
  return platformOs === 'android' ? 'http://10.0.2.2:3001' : 'http://127.0.0.1:3001'
}

export function createMobileApiClient(options: {
  baseUrl: string
  getToken?: () => string | null
  fetchImpl?: typeof fetch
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
  }
}

export type MobileApiClient = ReturnType<typeof createMobileApiClient>

export function createHttpProgressRepository(client: MobileApiClient): ProgressRepository {
  return {
    listCompleted: () => client.listCompleted(),
    markCompleted: (lessonId, completedAt) => client.markCompleted(lessonId, completedAt),
  }
}

export function createHttpPreferencesRepository(client: MobileApiClient): PreferencesRepository {
  return {
    getPreferences: () => client.getPreferences(),
    savePreferences: (input) => client.savePreferences(input),
  }
}
