import type { StudyCheckpoint, StudyDraft, StudyModule, StudyRepository } from '../domain/study'
export interface CheckpointState {
  readonly status: 'loading' | 'ready' | 'error' | 'conflict'
  readonly saved: StudyCheckpoint | null
  readonly pending: boolean
  readonly error?: string
  readonly restoreVersion: number
}
/** A memory-only writer per learner/content. It survives route changes, never retries failed writes automatically. */
export function createCheckpointWriter(
  repository: StudyRepository,
  module: StudyModule,
  lessonId: string,
  newId: () => string,
) {
  let state: CheckpointState = { status: 'loading', saved: null, pending: false, restoreVersion: 0 }
  let desired: StudyDraft | null = null
  let uncertainDraft: StudyDraft | null = null
  let uncertainId: string | null = null
  let active = true
  let busy = false
  const listeners = new Set<() => void>()
  const publish = (next: CheckpointState) => {
    if (!active) return
    state = next
    listeners.forEach((fn) => fn())
  }
  async function load() {
    try {
      const saved = await repository.get(module, lessonId)
      publish({ status: 'ready', saved, pending: false, restoreVersion: state.restoreVersion + 1 })
    } catch {
      publish({
        ...state,
        status: 'error',
        error:
          'Chưa tải được vị trí học. Bạn vẫn có thể học; hãy thử tải lại trước khi lưu vị trí.',
        pending: Boolean(desired),
      })
    }
  }
  async function pump() {
    if (!active || busy || !desired || state.status !== 'ready') return
    busy = true
    const draft = desired
    desired = null
    const mutationId = newId()
    uncertainId = mutationId
    uncertainDraft = draft
    publish({ ...state, pending: true })
    try {
      const saved = await repository.save(draft, state.saved?.revision ?? 0, mutationId)
      uncertainId = null
      publish({ ...state, saved, pending: Boolean(desired) })
    } catch (error) {
      desired ??= draft
      const conflict =
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        error.code === 'CHECKPOINT_CONFLICT'
      publish({
        ...state,
        status: conflict ? 'conflict' : 'error',
        pending: true,
        error: conflict
          ? 'Vị trí đã được cập nhật ở nơi khác. Chọn tải vị trí mới hoặc chủ động lưu vị trí đang học.'
          : 'Chưa xác nhận được vị trí đã lưu. Bạn vẫn có thể học tiếp và thử lưu lại.',
      })
    } finally {
      busy = false
      if (active && desired && state.status === 'ready') void pump()
    }
  }
  return {
    getSnapshot: () => state,
    subscribe(fn: () => void) {
      listeners.add(fn)
      return () => {
        listeners.delete(fn)
      }
    },
    load,
    record(draft: StudyDraft) {
      desired = draft
      if (state.status === 'ready') void pump()
    },
    async retry(overwrite = false) {
      if (busy || !active) return
      busy = true
      try {
        const remote = await repository.get(module, lessonId)
        if (remote && remote.mutationId === uncertainId) {
          uncertainId = null
          if (desired === uncertainDraft) desired = null
        } else if (
          remote?.revision !== state.saved?.revision &&
          (remote?.revision ?? 0) !== (state.saved?.revision ?? 0) &&
          desired &&
          !overwrite
        ) {
          publish({
            ...state,
            status: 'conflict',
            error: 'Một thiết bị khác đã cập nhật vị trí. Chọn vị trí muốn giữ.',
          })
          return
        }
        publish({
          ...state,
          status: 'ready',
          saved: remote,
          restoreVersion: state.restoreVersion || 1,
          pending: Boolean(desired),
          error: undefined,
        })
      } catch {
        publish({ ...state, status: 'error', error: 'Chưa kiểm tra được vị trí trên máy chủ.' })
      } finally {
        busy = false
      }
      if (state.status === 'ready') void pump()
    },
    async reload() {
      desired = null
      uncertainId = null
      await load()
    },
    dispose() {
      active = false
      desired = null
      listeners.clear()
    },
  }
}
