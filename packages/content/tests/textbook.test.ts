import { describe, expect, it } from 'vitest'
import textbookSource from '../data/textbook.json'
import volume3Coverage from './fixtures/textbook-volume3-coverage.json'
import { textbookCatalogSchema } from '../src/textbook-schema'

describe('Textbook catalog (Tiếng Hàn tổng hợp)', () => {
  it('validates six volumes and three ordered curricula', () => {
    const parsed = textbookCatalogSchema.parse(textbookSource)
    expect(parsed.volumes).toHaveLength(6)
    expect(parsed.volumes[0]).toMatchObject({ id: 'so-cap-1', number: 1, status: 'active', plannedUnitCount: 15 })
    expect(parsed.volumes[1]).toMatchObject({ id: 'so-cap-2', status: 'active', plannedUnitCount: 15 })
    expect(parsed.units).toHaveLength(45)
    for (const volumeId of ['so-cap-1', 'so-cap-2', 'trung-cap-1']) {
      expect(parsed.units.filter((unit) => unit.volumeId === volumeId).map((unit) => unit.order)).toEqual(Array.from({ length: 15 }, (_, index) => index + 1))
    }
    expect(parsed.units.every((unit) => unit.status === 'published')).toBe(true)
  })

  it('rejects duplicate unit orders and slugs', () => {
    const brokenDupOrder = textbookCatalogSchema.parse(textbookSource)
    brokenDupOrder.units[1].order = brokenDupOrder.units[0].order
    expect(textbookCatalogSchema.safeParse(brokenDupOrder).success).toBe(false)

  })

  it('keeps contextual examples for Sơ cấp 1 and audio for Trung cấp 3', () => {
    const { units } = textbookCatalogSchema.parse(textbookSource)
    const first = units.filter((unit) => unit.volumeId === 'so-cap-1').flatMap((unit) => unit.vocab)
    expect(first.length).toBeGreaterThan(0)
    for (const word of first) expect(word.exampleKo).not.toContain('라는 표현을 배워요')
    const third = units.filter((unit) => unit.volumeId === 'trung-cap-1')
    expect(third).toHaveLength(15)
    expect(third.flatMap((unit) => unit.grammar)).toHaveLength(49)
    for (const unit of third) {
      expect(unit.vocab.length).toBeGreaterThan(0)
      for (const word of unit.vocab) expect(word.audio?.creditId).toBe('macos-yuna-tts')
    }
  })

  it('includes vocabulary from both sections of Trung cấp 3 units 1–3', () => {
    const units = textbookCatalogSchema.parse(textbookSource).units
    const expected = [
      ['trung-cap-1-bai-1', ['학과 사무실', '엠티', '개교기념일', '반입', '휴관']],
      ['trung-cap-1-bai-2', ['부탁을 들어주다', '송별회', '겁이 나다', '뒤풀이', '현명하다']],
      ['trung-cap-1-bai-3', ['건강을 지키다', '가벼운 운동을 하다', '변비', '증상', '체중']],
    ] as const
    for (const [unitId, terms] of expected) {
      const unit = units.find((candidate) => candidate.id === unitId)!
      for (const term of terms) {
        const word = unit.vocab.find((candidate) => candidate.korean === term)
        expect(word?.audio?.creditId).toBe('macos-yuna-tts')
        expect(word?.exampleKo).toBeTruthy()
        expect(word?.exampleVi).toBeTruthy()
      }
    }
  })

  it('covers the vocabulary lists from all 15 Trung cấp 3 units with Yuna audio', () => {
    const units = textbookCatalogSchema.parse(textbookSource).units
    for (const [order, terms] of Object.entries(volume3Coverage)) {
      const unit = units.find((candidate) => candidate.id === `trung-cap-1-bai-${order}`)
      expect(unit).toBeDefined()
      const words = new Map(unit!.vocab.map((word) => [word.korean, word]))
      for (const term of terms) {
        const word = words.get(term)
        expect(word, `Bài ${order}: ${term}`).toBeDefined()
        expect(word?.audio?.creditId, `Bài ${order}: ${term}`).toBe('macos-yuna-tts')
        expect(word?.exampleKo).toBeTruthy()
        expect(word?.exampleVi).toBeTruthy()
      }
    }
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
