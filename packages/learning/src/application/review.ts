import type { HangeulLesson } from '../domain/hangeul'
import {
  buildReviewQueue,
  type ReviewItemType,
  type ReviewQueue,
  type ReviewRecord,
} from '../domain/review'
import type { TextbookVocabEntry } from '../domain/textbook'
import type { VocabItem } from '../domain/vocab'
import type { ProgressRepository } from './progress'
import type { VocabRepository } from './vocab'

export interface ReviewRepository {
  listRecords(): Promise<readonly ReviewRecord[]>
  submitReview(input: {
    readonly itemType: ReviewItemType
    readonly itemId: string
    readonly isCorrect: boolean
  }): Promise<ReviewRecord>
}

export function createGetReviewQueue(deps: {
  readonly lessons: readonly HangeulLesson[]
  readonly vocabItems: readonly VocabItem[]
  readonly textbookVocab?: readonly TextbookVocabEntry[]
  readonly progressRepository: ProgressRepository
  readonly vocabRepository: VocabRepository
  readonly reviewRepository: ReviewRepository
  readonly now?: () => string
}) {
  const getNow = deps.now ?? (() => new Date().toISOString())
  return {
    execute: async (): Promise<ReviewQueue> => {
      const [completions, learnedVocab, records] = await Promise.all([
        deps.progressRepository.listCompleted(),
        deps.vocabRepository.listLearned(),
        deps.reviewRepository.listRecords(),
      ])
      return buildReviewQueue({
        lessons: deps.lessons,
        completions,
        vocabItems: deps.vocabItems,
        learnedVocab,
        textbookVocab: deps.textbookVocab,
        records,
        nowIso: getNow(),
      })
    },
  }
}

export function createSubmitReviewAnswer(repository: ReviewRepository) {
  return {
    execute: (input: {
      readonly itemType: ReviewItemType
      readonly itemId: string
      readonly isCorrect: boolean
    }): Promise<ReviewRecord> => repository.submitReview(input),
  }
}
