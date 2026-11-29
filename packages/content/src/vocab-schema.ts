import { z } from 'zod'

const text = z.string().trim().min(1).transform((value) => value.normalize('NFC'))
const slugId = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
const hangulText = text.pipe(z.string().regex(/[\uac00-\ud7a3]/u, 'Must contain Hangul syllables.'))
const reviewSchema = z.strictObject({ reviewer: text, reviewedOn: z.iso.date() })
const audioSchema = z.strictObject({
  src: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*\.(?:wav|mp3|m4a)$/),
  creditId: slugId,
})

const vocabTopicSchema = z.strictObject({
  id: slugId,
  order: z.int().positive(),
  titleVi: text,
  descriptionVi: text,
})

const vocabItemSchema = z.strictObject({
  id: slugId,
  topicId: slugId,
  order: z.int().positive(),
  korean: hangulText,
  romanization: text.optional(),
  meaningVi: text,
  partOfSpeech: z.enum(['noun', 'verb', 'adjective', 'adverb', 'phrase', 'number']),
  exampleKo: hangulText,
  exampleVi: text,
  status: z.enum(['draft', 'published']),
  review: reviewSchema.optional(),
  audio: audioSchema.optional(),
})

export const vocabCatalogSchema = z.strictObject({
  topics: z.array(vocabTopicSchema).min(1),
  items: z.array(vocabItemSchema).min(1),
}).superRefine(({ topics, items }, context) => {
  function assertUnique(values: readonly (string | number)[], path: (string | number)[]) {
    const seen = new Set<string | number>()
    values.forEach((value, index) => {
      if (seen.has(value)) {
        context.addIssue({ code: 'custom', path: [...path, index], message: `Duplicate value: ${value}` })
      }
      seen.add(value)
    })
  }

  assertUnique(topics.map((topic) => topic.id), ['topics', 'id'])
  assertUnique(topics.map((topic) => topic.order), ['topics', 'order'])
  assertUnique(items.map((item) => item.id), ['items', 'id'])

  const topicIds = new Set(topics.map((topic) => topic.id))
  const seenTopicOrder = new Set<string>()
  items.forEach((item, index) => {
    if (!topicIds.has(item.topicId)) {
      context.addIssue({ code: 'custom', path: ['items', index, 'topicId'], message: `Unknown topicId: ${item.topicId}` })
    }
    const orderKey = `${item.topicId}:${item.order}`
    if (seenTopicOrder.has(orderKey)) {
      context.addIssue({ code: 'custom', path: ['items', index, 'order'], message: `Duplicate order within topic: ${orderKey}` })
    }
    if (item.status === 'published' && !item.review) {
      context.addIssue({ code: 'custom', path: ['items', index, 'review'], message: 'Published vocab items require a review.' })
    }
    seenTopicOrder.add(orderKey)
  })
})

export type VocabCatalogData = z.infer<typeof vocabCatalogSchema>
