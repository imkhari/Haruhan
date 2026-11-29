import { execFileSync } from 'node:child_process'
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { parseArgs } from 'node:util'
import { catalogSchema } from '../src/schema.ts'

const voice = 'ko-KR-Neural2-A'
const credit = {
  id: 'google-cloud-neural2-a',
  author: 'Google Cloud Text-to-Speech',
  sourceUrl: 'https://docs.cloud.google.com/text-to-speech/docs/list-voices-and-types',
  license: 'Điều khoản Google Cloud',
  licenseUrl: 'https://cloud.google.com/terms',
  changes: `Tổng hợp từ âm tiết mẫu bằng giọng ${voice}.`,
  synthetic: true,
}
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
    alphabet.some(({ lesson, character }) => lesson.status !== 'draft' || !/^[가-힣]$/u.test(character.example ?? ''))) {
  throw new Error('Expected 40 draft letters with a single Hangul syllable for each.')
}

const recordings = new Map(alphabet.map(({ character }) => {
  const input = character.example
  const file = `ko-neural2-a-${input.codePointAt(0).toString(16)}.mp3`
  return [input, file]
}))

if (options.samples || options.apply) {
  if (!options.project) throw new Error('Supply --project with the Google Cloud project ID.')
  const token = execFileSync('gcloud', ['auth', 'print-access-token'], { encoding: 'utf8' }).trim()

  async function synthesize(syllable) {
    const response = await fetch('https://texttospeech.googleapis.com/v1/text:synthesize', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'x-goog-user-project': options.project,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        input: { text: syllable },
        voice: { languageCode: 'ko-KR', name: voice },
        audioConfig: { audioEncoding: 'MP3' },
      }),
      signal: AbortSignal.timeout(30_000),
    })
    const result = await response.json()
    if (!response.ok) {
      throw new Error(`Google Cloud TTS reported ${response.status}: ${result.error?.message ?? 'unknown error'}`)
    }
    if (typeof result.audioContent !== 'string') throw new Error(`No audio returned for ${syllable}.`)
    const audio = Buffer.from(result.audioContent, 'base64')
    const hasMp3Header = audio.subarray(0, 3).toString() === 'ID3' ||
      (audio[0] === 0xff && (audio[1] & 0xe0) === 0xe0)
    if (!hasMp3Header || audio.length < 512) throw new Error(`Invalid MP3 returned for ${syllable}.`)
    return audio
  }

  const generated = new Map()
  for (const [syllable, file] of recordings) {
    if (options.apply || audition.has(syllable)) {
      generated.set(file, await synthesize(syllable))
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
    for (const lesson of catalog.lessons.filter(({ groupId, status }) => groupId === 'syllables-cv' && status === 'draft')) {
      for (const character of lesson.characters.filter(({ glyph }) => recordings.has(glyph))) {
        applyRecording(lesson, character, character.glyph)
      }
    }
    for (const lesson of changedLessons) lesson.contentVersion++

    if (!catalog.credits.some(({ id }) => id === credit.id)) catalog.credits.push(credit)
    catalogSchema.parse(catalog)
    for (const [file, audio] of generated) await writeFile(new URL(file, audioDirectory), audio)
    const pending = new URL(`../data/catalog.json.${process.pid}.tmp`, import.meta.url)
    try {
      await writeFile(pending, `${JSON.stringify(catalog, null, 2)}\n`)
      await rename(pending, catalogPath)
    } finally {
      await rm(pending, { force: true })
    }
  }
  console.log(`Generated ${generated.size} recordings with ${voice}.`)
} else {
  for (const { character } of alphabet) console.log(`${character.glyph} → ${character.example} → ${recordings.get(character.example)}`)
  console.log(`40 letters, ${recordings.size} distinct syllables, ${voice}.`)
}
