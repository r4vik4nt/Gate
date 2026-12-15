import type { AppData } from '../types'
import { SYLLABUS, ALL_TOPICS } from '../data/syllabus'
import { attemptsByDay, questionAccuracy, accuracy } from './stats'
import { allQuestions, lastAttempt } from './questions'
import { revisionDue } from './progress'
import { addDays, lastNDays, toKey, weekStart, prettyDate } from './date'

export type Period = 'day' | 'week' | 'month'

/** Study minutes, questions and accuracy aggregated per day / week / month. */
export function periodReport(d: AppData, period: Period) {
  const byDay = attemptsByDay(d)
  const n = period === 'day' ? 14 : period === 'week' ? 8 : 6
  const buckets: { key: string; label: string; minutes: number; attempted: number; correct: number; sessions: number; tasksDone: number; days: number }[] = []
  for (let i = n - 1; i >= 0; i--) {
    let start: Date, end: Date, label: string
    const now = new Date()
    if (period === 'day') { start = addDays(now, -i); end = start; label = prettyDate(toKey(start), { day: 'numeric', month: 'short' }) }
    else if (period === 'week') { start = addDays(weekStart(now), -7 * i); end = addDays(start, 6); label = `wk ${prettyDate(toKey(start), { day: 'numeric', month: 'short' })}` }
    else { start = new Date(now.getFullYear(), now.getMonth() - i, 1); end = new Date(start.getFullYear(), start.getMonth() + 1, 0); label = start.toLocaleDateString(undefined, { month: 'short' }) }
    const s = toKey(start), e = toKey(end)
    const inRange = (k: string) => k >= s && k <= e
    const b = { key: s, label, minutes: 0, attempted: 0, correct: 0, sessions: 0, tasksDone: 0, days: 0 }
    for (const [k, m] of Object.entries(d.studyLog)) if (inRange(k)) { b.minutes += m; if (m > 0) b.days++ }
    for (const [k, a] of Object.entries(byDay)) if (inRange(k)) { b.attempted += a.attempted; b.correct += a.correct }
    b.sessions = d.sessions.filter((x) => inRange(x.date)).length
    b.tasksDone = d.tasks.filter((t) => t.done && inRange(t.date)).length
    buckets.push(b)
  }
  return buckets
}

/** Patterns worth acting on. Each only fires with enough data. */
export function insights(d: AppData) {
  const out: { title: string; detail: string; action: string }[] = []
  const acc = questionAccuracy(d)
  const goal = d.settings.dailyGoalHours * 60
  const last14 = lastNDays(14).map((k) => d.studyLog[k] ?? 0)
  const avgMin = last14.reduce((a, b) => a + b, 0) / 14
  const recent = Object.entries(attemptsByDay(d)).filter(([k]) => k >= lastNDays(14)[0]).reduce((a, [, v]) => ({ att: a.att + v.attempted, ok: a.ok + v.correct }), { att: 0, ok: 0 })
  const recentAcc = recent.att >= 10 ? recent.ok / recent.att : undefined

  if (avgMin >= goal * 0.75 && recentAcc !== undefined && recentAcc < 0.6)
    out.push({ title: 'High study hours but low accuracy', detail: `${(avgMin / 60).toFixed(1)}h/day on average, but ${Math.round(recentAcc * 100)}% accuracy over the last 14 days.`, action: 'Shift an hour from new theory to reviewing wrong answers and re-solving them without notes.' })

  const conc = [acc.byType.MCQ, acc.byType.MSQ].reduce((a, x) => ({ attempted: a.attempted + (x?.attempted ?? 0), correct: a.correct + (x?.correct ?? 0) }), { attempted: 0, correct: 0 })
  const nat = acc.byType.NAT
  if (conc.attempted >= 5 && (nat?.attempted ?? 0) >= 3 && conc.correct / conc.attempted >= 0.7 && accuracy(nat)! <= 0.5)
    out.push({ title: 'Strong concepts, weak numericals', detail: `MCQ/MSQ ${Math.round((conc.correct / conc.attempted) * 100)}% vs NAT ${Math.round(accuracy(nat)! * 100)}%.`, action: 'Do daily NAT drills; write every step and verify units before entering an answer.' })

  const qs = allQuestions(d)
  const timed = qs.map((q) => ({ q, a: lastAttempt(d.questionStats[q.id]) })).filter((x) => x.a && !x.a.skipped && x.a.timeSec > 0)
  if (timed.length >= 10) {
    const over = timed.filter((x) => x.a!.timeSec > (x.q.marks === 1 ? 90 : 180) * 1.3).length / timed.length
    if ((accuracy(acc.total) ?? 0) >= 0.7 && over >= 0.4)
      out.push({ title: 'Good accuracy, slow pace', detail: `${Math.round(over * 100)}% of answers took over 1.3× the time budget (1.5 min per 1-mark, 3 min per 2-mark).`, action: 'Practise in Exam mode with the timer; skip and mark for review when a question passes its budget.' })
  }

  for (const s of SYLLABUS) {
    const rep = qs.filter((q) => q.subjectId === s.id && (d.questionStats[q.id]?.attempts.filter((a) => !a.correct && !a.skipped).length ?? 0) >= 2).length
    if (rep >= 3) out.push({ title: `Repeated mistakes in ${s.name}`, detail: `${rep} questions answered wrong more than once.`, action: 'Open the Mistake Notebook filtered to this subject and write a one-line lesson for each.' })
  }

  const due = revisionDue(d).length
  if (due >= 3) out.push({ title: 'Topics requiring revision', detail: `${due} topics are due or overdue for revision.`, action: 'Clear the Smart Revision queue before starting new topics today.' })

  const weakTopics = ALL_TOPICS.filter((t) => (acc.byTopic[t.id]?.attempted ?? 0) >= 3 && accuracy(acc.byTopic[t.id])! < 0.5)
  if (weakTopics.length) out.push({ title: 'Low-accuracy topics', detail: weakTopics.slice(0, 5).map((t) => t.name).join(', '), action: 'Re-learn the concept, then do 10 topic questions in Practice mode.' })
  return out
}

/**
 * Estimated score range from YOUR mock tests only: mean ± 1 standard deviation of the last ≤5 results,
 * scaled to 100 marks. Not a GATE score, normalised score or rank prediction.
 */
export function estimatedRange(d: AppData) {
  const ms = d.mocks.filter((m) => m.result && m.result.totalMarks > 0).slice(-5)
  if (ms.length < 2) return undefined
  const pcts = ms.map((m) => (m.result!.scored / m.result!.totalMarks) * 100)
  const mean = pcts.reduce((a, b) => a + b, 0) / pcts.length
  const sd = Math.sqrt(pcts.reduce((a, b) => a + (b - mean) ** 2, 0) / (pcts.length - 1))
  const clamp = (x: number) => Math.max(0, Math.min(100, x))
  return { low: Math.round(clamp(mean - sd)), high: Math.round(clamp(mean + sd)), mean: Math.round(mean), n: ms.length, fullLength: ms.filter((m) => m.kind === 'full').length }
}
