import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { parseArgs } from 'node:util'
import { catalogSchema } from '../src/schema.ts'
import {
  GOOGLE_TTS_VOICE,
  createGoogleTtsCredit,
  getGcloudAccessToken,
  synthesizeKoreanMp3,
  writeJsonAtomic,
} from './tts-helper.mjs'

const credit = createGoogleTtsCredit()
const vowels = 'ㅏㅓㅗㅜㅡㅣㅑㅕㅛㅠㅐㅒㅔㅖㅘㅙㅚㅝㅞㅟㅢ'
const consonants = 'ㄱㄴㄷㄹㅁㅂㅅㅇㅈㅎㅋㅌㅍㅊㄲㄸㅃㅆㅉ'
const audition = new Set('아 어 으 이 가 카 까 다 타 따'.split(' '))
const catalogPath = new URL('../data/catalog.json', import.meta.url)
const audioDirectory = new URL('../audio/', import.meta.url)

const { values: options } = parseArgs({
  options: {
    project: { type: 'string' },
    samples: { type: 'string' },
    apply: { type: 'boolean' },
  },
})
if (options.samples && options.apply) throw new Error('Choose --samples or --apply.')

const catalog = catalogSchema.parse(JSON.parse(await readFile(catalogPath, 'utf8')))
const alphabet = catalog.lessons.flatMap((lesson) => lesson.characters
  .filter(({ kind }) => kind === 'vowel' || kind === 'consonant')
  .map((character) => ({ lesson, character })))

const expected = [...vowels, ...consonants].sort().join('')
if (alphabet.map(({ character }) => character.glyph).sort().join('') !== expected ||
    alphabet.some(({ character }) => !/^[가-힣]$/u.test(character.example ?? ''))) {
  throw new Error('Expected 40 Hangeul letters with a single Hangul syllable example for each.')
}

const recordings = new Map(alphabet.map(({ character }) => {
  const input = character.example
  const file = `ko-neural2-a-${input.codePointAt(0).toString(16)}.mp3`
  return [input, file]
}))

if (options.samples || options.apply) {
  if (!options.project) throw new Error('Supply --project with the Google Cloud project ID.')
  const token = getGcloudAccessToken()

  const generated = new Map()
  for (const [syllable, file] of recordings) {
    if (options.apply || audition.has(syllable)) {
      generated.set(file, await synthesizeKoreanMp3(syllable, { projectId: options.project, token }))
    }
  }

  if (options.samples) {
    await mkdir(options.samples, { recursive: true })
    for (const [file, audio] of generated) await writeFile(join(options.samples, file), audio)
  } else {
    const changedLessons = new Set()
    function applyRecording(lesson, character, syllable) {
      const src = recordings.get(syllable)
      if (character.audio?.src === src && character.audio.creditId === credit.id) return
      character.audio = { src, creditId: credit.id }
      changedLessons.add(lesson)
    }

    for (const { lesson, character } of alphabet) applyRecording(lesson, character, character.example)
    for (const lesson of catalog.lessons.filter(({ groupId }) => groupId === 'syllables-cv')) {
      for (const character of lesson.characters.filter(({ glyph }) => recordings.has(glyph))) {
        applyRecording(lesson, character, character.glyph)
      }
    }
    for (const lesson of changedLessons) lesson.contentVersion++

    if (!catalog.credits.some(({ id }) => id === credit.id)) catalog.credits.push(credit)
    catalogSchema.parse(catalog)
    for (const [file, audio] of generated) await writeFile(new URL(file, audioDirectory), audio)
    await writeJsonAtomic(catalogPath, catalog)
  }
  console.log(`Generated ${generated.size} Hangeul recordings with ${GOOGLE_TTS_VOICE}.`)
} else {
  for (const { character } of alphabet) console.log(`${character.glyph} → ${character.example} → ${recordings.get(character.example)}`)
}
