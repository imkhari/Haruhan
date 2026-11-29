import {
  createGetLearningPreferences,
  createUpdateLearningPreferences,
  DEFAULT_LEARNING_PREFERENCES,
  type LearningPreferences,
  type LearningPreferencesInput,
} from '@haru/learning'
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { ApiRequestError, createHttpPreferencesRepository } from './api'
import { useSession } from './session-context'

export type PreferencesState =
  | { readonly status: 'loading'; readonly preferences: LearningPreferences }
  | { readonly status: 'ready'; readonly preferences: LearningPreferences }
  | { readonly status: 'error'; readonly preferences: LearningPreferences; readonly errorMessage: string }

interface PreferencesContextValue {
  readonly state: PreferencesState
  readonly saveStatus: 'idle' | 'saving' | 'saved' | 'error'
  readonly saveError: string | null
  refresh(): Promise<void>
  updatePreferences(input: LearningPreferencesInput): Promise<boolean>
}

const PreferencesContext = createContext<PreferencesContextValue | null>(null)

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const { state: sessionState, apiClient, handleUnauthorized } = useSession()
  const activeUserId = sessionState.status === 'ready' ? sessionState.user.id : null
  const activeToken = sessionState.status === 'ready' ? sessionState.token : null

  const repository = useMemo(() => createHttpPreferencesRepository(apiClient), [apiClient])
  const getPreferencesUseCase = useMemo(() => createGetLearningPreferences(repository), [repository])
  const updatePreferencesUseCase = useMemo(() => createUpdateLearningPreferences(repository), [repository])

  const [state, setState] = useState<PreferencesState>({
    status: 'loading',
    preferences: DEFAULT_LEARNING_PREFERENCES,
  })
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle')
  const [saveError, setSaveError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    if (sessionState.status === 'loading') {
      setState({ status: 'loading', preferences: DEFAULT_LEARNING_PREFERENCES })
      return
    }
    if (sessionState.status === 'signed_out' || sessionState.status === 'error') {
      setState({ status: 'ready', preferences: DEFAULT_LEARNING_PREFERENCES })
      return
    }

    setState((prev) => ({ status: 'loading', preferences: prev.preferences }))
    try {
      const loaded = await getPreferencesUseCase.execute()
      setState({ status: 'ready', preferences: loaded })
    } catch (error) {
      if (error instanceof ApiRequestError && error.status === 401) {
        handleUnauthorized()
        return
      }
      setState((prev) => ({
        status: 'error',
        preferences: prev.preferences,
        errorMessage:
          error instanceof Error
            ? error.message
            : 'Không tải được cài đặt học tập từ PostgreSQL.',
      }))
    }
  }, [sessionState.status, getPreferencesUseCase, handleUnauthorized])

  useEffect(() => {
    setSaveStatus('idle')
    setSaveError(null)
    void refresh()
  }, [activeUserId, activeToken, refresh])

  const updatePreferences = useCallback(
    async (input: LearningPreferencesInput): Promise<boolean> => {
      if (sessionState.status !== 'ready') {
        setSaveStatus('error')
        setSaveError('Cần phiên học hợp lệ để lưu cài đặt.')
        return false
      }
      setSaveStatus('saving')
      setSaveError(null)
      try {
        const updated = await updatePreferencesUseCase.execute(input)
        setState({ status: 'ready', preferences: updated })
        setSaveStatus('saved')
        return true
      } catch (error) {
        if (error instanceof ApiRequestError && error.status === 401) {
          handleUnauthorized()
        }
        setSaveStatus('error')
        setSaveError(
          error instanceof Error
            ? error.message
            : 'Không thể lưu cài đặt học tập lên PostgreSQL.',
        )
        return false
      }
    },
    [sessionState.status, updatePreferencesUseCase, handleUnauthorized],
  )

  const value = useMemo<PreferencesContextValue>(
    () => ({ state, saveStatus, saveError, refresh, updatePreferences }),
    [state, saveStatus, saveError, refresh, updatePreferences],
  )

  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>
}

export function usePreferences() {
  const ctx = useContext(PreferencesContext)
  if (!ctx) throw new Error('PreferencesProvider is missing')
  return ctx
}
