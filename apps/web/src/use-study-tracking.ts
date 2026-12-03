import { useEffect, useRef } from 'react'
import type { StudyCheckpoint, StudyDraft, StudyModule } from '@haru/learning'
import { useStudyCheckpoint } from './study-context'
export function useStudyTracking(
  module: StudyModule,
  lessonId: string,
  draft: StudyDraft,
  restore: (checkpoint: StudyCheckpoint | null) => void,
  canRestore = true,
) {
  const { writer, state } = useStudyCheckpoint(module, lessonId)
  const touched = useRef(false)
  const restoring = useRef(false)
  const latestRestore = useRef(restore)
  latestRestore.current = restore
  const last = useRef('')
  const serialized = JSON.stringify(draft)
  useEffect(() => {
    touched.current = false
    last.current = ''
  }, [writer])
  useEffect(() => {
    if (!state.restoreVersion || !canRestore) return
    restoring.current = true
    touched.current = false
    last.current = ''
    latestRestore.current(state.saved)
    queueMicrotask(() => {
      restoring.current = false
    })
  }, [writer, state.restoreVersion, canRestore])
  useEffect(() => {
    if (
      !touched.current ||
      restoring.current ||
      state.status === 'loading' ||
      !state.restoreVersion ||
      last.current === serialized
    )
      return
    last.current = serialized
    writer.record(JSON.parse(serialized) as StudyDraft)
  }, [serialized, writer, state.status, state.restoreVersion])
  return {
    state,
    writer,
    touch: () => {
      touched.current = true
    },
  }
}
