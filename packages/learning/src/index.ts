export { createLessonCatalog } from './application/lesson-catalog'
export type { LessonCatalog } from './application/lesson-catalog'
export { createGetLearningPreferences, createUpdateLearningPreferences } from './application/preferences'
export type { PreferencesRepository } from './application/preferences'
export { createGetLearningPath, createSubmitLessonQuiz } from './application/progress'
export type { ProgressRepository, SaveCompletionResult, SubmitQuizResult } from './application/progress'
export { createGetReviewQueue, createSubmitReviewAnswer } from './application/review'
export type { ReviewRepository } from './application/review'
export {
  createCompleteTextbookUnit,
  createGetTextbookOverview,
  createGetTextbookUnitDetail,
  createQueueUnitForReview,
  createSaveUnitVocabState,
} from './application/textbook'
export type { TextbookRepository, TextbookUnitDetailResult } from './application/textbook'
export { createGetVocabProgress, createMarkVocabLearned } from './application/vocab'
export type { VocabRepository } from './application/vocab'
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
export { buildReviewQueue, computeNextReviewSchedule, isReviewDue } from './domain/review'
export type {
  ReviewItemType,
  ReviewQuestion,
  ReviewQuestionOption,
  ReviewQueue,
  ReviewRecord,
} from './domain/review'
export {
  buildUnitFlashcardDeck,
  buildUnitListeningQuiz,
  buildUnitVocabQuiz,
  computeTextbookVolumeSummary,
  evaluateTypedKoreanAnswer,
  normalizeKoreanAnswer,
} from './domain/textbook'
export type {
  FlashcardDirection,
  TextbookGrammarExample,
  TextbookGrammarPoint,
  TextbookLevelLabel,
  TextbookUnit,
  TextbookUnitQuestion,
  TextbookUnitSummary,
  TextbookVocabEntry,
  TextbookVocabStateEntry,
  TextbookVocabStatus,
  TextbookVolume,
  TextbookVolumeSummary,
  UnitProgressEntry,
} from './domain/textbook'
export { computeVocabProgress } from './domain/vocab'
export type {
  VocabItem,
  VocabItemWithProgress,
  VocabPartOfSpeech,
  VocabProgressEntry,
  VocabProgressSummary,
  VocabTopic,
  VocabTopicProgress,
} from './domain/vocab'
export {
  LEGACY_HANGEUL_GROUP,
  findFollowingLesson,
  getAlphabetGroups,
  groupHangeulItems,
  withPlayableQuiz,
} from './domain/hangeul'
export type {
  AudioCredit,
  HangeulCharacter,
  HangeulGroup,
  HangeulLesson,
  HangeulQuestion,
  HangeulQuestionOption,
} from './domain/hangeul'
export { normalizeGrammarSearch, searchGrammar } from './domain/grammar-search'
export * from './domain/study'
export * from './application/study'

export { THEME_OPTIONS, ACCENT_OPTIONS, FONT_OPTIONS, ACCENT_LABELS, FONT_LABELS, THEME_LABELS } from './domain/preferences'
export type { ThemeMode, AccentColor, InterfaceFont } from './domain/preferences'
export { appearanceTokens } from './domain/appearance'
export { normalizeDictionaryQuery, type DictionaryEntry, type DictionarySense, type DictionaryResults } from './domain/dictionary'
