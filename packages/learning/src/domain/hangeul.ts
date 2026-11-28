export type HangeulCharacter = {
  id: string
  glyph: string
  kind: 'vowel' | 'consonant' | 'batchim'
  descriptionVi: string
  romanization?: string
  example?: string
  audio?: { src: string; creditId: string }
}

export type HangeulLesson = {
  id: string
  slug: string
  schemaVersion: 1
  contentVersion: number
  order: number
  status: 'draft' | 'published'
  titleVi: string
  objectiveVi: string
  review?: { reviewer: string; reviewedOn: string }
  characters: readonly HangeulCharacter[]
  questions: readonly {
    id: string
    promptVi: string
    options: readonly { id: string; characterId: string }[]
    correctOptionId: string
    explanationVi: string
  }[]
}

export type AudioCredit = {
  id: string
  author: string
  sourceUrl: string
  license: string
  licenseUrl?: string
  changes?: string
  testOnly?: boolean
  review?: { reviewer: string; reviewedOn: string }
}
