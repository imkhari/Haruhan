import {
  ApiRequestError,
  createHaruApiClient,
  createHttpPreferencesRepository,
  createHttpProgressRepository,
  createHttpReviewRepository,
  createHttpTextbookRepository,
  createHttpVocabRepository,
  type ApiUser,
  type AuthResponse,
  type HaruApiClient,
} from '@haru/api-client'

export {
  ApiRequestError,
  createHttpPreferencesRepository,
  createHttpProgressRepository,
  createHttpReviewRepository,
  createHttpTextbookRepository,
  createHttpVocabRepository,
  type ApiUser,
  type AuthResponse,
  type HaruApiClient,
}

export function resolveWebApiBaseUrl(configured = import.meta.env.VITE_API_URL): string {
  const trimmed = configured?.trim()
  return trimmed ? trimmed.replace(/\/+$/, '') : '/api'
}

export function createWebApiClient(options?: {
  baseUrl?: string
  getToken?: () => string | null
  fetchImpl?: typeof fetch
  onSlowRequestChange?: (delta: number) => void
}): HaruApiClient {
  return createHaruApiClient({
    baseUrl: options?.baseUrl ?? resolveWebApiBaseUrl(),
    getToken: options?.getToken,
    fetchImpl: options?.fetchImpl,
    onSlowRequestChange: options?.onSlowRequestChange,
  })
}

export type WebApiClient = HaruApiClient

const SESSION_STORAGE_KEY = 'haru.sessionToken'

export function readStoredSessionToken(): string | null {
  try {
    const stored = window.localStorage.getItem(SESSION_STORAGE_KEY)
    return stored === 'signed_out' ? null : stored
  } catch {
    return null
  }
}

export function writeStoredSessionToken(token: string | null): void {
  try {
    if (token) {
      window.localStorage.setItem(SESSION_STORAGE_KEY, token)
    } else {
      window.localStorage.setItem(SESSION_STORAGE_KEY, 'signed_out')
    }
  } catch {
    // Ignore storage restriction errors
  }
}

export function isStoredSignedOut(): boolean {
  try { return window.localStorage.getItem(SESSION_STORAGE_KEY) === 'signed_out' } catch { return false }
}
