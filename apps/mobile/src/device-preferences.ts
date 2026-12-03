import * as SecureStore from 'expo-secure-store'
import { normalizeLearningPreferences, type LearningPreferences } from '@haru/learning'
const key = 'haru.devicePreferences.v1'
export async function readDevicePreferences(): Promise<LearningPreferences> {
  try { return normalizeLearningPreferences(JSON.parse(await SecureStore.getItemAsync(key) ?? '{}')) } catch { return normalizeLearningPreferences() }
}
export async function saveDevicePreferences(preferences: LearningPreferences): Promise<void> {
  await SecureStore.setItemAsync(key, JSON.stringify(preferences))
}
