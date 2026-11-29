export { createLessonCatalog } from './application/lesson-catalog'
export type { LessonCatalog } from './application/lesson-catalog'
export { createGetLearningPreferences, createUpdateLearningPreferences } from './application/preferences'
export type { PreferencesRepository } from './application/preferences'
export { createGetLearningPath, createSubmitLessonQuiz } from './application/progress'
export type { ProgressRepository, SaveCompletionResult, SubmitQuizResult } from './application/progress'
export { computeLearningPath, evaluateLessonQuiz } from './domain/practice'
export type {
  LearningPath,
  LearningPathLesson,
  LessonCompletion,
  QuestionFeedback,
  QuizEvaluation,
} from './domain/practice'
export {
  AUDIO_SPEED_OPTIONS,
  DEFAULT_LEARNING_PREFERENCES,
  TEXT_SCALE_OPTIONS,
  isValidAudioSpeed,
  isValidTextScale,
  normalizeLearningPreferences,
} from './domain/preferences'
export type {
  AudioSpeed,
  LearningPreferences,
  LearningPreferencesInput,
  TextScale,
} from './domain/preferences'
export { findFollowingLesson, getAlphabetGroups, groupHangeulItems, withPlayableQuiz } from './domain/hangeul'
export type {
  AudioCredit,
  HangeulCharacter,
  HangeulGroup,
  HangeulLesson,
  HangeulQuestion,
  HangeulQuestionOption,
} from './domain/hangeul'
