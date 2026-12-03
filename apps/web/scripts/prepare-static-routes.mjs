import { copyFile, mkdir } from 'node:fs/promises'
import { lessons, textbookUnits, textbookVolumes } from '../../../packages/content/generated/published/catalog.ts'

const dist = new URL('../dist/', import.meta.url)
const entry = new URL('index.html', dist)
const routes = [
  'learn',
  'account',
  'support',
  'alphabet',
  'vocab',
  'grammar',
  'review',
  'dictionary',
  ...lessons.map(({ slug }) => `learn/hangeul/${slug}`),
  ...textbookVolumes.map(({ slug }) => `textbook/${slug}`),
  ...textbookUnits.map(({ volumeId, slug }) => `textbook/${volumeId}/${slug}`),
]

// Pre-materialize entry points for directory-index hosts. The 404 document lets
// React Router render its own missing-page screen on hosts that support it.
await Promise.all([
  copyFile(entry, new URL('404.html', dist)),
  ...routes.map(async (route) => {
    const directory = new URL(`${route}/`, dist)
    await mkdir(directory, { recursive: true })
    await copyFile(entry, new URL('index.html', directory))
  }),
])
