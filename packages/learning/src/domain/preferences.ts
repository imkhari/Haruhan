export const THEME_OPTIONS = ['light', 'dark', 'system'] as const
export const ACCENT_OPTIONS = ['cyan', 'blue', 'green', 'purple', 'pink', 'orange', 'red'] as const
export const FONT_OPTIONS = ['noto', 'itim', 'baloo'] as const
export type ThemeMode = typeof THEME_OPTIONS[number]
export type AccentColor = typeof ACCENT_OPTIONS[number]
export type InterfaceFont = typeof FONT_OPTIONS[number]
export const ACCENT_LABELS: Record<AccentColor, string> = { cyan: 'Xanh ngọc', blue: 'Xanh dương', green: 'Xanh lá', purple: 'Tím', pink: 'Hồng', orange: 'Cam', red: 'Đỏ' }
export const FONT_LABELS: Record<InterfaceFont, string> = { noto: 'Noto Sans', itim: 'Itim', baloo: 'Baloo 2' }
export const THEME_LABELS: Record<ThemeMode, string> = { light: 'Sáng', dark: 'Tối', system: 'Hệ thống' }

/** Supported playback speeds for Hangeul pronunciation audio. */
export type AudioSpeed = 0.8 | 1 | 1.25

/** Supported display scales for Korean glyphs during study. */
export type TextScale = 'default' | 'large'

/** Pure domain model for a learner's study preferences. */
export interface LearningPreferences {
  readonly showRomanization: boolean
  readonly audioSpeed: AudioSpeed
  readonly textScale: TextScale
  readonly theme?: ThemeMode
  readonly accentColor?: AccentColor
  readonly interfaceFont?: InterfaceFont
  readonly updatedAt?: string
}

/** Mutable input fields persisted for learning preferences. */
export type LearningPreferencesInput = Pick<
  LearningPreferences,
  'showRomanization' | 'audioSpeed' | 'textScale' | 'theme' | 'accentColor' | 'interfaceFont'
>

/** Canonical options exposed in UI controls and validated by the API boundary. */
export const AUDIO_SPEED_OPTIONS: readonly AudioSpeed[] = [0.8, 1, 1.25]
export const TEXT_SCALE_OPTIONS: readonly TextScale[] = ['default', 'large']

/** Safe baseline preferences for a new learner session. */
export const DEFAULT_LEARNING_PREFERENCES: LearningPreferences = {
  showRomanization: true,
  audioSpeed: 1,
  textScale: 'default',
  theme: 'light',
  accentColor: 'cyan',
  interfaceFont: 'noto',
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

  const theme = THEME_OPTIONS.includes(input?.theme as ThemeMode) ? input!.theme! : 'light'
  const accentColor = ACCENT_OPTIONS.includes(input?.accentColor as AccentColor) ? input!.accentColor! : 'cyan'
  const interfaceFont = FONT_OPTIONS.includes(input?.interfaceFont as InterfaceFont) ? input!.interfaceFont! : 'noto'

  return input?.updatedAt
    ? { showRomanization, audioSpeed, textScale, theme, accentColor, interfaceFont, updatedAt: input.updatedAt }
    : { showRomanization, audioSpeed, textScale, theme, accentColor, interfaceFont }
}
