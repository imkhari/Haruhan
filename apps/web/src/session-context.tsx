import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import {
  ApiRequestError,
  createWebApiClient,
  readStoredSessionToken,
  writeStoredSessionToken,
  type ApiUser,
  type WebApiClient,
} from './api'

export type SessionState =
  | { readonly status: 'loading' }
  | { readonly status: 'ready'; readonly user: ApiUser; readonly token: string }
  | { readonly status: 'signed_out' }
  | { readonly status: 'error'; readonly errorMessage: string }

interface SessionContextValue {
  readonly state: SessionState
  readonly apiClient: WebApiClient
  retryConnection(): Promise<void>
  startGuestSession(): Promise<void>
  registerAccount(email: string, password: string): Promise<void>
  loginAccount(email: string, password: string): Promise<void>
  logoutAccount(): Promise<void>
  handleUnauthorized(): void
}

const SessionContext = createContext<SessionContextValue | null>(null)

export function SessionProvider({ children }: { children: ReactNode }) {
  const tokenRef = useRef<string | null>(readStoredSessionToken())
  const [state, setState] = useState<SessionState>({ status: 'loading' })

  const apiClient = useMemo(
    () =>
      createWebApiClient({
        getToken: () => tokenRef.current,
      }),
    [],
  )

  const commitSession = useCallback((token: string, user: ApiUser) => {
    tokenRef.current = token
    writeStoredSessionToken(token)
    setState({ status: 'ready', token, user })
  }, [])

  const bootstrapSession = useCallback(async () => {
    setState({ status: 'loading' })
    const existingToken = tokenRef.current ?? readStoredSessionToken()
    tokenRef.current = existingToken

    try {
      if (existingToken) {
        try {
          const { user } = await apiClient.getMe()
          setState({ status: 'ready', token: existingToken, user })
          return
        } catch (error) {
          if (!(error instanceof ApiRequestError) || error.status !== 401) {
            throw error
          }
          tokenRef.current = null
          writeStoredSessionToken(null)
        }
      }

      const guest = await apiClient.createGuestSession()
      commitSession(guest.token, guest.user)
    } catch (error) {
      setState({
        status: 'error',
        errorMessage:
          error instanceof Error
            ? error.message
            : 'Không thể kết nối máy chủ Haru hoặc PostgreSQL.',
      })
    }
  }, [apiClient, commitSession])

  useEffect(() => {
    void bootstrapSession()
  }, [bootstrapSession])

  const startGuestSession = useCallback(async () => {
    setState({ status: 'loading' })
    try {
      const guest = await apiClient.createGuestSession()
      commitSession(guest.token, guest.user)
    } catch (error) {
      setState({
        status: 'error',
        errorMessage:
          error instanceof Error
            ? error.message
            : 'Không thể tạo phiên học thử trên máy chủ.',
      })
    }
  }, [apiClient, commitSession])

  const registerAccount = useCallback(
    async (email: string, password: string) => {
      const registered = await apiClient.register(email, password)
      commitSession(registered.token, registered.user)
    },
    [apiClient, commitSession],
  )

  const loginAccount = useCallback(
    async (email: string, password: string) => {
      const loggedIn = await apiClient.login(email, password)
      commitSession(loggedIn.token, loggedIn.user)
    },
    [apiClient, commitSession],
  )

  const logoutAccount = useCallback(async () => {
    try {
      if (tokenRef.current) {
        await apiClient.logout()
      }
    } catch (error) {
      if (!(error instanceof ApiRequestError) || error.status !== 401) {
        throw error
      }
    }
    tokenRef.current = null
    writeStoredSessionToken(null)
    setState({ status: 'signed_out' })
  }, [apiClient])

  const handleUnauthorized = useCallback(() => {
    tokenRef.current = null
    writeStoredSessionToken(null)
    setState({ status: 'signed_out' })
  }, [])

  const value = useMemo<SessionContextValue>(
    () => ({
      state,
      apiClient,
      retryConnection: bootstrapSession,
      startGuestSession,
      registerAccount,
      loginAccount,
      logoutAccount,
      handleUnauthorized,
    }),
    [
      state,
      apiClient,
      bootstrapSession,
      startGuestSession,
      registerAccount,
      loginAccount,
      logoutAccount,
      handleUnauthorized,
    ],
  )

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
}

export function useSession() {
  const ctx = useContext(SessionContext)
  if (!ctx) throw new Error('SessionProvider is missing')
  return ctx
}
