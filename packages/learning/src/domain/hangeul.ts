export type HangeulCharacter = {
  id: string
  glyph: string
  kind: 'vowel' | 'consonant' | 'batchim' | 'syllable' | 'word'
  nameKo?: string
  descriptionVi: string
  romanization?: string
  example?: string
  audio?: { src: string; creditId: string }
}

export type HangeulQuestionOption = {
  id: string
  characterId: string
}

export type HangeulQuestion = {
  id: string
  kind?: 'recognition' | 'syllable' | 'listening'
  audioCharacterId?: string
  promptVi: string
  options: readonly HangeulQuestionOption[]
  correctOptionId: string
  explanationVi: string
}

export type HangeulLesson = {
  id: string
  slug: string
  schemaVersion: 1
  contentVersion: number
  order: number
  groupId?: string
  status: 'draft' | 'published'
  titleVi: string
  objectiveVi: string
  review?: { reviewer: string; reviewedOn: string }
  characters: readonly HangeulCharacter[]
  questions: readonly HangeulQuestion[]
}

export type HangeulGroup = {
  id: string
  order: number
  titleVi: string
  showInAlphabet?: boolean
}

export const LEGACY_HANGEUL_GROUP = {
  id: 'basic-vowels',
  order: 1,
  titleVi: 'Nguyên âm cơ bản',
  showInAlphabet: true,
} as const satisfies HangeulGroup

export function groupHangeulItems<T extends { readonly lesson: HangeulLesson }>(
  groups: readonly HangeulGroup[],
  items: readonly T[],
) {
  return (groups.length > 0 ? [...groups] : [LEGACY_HANGEUL_GROUP])
    .sort((left, right) => left.order - right.order)
    .map((group) => ({
      ...group,
      items: items.filter(({ lesson }) => (lesson.groupId ?? LEGACY_HANGEUL_GROUP.id) === group.id),
    }))
    .filter((group) => group.items.length > 0)
}

export function getAlphabetGroups(groups: readonly HangeulGroup[], lessons: readonly HangeulLesson[]) {
  return groupHangeulItems(groups, lessons.map((lesson) => ({ lesson })))
    .filter((group) => group.showInAlphabet)
    .map(({ items, ...group }) => ({
      ...group,
      characters: [...new Map(items.flatMap(({ lesson }) => lesson.characters)
        .map((character) => [character.glyph, character])).values()],
    }))
}

/** Resolves the next position in the active Hangeul catalog, regardless of completion. */
export function findFollowingLesson(orderedLessons: readonly HangeulLesson[], lessonId: string) {
  const index = orderedLessons.findIndex((lesson) => lesson.id === lessonId)
  return index < 0 ? undefined : orderedLessons[index + 1]
}

export function withPlayableQuiz(
  lesson: HangeulLesson,
  isPlayable: (audio: NonNullable<HangeulCharacter['audio']>) => boolean,
): HangeulLesson {
  const questions = lesson.questions.filter((question) => {
    if (question.kind !== 'listening') return true
    const audio = lesson.characters.find((character) => character.id === question.audioCharacterId)?.audio
    return audio !== undefined && isPlayable(audio)
  })
  return questions.length === lesson.questions.length ? lesson : { ...lesson, questions }
}

export type AudioCredit = {
  id: string
  author: string
  sourceUrl: string
  license: string
  licenseUrl?: string
  changes?: string
  synthetic?: boolean
  testOnly?: boolean
  review?: { reviewer: string; reviewedOn: string }
}
