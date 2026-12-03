import type { VocabPartOfSpeech } from './vocab'

export type TextbookLevelLabel = 'Sơ cấp' | 'Trung cấp' | 'Cao cấp'
export type TextbookVocabStatus = 'known' | 'unknown'
export type FlashcardDirection = 'ko-to-vi' | 'vi-to-ko'

export interface TextbookVolume {
  readonly id: string
  readonly number: number
  readonly slug: string
  readonly titleVi: string
  readonly subtitleVi: string
  readonly levelLabel: TextbookLevelLabel
  readonly glyph: string
  readonly plannedUnitCount: number
  readonly status: 'active' | 'upcoming'
}

export interface TextbookVocabEntry {
  readonly id: string
  readonly unitId: string
  readonly order: number
  readonly korean: string
  readonly hanjaVi?: string
  readonly romanization?: string
  readonly meaningVi: string
  readonly partOfSpeech: VocabPartOfSpeech
  readonly exampleKo: string
  readonly exampleVi: string
  readonly audio?: {
    readonly src: string
    readonly creditId: string
  }
}

export interface TextbookGrammarExample {
  readonly korean: string
  readonly romanization?: string
  readonly vietnamese: string
}

export interface TextbookGrammarPoint {
  readonly id: string
  readonly unitId: string
  readonly order: number
  readonly pattern: string
  readonly titleVi: string
  readonly explanationVi: string
  readonly examples: readonly TextbookGrammarExample[]
}

export interface TextbookUnit {
  readonly id: string
  readonly volumeId: string
  readonly order: number
  readonly slug: string
  readonly titleKo: string
  readonly titleVi: string
  readonly objectiveVi: string
  readonly status: 'draft' | 'published'
  readonly review?: {
    readonly reviewer: string
    readonly reviewedOn: string
  }
  readonly vocab: readonly TextbookVocabEntry[]
  readonly grammar: readonly TextbookGrammarPoint[]
}

export interface UnitProgressEntry {
  readonly unitId: string
  readonly completedAt: string
}

export interface TextbookVocabStateEntry {
  readonly vocabId: string
  readonly unitId: string
  readonly status: TextbookVocabStatus
  readonly updatedAt: string
}

export interface TextbookUnitSummary {
  readonly unit: TextbookUnit
  readonly vocabCount: number
  readonly knownVocabCount: number
  readonly hasVocabActivity?: boolean
  readonly completed: boolean
  readonly completedAt?: string
}

export interface TextbookVolumeSummary {
  readonly volume: TextbookVolume
  readonly units: readonly TextbookUnitSummary[]
  readonly activeUnitCount: number
  readonly completedUnitCount: number
  readonly completionPercent: number
}

export interface TextbookUnitQuestion {
  readonly id: string
  readonly promptVi: string
  readonly promptKo?: string
  readonly romanization?: string
  readonly audio?: {
    readonly src: string
    readonly creditId: string
  }
  readonly options: readonly { readonly id: string; readonly label: string; readonly lang?: 'ko' }[]
  readonly correctOptionId: string
  readonly explanationVi: string
}

/** Normalizes Korean/Vietnamese input strings using Unicode NFC and whitespace trimming. */
export function normalizeKoreanAnswer(input: string): string {
  return input.normalize('NFC').trim().replace(/\s+/g, ' ')
}

/** Evaluates typed Korean spelling against the expected Hangul word (NFC-safe). */
export function evaluateTypedKoreanAnswer(expectedKorean: string, userInput: string): {
  readonly isCorrect: boolean
  readonly normalizedInput: string
  readonly normalizedExpected: string
} {
  const normalizedExpected = normalizeKoreanAnswer(expectedKorean)
  const normalizedInput = normalizeKoreanAnswer(userInput)
  return {
    isCorrect: normalizedInput.length > 0 && normalizedInput === normalizedExpected,
    normalizedInput,
    normalizedExpected,
  }
}

/** Computes volume progress and per-unit known vocabulary counts from PostgreSQL entries. */
export function computeTextbookVolumeSummary(
  volume: TextbookVolume,
  units: readonly TextbookUnit[],
  unitCompletions: readonly UnitProgressEntry[],
  vocabStates: readonly TextbookVocabStateEntry[],
): TextbookVolumeSummary {
  const completionMap = new Map(unitCompletions.map((entry) => [entry.unitId, entry]))
  const knownVocabIds = new Set(
    vocabStates.filter((entry) => entry.status === 'known').map((entry) => entry.vocabId),
  )

  const volumeUnits = units
    .filter((unit) => unit.volumeId === volume.id)
    .sort((left, right) => left.order - right.order)
    .map((unit): TextbookUnitSummary => {
      const completion = completionMap.get(unit.id)
      const knownVocabCount = unit.vocab.filter((item) => knownVocabIds.has(item.id)).length
      return {
        unit,
        vocabCount: unit.vocab.length,
        knownVocabCount,
        hasVocabActivity: vocabStates.some((entry) => entry.unitId === unit.id),
        completed: Boolean(completion),
        completedAt: completion?.completedAt,
      }
    })

  const completedUnitCount = volumeUnits.filter((entry) => entry.completed).length
  const totalBase = volume.plannedUnitCount > 0 ? volume.plannedUnitCount : volumeUnits.length
  const completionPercent = totalBase > 0
    ? Math.min(100, Math.round((completedUnitCount / totalBase) * 100))
    : 0

  return {
    volume,
    units: volumeUnits,
    activeUnitCount: volumeUnits.length,
    completedUnitCount,
    completionPercent,
  }
}

/** Generates deterministic flashcard sequence, optionally shuffled with a caller-provided seed. */
export function buildUnitFlashcardDeck(
  unit: TextbookUnit,
  options?: { readonly shuffleSeed?: number },
): readonly TextbookVocabEntry[] {
  const items = [...unit.vocab].sort((left, right) => left.order - right.order)
  const seed = options?.shuffleSeed
  if (seed === undefined) return items

  let state = (seed >>> 0) || 1
  for (let index = items.length - 1; index > 0; index--) {
    state = (state * 1664525 + 1013904223) >>> 0
    const swapIndex = state % (index + 1)
    const current = items[index]
    items[index] = items[swapIndex]
    items[swapIndex] = current
  }
  return items
}

/** Builds deterministic multiple-choice questions for a textbook unit's vocabulary. */
export function buildUnitVocabQuiz(unit: TextbookUnit): readonly TextbookUnitQuestion[] {
  const ordered = [...unit.vocab].sort((left, right) => left.order - right.order)
  if (ordered.length < 2) return []

  return ordered.map((target, index) => {
    const distractors: TextbookVocabEntry[] = []
    for (let offset = 1; offset < ordered.length && distractors.length < 3; offset++) {
      distractors.push(ordered[(index + offset) % ordered.length])
    }
    const candidates = [target, ...distractors]
    const shift = index % candidates.length
    const rotated = [...candidates.slice(shift), ...candidates.slice(0, shift)]

    return {
      id: `unit-quiz:${unit.id}:${target.id}`,
      promptVi: `Chọn nghĩa tiếng Việt đúng của từ "${target.korean}":`,
      promptKo: target.korean,
      romanization: target.romanization,
      options: rotated.map((entry) => ({
        id: entry.id,
        label: entry.meaningVi,
      })),
      correctOptionId: target.id,
      explanationVi: `${target.korean}${target.hanjaVi ? ` (${target.hanjaVi})` : ''} có nghĩa là "${target.meaningVi}". Ví dụ: ${target.exampleKo} — ${target.exampleVi}`,
    }
  })
}

/** Builds listening quiz questions strictly for unit words that have approved audio. */
export function buildUnitListeningQuiz(
  unit: TextbookUnit,
  isPlayableAudio: (audio: { readonly src: string; readonly creditId: string }) => boolean,
): readonly TextbookUnitQuestion[] {
  const playable = [...unit.vocab]
    .sort((left, right) => left.order - right.order)
    .filter((entry) => entry.audio && isPlayableAudio(entry.audio))

  if (playable.length < 2) return []

  return playable.map((target, index) => {
    const distractors: TextbookVocabEntry[] = []
    for (let offset = 1; offset < playable.length && distractors.length < 3; offset++) {
      distractors.push(playable[(index + offset) % playable.length])
    }
    const candidates = [target, ...distractors]
    const shift = (index + 1) % candidates.length
    const rotated = [...candidates.slice(shift), ...candidates.slice(0, shift)]

    return {
      id: `unit-listen:${unit.id}:${target.id}`,
      promptVi: 'Nghe phát âm tiếng Hàn và chọn từ tương ứng:',
      audio: target.audio,
      options: rotated.map((entry) => ({
        id: entry.id,
        label: entry.korean,
        lang: 'ko' as const,
      })),
      correctOptionId: target.id,
      explanationVi: `Bản ghi đọc "${target.korean}" (${target.meaningVi}).`,
    }
  })
}
