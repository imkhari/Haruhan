import { z } from 'zod'

const text = z.string().trim().min(1).transform((value) => value.normalize('NFC'))
const slugId = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
const hangulText = text.pipe(z.string().regex(/[\uac00-\ud7a3]/u, 'Must contain Hangul syllables.'))
const reviewSchema = z.strictObject({ reviewer: text, reviewedOn: z.iso.date() })
const audioSchema = z.strictObject({
  src: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*\.(?:wav|mp3|m4a)$/),
  creditId: slugId,
})

const textbookVolumeSchema = z.strictObject({
  id: slugId,
  number: z.int().min(1).max(6),
  slug: slugId,
  titleVi: text,
  subtitleVi: text,
  levelLabel: z.enum(['Sơ cấp', 'Trung cấp', 'Cao cấp']),
  glyph: hangulText,
  plannedUnitCount: z.int().positive(),
  status: z.enum(['active', 'upcoming']),
})

const textbookVocabSchema = z.strictObject({
  id: slugId,
  unitId: slugId,
  order: z.int().positive(),
  korean: hangulText,
  hanjaVi: text.optional(),
  romanization: text.optional(),
  meaningVi: text,
  partOfSpeech: z.enum(['noun', 'verb', 'adjective', 'adverb', 'phrase', 'number']),
  exampleKo: hangulText,
  exampleVi: text,
  audio: audioSchema.optional(),
})

const textbookGrammarExampleSchema = z.strictObject({
  korean: hangulText,
  romanization: text.optional(),
  vietnamese: text,
})

const textbookGrammarSchema = z.strictObject({
  id: slugId,
  unitId: slugId,
  order: z.int().positive(),
  pattern: text,
  titleVi: text,
  explanationVi: text,
  examples: z.array(textbookGrammarExampleSchema).min(1),
})

const textbookUnitSchema = z.strictObject({
  id: slugId,
  volumeId: slugId,
  order: z.int().positive(),
  slug: slugId,
  titleKo: hangulText,
  titleVi: text,
  objectiveVi: text,
  status: z.enum(['draft', 'published']),
  review: reviewSchema.optional(),
  vocab: z.array(textbookVocabSchema).min(2),
  grammar: z.array(textbookGrammarSchema).min(1),
})

export const textbookCatalogSchema = z.strictObject({
  volumes: z.array(textbookVolumeSchema).min(1),
  units: z.array(textbookUnitSchema),
}).superRefine(({ volumes, units }, context) => {
  function assertUnique(values: readonly (string | number)[], path: (string | number)[]) {
    const seen = new Set<string | number>()
    values.forEach((value, index) => {
      if (seen.has(value)) {
        context.addIssue({ code: 'custom', path: [...path, index], message: `Duplicate value: ${value}` })
      }
      seen.add(value)
    })
  }

  assertUnique(volumes.map((volume) => volume.id), ['volumes', 'id'])
  assertUnique(volumes.map((volume) => volume.slug), ['volumes', 'slug'])
  assertUnique(volumes.map((volume) => volume.number), ['volumes', 'number'])
  assertUnique(units.map((unit) => unit.id), ['units', 'id'])

  const volumeIds = new Set(volumes.map((volume) => volume.id))
  const seenUnitKeys = new Set<string>()
  const seenVocabIds = new Set<string>()
  const seenGrammarIds = new Set<string>()

  units.forEach((unit, unitIndex) => {
    if (!volumeIds.has(unit.volumeId)) {
      context.addIssue({ code: 'custom', path: ['units', unitIndex, 'volumeId'], message: `Unknown volumeId: ${unit.volumeId}` })
    }
    const orderKey = `${unit.volumeId}:${unit.order}`
    const slugKey = `${unit.volumeId}:${unit.slug}`
    if (seenUnitKeys.has(orderKey) || seenUnitKeys.has(slugKey)) {
      context.addIssue({ code: 'custom', path: ['units', unitIndex], message: `Duplicate unit order or slug within ${unit.volumeId}` })
    }
    seenUnitKeys.add(orderKey)
    seenUnitKeys.add(slugKey)

    if (unit.status === 'published' && !unit.review) {
      context.addIssue({ code: 'custom', path: ['units', unitIndex, 'review'], message: 'Published textbook units require a review.' })
    }

    unit.vocab.forEach((word, wordIndex) => {
      if (word.unitId !== unit.id) {
        context.addIssue({ code: 'custom', path: ['units', unitIndex, 'vocab', wordIndex, 'unitId'], message: 'Vocab unitId mismatch.' })
      }
      if (seenVocabIds.has(word.id)) {
        context.addIssue({ code: 'custom', path: ['units', unitIndex, 'vocab', wordIndex, 'id'], message: `Duplicate textbook vocab id: ${word.id}` })
      }
      seenVocabIds.add(word.id)
    })

    unit.grammar.forEach((point, pointIndex) => {
      if (point.unitId !== unit.id) {
        context.addIssue({ code: 'custom', path: ['units', unitIndex, 'grammar', pointIndex, 'unitId'], message: 'Grammar unitId mismatch.' })
      }
      if (seenGrammarIds.has(point.id)) {
        context.addIssue({ code: 'custom', path: ['units', unitIndex, 'grammar', pointIndex, 'id'], message: `Duplicate textbook grammar id: ${point.id}` })
      }
      seenGrammarIds.add(point.id)
    })
  })
})

export type TextbookCatalogData = z.infer<typeof textbookCatalogSchema>
