import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { AppData, StudyTask, ThemePref } from '../types'
import { defaultData, loadData, loadDataSync, requestPersistence, saveData, saveDataSync, STORAGE_KEY } from '../lib/storage'
import { toKey } from '../lib/date'
import { addHistory, uid } from '../lib/actions'

interface Store {
  data: AppData
  savedAt: Date | null
  update: (fn: (d: AppData) => AppData) => void
  replaceAll: (d: AppData) => void
  reset: () => void
  setTheme: (t: ThemePref) => void
  logMinutes: (minutes: number, date?: string) => void
  addTask: (t: Omit<StudyTask, 'id' | 'createdAt' | 'done'>) => void
  editTask: (id: string, patch: Partial<StudyTask>) => void
  toggleTask: (id: string) => void
  deleteTask: (id: string) => void
}

const Ctx = createContext<Store | null>(null)

export function AppStoreProvider({ children }: { children: ReactNode }) {
  // Start from the synchronous localStorage copy so the first paint has data, then load IndexedDB.
  const [data, setData] = useState<AppData>(loadDataSync)
  const [ready, setReady] = useState(false)
  const [savedAt, setSavedAt] = useState<Date | null>(new Date())
  const skipSave = useRef(true)

  useEffect(() => {
    loadData().then((d) => { skipSave.current = true; setData(d); setReady(true) })
    requestPersistence()
  }, [])

  // Auto-save (debounced) on every change once loaded.
  useEffect(() => {
    if (!ready) return
    if (skipSave.current) { skipSave.current = false; return }
    const id = setTimeout(() => { dirty.current = false; saveData(data).then((ok) => setSavedAt(ok ? new Date() : null)) }, 300)
    return () => clearTimeout(id)
  }, [data, ready])

  // Flush immediately when the page is hidden or closed, so the debounce never loses work.
  const latest = useRef(data)
  latest.current = data
  const dirty = useRef(false)
  useEffect(() => { if (ready && !skipSave.current) dirty.current = true }, [data, ready])
  useEffect(() => {
    const flush = () => { if (dirty.current) { saveDataSync(latest.current); saveData(latest.current); dirty.current = false } }
    const onVis = () => { if (document.visibilityState === 'hidden') flush() }
    window.addEventListener('pagehide', flush)
    document.addEventListener('visibilitychange', onVis)
    return () => { window.removeEventListener('pagehide', flush); document.removeEventListener('visibilitychange', onVis) }
  }, [])

  // Keep other open tabs in sync (localStorage mirror fires the event).
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) { skipSave.current = true; setData(loadDataSync()) }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  useEffect(() => {
    const mq = matchMedia('(prefers-color-scheme: dark)')
    const apply = () => {
      const t = data.settings.theme
      document.documentElement.classList.toggle('dark', t === 'dark' || (t === 'system' && mq.matches))
    }
    apply()
    mq.addEventListener('change', apply)
    return () => mq.removeEventListener('change', apply)
  }, [data.settings.theme])

  const update = useCallback((fn: (d: AppData) => AppData) => setData((d) => fn(d)), [])

  const store = useMemo<Store>(() => ({
    data,
    savedAt,
    update,
    replaceAll: (d) => setData(d),
    reset: () => setData(defaultData()),
    setTheme: (theme) => update((d) => ({ ...d, settings: { ...d.settings, theme } })),
    logMinutes: (minutes, date = toKey()) => update((d) => ({
      ...d, studyLog: { ...d.studyLog, [date]: Math.max(0, (d.studyLog[date] ?? 0) + minutes) },
    })),
    addTask: (t) => update((d) => ({
      ...d, tasks: [...d.tasks, { ...t, id: uid(), done: false, createdAt: new Date().toISOString() }],
    })),
    toggleTask: (id) => update((d) => {
      const t = d.tasks.find((x) => x.id === id)
      const next = { ...d, tasks: d.tasks.map((x) => (x.id === id ? { ...x, done: !x.done } : x)) }
      return t && !t.done ? addHistory(next, 'task', `Completed target: ${t.title}`) : next
    }),
    editTask: (id, patch) => update((d) => ({ ...d, tasks: d.tasks.map((t) => (t.id === id ? { ...t, ...patch } : t)) })),
    deleteTask: (id) => update((d) => ({ ...d, tasks: d.tasks.filter((t) => t.id !== id) })),
  }), [data, savedAt, update])

  return <Ctx.Provider value={store}>{children}</Ctx.Provider>
}

export function useStore() {
  const s = useContext(Ctx)
  if (!s) throw new Error('useStore must be used inside AppStoreProvider')
  return s
}
