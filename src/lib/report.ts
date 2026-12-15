import type { AppData } from '../types'
import { SUBJECT_BY_ID } from '../data/syllabus'
import { attemptsByDay } from './stats'
import { formatHours } from './date'

/** End-of-day study report for one date. Nothing in here changes your data. */
export function dayReport(d: AppData, date: string) {
  const plannedMin = d.timetable.reduce((a, b) => a + b.minutes, 0)
  const actualMin = d.studyLog[date] ?? 0
  const sessions = d.sessions.filter((s) => s.date === date)
  const byKind: Record<string, number> = {}
  for (const s of sessions) byKind[s.kind] = (byKind[s.kind] ?? 0) + s.minutes
  const tasks = d.tasks.filter((t) => (t.scope ?? 'day') === 'day' && t.date === date)
  const subjects = new Set<string>([...sessions.map((s) => s.subjectId), ...tasks.filter((t) => t.done).map((t) => t.subjectId)].filter(Boolean) as string[])
  const q = attemptsByDay(d)[date]
  const acc = q && q.attempted ? q.correct / q.attempted : undefined

  const tips: string[] = []
  if (actualMin < plannedMin * 0.75) tips.push(`You studied ${formatHours(actualMin)} of the planned ${formatHours(plannedMin)}. Start tomorrow with your hardest block while you are fresh.`)
  const pending = tasks.filter((t) => !t.done)
  if (pending.length) tips.push(`Carry over ${pending.length} pending target${pending.length > 1 ? 's' : ''}, or reschedule them in the planner.`)
  if (q && acc !== undefined && acc < 0.6) tips.push(`Accuracy was ${Math.round(acc * 100)}%. Spend 30 minutes tomorrow reviewing today's wrong answers in the Mistake Notebook before new questions.`)
  if (!q || q.attempted === 0) tips.push('No questions solved. Add at least one PYQ or practice block tomorrow; theory sticks better with questions.')
  for (const b of d.timetable) {
    const did = byKind[b.kind] ?? 0
    if (sessions.length && did < b.minutes * 0.5) tips.push(`${b.label}: ${formatHours(did)} of ${formatHours(b.minutes)} planned.`)
  }
  if (!tips.length) tips.push('On plan. Keep the same structure tomorrow.')

  return {
    plannedMin, actualMin, sessions, byKind, tasks,
    completed: tasks.filter((t) => t.done), pending,
    subjects: [...subjects].map((id) => SUBJECT_BY_ID[id]?.name ?? id),
    questions: q?.attempted ?? 0, correct: q?.correct ?? 0, accuracy: acc,
    tips,
  }
}
