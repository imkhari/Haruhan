import { execFileSync } from 'node:child_process'
import { mkdir, readFile, rm, stat } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { catalogSchema } from '../src/schema.ts'
import { textbookCatalogSchema } from '../src/textbook-schema.ts'
import { vocabCatalogSchema } from '../src/vocab-schema.ts'
import { writeJsonAtomic } from './tts-helper.mjs'

const YUNA_CREDIT_ID = 'macos-yuna-tts'
const YUNA_CREDIT = {
  id: YUNA_CREDIT_ID,
  author: 'Apple macOS Speech Synthesis (Yuna ko_KR)',
  sourceUrl: 'https://support.apple.com/guide/mac-help/change-the-voice-your-mac-uses-to-speak-text-mchlp2290/mac',
  license: 'Tổng hợp cục bộ macOS (kiểm thử nội bộ)',
  changes: 'Tổng hợp giọng Yuna (ko_KR) qua say + afconvert AAC .m4a.',
  synthetic: true,
}

const catalogPath = new URL('../data/catalog.json', import.meta.url)
const vocabPath = new URL('../data/vocab.json', import.meta.url)
const textbookPath = new URL('../data/textbook.json', import.meta.url)
const audioDir = fileURLToPath(new URL('../audio/', import.meta.url))

const missingOnly = process.argv.includes('--missing-only')

async function hasValidAudio(fileName) {
  try {
    const info = await stat(join(audioDir, fileName))
    return info.isFile() && info.size >= 1500
  } catch {
    return false
  }
}

async function synthesizeYunaM4a(text, outputFileName) {
  const outputPath = join(audioDir, outputFileName)
  const tempAiff = join(tmpdir(), `haru-yuna-${process.pid}-${Date.now()}.aiff`)
  try {
    execFileSync('say', ['-v', 'Yuna', text, '-o', tempAiff])
    execFileSync('afconvert', ['-f', 'm4af', '-d', 'aac', tempAiff, outputPath])
    const info = await stat(outputPath)
    if (!info.isFile() || info.size < 1500) {
      throw new Error(`Invalid or silent M4A output (${info.size} bytes) for "${text}": ${outputFileName}`)
    }
  } finally {
    await rm(tempAiff, { force: true })
  }
}

await mkdir(audioDir, { recursive: true })

const catalog = catalogSchema.parse(JSON.parse(await readFile(catalogPath, 'utf8')))
const vocab = vocabCatalogSchema.parse(JSON.parse(await readFile(vocabPath, 'utf8')))
const textbook = textbookCatalogSchema.parse(JSON.parse(await readFile(textbookPath, 'utf8')))

const syllableRecordings = new Map()
const changedLessons = new Set()
const alphabet = catalog.lessons.flatMap((lesson) => lesson.characters
  .filter(({ kind }) => kind === 'vowel' || kind === 'consonant')
  .map((character) => ({ lesson, character })))

let generatedHangeul = 0
for (const { lesson, character } of alphabet) {
  const syllable = character.example
  if (!syllable) continue

  let audioRef = syllableRecordings.get(syllable)
  if (!audioRef) {
    const fileName = `ko-yuna-${syllable.codePointAt(0).toString(16)}.m4a`
    if (!missingOnly || !(await hasValidAudio(fileName))) {
      await synthesizeYunaM4a(syllable, fileName)
      generatedHangeul++
    }
    audioRef = { src: fileName, creditId: YUNA_CREDIT_ID }
    syllableRecordings.set(syllable, audioRef)
  }

  if (character.audio?.src !== audioRef.src || character.audio.creditId !== audioRef.creditId) {
    character.audio = audioRef
    changedLessons.add(lesson)
  }
}

for (const lesson of catalog.lessons.filter(({ groupId }) => groupId === 'syllables-cv')) {
  for (const character of lesson.characters) {
    const match = syllableRecordings.get(character.glyph)
    if (match && (character.audio?.src !== match.src || character.audio.creditId !== match.creditId)) {
      character.audio = match
      changedLessons.add(lesson)
    }
  }
}

for (const lesson of changedLessons) {
  lesson.contentVersion++
}

let generatedVocab = 0
for (const item of vocab.items) {
  if (item.audio && item.audio.creditId !== YUNA_CREDIT_ID) continue
  const fileName = `ko-yuna-vocab-${item.id}.m4a`
  if (!missingOnly || !(await hasValidAudio(fileName))) {
    await synthesizeYunaM4a(item.korean, fileName)
    generatedVocab++
  }
  item.audio = { src: fileName, creditId: YUNA_CREDIT_ID }
}

let generatedTextbook = 0
for (const unit of textbook.units) {
  for (const word of unit.vocab) {
    if (word.audio && word.audio.creditId !== YUNA_CREDIT_ID) continue
    const fileName = `ko-yuna-tb-${word.id}.m4a`
    if (!missingOnly || !(await hasValidAudio(fileName))) {
      await synthesizeYunaM4a(word.korean, fileName)
      generatedTextbook++
    }
    word.audio = { src: fileName, creditId: YUNA_CREDIT_ID }
  }
}

if (!catalog.credits.some(({ id }) => id === YUNA_CREDIT_ID)) {
  catalog.credits.push(YUNA_CREDIT)
}

catalogSchema.parse(catalog)
vocabCatalogSchema.parse(vocab)
textbookCatalogSchema.parse(textbook)
await writeJsonAtomic(catalogPath, catalog)
await writeJsonAtomic(vocabPath, vocab)
await writeJsonAtomic(textbookPath, textbook)

console.log(`Synthesized ${generatedHangeul} Hangeul, ${generatedVocab} vocab, and ${generatedTextbook} textbook M4A files using macOS Yuna.`)
