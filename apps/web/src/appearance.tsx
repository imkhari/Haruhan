import { useEffect, useState } from 'react'
import { appearanceTokens, type LearningPreferences } from '@haru/learning'
export function useWebAppearance(preferences: LearningPreferences) {
  const [systemDark, setSystemDark] = useState(() => window.matchMedia('(prefers-color-scheme: dark)').matches)
  useEffect(() => {
    const query = window.matchMedia('(prefers-color-scheme: dark)')
    const change = () => setSystemDark(query.matches)
    query.addEventListener('change', change)
    return () => query.removeEventListener('change', change)
  }, [])
  useEffect(() => {
    const tokens = appearanceTokens(preferences, systemDark)
    const root = document.documentElement
    root.dataset.theme = tokens.dark ? 'dark' : 'light'
    root.dataset.font = preferences.interfaceFont ?? 'noto'
    root.dataset.accent = preferences.accentColor ?? 'cyan'
    const vars = { '--paper': tokens.paper, '--paper-grid': tokens.grid, '--decoration': tokens.decoration, ...Object.fromEntries(tokens.covers.map((cover, index) => [`--cover-${index + 1}`, cover])), '--bg': tokens.dark ? tokens.background : '#FFFFFF', '--surface': tokens.surface, '--surface-subtle': tokens.subtle, '--ink': tokens.ink, '--ink-muted': tokens.muted, '--brand': tokens.brand, '--brand-strong': tokens.brandDark, '--brand-soft': tokens.soft, '--line': tokens.line, '--control-line': tokens.line, '--error-ink': tokens.errorInk, '--error-bg': tokens.errorBg, '--success-ink': tokens.successInk, '--success-bg': tokens.successBg }
    for (const [key, value] of Object.entries(vars)) root.style.setProperty(key, value)
    return () => { for (const key of Object.keys(vars)) root.style.removeProperty(key); delete root.dataset.theme; delete root.dataset.font; delete root.dataset.accent }
  }, [preferences, systemDark])
}
