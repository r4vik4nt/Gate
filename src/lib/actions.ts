import type { AppData, TopicProgress, HistoryEvent, Question, PracticeMode, MistakeCategory, RevisionLogEntry } from '../types'
import { EMPTY_PROGRESS } from './progress'
import { isAnswered, isCorrect, type Response } from './questions'
import { addDays, toKey } from './date'

export const uid = () =>
  (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`)

/** Append to the preparation history (kept to the latest 2000 events). */
export function addHistory(d: AppData, type: string, text: string): AppData {
  const ev: HistoryEvent = { at: new Date().toISOString(), type, text }
  return { ...d, history: [...d.history, ev].slice(-2000) }
}

export function patchTopic(d: AppData, topicId: string, patch: Partial<TopicProgress>): AppData {
  const cur = { ...EMPTY_PROGRESS, ...(d.topicProgress[topicId] ?? {}) }
  return { ...d, topicProgress: { ...d.topicProgress, [topicId]: { ...cur, ...patch } } }
}


export const MISTAKE_LABEL: Record<MistakeCategory, string> = {
  conceptual: 'Conceptual misunderstanding',
  calculation: 'Calculation error',
  formula: 'Formula error',
  misread: 'Misread the question',
  'time-pressure': 'Time pressure',
  guess: 'Guessing',
  silly: 'Silly mistake',
}

/** Heuristic first guess at why an answer was wrong. Always shown as a suggestion you confirm or change. */
export function suggestMistake(q: Question, timeSec: number, expectedSec = q.marks === 1 ? 90 : 180): MistakeCategory {
  if (timeSec > 0 && timeSec < 20) return 'guess'
  if (timeSec > expectedSec * 1.8) return 'time-pressure'
  if (q.type === 'NAT') return 'calculation'
  if (q.type === 'MSQ') return 'conceptual'
  return q.difficulty === 'easy' ? 'silly' : 'conceptual'
}

/** Record one practice attempt and schedule a retry for wrong answers. */
export function recordAttempt(d: AppData, q: Question, response: Response, timeSec: number, mode: PracticeMode | 'mock'): AppData {
  const skipped = !isAnswered(q, response)
  const correct = !skipped && isCorrect(q, response)
  const prev = d.questionStats[q.id] ?? { attempts: [] }
  const wrongBefore = prev.attempts.filter((a) => !a.correct && !a.skipped).length
  const stat = {
    ...prev,
    attempts: [...prev.attempts, { at: new Date().toISOString(), correct, skipped, timeSec: Math.round(timeSec), mode, response }],
    retryOn: correct ? (wrongBefore ? toKey(addDays(new Date(), 7)) : undefined) : skipped ? prev.retryOn : toKey(addDays(new Date(), 1)),
    mistake: correct ? prev.mistake : skipped ? prev.mistake : suggestMistake(q, timeSec),
  }
  return { ...d, questionStats: { ...d.questionStats, [q.id]: stat } }
}

export function setMistake(d: AppData, qid: string, mistake: MistakeCategory, note?: string): AppData {
  const s = d.questionStats[qid] ?? { attempts: [] }
  return { ...d, questionStats: { ...d.questionStats, [qid]: { ...s, mistake, mistakeNote: note ?? s.mistakeNote } } }
}

export function toggleBookmark(d: AppData, qid: string): AppData {
  const s = d.questionStats[qid] ?? { attempts: [] }
  return { ...d, questionStats: { ...d.questionStats, [qid]: { ...s, bookmarked: !s.bookmarked } } }
}

/**
 * Adaptive spaced revision. Intervals come from Settings (default 1-3-7-15-30 days).
 *  again → back one stage, revise tomorrow (and after 2+ recent fails, the topic is flagged weak to relearn)
 *  hard  → same stage, half the interval
 *  good  → next stage, normal interval
 *  easy  → next stage, 1.5× interval
 */
export function reviewTopic(d: AppData, topicId: string, quality: RevisionLogEntry['quality']): AppData {
  const p = { ...EMPTY_PROGRESS, ...(d.topicProgress[topicId] ?? {}) }
  const iv = d.settings.revisionIntervals
  let stage = p.revision as number
  let days: number
  if (quality === 'again') { stage = Math.max(0, stage - 1); days = 1 }
  else if (quality === 'hard') { days = Math.max(1, Math.round((iv[Math.min(stage, iv.length - 1)] ?? 7) / 2)) }
  else {
    stage = Math.min(4, stage + 1)
    const base = iv[Math.min(stage, iv.length - 1)] ?? 30
    days = quality === 'easy' ? Math.round(base * 1.5) : base
  }
  const log = [...(p.revisionLog ?? []), { at: new Date().toISOString(), quality }]
  const recentFails = log.slice(-3).filter((l) => l.quality === 'again').length
  return patchTopic(d, topicId, {
    revision: stage as TopicProgress['revision'],
    lastRevised: new Date().toISOString(),
    nextRevision: stage >= 4 && quality !== 'again' ? undefined : toKey(addDays(new Date(), days)),
    revisionLog: log,
    weak: recentFails >= 2 ? true : p.weak,
  })
}

/** Status change with the side effects the rest of the app relies on. */
export function setTopicStatus(d: AppData, topicId: string, status: TopicProgress['status'], topicName: string): AppData {
  const p = d.topicProgress[topicId]
  if (p?.status === status) return d
  let next = patchTopic(d, topicId, {
    status,
    completedAt: status === 'completed' ? new Date().toISOString() : undefined,
    // First revision is scheduled when a topic is completed
    nextRevision: status === 'completed' && !p?.nextRevision ? toKey(addDays(new Date(), d.settings.revisionIntervals[0] ?? 1)) : p?.nextRevision,
  })
  if (status === 'completed') next = addHistory(next, 'topic', `Completed ${topicName}`)
  if (status === 'learning') next = addHistory(next, 'topic', `Started ${topicName}`)
  return next
}
