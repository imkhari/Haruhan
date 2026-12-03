import {
  normalizeLearningPreferences,
  type LearningPreferences,
  type LearningPreferencesInput,
} from '../domain/preferences'

/**
 * Port implemented by platform HTTP adapters (`apps/web`, `apps/mobile`)
 * against the server PostgreSQL backend.
 */
export interface PreferencesRepository {
  getPreferences(): Promise<LearningPreferences>
  savePreferences(input: LearningPreferencesInput): Promise<LearningPreferences>
}

export function createGetLearningPreferences(repository: PreferencesRepository) {
  return {
    execute: async (): Promise<LearningPreferences> => {
      const stored = await repository.getPreferences()
      return normalizeLearningPreferences(stored)
    },
  }
}

export function createUpdateLearningPreferences(repository: PreferencesRepository) {
  return {
    execute: async (input: LearningPreferencesInput): Promise<LearningPreferences> => {
      const normalized = normalizeLearningPreferences(input)
      const saved = await repository.savePreferences({
        showRomanization: normalized.showRomanization,
        audioSpeed: normalized.audioSpeed,
        textScale: normalized.textScale,
        theme: normalized.theme,
        accentColor: normalized.accentColor,
        interfaceFont: normalized.interfaceFont,
      })
      return normalizeLearningPreferences(saved)
    },
  }
}
