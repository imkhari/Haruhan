import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

interface LessonIdJson {
  readonly lessons: ReadonlyArray<{ readonly id: string }>
}

interface VocabJson {
  readonly items: ReadonlyArray<{ readonly id: string; readonly topicId: string }>
}

interface TextbookJson {
  readonly units: ReadonlyArray<{
    readonly id: string
    readonly vocab: ReadonlyArray<{ readonly id: string }>
  }>
}

export interface ValidCatalogIndex {
  readonly lessonIds: ReadonlySet<string>
  readonly vocabTopicById: ReadonlyMap<string, string>
  readonly textbookUnitIds: ReadonlySet<string>
  readonly textbookUnitVocabById: ReadonlyMap<string, string>
  readonly textbookVocabIdsByUnit: ReadonlyMap<string, readonly string[]>
}

export function loadCatalogIndex(options?: { readonly includeTestFixtures?: boolean }): ValidCatalogIndex {
  const includeFixtures = options?.includeTestFixtures ?? process.env.NODE_ENV !== 'production'

  const mainCatalog = JSON.parse(
    readFileSync(fileURLToPath(new URL('../../../packages/content/data/catalog.json', import.meta.url)), 'utf8'),
  ) as LessonIdJson

  const lessonIds = new Set(mainCatalog.lessons.map((lesson) => lesson.id))

  if (includeFixtures) {
    const e2eCatalog = JSON.parse(
      readFileSync(fileURLToPath(new URL('../../../packages/content/fixtures/e2e/catalog.json', import.meta.url)), 'utf8'),
    ) as LessonIdJson
    for (const lesson of e2eCatalog.lessons) {
      lessonIds.add(lesson.id)
    }
  }

  const vocabCatalog = JSON.parse(
    readFileSync(fileURLToPath(new URL('../../../packages/content/data/vocab.json', import.meta.url)), 'utf8'),
  ) as VocabJson
  const vocabTopicById = new Map(vocabCatalog.items.map((item) => [item.id, item.topicId]))

  const textbookCatalog = JSON.parse(
    readFileSync(fileURLToPath(new URL('../../../packages/content/data/textbook.json', import.meta.url)), 'utf8'),
  ) as TextbookJson
  const textbookUnitIds = new Set<string>()
  const textbookUnitVocabById = new Map<string, string>()
  const textbookVocabIdsByUnit = new Map<string, readonly string[]>()
  for (const unit of textbookCatalog.units) {
    textbookUnitIds.add(unit.id)
    const vocabIds: string[] = []
    for (const word of unit.vocab) {
      textbookUnitVocabById.set(word.id, unit.id)
      vocabIds.push(word.id)
    }
    textbookVocabIdsByUnit.set(unit.id, vocabIds)
  }

  return {
    lessonIds,
    vocabTopicById,
    textbookUnitIds,
    textbookUnitVocabById,
    textbookVocabIdsByUnit,
  }
}
