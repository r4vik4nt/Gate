import type { AppData } from '../types'
import { DEFAULT_EXAM_DATE, DEFAULT_REVISION_INTERVALS } from '../config/exam'

export const STORAGE_KEY = 'gate-cse-2027:data'
export const SCHEMA_VERSION = 1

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
    },
    topicProgress: {},
    studyLog: {},
    tasks: [],
    mockAttempts: [],
    questionAttempts: {},
  }
}

/** Fill in any missing fields so older saves/backups keep working after upgrades. */
export function migrate(raw: unknown): AppData {
  const base = defaultData()
  if (!raw || typeof raw !== 'object') return base
  const r = raw as Partial<AppData>
  return {
    ...base,
    ...r,
    schemaVersion: SCHEMA_VERSION,
    settings: { ...base.settings, ...(r.settings ?? {}) },
    topicProgress: r.topicProgress ?? {},
    studyLog: r.studyLog ?? {},
    tasks: Array.isArray(r.tasks) ? r.tasks : [],
    mockAttempts: Array.isArray(r.mockAttempts) ? r.mockAttempts : [],
    questionAttempts: r.questionAttempts ?? {},
  }
}

export function loadData(): AppData {
  try {
    const s = localStorage.getItem(STORAGE_KEY)
    return s ? migrate(JSON.parse(s)) : defaultData()
  } catch {
    return defaultData()
  }
}

export function saveData(data: AppData): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
    return true
  } catch {
    return false // quota exceeded or storage disabled (e.g. private mode)
  }
}

export function downloadFile(filename: string, content: string, type = 'application/json') {
  const url = URL.createObjectURL(new Blob([content], { type }))
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
