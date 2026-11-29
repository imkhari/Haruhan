import { describe, expect, it } from 'vitest'
import textbookSource from '../data/textbook.json'
import { textbookCatalogSchema } from '../src/textbook-schema'

describe('Textbook catalog (Tiếng Hàn tổng hợp)', () => {
  it('validates 6 curriculum volumes and published Sơ cấp 1 starter units 1-3', () => {
    const parsed = textbookCatalogSchema.parse(textbookSource)
    expect(parsed.volumes).toHaveLength(6)
    expect(parsed.volumes[0]).toMatchObject({ id: 'so-cap-1', number: 1, status: 'active', plannedUnitCount: 15 })
    expect(parsed.units).toHaveLength(3)
    expect(parsed.units.every((unit) => unit.status === 'published' && Boolean(unit.review))).toBe(true)
    expect(parsed.units.every((unit) => unit.vocab.length === 12 && unit.grammar.length === 2)).toBe(true)
  })

  it('rejects duplicate unit orders/slugs and published units lacking review', () => {
    const brokenDupOrder = textbookCatalogSchema.parse(textbookSource)
    brokenDupOrder.units[1].order = brokenDupOrder.units[0].order
    expect(textbookCatalogSchema.safeParse(brokenDupOrder).success).toBe(false)

    const missingReview = textbookCatalogSchema.parse(textbookSource)
    delete missingReview.units[0].review
    expect(textbookCatalogSchema.safeParse(missingReview).success).toBe(false)
  })
})
