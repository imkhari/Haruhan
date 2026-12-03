import { readDevicePreferences, saveDevicePreferences } from './device-preferences'
import { useWebAppearance } from './appearance'
import {
  createGetLearningPreferences,
  createUpdateLearningPreferences,
  DEFAULT_LEARNING_PREFERENCES,
  normalizeLearningPreferences,
  type LearningPreferences,
  type LearningPreferencesInput,
} from '@haru/learning'
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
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
  readonly appearance: LearningPreferences
  previewAppearance(input: Partial<LearningPreferencesInput> | null): void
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

  const [preview, setPreview] = useState<LearningPreferences | null>(null)
  const [state, setState] = useState<PreferencesState>({
    status: 'loading',
    preferences: DEFAULT_LEARNING_PREFERENCES,
  })
  useWebAppearance(preview ?? state.preferences)
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle')
  const [saveError, setSaveError] = useState<string | null>(null)

  const readVersion = useRef(0)
  const refresh = useCallback(async () => {
    const version = ++readVersion.current
    const setCurrent: typeof setState = next => { if (version === readVersion.current) setState(next) }
    if (sessionState.status === 'loading') {
      setCurrent({ status: 'loading', preferences: await readDevicePreferences() })
      return
    }
    if (sessionState.status === 'signed_out' || sessionState.status === 'error' || (sessionState.status === 'ready' && sessionState.user.isGuest)) {
      setCurrent({ status: 'ready', preferences: await readDevicePreferences() })
      return
    }

    setCurrent((prev) => ({ status: 'loading', preferences: prev.preferences }))
    try {
      const loaded = await getPreferencesUseCase.execute()
      setCurrent({ status: 'ready', preferences: loaded })
    } catch (error) {
      if (error instanceof ApiRequestError && error.status === 401) {
        handleUnauthorized()
        return
      }
      setCurrent((prev) => ({
        status: 'error',
        preferences: prev.preferences,
        errorMessage:
          error instanceof Error
            ? error.message
            : 'Không tải được cài đặt học tập từ PostgreSQL.',
      }))
    }
  }, [sessionState, getPreferencesUseCase, handleUnauthorized])

  useEffect(() => {
    setSaveStatus('idle')
    setSaveError(null)
    void refresh()
  }, [activeUserId, activeToken, refresh])

  const updatePreferences = useCallback(
    async (input: LearningPreferencesInput): Promise<boolean> => {
      readVersion.current++
      if (sessionState.status !== 'ready' || sessionState.user.isGuest) {
        const preferences = normalizeLearningPreferences(input)
        try {
          await saveDevicePreferences(preferences)
          // Keep an existing guest's server copy for a later account upgrade.
          // Device persistence is sufficient for visitors; never retry this optional write.
          if (sessionState.status === 'ready' && sessionState.user.isGuest) {
            void updatePreferencesUseCase.execute(input).catch(() => {})
          }
          setState({ status: 'ready', preferences })
          setPreview(null)
          setSaveStatus('saved')
          setSaveError(null)
          return true
        } catch {
          setSaveStatus('error')
          setSaveError('Đã xem trước thay đổi, nhưng thiết bị không cho phép lưu cài đặt. Hãy kiểm tra quyền lưu trữ rồi thử lại.')
          return false
        }
      }
      setSaveStatus('saving')
      setSaveError(null)
      try {
        const updated = await updatePreferencesUseCase.execute(input)
        setState({ status: 'ready', preferences: updated })
        setPreview(null)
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
    [sessionState, updatePreferencesUseCase, handleUnauthorized],
  )

  const preferencesRef = useRef(state.preferences)
  preferencesRef.current = state.preferences
  const previewAppearance = useCallback((input: Partial<LearningPreferencesInput> | null) => {
    setPreview(input ? normalizeLearningPreferences({ ...preferencesRef.current, ...input }) : null)
  }, [])
  const value = useMemo<PreferencesContextValue>(
    () => ({ state, saveStatus, saveError, refresh, updatePreferences, appearance: preview ?? state.preferences, previewAppearance }),
    [state, saveStatus, saveError, refresh, updatePreferences, preview, previewAppearance],
  )

  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>
}

export function usePreferences() {
  const ctx = useContext(PreferencesContext)
  if (!ctx) throw new Error('PreferencesProvider is missing')
  return ctx
}
