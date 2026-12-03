import type { HangeulLesson } from './hangeul'
import {
  buildUnitFlashcardDeck,
  type TextbookVocabStatus,
  type TextbookUnit,
  type TextbookVolume,
} from './textbook'

export type StudyModule = 'hangeul' | 'textbook'
export type StudyMode =
  | 'characters'
  | 'hangeulQuiz'
  | 'flashcard'
  | 'grammar'
  | 'quiz'
  | 'typing'
  | 'listening'
export interface StudyPosition {
  readonly itemId: string
  readonly ordinal: number
  readonly filter?: 'all' | 'known' | 'unknown'
  readonly seed?: number
  readonly direction?: 'ko-to-vi' | 'vi-to-ko'
}
export interface StudyDraft {
  readonly schemaVersion: 1
  readonly module: StudyModule
  readonly lessonId: string
  readonly mode: StudyMode
  readonly intent: 'studying' | 'completed'
  readonly positions: Partial<Record<StudyMode, StudyPosition>>
}
export interface StudyCheckpoint extends StudyDraft {
  readonly revision: number
  readonly updatedAt: string
  readonly activityOrder: number
  readonly mutationId: string
}
export interface StudyRepository {
  get(module: StudyModule, lessonId: string): Promise<StudyCheckpoint | null>
  latest(): Promise<StudyCheckpoint | null>
  list(): Promise<readonly StudyCheckpoint[]>
  save(draft: StudyDraft, revision: number, mutationId: string): Promise<StudyCheckpoint>
  viewed(unitId: string): Promise<readonly string[]>
  markViewed(unitId: string, pointId: string): Promise<readonly string[]>
}
export const STUDY_MODE_LABELS: Record<StudyMode, string> = {
  characters: 'Chữ Hangeul',
  hangeulQuiz: 'Quiz nhận diện',
  flashcard: 'Từ vựng · Flashcard',
  grammar: 'Ngữ pháp',
  quiz: 'Luyện tập · Trắc nghiệm',
  typing: 'Luyện tập · Gõ từ',
  listening: 'Luyện tập · Luyện nghe',
}
export function restoreStudyPosition(
  ids: readonly string[],
  position?: StudyPosition,
): { index: number; fallback: boolean } {
  if (!ids.length) return { index: 0, fallback: Boolean(position) }
  const exact = position ? ids.indexOf(position.itemId) : 0
  return {
    index: exact >= 0 ? exact : Math.min(Math.max(0, position?.ordinal ?? 0), ids.length - 1),
    fallback: exact < 0,
  }
}
export function nextTextbookUnit(
  units: readonly TextbookUnit[],
  volumes: readonly TextbookVolume[],
  current: TextbookUnit,
) {
  const same = units
    .filter((u) => u.volumeId === current.volumeId)
    .sort((a, b) => a.order - b.order)
  const next = same[same.findIndex((u) => u.id === current.id) + 1]
  if (next) return next
  const volume = volumes.find((v) => v.id === current.volumeId)
  const following = volumes
    .filter((v) => v.status === 'active' && v.number > (volume?.number ?? Infinity))
    .sort((a, b) => a.number - b.number)
  for (const v of following) {
    const first = units.filter((u) => u.volumeId === v.id).sort((a, b) => a.order - b.order)[0]
    if (first) return first
  }
  return undefined
}
export function resolveStudyResume(
  checkpoint: StudyCheckpoint | null,
  lessons: readonly HangeulLesson[],
  units: readonly TextbookUnit[],
  volumes: readonly TextbookVolume[],
) {
  if (!checkpoint) return undefined
  if (checkpoint.module === 'hangeul') {
    const lesson = lessons.find((l) => l.id === checkpoint.lessonId)
    if (!lesson) return undefined
    const following =
      checkpoint.intent === 'completed'
        ? [...lessons].sort((a, b) => a.order - b.order).find((l) => l.order > lesson.order)
        : undefined
    const target = following ?? lesson
    return {
      module: 'hangeul' as const,
      slug: target.slug,
      title: target.titleVi,
      subtitle: following ? 'Bài tiếp theo' : STUDY_MODE_LABELS[checkpoint.mode],
      lessonId: target.id,
      reviewing: checkpoint.intent === 'completed' && !following,
    }
  }
  const unit = units.find((u) => u.id === checkpoint.lessonId)
  if (!unit) return undefined
  const following =
    checkpoint.intent === 'completed' ? nextTextbookUnit(units, volumes, unit) : undefined
  const target = following ?? unit
  const volume = volumes.find((v) => v.id === target.volumeId && v.status === 'active')
  if (!volume) return undefined
  return {
    module: 'textbook' as const,
    slug: target.slug,
    volumeSlug: volume.slug,
    title: `Quyển ${volume.number} · Bài ${target.order}: ${target.titleVi}`,
    subtitle: following ? 'Bài tiếp theo' : STUDY_MODE_LABELS[checkpoint.mode],
    lessonId: target.id,
    reviewing: checkpoint.intent === 'completed' && !following,
  }
}

export function buildStudyDeck(
  unit: TextbookUnit,
  states: Readonly<Record<string, TextbookVocabStatus>>,
  position?: Pick<StudyPosition, 'seed' | 'filter'>,
) {
  const all = buildUnitFlashcardDeck(unit, { shuffleSeed: position?.seed })
  const filter = position?.filter ?? 'all'
  const filtered =
    filter === 'all'
      ? all
      : all.filter((word) =>
          filter === 'known' ? states[word.id] === 'known' : states[word.id] !== 'known',
        )
  return {
    deck: filtered.length ? filtered : all,
    filter: filtered.length ? filter : ('all' as const),
    fallback: filter !== 'all' && !filtered.length,
  }
}
