import { describe, expect, it } from 'vitest'
import { normalizeGrammarSearch, searchGrammar } from '../src/domain/grammar-search'
import catalog from '../../content/data/textbook.json'

describe('grammar search', () => {
  it('normalizes Vietnamese accents and Unicode Hangul', () => {
    expect(normalizeGrammarSearch('  Kính   ngữ ')).toBe('kinh ngu')
    expect(normalizeGrammarSearch('가')).toBe('가')
  })
  it('finds Korean patterns and Vietnamese descriptions in the catalog', () => {
    expect(searchGrammar(catalog.units as Parameters<typeof searchGrammar>[0], '은/는').length).toBeGreaterThan(0)
    expect(searchGrammar(catalog.units as Parameters<typeof searchGrammar>[0], 'kinh trong').length).toBeGreaterThan(0)
    expect(searchGrammar(catalog.units as Parameters<typeof searchGrammar>[0], 'zzzzzz')).toEqual([])
    expect(searchGrammar(catalog.units as Parameters<typeof searchGrammar>[0], '  ')).toEqual([])
  })
})
