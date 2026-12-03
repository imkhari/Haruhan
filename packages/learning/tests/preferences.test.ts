import { describe, expect, it, vi } from 'vitest'
import {
  createGetLearningPreferences,
  createUpdateLearningPreferences,
  DEFAULT_LEARNING_PREFERENCES,
  normalizeLearningPreferences,
  type LearningPreferences,
  type PreferencesRepository,
} from '../src/index'

describe('Learning preferences domain and use cases', () => {
  it('normalizes partial or invalid preference values back to domain defaults', () => {
    expect(normalizeLearningPreferences()).toEqual(DEFAULT_LEARNING_PREFERENCES)
    expect(
      normalizeLearningPreferences({
        showRomanization: false,
        audioSpeed: 99 as unknown as 1,
        textScale: 'huge' as unknown as 'default',
      }),
    ).toEqual({
      ...DEFAULT_LEARNING_PREFERENCES,
      showRomanization: false,
      audioSpeed: 1,
      textScale: 'default',
    })
  })

  it('loads and updates learning preferences through the repository port cleanly', async () => {
    let current: LearningPreferences = { ...DEFAULT_LEARNING_PREFERENCES }
    const saveSpy = vi.fn(async (input) => {
      current = { ...input, updatedAt: '2026-11-29T05:00:00.000Z' }
      return current
    })
    const repo: PreferencesRepository = {
      async getPreferences() {
        return current
      },
      savePreferences: saveSpy,
    }

    const getPreferences = createGetLearningPreferences(repo)
    const updatePreferences = createUpdateLearningPreferences(repo)

    expect(await getPreferences.execute()).toEqual(DEFAULT_LEARNING_PREFERENCES)

    const updated = await updatePreferences.execute({
      ...DEFAULT_LEARNING_PREFERENCES,
      showRomanization: false,
      audioSpeed: 0.8,
      textScale: 'large',
    })

    expect(saveSpy).toHaveBeenCalledWith({
      ...DEFAULT_LEARNING_PREFERENCES,
      showRomanization: false,
      audioSpeed: 0.8,
      textScale: 'large',
    })
    expect(updated).toEqual({
      ...DEFAULT_LEARNING_PREFERENCES,
      showRomanization: false,
      audioSpeed: 0.8,
      textScale: 'large',
      updatedAt: '2026-11-29T05:00:00.000Z',
    })
  })
})

it('normalizes legacy appearance, validates choices and follows the system theme', async () => {
  const { appearanceTokens } = await import('../src/index')
  const legacy = normalizeLearningPreferences({ showRomanization: false })
  expect(legacy).toMatchObject({ theme: 'light', accentColor: 'cyan', interfaceFont: 'noto' })
  expect(normalizeLearningPreferences({ theme: 'invalid' as 'light' }).theme).toBe('light')
  expect(appearanceTokens({ ...legacy, theme: 'system' }, true).dark).toBe(true)
  expect(appearanceTokens({ ...legacy, theme: 'light' }, true).dark).toBe(false)
  expect(appearanceTokens({ ...legacy, accentColor: 'purple' }, false).brand).toBe('#7e22ce')
})

it('derives paper, grid and book shades for every accent with legible cover text', async () => {
  const { appearanceTokens, ACCENT_OPTIONS } = await import('../src/index')
  const luminance = (hex: string) => [1,3,5].map(at => parseInt(hex.slice(at,at+2),16)/255).map(n => n <= .04045 ? n/12.92 : ((n+.055)/1.055)**2.4).reduce((sum,n,i)=>sum+n*[.2126,.7152,.0722][i],0)
  const contrast = (a: string,b: string) => { const x=luminance(a),y=luminance(b); return (Math.max(x,y)+.05)/(Math.min(x,y)+.05) }
  const papers = new Set<string>()
  for (const accentColor of ACCENT_OPTIONS) {
    for (const theme of ['light','dark'] as const) {
      const tokens = appearanceTokens({ ...DEFAULT_LEARNING_PREFERENCES, accentColor, theme }, false)
      papers.add(tokens.paper)
      expect(tokens.grid).not.toBe(tokens.paper)
      expect(contrast(tokens.ink, tokens.paper)).toBeGreaterThanOrEqual(4.5)
      for(const [index,cover] of tokens.covers.entries()) expect(contrast(index < 3 ? '#172930' : '#ffffff', cover)).toBeGreaterThanOrEqual(4.5)
    }
  }
  expect(papers.size).toBe(14)
})
