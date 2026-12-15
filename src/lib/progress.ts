import type { AppData, Subject, TopicProgress } from '../types'
import { SYLLABUS, ALL_TOPICS } from '../data/syllabus'
import { addDays, toKey } from './date'

export const EMPTY_PROGRESS: TopicProgress = {
  status: 'not-started',
  conceptsDone: [],
  pyqDone: 0,
  practiceDone: 0,
  revision: 0,
}

export function topicProgress(data: AppData, topicId: string): TopicProgress {
  return { ...EMPTY_PROGRESS, ...(data.topicProgress[topicId] ?? {}) }
}

/** Completion score of one topic, 0..1. Learning counts as half. */
function topicScore(p: TopicProgress) {
  return p.status === 'completed' ? 1 : p.status === 'learning' ? 0.5 : 0
}

export function subjectStats(data: AppData, s: Subject) {
  const ps = s.topics.map((t) => topicProgress(data, t.id))
  const n = ps.length || 1
  return {
    completion: ps.reduce((a, p) => a + topicScore(p), 0) / n,
    completed: ps.filter((p) => p.status === 'completed').length,
    learning: ps.filter((p) => p.status === 'learning').length,
    total: ps.length,
    pyq: ps.reduce((a, p) => a + p.pyqDone, 0) / n / 100,
    practice: ps.reduce((a, p) => a + p.practiceDone, 0) / n / 100,
    weak: ps.filter((p) => p.weak).length,
  }
}

export function overallStats(data: AppData) {
  const ps = ALL_TOPICS.map((t) => topicProgress(data, t.id))
  const n = ps.length
  return {
    topics: n,
    completed: ps.filter((p) => p.status === 'completed').length,
    learning: ps.filter((p) => p.status === 'learning').length,
    completion: ps.reduce((a, p) => a + topicScore(p), 0) / n,
    pyq: ps.reduce((a, p) => a + p.pyqDone, 0) / n / 100,
    practice: ps.reduce((a, p) => a + p.practiceDone, 0) / n / 100,
    subjects: SYLLABUS.length,
  }
}

/** Topics whose next spaced revision is due today or earlier. */
export function revisionDue(data: AppData, today = new Date()) {
  const todayKey = toKey(today)
  const intervals = data.settings.revisionIntervals
  return ALL_TOPICS.filter((t) => {
    const p = topicProgress(data, t.id)
    if (p.status !== 'completed' || p.revision >= 4) return false
    const next = p.nextRevision ?? (p.lastRevised ? toKey(addDays(new Date(p.lastRevised), intervals[Math.min(p.revision, intervals.length - 1)] ?? 7)) : undefined)
    return !!next && next <= todayKey
  })
}

/** Consecutive days (ending today, or yesterday if today is still empty) with any study logged. */
export function studyStreak(log: Record<string, number>, today = new Date()) {
  let d = log[toKey(today)] ? today : addDays(today, -1)
  let streak = 0
  while ((log[toKey(d)] ?? 0) > 0) {
    streak++
    d = addDays(d, -1)
  }
  return streak
}

export const pct = (x: number) => `${Math.round(x * 100)}%`
