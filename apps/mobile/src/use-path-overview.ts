import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createGetTextbookOverview, type TextbookVolumeSummary } from '@haru/learning'
import { createHttpTextbookRepository } from './api'
import { textbookVolumes, textbookUnits } from './catalog'
import { useSession } from './session-context'

export function usePathOverview() {
  const { state, apiClient, handleUnauthorized } = useSession()
  const [summaries, setSummaries] = useState<readonly TextbookVolumeSummary[] | null>(null)
  const generation = useRef(0)
  const [error, setError] = useState(false)
  const useCase = useMemo(() => createGetTextbookOverview(textbookVolumes, textbookUnits, createHttpTextbookRepository(apiClient)), [apiClient])
  const refresh = useCallback(async () => {
    const request = ++generation.current
    setSummaries(null)
    setError(false)
    if (state.status !== 'ready') return
    try { const result = await useCase.execute(); if (request === generation.current) setSummaries(result) }
    catch (cause) {
      if (request !== generation.current) return
      if (cause && typeof cause === 'object' && 'status' in cause && cause.status === 401) handleUnauthorized()
      setError(true)
    }
  }, [state.status, useCase, handleUnauthorized])
  useEffect(() => { void refresh(); return () => { generation.current++ } }, [refresh])
  return { summaries, error, refresh }
}
