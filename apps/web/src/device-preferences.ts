import { normalizeLearningPreferences, type LearningPreferences } from '@haru/learning'
const key = 'haru.devicePreferences.v1'
export async function readDevicePreferences(): Promise<LearningPreferences> {
  try { return normalizeLearningPreferences(JSON.parse(localStorage.getItem(key) ?? '{}')) } catch { return normalizeLearningPreferences() }
}
export async function saveDevicePreferences(preferences: LearningPreferences): Promise<void> {
  localStorage.setItem(key, JSON.stringify(preferences))
}
