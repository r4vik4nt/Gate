import type { AppData, Question } from '../types'
import { allQuestions, lastAttempt } from './questions'

export interface Acc { attempted: number; correct: number; wrong: number; timeSec: number }
const empty = (): Acc => ({ attempted: 0, correct: 0, wrong: 0, timeSec: 0 })
export const accuracy = (a?: Acc) => (a && a.attempted ? a.correct / a.attempted : undefined)

/** Accuracy from the LATEST attempt of every question (practice + mocks), grouped by subject and topic. */
export function questionAccuracy(d: AppData, qs: Question[] = allQuestions(d)) {
  const bySubject: Record<string, Acc> = {}
  const byTopic: Record<string, Acc> = {}
  const byType: Record<string, Acc> = {}
  const total = empty()
  for (const q of qs) {
    const a = lastAttempt(d.questionStats[q.id])
    if (!a || a.skipped) continue
    for (const acc of [total, (bySubject[q.subjectId] ??= empty()), (byType[q.type] ??= empty()), ...(q.topicId ? [(byTopic[q.topicId] ??= empty())] : [])]) {
      acc.attempted++
      if (a.correct) acc.correct++
      else acc.wrong++
      acc.timeSec += a.timeSec
    }
  }
  return { total, bySubject, byTopic, byType }
}

/** Every attempt ever (not just latest), by day: for trends and daily reports. */
export function attemptsByDay(d: AppData) {
  const out: Record<string, Acc> = {}
  for (const s of Object.values(d.questionStats)) {
    for (const a of s.attempts) {
      if (a.skipped) continue
      const k = a.at.slice(0, 10)
      const acc = (out[k] ??= empty())
      acc.attempted++
      if (a.correct) acc.correct++
      else acc.wrong++
      acc.timeSec += a.timeSec
    }
  }
  return out
}

/** Questions answered wrong 2+ times overall (repeated mistakes). */
export function repeatedMistakes(d: AppData) {
  return Object.entries(d.questionStats)
    .map(([id, s]) => ({ id, wrong: s.attempts.filter((a) => !a.correct && !a.skipped).length, s }))
    .filter((x) => x.wrong >= 2)
}
