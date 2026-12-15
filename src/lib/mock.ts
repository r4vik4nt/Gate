import type { AppData, MockAttempt, MockConfig, MockResult, Question } from '../types'
import { EXAM_PATTERN } from '../config/exam'
import { isAnswered, isCorrect, marksFor } from './questions'
import { uid } from './actions'
import { SUBJECT_BY_ID, ALL_TOPICS } from '../data/syllabus'

function shuffle<T>(a: T[]): T[] {
  const r = [...a]
  for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]] }
  return r
}

/** Questions never used in a mock before come first, so repeated mocks show fresh questions when possible. */
function freshFirst(qs: Question[], d: AppData) {
  const used = new Set(d.mocks.flatMap((m) => m.responses.map((r) => r.qid)))
  const s = shuffle(qs)
  return [...s.filter((q) => !used.has(q.id)), ...s.filter((q) => used.has(q.id))]
}

export interface FullMockPlan { ok: boolean; need: Record<string, number>; have: Record<string, number>; questions: Question[] }

/** Full-length mock following EXAM_PATTERN exactly (GA 5×1 + 5×2, CS 25×1 + 30×2). */
export function planFullMock(pool: Question[], d: AppData): FullMockPlan {
  const need: Record<string, number> = {}, have: Record<string, number> = {}
  const questions: Question[] = []
  let ok = true
  for (const s of EXAM_PATTERN.sections) {
    const inSec = pool.filter((q) => (s.id === 'GA' ? q.subjectId === 'ga' : q.subjectId !== 'ga'))
    for (const m of [1, 2] as const) {
      const key = `${s.id} ${m}-mark`
      need[key] = m === 1 ? s.oneMark : s.twoMark
      const c = freshFirst(inSec.filter((q) => q.marks === m), d)
      have[key] = c.length
      if (c.length < need[key]) ok = false
      questions.push(...c.slice(0, need[key]))
    }
  }
  return { ok, need, have, questions }
}

/** Duration scaled from the real exam: 180 min for 100 marks ⇒ 1.8 min per mark (min 5 min). */
export const scaledMinutes = (qs: Question[]) => Math.max(5, Math.round(qs.reduce((a, q) => a + q.marks, 0) * (EXAM_PATTERN.durationMinutes / EXAM_PATTERN.totalMarks)))

export function newAttempt(cfg: MockConfig): MockAttempt {
  return {
    id: uid(), title: cfg.title, kind: cfg.kind, startedAt: new Date().toISOString(), durationMin: cfg.durationMin,
    responses: cfg.questionIds.map((qid) => ({ qid, status: 'not-visited', timeSec: 0 })),
  }
}

export const sectionOf = (q: Question) => (q.subjectId === 'ga' ? 'GA' : 'CS')

export function scoreAttempt(a: MockAttempt, qmap: Map<string, Question>): MockResult {
  let positive = 0, negative = 0, correct = 0, incorrect = 0, unattempted = 0, totalMarks = 0, timeUsedSec = 0
  for (const r of a.responses) {
    const q = qmap.get(r.qid)
    if (!q) continue
    totalMarks += q.marks
    timeUsedSec += r.timeSec
    const counts = r.status === 'answered' || r.status === 'answered-review' // GATE evaluates "answered & marked for review" too
    if (!counts || !isAnswered(q, r.response)) { unattempted++; continue }
    const m = marksFor(q, r.response)
    if (isCorrect(q, r.response)) { correct++; positive += m } else { incorrect++; negative += -m }
  }
  const round = (x: number) => Math.round(x * 100) / 100
  return { totalMarks, scored: round(positive - negative), positive: round(positive), negative: round(negative), correct, incorrect, unattempted, timeUsedSec: Math.round(timeUsedSec) }
}

export interface Breakdown { key: string; label: string; total: number; scored: number; correct: number; incorrect: number; unattempted: number; timeSec: number }

/** Subject / topic / type breakdown of a submitted attempt. */
export function breakdown(a: MockAttempt, qmap: Map<string, Question>, by: 'subject' | 'topic' | 'type'): Breakdown[] {
  const topicName = Object.fromEntries(ALL_TOPICS.map((t) => [t.id, t.name]))
  const out = new Map<string, Breakdown>()
  for (const r of a.responses) {
    const q = qmap.get(r.qid)
    if (!q) continue
    const key = by === 'subject' ? q.subjectId : by === 'topic' ? q.topicId ?? `${q.subjectId}.?` : q.type
    const label = by === 'subject' ? SUBJECT_BY_ID[q.subjectId]?.name ?? key : by === 'topic' ? topicName[key] ?? 'Unassigned topic' : key
    const b = out.get(key) ?? { key, label, total: 0, scored: 0, correct: 0, incorrect: 0, unattempted: 0, timeSec: 0 }
    b.total += q.marks
    b.timeSec += r.timeSec
    const counts = (r.status === 'answered' || r.status === 'answered-review') && isAnswered(q, r.response)
    if (!counts) b.unattempted++
    else if (isCorrect(q, r.response)) { b.correct++; b.scored += q.marks }
    else { b.incorrect++; b.scored += marksFor(q, r.response) }
    out.set(key, b)
  }
  return [...out.values()].map((b) => ({ ...b, scored: Math.round(b.scored * 100) / 100 }))
}
