import type { TextbookUnit } from './textbook'

/** Normalizes Vietnamese and Korean text for accent-insensitive catalog searches. */
export function normalizeGrammarSearch(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, (character) => character === 'Đ' ? 'D' : 'd').toLocaleLowerCase().replace(/\s+/g, ' ').trim().normalize('NFC')
}

export function searchGrammar(units: readonly TextbookUnit[], query: string) {
  const term = normalizeGrammarSearch(query)
  if (!term) return []
  return units.flatMap((unit) => unit.grammar.filter((point) =>
    [point.pattern, point.titleVi, point.explanationVi, ...point.examples.flatMap((example) => [example.korean, example.vietnamese])]
      .some((text) => normalizeGrammarSearch(text).includes(term)),
  ).map((point) => ({ unit, point })))
}
