import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { AppData, StudyTask, ThemePref } from '../types'
import { defaultData, loadData, saveData } from '../lib/storage'
import { toKey } from '../lib/date'

interface Store {
  data: AppData
  /** Last time data was written to the browser, or null if a save failed */
  savedAt: Date | null
  update: (fn: (d: AppData) => AppData) => void
  replaceAll: (d: AppData) => void
  reset: () => void
  // convenience actions
  setTheme: (t: ThemePref) => void
  logMinutes: (minutes: number, date?: string) => void
  addTask: (t: Omit<StudyTask, 'id' | 'createdAt' | 'done'>) => void
  toggleTask: (id: string) => void
  deleteTask: (id: string) => void
}

const Ctx = createContext<Store | null>(null)

const uid = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`)

export function AppStoreProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData>(loadData)
  const [savedAt, setSavedAt] = useState<Date | null>(new Date())
  const first = useRef(true)

  // Auto-save (debounced) on every change.
  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    const id = setTimeout(() => setSavedAt(saveData(data) ? new Date() : null), 250)
    return () => clearTimeout(id)
  }, [data])

  // Keep other open tabs in sync.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === 'gate-cse-2027:data') setData(loadData())
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  // Theme
  useEffect(() => {
    const mq = matchMedia('(prefers-color-scheme: dark)')
    const apply = () => {
      const t = data.settings.theme
      const dark = t === 'dark' || (t === 'system' && mq.matches)
      document.documentElement.classList.toggle('dark', dark)
    }
    apply()
    mq.addEventListener('change', apply)
    return () => mq.removeEventListener('change', apply)
  }, [data.settings.theme])

  const update = useCallback((fn: (d: AppData) => AppData) => setData((d) => fn(d)), [])

  const store = useMemo<Store>(
    () => ({
      data,
      savedAt,
      update,
      replaceAll: (d) => setData(d),
      reset: () => setData(defaultData()),
      setTheme: (theme) => update((d) => ({ ...d, settings: { ...d.settings, theme } })),
      logMinutes: (minutes, date = toKey()) =>
        update((d) => ({
          ...d,
          studyLog: { ...d.studyLog, [date]: Math.max(0, (d.studyLog[date] ?? 0) + minutes) },
        })),
      addTask: (t) =>
        update((d) => ({
          ...d,
          tasks: [...d.tasks, { ...t, id: uid(), done: false, createdAt: new Date().toISOString() }],
        })),
      toggleTask: (id) =>
        update((d) => ({ ...d, tasks: d.tasks.map((t) => (t.id === id ? { ...t, done: !t.done } : t)) })),
      deleteTask: (id) => update((d) => ({ ...d, tasks: d.tasks.filter((t) => t.id !== id) })),
    }),
    [data, savedAt, update],
  )

  return <Ctx.Provider value={store}>{children}</Ctx.Provider>
}

export function useStore() {
  const s = useContext(Ctx)
  if (!s) throw new Error('useStore must be used inside AppStoreProvider')
  return s
}
