import { z } from 'zod'

const text = z.string().trim().min(1).transform((value) => value.normalize('NFC'))
const id = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
const review = z.strictObject({ reviewer: text, reviewedOn: z.iso.date() })
const sourceUrl = z.url({ protocol: /^https$/ })
const audio = z.strictObject({
  src: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*\.(?:wav|mp3|m4a)$/),
  creditId: id,
})

const character = z.strictObject({
  id,
  glyph: text,
  kind: z.enum(['vowel', 'consonant', 'batchim', 'syllable', 'word']),
  nameKo: text.pipe(z.string().regex(/^[\uac00-\ud7a3]+$/u)).optional(),
  descriptionVi: text,
  romanization: text.optional(),
  example: text.pipe(z.string().regex(/^[\uac00-\ud7a3]+$/u)).optional(),
  audio: audio.optional(),
}).superRefine(({ glyph, kind }, context) => {
  const pattern = kind === 'syllable' ? /^[가-힣]$/u
    : kind === 'word' ? /^[가-힣]{2,}$/u
      : /^[\u1100-\u11ff\u3130-\u318f]$/u
  if (!pattern.test(glyph)) {
    context.addIssue({ code: 'custom', path: ['glyph'], message: 'Glyph must match its Hangul kind.' })
  }
})

const option = z.strictObject({ id, characterId: id })
const question = z.strictObject({
  id,
  kind: z.enum(['recognition', 'syllable', 'listening']).optional(),
  audioCharacterId: id.optional(),
  promptVi: text,
  options: z.array(option).min(2),
  correctOptionId: id,
  explanationVi: text,
})

const lesson = z.strictObject({
  id,
  slug: id,
  schemaVersion: z.literal(1),
  contentVersion: z.int().positive(),
  order: z.int().positive(),
  groupId: id.optional(),
  status: z.enum(['draft', 'published']),
  titleVi: text,
  objectiveVi: text,
  review: review.optional(),
  characters: z.array(character).min(1),
  questions: z.array(question).min(1),
})

const credit = z.strictObject({
  id,
  author: text,
  sourceUrl,
  license: text,
  licenseUrl: sourceUrl.optional(),
  changes: text.optional(),
  synthetic: z.boolean().optional(),
  testOnly: z.boolean().optional(),
  review: review.optional(),
})

const group = z.strictObject({
  id,
  order: z.int().positive(),
  titleVi: text,
  showInAlphabet: z.boolean().optional(),
})

export const draftPreviewSchema = z.strictObject({
  lessonId: id,
  audioByCharacter: z.record(id, audio),
  credits: z.array(credit),
})

export const catalogSchema = z.strictObject({
  groups: z.array(group).optional(),
  lessons: z.array(lesson),
  credits: z.array(credit),
}).superRefine(({ groups, lessons, credits }, context) => {
  function unique(values: readonly (string | number)[], path: (string | number)[]) {
    const seen = new Set<string | number>()
    values.forEach((value, index) => {
      if (seen.has(value)) {
        context.addIssue({ code: 'custom', path: [...path, index], message: `Duplicate value: ${value}` })
      }
      seen.add(value)
    })
  }

  unique(lessons.map((entry) => entry.id), ['lessons', 'id'])
  unique(lessons.map((entry) => entry.slug), ['lessons', 'slug'])
  unique(lessons.map((entry) => entry.order), ['lessons', 'order'])
  unique(credits.map((entry) => entry.id), ['credits', 'id'])
  unique((groups ?? []).map((entry) => entry.id), ['groups', 'id'])
  unique((groups ?? []).map((entry) => entry.order), ['groups', 'order'])
  const groupsById = new Map(groups?.map((entry) => [entry.id, entry.order]))
  const creditsById = new Map(credits.map((entry) => [entry.id, entry]))
  let previousGroupOrder = 0
  for (const lesson of [...lessons].sort((left, right) => left.order - right.order)) {
    const groupOrder = groupsById.get(lesson.groupId ?? 'basic-vowels')
    if (groupOrder === undefined) continue
    if (groupOrder < previousGroupOrder) {
      context.addIssue({ code: 'custom', path: ['lessons'], message: 'Lesson order must follow group order.' })
      break
    }
    previousGroupOrder = groupOrder
  }

  lessons.forEach((entry, lessonIndex) => {
    const path = ['lessons', lessonIndex]
    unique(entry.characters.map((item) => item.id), [...path, 'characters', 'id'])
    unique(entry.characters.map((item) => item.glyph), [...path, 'characters', 'glyph'])
    unique(entry.questions.map((item) => item.id), [...path, 'questions', 'id'])
    const characterIds = new Set(entry.characters.map((item) => item.id))
    const published = entry.status === 'published'
    if ((entry.groupId || groups?.length) && !groupsById.has(entry.groupId ?? 'basic-vowels')) {
      context.addIssue({ code: 'custom', path: [...path, 'groupId'], message: 'Unknown lesson group.' })
    }
    if (entry.questions.every((item) => item.kind === 'listening')) {
      context.addIssue({ code: 'custom', path: [...path, 'questions'], message: 'A lesson needs a question without audio.' })
    }

    if (published && !entry.review) {
      context.addIssue({ code: 'custom', path: [...path, 'review'], message: 'Published lessons require a review.' })
    }

    entry.characters.forEach((item, index) => {
      if (!item.audio) return
      const attribution = creditsById.get(item.audio.creditId)
      if (!attribution || (published && (!attribution.review || attribution.testOnly))) {
        context.addIssue({
          code: 'custom',
          path: [...path, 'characters', index, 'audio', 'creditId'],
          message: 'Audio needs a known credit, with a review for published lessons.',
        })
      }
    })

    entry.questions.forEach((item, index) => {
      const questionPath = [...path, 'questions', index]
      unique(item.options.map((choice) => choice.id), [...questionPath, 'options', 'id'])
      unique(item.options.map((choice) => choice.characterId), [...questionPath, 'options', 'characterId'])
      item.options.forEach((choice, choiceIndex) => {
        if (!characterIds.has(choice.characterId)) {
          context.addIssue({
            code: 'custom', path: [...questionPath, 'options', choiceIndex, 'characterId'],
            message: 'Unknown character reference.',
          })
        }
      })
      const correct = item.options.find((choice) => choice.id === item.correctOptionId)
      if (!correct) {
        context.addIssue({ code: 'custom', path: [...questionPath, 'correctOptionId'], message: 'Unknown correct option.' })
      }
      if (item.kind === 'listening') {
        const recording = entry.characters.find((character) => character.id === item.audioCharacterId)?.audio
        const attribution = recording && creditsById.get(recording.creditId)
        if (!item.audioCharacterId || correct?.characterId !== item.audioCharacterId || !attribution || attribution.testOnly) {
          context.addIssue({ code: 'custom', path: [...questionPath, 'audioCharacterId'], message: 'Listening needs real audio for the correct answer.' })
        }
      } else if (item.audioCharacterId) {
        context.addIssue({ code: 'custom', path: [...questionPath, 'audioCharacterId'], message: 'Only listening questions reference audio.' })
      }
      if (item.kind === 'syllable' && item.options.some((choice) =>
        entry.characters.find((character) => character.id === choice.characterId)?.kind !== 'syllable',
      )) {
        context.addIssue({ code: 'custom', path: [...questionPath, 'options'], message: 'Syllable options must reference Hangul syllables.' })
      }
    })
  })
})

export type Catalog = z.infer<typeof catalogSchema>
