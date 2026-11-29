export type VocabPartOfSpeech = 'noun' | 'verb' | 'adjective' | 'adverb' | 'phrase' | 'number'

export interface VocabTopic {
  readonly id: string
  readonly order: number
  readonly titleVi: string
  readonly descriptionVi: string
}

export interface VocabItem {
  readonly id: string
  readonly topicId: string
  readonly order: number
  readonly korean: string
  readonly romanization?: string
  readonly meaningVi: string
  readonly partOfSpeech: VocabPartOfSpeech
  readonly exampleKo: string
  readonly exampleVi: string
  readonly status: 'draft' | 'published'
  readonly audio?: {
    readonly src: string
    readonly creditId: string
  }
}

export interface VocabProgressEntry {
  readonly vocabId: string
  readonly topicId: string
  readonly learnedAt: string
}

export interface VocabItemWithProgress {
  readonly item: VocabItem
  readonly learned: boolean
  readonly learnedAt?: string
}

export interface VocabTopicProgress {
  readonly topic: VocabTopic
  readonly items: readonly VocabItemWithProgress[]
  readonly learnedCount: number
  readonly totalCount: number
}

export interface VocabProgressSummary {
  readonly topics: readonly VocabTopicProgress[]
  readonly learnedCount: number
  readonly totalCount: number
}

/** Aggregates learned vocabulary counts per topic over active catalog items only. */
export function computeVocabProgress(
  topics: readonly VocabTopic[],
  items: readonly VocabItem[],
  learnedEntries: readonly VocabProgressEntry[],
): VocabProgressSummary {
  const learnedByVocabId = new Map<string, VocabProgressEntry>()
  for (const entry of learnedEntries) {
    if (!learnedByVocabId.has(entry.vocabId)) {
      learnedByVocabId.set(entry.vocabId, entry)
    }
  }

  const orderedTopics = [...topics].sort((left, right) => left.order - right.order)
  const topicSummaries: VocabTopicProgress[] = orderedTopics
    .map((topic) => {
      const topicItems = items
        .filter((item) => item.topicId === topic.id)
        .sort((left, right) => left.order - right.order)
        .map((item) => {
          const entry = learnedByVocabId.get(item.id)
          return {
            item,
            learned: Boolean(entry),
            learnedAt: entry?.learnedAt,
          }
        })

      return {
        topic,
        items: topicItems,
        learnedCount: topicItems.filter((entry) => entry.learned).length,
        totalCount: topicItems.length,
      }
    })
    .filter((summary) => summary.totalCount > 0)

  const learnedCount = topicSummaries.reduce((sum, topic) => sum + topic.learnedCount, 0)
  const totalCount = topicSummaries.reduce((sum, topic) => sum + topic.totalCount, 0)

  return {
    topics: topicSummaries,
    learnedCount,
    totalCount,
  }
}
