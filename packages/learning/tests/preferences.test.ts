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
      showRomanization: false,
      audioSpeed: 0.8,
      textScale: 'large',
    })

    expect(saveSpy).toHaveBeenCalledWith({
      showRomanization: false,
      audioSpeed: 0.8,
      textScale: 'large',
    })
    expect(updated).toEqual({
      showRomanization: false,
      audioSpeed: 0.8,
      textScale: 'large',
      updatedAt: '2026-11-29T05:00:00.000Z',
    })
  })
})
