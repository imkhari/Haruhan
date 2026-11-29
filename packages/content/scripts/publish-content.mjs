import { readFile } from 'node:fs/promises'
import { parseArgs } from 'node:util'
import { catalogSchema } from '../src/schema.ts'
import { vocabCatalogSchema } from '../src/vocab-schema.ts'
import { writeJsonAtomic } from './tts-helper.mjs'

const { values: options } = parseArgs({
  options: {
    reviewer: { type: 'string' },
    date: { type: 'string' },
  },
})

const reviewer = options.reviewer?.trim()
const reviewedOn = options.date?.trim() || new Date().toISOString().slice(0, 10)
if (!reviewer) {
  throw new Error('Supply --reviewer "<name>".')
}

const review = { reviewer, reviewedOn }
const catalogPath = new URL('../data/catalog.json', import.meta.url)
const vocabPath = new URL('../data/vocab.json', import.meta.url)

const catalog = catalogSchema.parse(JSON.parse(await readFile(catalogPath, 'utf8')))
const vocab = vocabCatalogSchema.parse(JSON.parse(await readFile(vocabPath, 'utf8')))

for (const credit of catalog.credits) {
  if (!credit.testOnly) {
    credit.review = review
  }
}

for (const lesson of catalog.lessons) {
  lesson.status = 'published'
  lesson.review = review
}

for (const item of vocab.items) {
  item.status = 'published'
  item.review = review
}

catalogSchema.parse(catalog)
vocabCatalogSchema.parse(vocab)

await writeJsonAtomic(catalogPath, catalog)
await writeJsonAtomic(vocabPath, vocab)

console.log(`Published ${catalog.lessons.length} Hangeul lessons and ${vocab.items.length} vocab items (reviewer: ${reviewer}, date: ${reviewedOn}).`)
