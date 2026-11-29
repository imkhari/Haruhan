import { describe, expect, it, vi } from 'vitest'
import {
  buildReviewQueue,
  buildUnitFlashcardDeck,
  buildUnitListeningQuiz,
  buildUnitVocabQuiz,
  computeTextbookVolumeSummary,
  createGetTextbookOverview,
  createGetTextbookUnitDetail,
  createQueueUnitForReview,
  createSaveUnitVocabState,
  evaluateTypedKoreanAnswer,
  type TextbookRepository,
  type TextbookUnit,
  type TextbookVolume,
} from '../src/index'

const volumes: readonly TextbookVolume[] = [
  {
    id: 'so-cap-1',
    number: 1,
    slug: 'so-cap-1',
    titleVi: 'Tiếng Hàn Sơ cấp 1',
    subtitleVi: 'Sơ cấp 1 — 15 bài nền tảng',
    levelLabel: 'Sơ cấp',
    glyph: '초',
    plannedUnitCount: 15,
    status: 'active',
  },
  {
    id: 'so-cap-2',
    number: 2,
    slug: 'so-cap-2',
    titleVi: 'Tiếng Hàn Sơ cấp 2',
    subtitleVi: 'Sơ cấp 2 — Đang biên soạn',
    levelLabel: 'Sơ cấp',
    glyph: '초',
    plannedUnitCount: 15,
    status: 'upcoming',
  },
]

const unit1: TextbookUnit = {
  id: 'so-cap-1-bai-1',
  volumeId: 'so-cap-1',
  order: 1,
  slug: 'bai-1',
  titleKo: '소개',
  titleVi: 'Giới thiệu quốc gia và nghề nghiệp',
  objectiveVi: 'Nói tên, quốc tịch và nghề nghiệp bằng cấu trúc -입니다.',
  status: 'published',
  review: { reviewer: 'Haru Reviewer', reviewedOn: '2026-11-29' },
  vocab: [
    {
      id: 'sc1-b1-hanguk',
      unitId: 'so-cap-1-bai-1',
      order: 1,
      korean: '한국',
      hanjaVi: 'HÀN QUỐC (韓國)',
      romanization: 'han-guk',
      meaningVi: 'Hàn Quốc',
      partOfSpeech: 'noun',
      exampleKo: '저는 한국 사람이에요.',
      exampleVi: 'Tôi là người Hàn Quốc.',
      audio: { src: 'ko-yuna-vocab-sc1-b1-hanguk.m4a', creditId: 'macos-yuna-tts' },
    },
    {
      id: 'sc1-b1-beteunam',
      unitId: 'so-cap-1-bai-1',
      order: 2,
      korean: '베트남',
      romanization: 'be-teu-nam',
      meaningVi: 'Việt Nam',
      partOfSpeech: 'noun',
      exampleKo: '저는 베트남에서 왔어요.',
      exampleVi: 'Tôi đến từ Việt Nam.',
      audio: { src: 'ko-yuna-vocab-sc1-b1-beteunam.m4a', creditId: 'macos-yuna-tts' },
    },
    {
      id: 'sc1-b1-haksaeng',
      unitId: 'so-cap-1-bai-1',
      order: 3,
      korean: '학생',
      hanjaVi: 'HỌC SINH (學生)',
      romanization: 'hak-saeng',
      meaningVi: 'Học sinh / Sinh viên',
      partOfSpeech: 'noun',
      exampleKo: '저는 대학생이에요.',
      exampleVi: 'Tôi là sinh viên đại học.',
    },
  ],
  grammar: [
    {
      id: 'sc1-b1-imnida',
      unitId: 'so-cap-1-bai-1',
      order: 1,
      pattern: 'N + 입니다 / 입니까?',
      titleVi: 'Đuôi câu trần thuật & nghi vấn trang trọng "Là..."',
      explanationVi: 'Gắn trực tiếp sau danh từ (không phân biệt patchim) để giới thiệu tên, quốc tịch hoặc nghề nghiệp.',
      examples: [
        {
          korean: '저는 베트남 사람입니다.',
          romanization: 'jeo-neun be-teu-nam sa-ram-im-ni-da.',
          vietnamese: 'Tôi là người Việt Nam.',
        },
      ],
    },
  ],
}

describe('Textbook domain and application use cases', () => {
  it('computes volume progress, NFC typing validation, flashcard shuffle, quiz, and listening deck', () => {
    const summary = computeTextbookVolumeSummary(
      volumes[0],
      [unit1],
      [{ unitId: 'so-cap-1-bai-1', completedAt: '2026-11-29T01:00:00.000Z' }],
      [
        { vocabId: 'sc1-b1-hanguk', unitId: 'so-cap-1-bai-1', status: 'known', updatedAt: '2026-11-29T01:00:00.000Z' },
        { vocabId: 'sc1-b1-beteunam', unitId: 'so-cap-1-bai-1', status: 'unknown', updatedAt: '2026-11-29T01:05:00.000Z' },
      ],
    )

    expect(summary.completedUnitCount).toBe(1)
    expect(summary.completionPercent).toBe(7)
    expect(summary.units[0]?.knownVocabCount).toBe(1)
    expect(summary.units[0]?.vocabCount).toBe(3)

    const nfdKorean = '한국'.normalize('NFD')
    expect(evaluateTypedKoreanAnswer('한국', `  ${nfdKorean}  `).isCorrect).toBe(true)
    expect(evaluateTypedKoreanAnswer('한국', '베트남').isCorrect).toBe(false)

    const shuffled = buildUnitFlashcardDeck(unit1, { shuffleSeed: 42 })
    expect(shuffled).toHaveLength(3)

    const quiz = buildUnitVocabQuiz(unit1)
    expect(quiz).toHaveLength(3)
    expect(quiz[0]?.options.some((opt) => opt.id === quiz[0]?.correctOptionId)).toBe(true)

    const listening = buildUnitListeningQuiz(unit1, (audio) => audio.creditId === 'macos-yuna-tts')
    expect(listening).toHaveLength(2)
  })

  it('orchestrates textbook overview, unit detail, known/unknown persistence, and review queue sync', async () => {
    const repository: TextbookRepository = {
      listCompletedUnits: vi.fn().mockResolvedValue([{ unitId: 'so-cap-1-bai-1', completedAt: '2026-11-29T02:00:00.000Z' }]),
      markUnitCompleted: vi.fn().mockResolvedValue({ unitId: 'so-cap-1-bai-1', completedAt: '2026-11-29T02:00:00.000Z' }),
      listVocabStates: vi.fn().mockResolvedValue([
        { vocabId: 'sc1-b1-hanguk', unitId: 'so-cap-1-bai-1', status: 'known', updatedAt: '2026-11-29T02:00:00.000Z' },
      ]),
      setVocabState: vi.fn().mockResolvedValue({
        vocabId: 'sc1-b1-beteunam',
        unitId: 'so-cap-1-bai-1',
        status: 'known',
        updatedAt: '2026-11-29T02:05:00.000Z',
      }),
      queueUnitForReview: vi.fn().mockResolvedValue({ queuedCount: 3 }),
    }

    const overview = await createGetTextbookOverview(volumes, [unit1], repository).execute()
    expect(overview).toHaveLength(2)
    expect(overview[0]?.completedUnitCount).toBe(1)

    const detail = await createGetTextbookUnitDetail([unit1], repository).execute('so-cap-1-bai-1')
    expect(detail?.completed).toBe(true)
    expect(detail?.vocabStatesById['sc1-b1-hanguk']).toBe('known')

    await createSaveUnitVocabState(repository).execute('sc1-b1-beteunam', 'known')
    expect(repository.setVocabState).toHaveBeenCalledWith('sc1-b1-beteunam', 'known')

    expect(await createQueueUnitForReview(repository).execute('so-cap-1-bai-1')).toEqual({ queuedCount: 3 })

    const reviewQueue = buildReviewQueue({
      lessons: [],
      completions: [],
      vocabItems: [],
      learnedVocab: [],
      textbookVocab: unit1.vocab,
      records: [
        {
          itemType: 'textbook_vocab',
          itemId: 'sc1-b1-hanguk',
          correctStreak: 0,
          lastReviewedAt: '2026-11-28T00:00:00.000Z',
          nextReviewAt: '2026-11-29T00:00:00.000Z',
        },
      ],
      nowIso: '2026-11-29T12:00:00.000Z',
    })
    expect(reviewQueue.dueCount).toBe(1)
    expect(reviewQueue.dueQuestions[0]?.itemType).toBe('textbook_vocab')
    expect(reviewQueue.dueQuestions[0]?.promptKo).toBe('한국')
  })
})
