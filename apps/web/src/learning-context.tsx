import {
  createGetLearningPath,
  createSubmitLessonQuiz,
  type HangeulLesson,
  type LearningPath,
  type SaveCompletionResult,
  type SubmitQuizResult,
} from '@haru/learning'
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { ApiRequestError, createHttpProgressRepository } from './api'
import { lessonCatalog } from './catalog'
import { useSession } from './session-context'

export type LearningState =
  | { readonly status: 'loading' }
  | { readonly status: 'unauthenticated' }
  | { readonly status: 'error'; readonly errorMessage: string }
  | { readonly status: 'ready'; readonly path: LearningPath }

interface LearningContextValue {
  readonly state: LearningState
  refresh(): Promise<void>
  submitQuiz(lesson: HangeulLesson, answers: Readonly<Record<string, string>>): Promise<SubmitQuizResult>
  retrySaveQuiz(lessonId: string): Promise<SaveCompletionResult>
}

const LearningContext = createContext<LearningContextValue | null>(null)

export function LearningProvider({ children }: { children: ReactNode }) {
  const { state: sessionState, apiClient, retryConnection, handleUnauthorized } = useSession()
  const activeUserId = sessionState.status === 'ready' ? sessionState.user.id : null
  const activeToken = sessionState.status === 'ready' ? sessionState.token : null
  const activeUserRef = useRef<string | null>(activeUserId)
  activeUserRef.current = activeUserId

  const repository = useMemo(() => createHttpProgressRepository(apiClient), [apiClient])
  const getLearningPath = useMemo(() => createGetLearningPath(lessonCatalog, repository), [repository])
  const submitLessonQuiz = useMemo(() => createSubmitLessonQuiz(repository), [repository])

  const [state, setState] = useState<LearningState>({ status: 'loading' })

  const refresh = useCallback(async () => {
    if (sessionState.status === 'loading') {
      setState({ status: 'loading' })
      return
    }
    if (sessionState.status === 'error') {
      await retryConnection()
      return
    }
    if (sessionState.status === 'signed_out') {
      setState({ status: 'unauthenticated' })
      return
    }

    const requestUserId = sessionState.user.id
    setState({ status: 'loading' })
    try {
      const path = await getLearningPath.execute()
      if (activeUserRef.current !== requestUserId) return
      setState({ status: 'ready', path })
    } catch (error) {
      if (activeUserRef.current !== requestUserId) return
      if (error instanceof ApiRequestError && error.status === 401) {
        handleUnauthorized()
        return
      }
      setState({
        status: 'error',
        errorMessage:
          error instanceof Error
            ? error.message
            : 'Không tải được tiến độ học từ PostgreSQL.',
      })
    }
  }, [sessionState, retryConnection, getLearningPath, handleUnauthorized])

  useEffect(() => {
    if (sessionState.status === 'loading') {
      setState({ status: 'loading' })
      return
    }
    if (sessionState.status === 'error') {
      setState({ status: 'error', errorMessage: sessionState.errorMessage })
      return
    }
    if (sessionState.status === 'signed_out') {
      setState({ status: 'unauthenticated' })
      return
    }
    void refresh()
  }, [sessionState.status, activeUserId, activeToken, refresh, sessionState])

  const submitQuiz = useCallback(
    async (lesson: HangeulLesson, answers: Readonly<Record<string, string>>): Promise<SubmitQuizResult> => {
      const requestUserId = activeUserRef.current
      const outcome = await submitLessonQuiz.execute(lesson, answers)
      if (outcome.status === 'graded' && outcome.passed && outcome.saveStatus === 'saved') {
        try {
          const path = await getLearningPath.execute()
          if (activeUserRef.current === requestUserId) {
            setState({ status: 'ready', path })
          }
        } catch {
          // Keep graded saved result cleanly visible even if background path refresh fails
        }
      }
      return outcome
    },
    [submitLessonQuiz, getLearningPath],
  )

  const retrySaveQuiz = useCallback(
    async (lessonId: string): Promise<SaveCompletionResult> => {
      const requestUserId = activeUserRef.current
      try {
        const completion = await repository.markCompleted(lessonId)
        try {
          const path = await getLearningPath.execute()
          if (activeUserRef.current === requestUserId) {
            setState({ status: 'ready', path })
          }
        } catch {
          // Non-fatal if completion already saved
        }
        return { ok: true, completion }
      } catch (error) {
        if (error instanceof ApiRequestError && error.status === 401) {
          handleUnauthorized()
        }
        return {
          ok: false,
          errorMessage:
            error instanceof Error
              ? error.message
              : 'Chưa lưu được tiến độ vào PostgreSQL. Bạn có thể thử lại.',
        }
      }
    },
    [repository, getLearningPath, handleUnauthorized],
  )

  const value = useMemo<LearningContextValue>(
    () => ({ state, refresh, submitQuiz, retrySaveQuiz }),
    [state, refresh, submitQuiz, retrySaveQuiz],
  )

  return <LearningContext.Provider value={value}>{children}</LearningContext.Provider>
}

export function useLearning() {
  const ctx = useContext(LearningContext)
  if (!ctx) throw new Error('LearningProvider is missing')
  return ctx
}
