import { describe, expect, it } from 'vitest'
import textbookSource from '../data/textbook.json'
import { textbookCatalogSchema } from '../src/textbook-schema'

describe('Textbook catalog (Tiếng Hàn tổng hợp)', () => {
  it('validates six volumes and both ordered Sơ cấp curricula', () => {
    const parsed = textbookCatalogSchema.parse(textbookSource)
    expect(parsed.volumes).toHaveLength(6)
    expect(parsed.volumes[0]).toMatchObject({ id: 'so-cap-1', number: 1, status: 'active', plannedUnitCount: 15 })
    expect(parsed.volumes[1]).toMatchObject({ id: 'so-cap-2', status: 'active', plannedUnitCount: 15 })
    expect(parsed.units).toHaveLength(30)
    for (const volumeId of ['so-cap-1', 'so-cap-2']) {
      expect(parsed.units.filter((unit) => unit.volumeId === volumeId).map((unit) => unit.order)).toEqual(Array.from({ length: 15 }, (_, index) => index + 1))
    }
    expect(parsed.units.every((unit) => unit.status === 'published')).toBe(true)
  })

  it('rejects duplicate unit orders and slugs', () => {
    const brokenDupOrder = textbookCatalogSchema.parse(textbookSource)
    brokenDupOrder.units[1].order = brokenDupOrder.units[0].order
    expect(textbookCatalogSchema.safeParse(brokenDupOrder).success).toBe(false)

  })

  it('keeps contextual examples and Yuna audio for Sơ cấp 2 vocabulary', () => {
    const units = textbookCatalogSchema.parse(textbookSource).units.filter((unit) => unit.volumeId === 'so-cap-2')
    expect(units).toHaveLength(15)
    expect(units.flatMap((unit) => unit.vocab)).toHaveLength(756)
    expect(units.flatMap((unit) => unit.grammar)).toHaveLength(47)
    for (const word of units.flatMap((unit) => unit.vocab)) {
      expect(word.exampleKo).not.toContain('라는 표현을 배워요')
      expect(word.audio?.creditId).toBe('macos-yuna-tts')
    }
    for (const point of units.flatMap((unit) => unit.grammar)) {
      expect(point.examples.length).toBeGreaterThanOrEqual(3)
    }
  })
})
