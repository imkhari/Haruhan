import type { LearningPreferences } from './preferences'
const accents = {
  cyan: ['#0e7490', '#155e75', '#cffafe', '#67e8f9'],
  blue: ['#1d4ed8', '#1e40af', '#dbeafe', '#93c5fd'],
  green: ['#15803d', '#166534', '#dcfce7', '#86efac'],
  purple: ['#7e22ce', '#6b21a8', '#f3e8ff', '#d8b4fe'],
  pink: ['#be185d', '#9d174d', '#fce7f3', '#f9a8d4'],
  orange: ['#c2410c', '#9a3412', '#ffedd5', '#fdba74'],
  red: ['#b91c1c', '#991b1b', '#fee2e2', '#fca5a5'],
} as const
function mix(hex: string, ground: string, amount: number) {
  const channels = [1, 3, 5].map(at => Math.round(parseInt(hex.slice(at, at + 2), 16) * amount + parseInt(ground.slice(at, at + 2), 16) * (1 - amount)))
  return '#' + channels.map(n => n.toString(16).padStart(2, '0')).join('')
}
export function appearanceTokens(preferences: LearningPreferences, systemDark: boolean) {
  const dark = preferences.theme === 'dark' || (preferences.theme === 'system' && systemDark)
  const accent = accents[preferences.accentColor ?? 'cyan']
  return {
    dark,
    paper: mix(accent[0], dark ? '#101b23' : '#ffffff', dark ? .10 : .09),
    grid: mix(accent[0], dark ? '#101b23' : '#ffffff', dark ? .32 : .25),
    decoration: accent[0],
    covers: [mix(accent[0], '#ffffff', .14), mix(accent[0], '#ffffff', .27), mix(accent[0], '#ffffff', .40), accent[0], accent[1], mix(accent[1], '#101b23', .65)],
    background: dark ? '#101b23' : '#F8F7F2', surface: dark ? '#1c2c38' : '#FFFFFF',
    ink: dark ? '#f1f5f9' : '#172930', muted: dark ? '#cbd5e1' : '#41565E',
    brand: accent[0], brandDark: dark ? accent[3] : accent[1],
    soft: dark ? mix(accent[0], '#101b23', .28) : accent[2], subtle: mix(accent[0], dark ? '#101b23' : '#ffffff', dark ? .12 : .04),
    line: dark ? '#526875' : '#D6E2E3', accent: accent[3],
    errorInk: dark ? '#fecaca' : '#991B1B', errorBorder: '#C83232', errorBg: dark ? '#471e27' : '#FDF1F0',
    successInk: dark ? '#bbf7d0' : '#166534', successBorder: '#4E8561', successBg: dark ? '#15382d' : '#F0FDF4',
    todoBg: dark ? '#263a48' : '#F1F5F6',
  }
}
