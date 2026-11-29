import type { HangeulLesson } from './hangeul'
import type { LessonCompletion } from './practice'
import type { TextbookVocabEntry } from './textbook'
import type { VocabItem, VocabProgressEntry } from './vocab'

export type ReviewItemType = 'lesson' | 'vocab' | 'textbook_vocab'

export interface ReviewRecord {
  readonly itemType: ReviewItemType
  readonly itemId: string
  readonly correctStreak: number
  readonly lastReviewedAt: string
  readonly nextReviewAt: string
}

export interface ReviewQuestionOption {
  readonly id: string
  readonly label: string
  readonly lang?: 'ko' | 'vi'
}

export interface ReviewQuestion {
  readonly itemType: ReviewItemType
  readonly itemId: string
  readonly badgeLabel: string
  readonly promptVi: string
  readonly promptKo?: string
  readonly romanization?: string
  readonly options: readonly ReviewQuestionOption[]
  readonly correctOptionId: string
  readonly explanationVi: string
  readonly correctStreak: number
  readonly dueAt?: string
}

export interface ReviewQueue {
  readonly dueQuestions: readonly ReviewQuestion[]
  readonly dueCount: number
  readonly totalEligibleCount: number
  readonly reviewedCount: number
}

const REVIEW_INTERVAL_DAYS = [1, 3, 7, 14] as const
const RETRY_DELAY_MS = 10 * 60 * 1000
const DAY_MS = 24 * 60 * 60 * 1000
const DEFAULT_MAX_REVIEW_ITEMS = 10

export function computeNextReviewSchedule(
  previousStreak: number,
  isCorrect: boolean,
  reviewedAtIso: string,
): { readonly nextStreak: number; readonly nextReviewAt: string } {
  const baseMs = Date.parse(reviewedAtIso)
  const safeBaseMs = Number.isNaN(baseMs) ? Date.now() : baseMs

  if (!isCorrect) {
    return {
      nextStreak: 0,
      nextReviewAt: new Date(safeBaseMs + RETRY_DELAY_MS).toISOString(),
    }
  }

  const nextStreak = Math.max(0, previousStreak) + 1
  const intervalDays =
    REVIEW_INTERVAL_DAYS[Math.min(nextStreak - 1, REVIEW_INTERVAL_DAYS.length - 1)]
  return {
    nextStreak,
    nextReviewAt: new Date(safeBaseMs + intervalDays * DAY_MS).toISOString(),
  }
}

export function isReviewDue(record: ReviewRecord | undefined, nowIso: string): boolean {
  if (!record) return true
  const dueMs = Date.parse(record.nextReviewAt)
  const nowMs = Date.parse(nowIso)
  if (Number.isNaN(dueMs) || Number.isNaN(nowMs)) return true
  return dueMs <= nowMs
}

function deterministicScore(key: string): number {
  let hash = 0
  for (let i = 0; i < key.length; i++) {
    hash = (hash * 31 + key.charCodeAt(i)) >>> 0
  }
  return hash
}

interface MeaningReviewCandidate {
  readonly id: string
  readonly korean: string
  readonly romanization?: string
  readonly meaningVi: string
  readonly exampleKo: string
  readonly exampleVi: string
}

function buildVocabQuestion(
  itemType: 'vocab' | 'textbook_vocab',
  badgeLabel: string,
  target: MeaningReviewCandidate,
  allVocab: readonly MeaningReviewCandidate[],
  record: ReviewRecord | undefined,
): ReviewQuestion | undefined {
  const distractors = allVocab
    .filter((candidate) => candidate.id !== target.id && candidate.meaningVi !== target.meaningVi)
    .sort((a, b) => deterministicScore(`${target.id}:${a.id}`) - deterministicScore(`${target.id}:${b.id}`))
    .slice(0, 2)

  if (distractors.length === 0) return undefined

  const rawOptions: ReviewQuestionOption[] = [
    { id: target.id, label: target.meaningVi, lang: 'vi' as const },
    ...distractors.map((entry) => ({ id: entry.id, label: entry.meaningVi, lang: 'vi' as const })),
  ].sort((a, b) => deterministicScore(`${target.id}:opt:${a.id}`) - deterministicScore(`${target.id}:opt:${b.id}`))

  return {
    itemType,
    itemId: target.id,
    badgeLabel,
    promptVi: 'Nghĩa tiếng Việt đúng của từ sau là gì?',
    promptKo: target.korean,
    romanization: target.romanization,
    options: rawOptions,
    correctOptionId: target.id,
    explanationVi: `${target.korean} nghĩa là "${target.meaningVi}". Ví dụ: ${target.exampleKo} — ${target.exampleVi}.`,
    correctStreak: record?.correctStreak ?? 0,
    dueAt: record?.nextReviewAt,
  }
}

function buildLessonQuestion(
  lesson: HangeulLesson,
  record: ReviewRecord | undefined,
): ReviewQuestion | undefined {
  const question = lesson.questions.find((entry) => entry.kind !== 'listening') ?? lesson.questions[0]
  if (!question) return undefined

  const glyphByCharacterId = new Map(lesson.characters.map((character) => [character.id, character.glyph]))
  const options: ReviewQuestionOption[] = question.options.map((option) => ({
    id: option.id,
    label: glyphByCharacterId.get(option.characterId) ?? option.id,
    lang: 'ko',
  }))

  return {
    itemType: 'lesson',
    itemId: lesson.id,
    badgeLabel: lesson.titleVi,
    promptVi: question.promptVi,
    options,
    correctOptionId: question.correctOptionId,
    explanationVi: question.explanationVi,
    correctStreak: record?.correctStreak ?? 0,
    dueAt: record?.nextReviewAt,
  }
}

/** Builds a prioritized queue of due review items from learned vocab, textbook vocab, and completed Hangeul lessons. */
export function buildReviewQueue(input: {
  readonly lessons: readonly HangeulLesson[]
  readonly completions: readonly LessonCompletion[]
  readonly vocabItems: readonly VocabItem[]
  readonly learnedVocab: readonly VocabProgressEntry[]
  readonly textbookVocab?: readonly TextbookVocabEntry[]
  readonly records: readonly ReviewRecord[]
  readonly nowIso: string
  readonly maxItems?: number
}): ReviewQueue {
  const maxItems = input.maxItems ?? DEFAULT_MAX_REVIEW_ITEMS
  const recordMap = new Map<string, ReviewRecord>(
    input.records.map((record) => [`${record.itemType}:${record.itemId}`, record]),
  )

  const completedLessonIds = new Set(input.completions.map((item) => item.lessonId))
  const learnedVocabIds = new Set(input.learnedVocab.map((item) => item.vocabId))

  const candidates: Array<{ question: ReviewQuestion; due: boolean; sortRank: number }> = []

  for (const item of input.vocabItems) {
    if (!learnedVocabIds.has(item.id)) continue
    const record = recordMap.get(`vocab:${item.id}`)
    const question = buildVocabQuestion('vocab', 'Từ vựng', item, input.vocabItems, record)
    if (!question) continue
    candidates.push({
      question,
      due: isReviewDue(record, input.nowIso),
      sortRank: record ? Date.parse(record.nextReviewAt) || 0 : 0,
    })
  }

  const textbookPool = input.textbookVocab ?? []
  for (const item of textbookPool) {
    const record = recordMap.get(`textbook_vocab:${item.id}`)
    if (!record) continue
    const question = buildVocabQuestion('textbook_vocab', 'Giáo trình', item, textbookPool, record)
    if (!question) continue
    candidates.push({
      question,
      due: isReviewDue(record, input.nowIso),
      sortRank: Date.parse(record.nextReviewAt) || 0,
    })
  }

  for (const lesson of input.lessons) {
    if (!completedLessonIds.has(lesson.id)) continue
    const record = recordMap.get(`lesson:${lesson.id}`)
    const question = buildLessonQuestion(lesson, record)
    if (!question) continue
    candidates.push({
      question,
      due: isReviewDue(record, input.nowIso),
      sortRank: record ? Date.parse(record.nextReviewAt) || 0 : 0,
    })
  }

  const dueCandidates = candidates
    .filter((entry) => entry.due)
    .sort((left, right) => left.sortRank - right.sortRank)

  const reviewedCount = candidates.filter((entry) =>
    recordMap.has(`${entry.question.itemType}:${entry.question.itemId}`),
  ).length

  return {
    dueQuestions: dueCandidates.slice(0, maxItems).map((entry) => entry.question),
    dueCount: dueCandidates.length,
    totalEligibleCount: candidates.length,
    reviewedCount,
  }
}
