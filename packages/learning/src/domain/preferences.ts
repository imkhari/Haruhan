/** Supported playback speeds for Hangeul pronunciation audio. */
export type AudioSpeed = 0.8 | 1 | 1.25

/** Supported display scales for Korean glyphs during study. */
export type TextScale = 'default' | 'large'

/** Pure domain model for a learner's study preferences. */
export interface LearningPreferences {
  readonly showRomanization: boolean
  readonly audioSpeed: AudioSpeed
  readonly textScale: TextScale
  readonly updatedAt?: string
}

/** Mutable input fields persisted for learning preferences. */
export type LearningPreferencesInput = Pick<
  LearningPreferences,
  'showRomanization' | 'audioSpeed' | 'textScale'
>

/** Canonical options exposed in UI controls and validated by the API boundary. */
export const AUDIO_SPEED_OPTIONS: readonly AudioSpeed[] = [0.8, 1, 1.25]
export const TEXT_SCALE_OPTIONS: readonly TextScale[] = ['default', 'large']

/** Safe baseline preferences for a new learner session. */
export const DEFAULT_LEARNING_PREFERENCES: LearningPreferences = {
  showRomanization: true,
  audioSpeed: 1,
  textScale: 'default',
}

export function isValidAudioSpeed(value: unknown): value is AudioSpeed {
  return value === 0.8 || value === 1 || value === 1.25
}

export function isValidTextScale(value: unknown): value is TextScale {
  return value === 'default' || value === 'large'
}

/**
 * Coerces partial preference inputs into valid domain defaults while
 * preserving valid timestamps when provided by a repository.
 */
export function normalizeLearningPreferences(
  input?: Partial<LearningPreferences> | null,
): LearningPreferences {
  const showRomanization =
    typeof input?.showRomanization === 'boolean'
      ? input.showRomanization
      : DEFAULT_LEARNING_PREFERENCES.showRomanization
  const audioSpeed = isValidAudioSpeed(input?.audioSpeed)
    ? input.audioSpeed
    : DEFAULT_LEARNING_PREFERENCES.audioSpeed
  const textScale = isValidTextScale(input?.textScale)
    ? input.textScale
    : DEFAULT_LEARNING_PREFERENCES.textScale

  return input?.updatedAt
    ? { showRomanization, audioSpeed, textScale, updatedAt: input.updatedAt }
    : { showRomanization, audioSpeed, textScale }
}
