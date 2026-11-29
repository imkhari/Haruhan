import { describe, expect, it } from 'vitest'
import { createLessonCatalog, getAlphabetGroups } from '@haru/learning'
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
    expect(lesson?.characters.map(({ glyph }) => glyph)).toEqual(['ㅏ', 'ㅓ', 'ㅗ', 'ㅜ', 'ㅡ', 'ㅣ', 'ㅑ', 'ㅕ', 'ㅛ', 'ㅠ'])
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
    const second = { ...first, id: 'other-lesson', slug: 'bai-khac', order: 8, groupId: 'sound-rules', [key]: first[key] }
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
    lesson.questions = lesson.questions.filter((question) => question.kind !== 'listening')
    for (const character of lesson.characters) delete character.audio
    expect(catalogSchema.safeParse(catalog).success).toBe(true)

    const review = { reviewer: 'Example Reviewer', reviewedOn: '2026-11-29' }
    lesson.characters[0].audio = { src: 'sample.wav', creditId: 'sample' }
    const credit = { id: 'sample', author: 'Example', sourceUrl: 'https://example.org/audio', license: 'Example', testOnly: true, review }
    const sampleCreditIndex = catalog.credits.push(credit) - 1
    expect(catalogSchema.safeParse(catalog).success).toBe(false)

    catalog.credits[sampleCreditIndex] = { ...credit, testOnly: false, review: undefined }
    expect(catalogSchema.safeParse(catalog).success).toBe(false)
    catalog.credits[sampleCreditIndex].review = review
    expect(catalogSchema.safeParse(catalog).success).toBe(true)
  })

  it('covers 21 vowels, 19 consonants and a syllable group in the preview', () => {
    const { groups, lessons } = catalogSchema.parse(source)
    const alphabet = getAlphabetGroups(groups ?? [], lessons)
    const entries = alphabet.flatMap(({ characters }) => characters)
    const glyphs = (kind: string) => new Set(entries.filter((item) => item.kind === kind).map(({ glyph }) => glyph))
    expect(glyphs('vowel').size).toBe(21)
    expect(glyphs('vowel').has('ㅒ')).toBe(true)
    expect(glyphs('vowel').has('ㅖ')).toBe(true)
    expect(glyphs('consonant').size).toBe(19)
    expect(alphabet.map(({ id }) => id)).toEqual([
      'basic-vowels', 'extended-vowels', 'basic-consonants', 'aspirated-tense', 'syllables-cv',
    ])
  })

  it('uses the same credited 아 recording for the vowel and CV examples', () => {
    const { lessons, credits } = catalogSchema.parse(source)
    const getAudio = (slug: string, glyph: string) => lessons.find((lesson) => lesson.slug === slug)
      ?.characters.find((character) => character.glyph === glyph)?.audio
    const vowelAudio = getAudio('nguyen-am-co-ban', 'ㅏ')
    expect(vowelAudio).toBeDefined()
    expect(getAudio('ghep-am-tiet-cv', '아')).toEqual(vowelAudio)
    if (credits.find(({ id }) => id === vowelAudio?.creditId)?.synthetic) {
      const letters = lessons.flatMap(({ characters }) => characters)
        .filter(({ kind }) => kind === 'vowel' || kind === 'consonant')
      expect(letters).toHaveLength(40)
      expect(letters.every(({ audio }) => audio?.creditId === vowelAudio?.creditId)).toBe(true)
      expect(getAudio('ghep-am-tiet-cv', '가')).toEqual(getAudio('phu-am-co-ban', 'ㄱ'))
    } else {
      expect(vowelAudio).toEqual({ src: 'ko-a.mp3', creditId: 'commons-ko-a' })
      expect(getAudio('nguyen-am-co-ban', 'ㅣ')?.src).toBe('ko-i.mp3')
      expect(getAudio('ghep-am-tiet-cv', '가')?.src).toBe('ko-ga.mp3')
    }

    for (const [slug, glyph, file] of [
      ['patchim-va-am-tiet-cvc', '각', 'ko-gak.mp3'],
      ['patchim-va-am-tiet-cvc', '간', 'ko-gan.mp3'],
      ['quy-tac-phat-am-co-ban', '좋다', 'ko-jota.mp3'],
    ]) {
      const audio = getAudio(slug, glyph)
      expect(audio?.src).toBe(file)
      expect(credits.find(({ id }) => id === audio?.creditId)).toMatchObject({
        author: 'HappyMidnight', license: 'CC BY-SA 4.0',
      })
    }
  })

  it('checks group IDs and their sequence against lesson order', () => {
    const catalog = draft()
    catalog.lessons[1].groupId = 'nonexistent'
    expect(catalogSchema.safeParse(catalog).success).toBe(false)
    catalog.lessons[1].groupId = 'sound-rules'
    expect(catalogSchema.safeParse(catalog).success).toBe(false)
    catalog.lessons[1].groupId = 'extended-vowels'
    catalog.groups![0].order = catalog.groups![1].order
    expect(catalogSchema.safeParse(catalog).success).toBe(false)
  })

  it('validates listening references and syllable options', () => {
    const catalog = draft()
    const first = catalog.lessons[0]
    const listening = first.questions.find((question) => question.kind === 'listening')!
    listening.audioCharacterId = 'eo'
    expect(catalogSchema.safeParse(catalog).success).toBe(false)
    listening.audioCharacterId = 'a'
    const listeningCredit = catalog.credits.find(({ id }) => id === first.characters[0].audio?.creditId)!
    listeningCredit.testOnly = true
    expect(catalogSchema.safeParse(catalog).success).toBe(false)
    listeningCredit.testOnly = false
    catalog.lessons[4].characters[0].glyph = 'ㄱ'
    expect(catalogSchema.safeParse(catalog).success).toBe(false)
  })

  it('normalizes decomposed text to NFC', () => {
    const catalog = draft()
    catalog.lessons[0].titleVi = 'Nguyên âm'.normalize('NFD')
    catalog.lessons[0].characters[0].nameKo = '아'.normalize('NFD')
    const parsed = catalogSchema.parse(catalog)
    expect(parsed.lessons[0].titleVi).toBe('Nguyên âm')
    expect(parsed.lessons[0].characters[0].nameKo).toBe('아')
  })
})
