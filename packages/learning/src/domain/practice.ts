import type { HangeulLesson } from './hangeul'

export type LessonCompletion = {
  readonly lessonId: string
  readonly completedAt: string
}

export type QuestionFeedback = {
  readonly questionId: string
  readonly promptVi: string
  readonly selectedOptionId: string
  readonly selectedGlyph: string
  readonly correctOptionId: string
  readonly correctGlyph: string
  readonly isCorrect: boolean
  readonly explanationVi: string
}

export type QuizEvaluation =
  | {
      readonly status: 'incomplete'
      readonly missingQuestionIds: readonly string[]
    }
  | {
      readonly status: 'graded'
      readonly passed: boolean
      readonly correctCount: number
      readonly totalCount: number
      readonly feedback: readonly QuestionFeedback[]
    }

export type LearningPathLesson = {
  readonly lesson: HangeulLesson
  readonly completed: boolean
  readonly completedAt?: string
  readonly isNext: boolean
}

export type LearningPath = {
  readonly items: readonly LearningPathLesson[]
  readonly totalCount: number
  readonly completedCount: number
  readonly nextLesson?: HangeulLesson
  readonly isCompletedAll: boolean
}

/** Grades all quiz questions of the currently open lesson and requires every question to have a valid choice. */
export function evaluateLessonQuiz(
  lesson: HangeulLesson,
  answers: Readonly<Record<string, string | undefined>>,
): QuizEvaluation {
  const glyphByCharacterId = new Map(lesson.characters.map((character) => [character.id, character.glyph]))
  const missingQuestionIds: string[] = []
  const selectedOptions = new Map<string, { id: string; characterId: string }>()

  for (const question of lesson.questions) {
    const selectedOptionId = answers[question.id]
    const selectedOption = question.options.find((option) => option.id === selectedOptionId)
    if (!selectedOption) {
      missingQuestionIds.push(question.id)
    } else {
      selectedOptions.set(question.id, selectedOption)
    }
  }

  if (missingQuestionIds.length > 0) {
    return { status: 'incomplete', missingQuestionIds }
  }

  const feedback: QuestionFeedback[] = lesson.questions.map((question) => {
    const selectedOption = selectedOptions.get(question.id)!
    const correctOption = question.options.find((option) => option.id === question.correctOptionId)
    const selectedGlyph = glyphByCharacterId.get(selectedOption.characterId) ?? ''
    const correctGlyph = correctOption ? (glyphByCharacterId.get(correctOption.characterId) ?? '') : ''

    return {
      questionId: question.id,
      promptVi: question.promptVi,
      selectedOptionId: selectedOption.id,
      selectedGlyph,
      correctOptionId: question.correctOptionId,
      correctGlyph,
      isCorrect: selectedOption.id === question.correctOptionId,
      explanationVi: question.explanationVi,
    }
  })

  const correctCount = feedback.filter((item) => item.isCorrect).length
  const totalCount = feedback.length

  return {
    status: 'graded',
    passed: totalCount > 0 && correctCount === totalCount,
    correctCount,
    totalCount,
    feedback,
  }
}

/** Computes progress over the active catalog only, ignoring completed IDs whose lessons are absent. */
export function computeLearningPath(
  lessons: readonly HangeulLesson[],
  completions: readonly LessonCompletion[],
): LearningPath {
  const ordered = [...lessons].sort((left, right) => left.order - right.order)
  const completedByLessonId = new Map<string, LessonCompletion>()

  for (const completion of completions) {
    const current = completedByLessonId.get(completion.lessonId)
    if (!current || isEarlierTimestamp(completion.completedAt, current.completedAt)) {
      completedByLessonId.set(completion.lessonId, completion)
    }
  }

  const nextLesson = ordered.find((lesson) => !completedByLessonId.has(lesson.id))
  const items: LearningPathLesson[] = ordered.map((lesson) => {
    const completion = completedByLessonId.get(lesson.id)
    return {
      lesson,
      completed: Boolean(completion),
      completedAt: completion?.completedAt,
      isNext: nextLesson?.id === lesson.id,
    }
  })

  const totalCount = ordered.length
  const completedCount = items.filter((item) => item.completed).length

  return {
    items,
    totalCount,
    completedCount,
    nextLesson,
    isCompletedAll: totalCount > 0 && completedCount === totalCount,
  }
}

function isEarlierTimestamp(candidate: string, existing: string): boolean {
  const candidateMs = Date.parse(candidate)
  const existingMs = Date.parse(existing)
  if (Number.isNaN(candidateMs) || Number.isNaN(existingMs)) {
    return false
  }
  return candidateMs < existingMs
}
