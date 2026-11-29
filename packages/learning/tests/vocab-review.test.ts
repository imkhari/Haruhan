import { describe, expect, it, vi } from 'vitest'
import {
  buildReviewQueue,
  computeNextReviewSchedule,
  createGetReviewQueue,
  createGetVocabProgress,
  createMarkVocabLearned,
  createSubmitReviewAnswer,
  type HangeulLesson,
  type ProgressRepository,
  type ReviewRecord,
  type ReviewRepository,
  type VocabItem,
  type VocabProgressEntry,
  type VocabRepository,
  type VocabTopic,
} from '../src/index'

const topics: readonly VocabTopic[] = [
  { id: 'greetings', order: 1, titleVi: 'Chào hỏi', descriptionVi: 'Chào hỏi hằng ngày' },
  { id: 'numbers', order: 2, titleVi: 'Số đếm', descriptionVi: 'Số đếm cơ bản' },
]

const items: readonly VocabItem[] = [
  {
    id: 'annyeonghaseyo',
    topicId: 'greetings',
    order: 1,
    korean: '안녕하세요',
    romanization: 'annyeonghaseyo',
    meaningVi: 'Xin chào',
    partOfSpeech: 'phrase',
    exampleKo: '안녕하세요, 민수 씨.',
    exampleVi: 'Xin chào, anh Minsu.',
    status: 'draft',
  },
  {
    id: 'gamsahamnida',
    topicId: 'greetings',
    order: 2,
    korean: '감사합니다',
    romanization: 'gamsahamnida',
    meaningVi: 'Cảm ơn',
    partOfSpeech: 'phrase',
    exampleKo: '도와주셔서 감사합니다.',
    exampleVi: 'Cảm ơn vì đã giúp đỡ.',
    status: 'draft',
  },
  {
    id: 'hana',
    topicId: 'numbers',
    order: 1,
    korean: '하나',
    romanization: 'hana',
    meaningVi: 'Một',
    partOfSpeech: 'number',
    exampleKo: '사과 하나 주세요.',
    exampleVi: 'Cho tôi một quả táo.',
    status: 'draft',
  },
]

const sampleLesson: HangeulLesson = {
  id: 'hangeul-basic-vowels',
  slug: 'nguyen-am-co-ban',
  schemaVersion: 1,
  contentVersion: 1,
  order: 1,
  status: 'draft',
  titleVi: 'Nguyên âm cơ bản',
  objectiveVi: 'Nhận diện ㅏ và ㅓ.',
  characters: [
    { id: 'a', glyph: 'ㅏ', kind: 'vowel', descriptionVi: 'Nét ngắn sang phải.' },
    { id: 'eo', glyph: 'ㅓ', kind: 'vowel', descriptionVi: 'Nét ngắn sang trái.' },
  ],
  questions: [
    {
      id: 'q1',
      promptVi: 'Nét ngắn sang phải?',
      options: [{ id: 'opt-a', characterId: 'a' }, { id: 'opt-eo', characterId: 'eo' }],
      correctOptionId: 'opt-a',
      explanationVi: 'ㅏ hướng sang phải.',
    },
  ],
}

describe('Vocab and Review domain & use cases', () => {
  it('computes vocab topic progress while ignoring orphaned learned entries', async () => {
    const learned: VocabProgressEntry[] = [
      { vocabId: 'annyeonghaseyo', topicId: 'greetings', learnedAt: '2026-11-29T01:00:00.000Z' },
      { vocabId: 'removed-vocab', topicId: 'greetings', learnedAt: '2026-11-29T01:00:00.000Z' },
    ]
    const repo: VocabRepository = {
      listLearned: async () => learned,
      markLearned: async (vocabId) => {
        const entry = { vocabId, topicId: 'greetings', learnedAt: '2026-11-29T02:00:00.000Z' }
        learned.push(entry)
        return entry
      },
    }

    const summary = await createGetVocabProgress(topics, items, repo).execute()
    expect(summary.learnedCount).toBe(1)
    expect(summary.totalCount).toBe(3)
    expect(summary.topics.map((entry) => [entry.topic.id, entry.learnedCount, entry.totalCount])).toEqual([
      ['greetings', 1, 2],
      ['numbers', 0, 1],
    ])

    const saved = await createMarkVocabLearned(repo).execute('gamsahamnida')
    expect(saved.vocabId).toBe('gamsahamnida')
  })

  it('computes spaced review intervals deterministically on correct and wrong answers', () => {
    const now = '2026-11-29T00:00:00.000Z'
    expect(computeNextReviewSchedule(0, true, now)).toEqual({
      nextStreak: 1,
      nextReviewAt: '2026-11-30T00:00:00.000Z',
    })
    expect(computeNextReviewSchedule(1, true, now)).toEqual({
      nextStreak: 2,
      nextReviewAt: '2026-12-02T00:00:00.000Z',
    })
    expect(computeNextReviewSchedule(3, true, now)).toEqual({
      nextStreak: 4,
      nextReviewAt: '2026-12-13T00:00:00.000Z',
    })
    expect(computeNextReviewSchedule(3, false, now)).toEqual({
      nextStreak: 0,
      nextReviewAt: '2026-11-29T00:10:00.000Z',
    })
  })

  it('builds a due review queue from completed lessons and learned vocab and submits outcomes', async () => {
    const records: ReviewRecord[] = [
      {
        itemType: 'vocab',
        itemId: 'gamsahamnida',
        correctStreak: 1,
        lastReviewedAt: '2026-11-29T00:00:00.000Z',
        nextReviewAt: '2026-12-01T00:00:00.000Z',
      },
    ]

    const queue = buildReviewQueue({
      lessons: [sampleLesson],
      completions: [{ lessonId: 'hangeul-basic-vowels', completedAt: '2026-11-29T00:00:00.000Z' }],
      vocabItems: items,
      learnedVocab: [
        { vocabId: 'annyeonghaseyo', topicId: 'greetings', learnedAt: '2026-11-29T00:00:00.000Z' },
        { vocabId: 'gamsahamnida', topicId: 'greetings', learnedAt: '2026-11-29T00:00:00.000Z' },
      ],
      records,
      nowIso: '2026-11-29T08:00:00.000Z',
    })

    expect(queue.totalEligibleCount).toBe(3)
    expect(queue.dueCount).toBe(2)
    expect(queue.reviewedCount).toBe(1)
    expect(queue.dueQuestions.map((entry) => `${entry.itemType}:${entry.itemId}`)).toEqual([
      'vocab:annyeonghaseyo',
      'lesson:hangeul-basic-vowels',
    ])

    const progressRepo: ProgressRepository = {
      listCompleted: async () => [{ lessonId: 'hangeul-basic-vowels', completedAt: '2026-11-29T00:00:00.000Z' }],
      markCompleted: vi.fn(),
    }
    const vocabRepo: VocabRepository = {
      listLearned: async () => [{ vocabId: 'annyeonghaseyo', topicId: 'greetings', learnedAt: '2026-11-29T00:00:00.000Z' }],
      markLearned: vi.fn(),
    }
    const reviewRepo: ReviewRepository = {
      listRecords: async () => records,
      submitReview: vi.fn(async (input) => ({
        itemType: input.itemType,
        itemId: input.itemId,
        correctStreak: input.isCorrect ? 1 : 0,
        lastReviewedAt: '2026-11-29T08:00:00.000Z',
        nextReviewAt: '2026-11-30T08:00:00.000Z',
      })),
    }

    const fetched = await createGetReviewQueue({
      lessons: [sampleLesson],
      vocabItems: items,
      progressRepository: progressRepo,
      vocabRepository: vocabRepo,
      reviewRepository: reviewRepo,
      now: () => '2026-11-29T08:00:00.000Z',
    }).execute()
    expect(fetched.dueCount).toBe(2)

    const submitted = await createSubmitReviewAnswer(reviewRepo).execute({
      itemType: 'vocab',
      itemId: 'annyeonghaseyo',
      isCorrect: true,
    })
    expect(submitted.correctStreak).toBe(1)
  })
})
