import type { AppData } from '../types'
import { DEFAULT_EXAM_DATE, DEFAULT_REVISION_INTERVALS } from '../config/exam'

// Persistence: IndexedDB (large capacity, survives refresh) with a localStorage mirror as a fallback.
export const STORAGE_KEY = 'gate-cse-2027:data'
export const SCHEMA_VERSION = 2
const DB_NAME = 'gate-cse-2027'
const STORE = 'kv'

export const DEFAULT_TIMETABLE = [
  { id: 'b1', kind: 'concept', label: 'Concept learning', minutes: 150 },
  { id: 'b2', kind: 'pyq', label: 'PYQ solving', minutes: 120 },
  { id: 'b3', kind: 'practice', label: 'Practice questions', minutes: 90 },
  { id: 'b4', kind: 'revision', label: 'Revision', minutes: 60 },
  { id: 'b5', kind: 'mock', label: 'Mock test / analysis', minutes: 60 },
] as const

export function defaultData(): AppData {
  return {
    schemaVersion: SCHEMA_VERSION,
    settings: {
      theme: 'system',
      examDate: DEFAULT_EXAM_DATE,
      dailyGoalHours: 8,
      revisionIntervals: [...DEFAULT_REVISION_INTERVALS],
      name: '',
      sidebarCollapsed: false,
      backupReminderDays: 7,
    },
    topicProgress: {},
    studyLog: {},
    tasks: [],
    customQuestions: [],
    questionStats: {},
    mocks: [],
    notes: [],
    sessions: [],
    timetable: DEFAULT_TIMETABLE.map((b) => ({ ...b })),
    dayNotes: {},
    history: [],
    bookmarkedFormulas: [],
  }
}

const arr = <T,>(v: unknown, d: T[]): T[] => (Array.isArray(v) ? (v as T[]) : d)
const obj = <T,>(v: unknown, d: T): T => (v && typeof v === 'object' && !Array.isArray(v) ? (v as T) : d)

/** Fill in missing fields so older saves/backups keep working after upgrades. */
export function migrate(raw: unknown): AppData {
  const base = defaultData()
  if (!raw || typeof raw !== 'object') return base
  const r = raw as Partial<AppData> & Record<string, unknown>
  return {
    schemaVersion: SCHEMA_VERSION,
    settings: { ...base.settings, ...obj(r.settings, {}) },
    topicProgress: obj(r.topicProgress, {}),
    studyLog: obj(r.studyLog, {}),
    tasks: arr(r.tasks, []),
    customQuestions: arr(r.customQuestions, []),
    questionStats: obj(r.questionStats, {}),
    mocks: arr(r.mocks, []),
    notes: arr(r.notes, []),
    sessions: arr(r.sessions, []),
    timetable: arr(r.timetable, base.timetable),
    dayNotes: obj(r.dayNotes, {}),
    history: arr(r.history, []),
    bookmarkedFormulas: arr(r.bookmarkedFormulas, []),
    lastBackupAt: typeof r.lastBackupAt === 'string' ? r.lastBackupAt : undefined,
    activeSession: obj(r.activeSession, undefined),
    updatedAt: typeof r.updatedAt === 'number' ? r.updatedAt : undefined,
  }
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((res, rej) => {
    const req = indexedDB.open(DB_NAME, 1)
    req.onupgradeneeded = () => req.result.createObjectStore(STORE)
    req.onsuccess = () => res(req.result)
    req.onerror = () => rej(req.error)
  })
}

async function idbGet<T>(key: string): Promise<T | undefined> {
  const db = await openDb()
  return new Promise((res, rej) => {
    const r = db.transaction(STORE).objectStore(STORE).get(key)
    r.onsuccess = () => res(r.result as T | undefined)
    r.onerror = () => rej(r.error)
  })
}

async function idbSet(key: string, value: unknown): Promise<void> {
  const db = await openDb()
  return new Promise((res, rej) => {
    const tx = db.transaction(STORE, 'readwrite')
    tx.objectStore(STORE).put(value, key)
    tx.oncomplete = () => res()
    tx.onerror = () => rej(tx.error)
  })
}

/** Load the newest of the IndexedDB and localStorage copies (also migrates Phase 1 saves). */
export async function loadData(): Promise<AppData> {
  const local = loadDataSync()
  try {
    const v = await idbGet<AppData>('data')
    if (v && (v.updatedAt ?? 0) >= (local.updatedAt ?? 0)) return migrate(v)
  } catch { /* IndexedDB unavailable (e.g. some private modes) */ }
  return local
}

export function loadDataSync(): AppData {
  try {
    const s = localStorage.getItem(STORAGE_KEY)
    return s ? migrate(JSON.parse(s)) : defaultData()
  } catch {
    return defaultData()
  }
}

/** Save to IndexedDB, and mirror to localStorage when it fits. Returns false only if both fail. */
export async function saveData(data0: AppData): Promise<boolean> {
  const data = { ...data0, updatedAt: Date.now() }
  let ok = false
  try { await idbSet('data', data); ok = true } catch { /* fall through */ }
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); ok = true } catch { /* quota */ }
  return ok
}

/** Synchronous emergency save (page closing): localStorage only, stamped so it wins on next load. */
export function saveDataSync(data: AppData) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...data, updatedAt: Date.now() })) } catch { /* quota */ }
}

/** Ask the browser not to evict our data under storage pressure (best effort). */
export async function requestPersistence(): Promise<boolean> {
  try { return (await navigator.storage?.persist?.()) ?? false } catch { return false }
}

export function downloadFile(filename: string, content: string, type = 'application/json') {
  const url = URL.createObjectURL(new Blob([content], { type }))
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function toCsv(rows: (string | number | undefined)[][]): string {
  return rows.map((r) => r.map((c) => {
    const s = c === undefined ? '' : String(c)
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }).join(',')).join('\n')
}
