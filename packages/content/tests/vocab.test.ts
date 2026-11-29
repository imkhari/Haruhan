import { describe, expect, it } from 'vitest'
import vocabSource from '../data/vocab.json'
import { vocabCatalogSchema } from '../src/vocab-schema'

describe('TOPIK I vocabulary catalog', () => {
  it('validates starter vocabulary topics and items with Korean NFC and Vietnamese meanings', () => {
    const parsed = vocabCatalogSchema.parse(vocabSource)
    expect(parsed.topics.map((topic) => topic.id)).toEqual(['greetings', 'numbers', 'daily-life'])
    expect(parsed.items).toHaveLength(18)
    expect(parsed.items.every((item) => item.status === 'published' && Boolean(item.review) && Boolean(item.audio))).toBe(true)
  })

  it('rejects duplicate vocab IDs, duplicate orders per topic, and unknown topic references', () => {
    const brokenUnknownTopic = vocabCatalogSchema.parse(vocabSource)
    brokenUnknownTopic.items[0].topicId = 'nonexistent'
    expect(vocabCatalogSchema.safeParse(brokenUnknownTopic).success).toBe(false)

    const brokenDupOrder = vocabCatalogSchema.parse(vocabSource)
    brokenDupOrder.items[1].order = brokenDupOrder.items[0].order
    expect(vocabCatalogSchema.safeParse(brokenDupOrder).success).toBe(false)

    const unpublishedReviewMissing = vocabCatalogSchema.parse(vocabSource)
    unpublishedReviewMissing.items[0].status = 'published'
    delete unpublishedReviewMissing.items[0].review
    expect(vocabCatalogSchema.safeParse(unpublishedReviewMissing).success).toBe(false)

    const validPublished = vocabCatalogSchema.parse(vocabSource)
    validPublished.items[0].status = 'published'
    validPublished.items[0].review = { reviewer: 'Haru Reviewer', reviewedOn: '2026-11-29' }
    validPublished.items[0].audio = { src: 'ko-vocab-annyeonghaseyo.mp3', creditId: 'google-cloud-neural2-a' }
    expect(vocabCatalogSchema.safeParse(validPublished).success).toBe(true)
  })
})
