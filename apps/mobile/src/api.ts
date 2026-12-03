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
  onSlowRequestChange?: (delta: number) => void
}): HaruApiClient {
  return createHaruApiClient(options)
}

export type MobileApiClient = HaruApiClient
