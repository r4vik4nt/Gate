import type { AppData } from '../types'
import { SYLLABUS } from '../data/syllabus'
import { revisionDue, topicProgress } from './progress'
import { toKey } from './date'

export interface Recommendation {
  kind: 'revise' | 'weak' | 'continue' | 'start' | 'target'
  title: string
  why: string
  to: string
}

/**
 * Rule-based "what to study today", using ONLY data you have tracked.
 * Stage 4 extends this with PYQ importance, question accuracy and mistake history.
 */
export function recommendToday(data: AppData, max = 5): Recommendation[] {
  const out: Recommendation[] = []
  const topics = SYLLABUS.flatMap((s) => s.topics.map((t) => ({ s, t, p: topicProgress(data, t.id) })))

  for (const t of revisionDue(data).slice(0, 2)) {
    const s = SYLLABUS.find((x) => x.id === t.subjectId)!
    const p = topicProgress(data, t.id)
    out.push({
      kind: 'revise', title: `Revise ${t.name}`, to: `/syllabus/${s.id}#${t.id}`,
      why: `${s.short}: revision ${p.revision + 1} is due (last revised ${p.lastRevised?.slice(0, 10)}). Spaced revision now keeps it from fading.`,
    })
  }

  for (const { s, t, p } of topics.filter((x) => x.p.weak).slice(0, 2)) {
    out.push({
      kind: 'weak', title: `Strengthen ${t.name}`, to: `/syllabus/${s.id}#${t.id}`,
      why: `You flagged this ${s.short} topic as weak${p.pyqDone < 50 ? ` and PYQ coverage is only ${p.pyqDone}%` : ''}.`,
    })
  }

  for (const { s, t, p } of topics.filter((x) => x.p.status === 'learning').slice(0, 2)) {
    out.push({
      kind: 'continue', title: `Finish ${t.name}`, to: `/syllabus/${s.id}#${t.id}`,
      why: `In progress in ${s.short}${p.conceptsDone.length ? ` (${p.conceptsDone.length}/${t.subtopics.length} concepts ticked)` : ''}. Completing started topics beats opening new ones.`,
    })
  }

  // Next unstarted topic, in syllabus order, from the least-complete core subject
  if (out.length < max) {
    const next = topics.find((x) => x.p.status === 'not-started' && x.s.group !== 'aptitude')
    if (next) out.push({
      kind: 'start', title: `Start ${next.t.name}`, to: `/syllabus/${next.s.id}#${next.t.id}`,
      why: `Not started yet in ${next.s.name}. Follow your flow: concept → topic questions → PYQs.`,
    })
  }

  const loggedToday = data.studyLog[toKey()] ?? 0
  const goal = data.settings.dailyGoalHours * 60
  if (loggedToday < goal) {
    out.push({
      kind: 'target', title: `Study ${Math.round(((goal - loggedToday) / 60) * 10) / 10}h more today`,
      why: `Your daily goal is ${data.settings.dailyGoalHours}h and ${Math.round(loggedToday / 6) / 10}h is logged so far.`,
      to: '/',
    })
  }
  // One recommendation per topic: keep the first (highest-priority) reason
  const seen = new Set<string>()
  return out.filter((r) => (r.kind === 'target' || !seen.has(r.to)) && (seen.add(r.to), true)).slice(0, max)
}

/** Preparation level derived only from tracked progress, never assumed. */
export function preparationLevel(completion: number, mocks: number) {
  if (completion >= 0.9 && mocks >= 3) return { label: 'Exam-ready', step: 5 }
  if (completion >= 0.65) return { label: 'Consolidating', step: 4 }
  if (completion >= 0.35) return { label: 'Building', step: 3 }
  if (completion >= 0.1) return { label: 'Foundation', step: 2 }
  return { label: 'Getting started', step: 1 }
}
