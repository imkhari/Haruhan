import { describe, expect, it } from 'vitest'
import { createLessonCatalog } from '@haru/learning'
import source from '../data/catalog.json'
import { catalogSchema } from '../src/schema'

function draft() {
  const catalog = catalogSchema.parse(source)
  for (const lesson of catalog.lessons) {
    lesson.status = 'draft'
    delete lesson.review
  }
  return catalog
}

describe('Hangeul catalog', () => {
  it('validates the first lesson and the current Vietnamese learning goal', () => {
    const { lessons } = catalogSchema.parse(source)
    const lesson = createLessonCatalog(lessons).findBySlug('nguyen-am-co-ban')
    expect(lesson?.characters.map(({ glyph }) => glyph)).toEqual(['ㅏ', 'ㅓ', 'ㅗ', 'ㅜ'])
    expect(createLessonCatalog(lessons).findBySlug('khong-ton-tai')).toBeUndefined()
  })

  it('lists lessons in order without changing the input', () => {
    const [first] = draft().lessons
    const later = { ...first, slug: 'bai-sau', order: 2 }
    const catalog = createLessonCatalog([later, first])
    expect(catalog.list().map(({ slug }) => slug)).toEqual([first.slug, later.slug])
    expect(createLessonCatalog([]).list()).toEqual([])
  })

  it.each(['id', 'slug', 'order'] as const)('rejects a duplicate lesson %s', (key) => {
    const catalog = draft()
    const [first] = catalog.lessons
    const second = { ...first, id: 'other-lesson', slug: 'bai-khac', order: 2, [key]: first[key] }
    catalog.lessons.push(second)
    expect(catalogSchema.safeParse(catalog).success).toBe(false)
  })

  it('rejects an invalid correct option and an unknown character option', () => {
    const catalog = draft()
    const [question] = catalog.lessons[0].questions
    question.correctOptionId = 'missing-option'
    question.options[0].characterId = 'missing-character'
    const result = catalogSchema.safeParse(catalog)
    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error.issues.map((issue) => issue.path.at(-1))).toEqual(
        expect.arrayContaining(['characterId', 'correctOptionId']),
      )
    }
  })

  it('rejects audio without credit or a safe file name', () => {
    const catalog = draft()
    const [character] = catalog.lessons[0].characters
    character.audio = { src: 'sample.wav', creditId: 'missing' }
    expect(catalogSchema.safeParse(catalog).success).toBe(false)
    character.audio.src = '../sample.wav'
    expect(catalogSchema.safeParse(catalog).success).toBe(false)
  })

  it('requires a review for a published lesson and rejects audio test fixtures', () => {
    const catalog = draft()
    const [lesson] = catalog.lessons
    lesson.status = 'published'
    expect(catalogSchema.safeParse(catalog).success).toBe(false)
    lesson.review = { reviewer: 'Example Reviewer', reviewedOn: '2026-11-29' }
    delete lesson.characters[0].audio
    expect(catalogSchema.safeParse(catalog).success).toBe(true)

    const review = { reviewer: 'Example Reviewer', reviewedOn: '2026-11-29' }
    lesson.characters[0].audio = { src: 'sample.wav', creditId: 'sample' }
    const credit = { id: 'sample', author: 'Example', sourceUrl: 'https://example.org/audio', license: 'Example', testOnly: true, review }
    catalog.credits = [credit]
    expect(catalogSchema.safeParse(catalog).success).toBe(false)

    catalog.credits[0] = { ...credit, testOnly: false, review: undefined }
    expect(catalogSchema.safeParse(catalog).success).toBe(false)
    catalog.credits[0].review = review
    expect(catalogSchema.safeParse(catalog).success).toBe(true)
  })

  it('normalizes decomposed text to NFC', () => {
    const catalog = draft()
    catalog.lessons[0].titleVi = 'Nguyên âm'.normalize('NFD')
    expect(catalogSchema.parse(catalog).lessons[0].titleVi).toBe('Nguyên âm')
  })
})
