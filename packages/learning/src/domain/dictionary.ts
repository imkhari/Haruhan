/** Dictionary results are read-only source data, separate from learning progress. */
export interface DictionarySense {
  readonly order: number
  readonly definitionKo: string
  readonly meaningVi: string
  readonly definitionVi: string
}
export interface DictionaryEntry {
  readonly id: string
  readonly word: string
  readonly pronunciation: string
  readonly origin: string
  readonly partOfSpeech: string
  readonly level: string
  readonly sourceUrl: string
  readonly senses: readonly DictionarySense[]
}
export interface DictionaryResults {
  readonly query: string
  readonly page: number
  readonly total: number
  readonly entries: readonly DictionaryEntry[]
}
export function normalizeDictionaryQuery(query: string): string {
  return query.normalize('NFC').trim().replace(/\s+/g, ' ')
}
