import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react'
import { createCheckpointWriter, type StudyCheckpoint, type StudyModule } from '@haru/learning'
import { createHaruApiClient, createHttpStudyRepository } from '@haru/api-client'
import { useSession } from './session-context'
import { resolveMobileApiBaseUrl } from './api'
import { Platform } from 'react-native'
type Writer = ReturnType<typeof createCheckpointWriter>
type ResumeState = { status: 'loading' | 'ready' | 'error'; checkpoint: StudyCheckpoint | null }
const Context = createContext<null | {
  writer(module: StudyModule, id: string): Writer
  resume: ResumeState
  refresh(): void
  entriesStatus:'loading'|'ready'|'error'
  entries: readonly StudyCheckpoint[]
  refreshEntries(): Promise<void>
  repository: ReturnType<typeof createHttpStudyRepository>
}>(null)
const uuid = () =>
  'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = Math.floor(Math.random() * 16)
    return (c === 'x' ? r : (r & 3) | 8).toString(16)
  })
export function StudyProvider({ children }: { children: ReactNode }) {
  const { state, reportSlowRequest, handleUnauthorized } = useSession()
  const token = state.status === 'ready' ? state.token : null
  const repository = useMemo(
    () => {
      const raw=createHttpStudyRepository(
        createHaruApiClient({
          baseUrl: resolveMobileApiBaseUrl(Platform.OS),
          getToken: () => token,
          onSlowRequestChange: reportSlowRequest,
        }),
      )
      const guard = <T,>(action:()=>Promise<T>):Promise<T> => action().catch((error)=>{
        if(token && error?.status===401)handleUnauthorized(token)
        throw error
      })
      return {
        get:(...args:Parameters<typeof raw.get>)=>guard(()=>raw.get(...args)),
        latest:()=>guard(()=>raw.latest()),list:()=>guard(()=>raw.list()),
        save:(...args:Parameters<typeof raw.save>)=>guard(()=>raw.save(...args)),
        viewed:(unitId:string)=>guard(()=>raw.viewed(unitId)),
        markViewed:(unitId:string,pointId:string)=>guard(()=>raw.markViewed(unitId,pointId)),
      }
    },
    [token, reportSlowRequest,handleUnauthorized],
  )
  const writers = useRef(new Map<string, Writer>())
  const [resume, setResume] = useState<ResumeState>({ status: 'loading', checkpoint: null })
  const [entriesStatus,setEntriesStatus]=useState<'loading'|'ready'|'error'>('loading')
  const [entries, setEntries] = useState<readonly StudyCheckpoint[]>([])
  const live = useRef(true)
  const refresh = useCallback(() => {
    if (!token) {
      setResume({ status: 'ready', checkpoint: null })
      return
    }
    setResume((s) => ({ ...s, status: 'loading' }))
    void repository
      .latest()
      .then((checkpoint) => {
        if (live.current)
          setResume((current) => ({
            status: 'ready',
            checkpoint:
              current.checkpoint &&
              (!checkpoint || current.checkpoint.activityOrder > checkpoint.activityOrder)
                ? current.checkpoint
                : checkpoint,
          }))
      })
      .catch(() => {
        if (live.current) setResume({ status: 'error', checkpoint: null })
      })
  }, [token, repository])
  const refreshEntries = useCallback(async () => {
    if(!token){setEntriesStatus('ready');return}
    setEntriesStatus('loading')
    try {const items=await repository.list();if(live.current){setEntries(items);setEntriesStatus('ready')}}
    catch(error){if(live.current)setEntriesStatus('error');throw error}
  },[repository,token])

  useEffect(() => {
    live.current = true
    refresh()
    return () => {
      live.current = false
    }
  }, [refresh])
  useEffect(() => {
    return () => {
      queueMicrotask(() => {
        if (!live.current) {
          for (const writer of writers.current.values()) writer.dispose()
          writers.current.clear()
        }
      })
    }
  }, [repository])
  const writer = useCallback(
    (module: StudyModule, id: string) => {
      const key = `${module}:${id}`
      let value = writers.current.get(key)
      if (!value) {
        value = createCheckpointWriter(repository, module, id, uuid)
        const current = value
        current.subscribe(() => {
          const saved = current.getSnapshot().saved
          if (saved && live.current) {
            setResume((s) =>
              !s.checkpoint || saved.activityOrder >= s.checkpoint.activityOrder
                ? { status: 'ready', checkpoint: saved }
                : s,
            )
            setEntries((items) => [
              saved,
              ...items.filter((p) => p.module !== saved.module || p.lessonId !== saved.lessonId),
            ])
          }
        })
        writers.current.set(key, value)
        void value.load()
      }
      return value
    },
    [repository],
  )
  return (
    <Context.Provider value={{ writer, resume, refresh, entries, entriesStatus, refreshEntries, repository }}>
      {children}
    </Context.Provider>
  )
}
export function useStudy() {
  const value = useContext(Context)
  if (!value) throw new Error('StudyProvider missing')
  return value
}
export function useStudyCheckpoint(module: StudyModule, id: string) {
  const study = useStudy()
  const writer = useMemo(() => study.writer(module, id), [study.writer, module, id])
  const state = useSyncExternalStore(writer.subscribe, writer.getSnapshot)
  return { writer, state }
}
