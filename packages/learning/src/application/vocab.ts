import {
  computeVocabProgress,
  type VocabItem,
  type VocabProgressEntry,
  type VocabProgressSummary,
  type VocabTopic,
} from '../domain/vocab'

export interface VocabRepository {
  listLearned(): Promise<readonly VocabProgressEntry[]>
  markLearned(vocabId: string): Promise<VocabProgressEntry>
}

export function createGetVocabProgress(
  topics: readonly VocabTopic[],
  items: readonly VocabItem[],
  repository: VocabRepository,
) {
  return {
    execute: async (): Promise<VocabProgressSummary> => {
      const learned = await repository.listLearned()
      return computeVocabProgress(topics, items, learned)
    },
  }
}

export function createMarkVocabLearned(repository: VocabRepository) {
  return {
    execute: (vocabId: string): Promise<VocabProgressEntry> => repository.markLearned(vocabId),
  }
}
