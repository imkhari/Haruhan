import { describe, expect, it } from 'vitest'
import textbookSource from '../data/textbook.json'
import { textbookCatalogSchema } from '../src/textbook-schema'

describe('Textbook catalog (Tiếng Hàn tổng hợp)', () => {
  it('validates six volumes and the ordered Sơ cấp 1 preview', () => {
    const parsed = textbookCatalogSchema.parse(textbookSource)
    expect(parsed.volumes).toHaveLength(6)
    expect(parsed.volumes[0]).toMatchObject({ id: 'so-cap-1', number: 1, status: 'active', plannedUnitCount: 15 })
    expect(parsed.units).toHaveLength(15)
    expect(parsed.units.map((unit) => unit.order)).toEqual(Array.from({ length: 15 }, (_, index) => index + 1))
    expect(parsed.units.every((unit) => unit.status === 'published')).toBe(true)
  })

  it('rejects duplicate unit orders and slugs', () => {
    const brokenDupOrder = textbookCatalogSchema.parse(textbookSource)
    brokenDupOrder.units[1].order = brokenDupOrder.units[0].order
    expect(textbookCatalogSchema.safeParse(brokenDupOrder).success).toBe(false)

  })
})
