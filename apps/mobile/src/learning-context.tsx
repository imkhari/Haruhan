import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import type {
  HangeulLesson,
  LearningPath,
  SaveCompletionResult,
  SubmitQuizResult,
} from '@haru/learning'
import { getLearningPath, submitLessonQuiz } from './catalog'

export type LearningPathState =
  | { readonly status: 'loading' }
  | { readonly status: 'error'; readonly errorMessage: string }
  | { readonly status: 'ready'; readonly path: LearningPath }

type LearningContextValue = {
  state: LearningPathState
  refresh: () => Promise<void>
  submitQuiz: (
    lesson: HangeulLesson,
    answers: Readonly<Record<string, string | undefined>>,
  ) => Promise<SubmitQuizResult>
  retrySaveQuiz: (lessonId: string) => Promise<SaveCompletionResult>
}

const LearningContext = createContext<LearningContextValue | null>(null)

export function LearningProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<LearningPathState>({ status: 'loading' })

  const loadPath = useCallback(async (showLoading: boolean) => {
    if (showLoading) {
      setState({ status: 'loading' })
    }
    try {
      const path = await getLearningPath.execute()
      setState({ status: 'ready', path })
    } catch (error) {
      setState({
        status: 'error',
        errorMessage: error instanceof Error && error.message
          ? error.message
          : 'Không tải được tiến độ đã lưu.',
      })
    }
  }, [])

  useEffect(() => {
    let active = true
    ;(async () => {
      try {
        const path = await getLearningPath.execute()
        if (active) setState({ status: 'ready', path })
      } catch (error) {
        if (active) {
          setState({
            status: 'error',
            errorMessage: error instanceof Error && error.message
              ? error.message
              : 'Không tải được tiến độ đã lưu.',
          })
        }
      }
    })()
    return () => {
      active = false
    }
  }, [])

  const refresh = useCallback(() => loadPath(true), [loadPath])

  const submitQuiz = useCallback(async (
    lesson: HangeulLesson,
    answers: Readonly<Record<string, string | undefined>>,
  ): Promise<SubmitQuizResult> => {
    const result = await submitLessonQuiz.execute(lesson, answers)
    if (result.status === 'graded' && result.passed && result.saveStatus === 'saved') {
      await loadPath(false)
    }
    return result
  }, [loadPath])

  const retrySaveQuiz = useCallback(async (lessonId: string): Promise<SaveCompletionResult> => {
    const result = await submitLessonQuiz.retrySave(lessonId)
    if (result.ok) {
      await loadPath(false)
    }
    return result
  }, [loadPath])

  return (
    <LearningContext.Provider value={{ state, refresh, submitQuiz, retrySaveQuiz }}>
      {children}
    </LearningContext.Provider>
  )
}

export function useLearning() {
  const context = useContext(LearningContext)
  if (!context) {
    throw new Error('useLearning must be used inside LearningProvider.')
  }
  return context
}
