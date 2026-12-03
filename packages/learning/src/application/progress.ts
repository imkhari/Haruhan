import type { HangeulLesson } from '../domain/hangeul'
import { computeLearningPath, evaluateLessonQuiz } from '../domain/practice'
import type { LearningPath, LessonCompletion, QuestionFeedback } from '../domain/practice'
import type { LessonCatalog } from './lesson-catalog'

export interface ProgressRepository {
  listCompleted(): Promise<readonly LessonCompletion[]>
  markCompleted(lessonId: string, completedAt?: string): Promise<LessonCompletion>
}

export type SaveCompletionResult =
  | { readonly ok: true; readonly completion: LessonCompletion }
  | { readonly ok: false; readonly errorMessage: string }

export type SubmitQuizResult =
  | {
      readonly status: 'incomplete'
      readonly missingQuestionIds: readonly string[]
    }
  | {
      readonly status: 'graded'
      readonly passed: false
      readonly correctCount: number
      readonly totalCount: number
      readonly feedback: readonly QuestionFeedback[]
      readonly saveStatus: 'not_required'
    }
  | {
      readonly status: 'graded'
      readonly passed: true
      readonly correctCount: number
      readonly totalCount: number
      readonly feedback: readonly QuestionFeedback[]
      readonly saveStatus: 'saved'
      readonly completion: LessonCompletion
    }
  | {
      readonly status: 'graded'
      readonly passed: true
      readonly correctCount: number
      readonly totalCount: number
      readonly feedback: readonly QuestionFeedback[]
      readonly saveStatus: 'error'
      readonly errorMessage: string
    }

/** Resolves the ordered learning path and overall completion progress from persisted completions. */
export function createGetLearningPath(
  catalog: LessonCatalog,
  progressRepository: ProgressRepository,
) {
  return {
    execute: async (): Promise<LearningPath> => {
      const completions = await progressRepository.listCompleted()
      return computeLearningPath(catalog.list(), completions)
    },
  }
}

/** Grades a lesson quiz submission and persists completion only when all answers are correct. */
export function createSubmitLessonQuiz(
  progressRepository: ProgressRepository,
  now: () => string = () => new Date().toISOString(),
) {
  async function saveCompletion(lessonId: string): Promise<SaveCompletionResult> {
    try {
      const completion = await progressRepository.markCompleted(lessonId, now())
      return { ok: true, completion }
    } catch (error) {
      return {
        ok: false,
        errorMessage: error instanceof Error && error.message
          ? error.message
          : 'Không lưu được tiến độ học trên thiết bị này.',
      }
    }
  }

  return {
    execute: async (
      lesson: HangeulLesson,
      answers: Readonly<Record<string, string | undefined>>,
    ): Promise<SubmitQuizResult> => {
      const evaluation = evaluateLessonQuiz(lesson, answers)
      if (evaluation.status === 'incomplete') {
        return evaluation
      }
      if (!evaluation.passed) {
        return {
          ...evaluation,
          passed: false,
          saveStatus: 'not_required',
        }
      }

      const persisted = await saveCompletion(lesson.id)
      if (!persisted.ok) {
        return {
          ...evaluation,
          passed: true,
          saveStatus: 'error',
          errorMessage: persisted.errorMessage,
        }
      }

      return {
        ...evaluation,
        passed: true,
        saveStatus: 'saved',
        completion: persisted.completion,
      }
    },
    retrySave: async (lessonId: string): Promise<SaveCompletionResult> => {
      // A failed response can follow a committed write. Reconcile before resubmitting.
      try {
        const existing = (await progressRepository.listCompleted()).find((item) => item.lessonId === lessonId)
        if (existing) return { ok: true, completion: existing }
        return saveCompletion(lessonId)
      } catch (error) {
        return { ok: false, errorMessage: error instanceof Error ? error.message : 'Chưa kiểm tra được tiến độ. Hãy thử lại.' }
      }
    },
  }
}
