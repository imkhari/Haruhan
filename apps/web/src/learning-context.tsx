import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { createAccountProgressRepository, useAccount } from '@haru/account'
import { createGetLearningPath, createSubmitLessonQuiz } from '@haru/learning'
import type {
  HangeulLesson,
  LearningPath,
  SaveCompletionResult,
  SubmitQuizResult,
} from '@haru/learning'
import { lessonCatalog, progressRepository as guestProgress } from './catalog'

export type LearningPathState =
  | { readonly status: 'loading' }
  | { readonly status: 'error'; readonly errorMessage: string }
  | { readonly status: 'ready'; readonly path: LearningPath }

type LearningContextValue = {
  state: LearningPathState
  refresh: () => Promise<void>
  importGuestProgress: () => Promise<number>
  submitQuiz: (
    lesson: HangeulLesson,
    answers: Readonly<Record<string, string | undefined>>,
  ) => Promise<SubmitQuizResult>
  retrySaveQuiz: (lessonId: string) => Promise<SaveCompletionResult>
}

const LearningContext = createContext<LearningContextValue | null>(null)

export function LearningProvider({ children }: { children: ReactNode }) {
  const { account, client } = useAccount()
  const userId = account?.id
  const accountProgress = useMemo(
    () => client && userId ? createAccountProgressRepository(client, userId) : null,
    [client, userId],
  )
  const useCases = useMemo(() => {
    const storage = accountProgress ?? guestProgress
    return {
      getPath: createGetLearningPath(lessonCatalog, storage),
      submit: createSubmitLessonQuiz(storage),
    }
  }, [accountProgress])
  const [state, setState] = useState<LearningPathState>({ status: 'loading' })
  const loadSequence = useRef(0)

  const loadPath = useCallback(async (showLoading: boolean) => {
    const load = ++loadSequence.current
    if (showLoading) setState({ status: 'loading' })
    try {
      const path = await useCases.getPath.execute()
      if (load === loadSequence.current) setState({ status: 'ready', path })
    } catch (error) {
      if (load === loadSequence.current) {
        setState({
          status: 'error',
          errorMessage: error instanceof Error ? error.message : 'Không tải được tiến độ đã lưu.',
        })
      }
    }
  }, [useCases])

  useEffect(() => {
    void loadPath(false)
    return () => { loadSequence.current++ }
  }, [loadPath])

  const importGuestProgress = useCallback(async () => {
    if (!accountProgress) throw new Error('Đăng nhập để nhập tiến độ khách.')
    const completions = await guestProgress.listCompleted()
    await accountProgress.merge(completions)
    await loadPath(false)
    return completions.length
  }, [accountProgress, loadPath])


  useEffect(() => {
    if (!accountProgress) return
    const onVisible = () => {
      if (document.visibilityState === 'visible') void loadPath(false)
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [accountProgress, loadPath])

  const refresh = useCallback(() => loadPath(true), [loadPath])

  const submitQuiz = useCallback(async (
    lesson: HangeulLesson,
    answers: Readonly<Record<string, string | undefined>>,
  ): Promise<SubmitQuizResult> => {
    const result = await useCases.submit.execute(lesson, answers)
    if (result.status === 'graded' && result.passed && result.saveStatus === 'saved') {
      await loadPath(false)
    }
    return result
  }, [loadPath, useCases])

  const retrySaveQuiz = useCallback(async (lessonId: string): Promise<SaveCompletionResult> => {
    const result = await useCases.submit.retrySave(lessonId)
    if (result.ok) {
      await loadPath(false)
    }
    return result
  }, [loadPath, useCases])

  return (
    <LearningContext.Provider value={{ state, refresh, importGuestProgress, submitQuiz, retrySaveQuiz }}>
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
