import { readFile, writeFile } from 'node:fs/promises'
import { parseArgs } from 'node:util'
import { catalogSchema } from '../src/schema.ts'
import { vocabCatalogSchema } from '../src/vocab-schema.ts'
import {
  GOOGLE_TTS_VOICE,
  createGoogleTtsCredit,
  getGcloudAccessToken,
  synthesizeKoreanMp3,
  writeJsonAtomic,
} from './tts-helper.mjs'

const credit = createGoogleTtsCredit()
const catalogPath = new URL('../data/catalog.json', import.meta.url)
const vocabPath = new URL('../data/vocab.json', import.meta.url)
const audioDirectory = new URL('../audio/', import.meta.url)

const { values: options } = parseArgs({
  options: {
    project: { type: 'string' },
    apply: { type: 'boolean' },
  },
})

const vocab = vocabCatalogSchema.parse(JSON.parse(await readFile(vocabPath, 'utf8')))
const recordings = vocab.items.map((item) => ({
  item,
  file: `ko-vocab-${item.id}.mp3`,
}))

if (options.apply) {
  if (!options.project) throw new Error('Supply --project with the Google Cloud project ID.')
  const token = getGcloudAccessToken()
  const catalog = catalogSchema.parse(JSON.parse(await readFile(catalogPath, 'utf8')))

  for (const { item, file } of recordings) {
    const mp3 = await synthesizeKoreanMp3(item.korean, { projectId: options.project, token })
    await writeFile(new URL(file, audioDirectory), mp3)
    item.audio = { src: file, creditId: credit.id }
  }

  if (!catalog.credits.some(({ id }) => id === credit.id)) {
    catalog.credits.push(credit)
  }
  catalogSchema.parse(catalog)
  vocabCatalogSchema.parse(vocab)
  await writeJsonAtomic(catalogPath, catalog)
  await writeJsonAtomic(vocabPath, vocab)
  console.log(`Generated ${recordings.length} vocabulary recordings with ${GOOGLE_TTS_VOICE}.`)
} else {
  for (const { item, file } of recordings) {
    console.log(`${item.id} (${item.korean}) → ${file}`)
  }
}
