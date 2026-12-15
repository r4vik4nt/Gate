import type { AppData } from '../types'
import { SYLLABUS, ALL_TOPICS, SUBJECT_BY_ID } from '../data/syllabus'
import { revisionDue, topicProgress, subjectStats } from './progress'
import { questionAccuracy, accuracy } from './stats'
import { analysePyqs } from './pyqAnalysis'
import { allQuestions, statusOf } from './questions'
import { MISTAKE_LABEL } from './actions'
import { formatHours, toKey } from './date'
import type { MistakeCategory } from '../types'

export interface Recommendation {
  kind: 'study' | 'weak' | 'pyq' | 'revise' | 'test' | 'target'
  title: string
  why: string
  to: string
}

/**
 * "What should I study today?" from tracked data only:
 * syllabus status, question accuracy, mistakes, revision schedule, imported PYQ frequency, mock history and time logged.
 * Mastered topics (completed + ≥80% accuracy on ≥5 answers) are skipped unless their revision is due.
 */
export function recommendToday(d: AppData): Recommendation[] {
  const out: Recommendation[] = []
  const acc = questionAccuracy(d)
  const pyq = analysePyqs(d)
  const pyqBy = Object.fromEntries(pyq.topics.map((t) => [t.topicId, t]))
  const topics = ALL_TOPICS.map((t) => ({ t, p: topicProgress(d, t.id), a: acc.byTopic[t.id], s: SUBJECT_BY_ID[t.subjectId] }))
  const mastered = (x: (typeof topics)[number]) => x.p.status === 'completed' && (x.a?.attempted ?? 0) >= 5 && accuracy(x.a)! >= 0.8
  const link = (x: (typeof topics)[number]) => `/syllabus/${x.t.subjectId}#${x.t.id}`
  const used = new Set<string>()

  // 1. Most important topic to study
  const candidates = topics.filter((x) => x.p.status !== 'completed' && x.s.group !== 'aptitude')
  const byPriority = [...candidates].sort((a, b) => (pyqBy[b.t.id]?.score ?? 0) - (pyqBy[a.t.id]?.score ?? 0))
  const learning = candidates.filter((x) => x.p.status === 'learning')
  const pick = (pyq.totalQuestions && pyqBy[byPriority[0]?.t.id]?.count ? byPriority[0] : undefined) ?? learning[0] ??
    [...candidates].sort((a, b) => subjectStats(d, a.s).completion - subjectStats(d, b.s).completion)[0]
  if (pick) {
    const ev = pyqBy[pick.t.id]
    used.add(pick.t.id)
    out.push({
      kind: 'study', title: `${pick.p.status === 'learning' ? 'Continue' : 'Study'} ${pick.t.name}`, to: link(pick),
      why: ev?.count ? `High-value topic in your loaded PYQs: ${ev.reason}` :
        pick.p.status === 'learning' ? `Already in progress in ${pick.s.short} (${pick.p.conceptsDone.length}/${pick.t.subtopics.length} concepts ticked). Finishing started topics beats opening new ones.` :
          `${pick.s.name} is one of your least-covered subjects. Follow your flow: concept → topic questions → PYQs.`,
    })
  }

  // 2. Weak topic requiring improvement
  const weak = topics.filter((x) => !used.has(x.t.id) && !mastered(x) && (x.p.weak || ((x.a?.attempted ?? 0) >= 3 && accuracy(x.a)! < 0.6)))
    .sort((a, b) => (accuracy(a.a) ?? 0.5) - (accuracy(b.a) ?? 0.5))[0]
  if (weak) {
    const wrongCats = allQuestions(d).filter((q) => q.topicId === weak.t.id && statusOf(d.questionStats[q.id]) === 'incorrect').map((q) => d.questionStats[q.id].mistake).filter(Boolean) as MistakeCategory[]
    const topCat = Object.entries(wrongCats.reduce((m, c) => { m[c] = (m[c] ?? 0) + 1; return m }, {} as Record<string, number>)).sort((a, b) => b[1] - a[1])[0]
    const a = accuracy(weak.a)
    used.add(weak.t.id)
    out.push({
      kind: 'weak', title: `Strengthen ${weak.t.name}`, to: `/practice?topic=${weak.t.id}`,
      why: `${a !== undefined ? `Your accuracy here is ${Math.round(a * 100)}% over ${weak.a!.attempted} questions` : 'You flagged this topic as weak'}` +
        `${topCat ? `, mostly ${MISTAKE_LABEL[topCat[0] as MistakeCategory].toLowerCase()}s (${topCat[1]})` : ''}. Re-read the concept, then practise.`,
    })
  }

  // 3. PYQs to solve
  if (pyq.totalQuestions) {
    const withUnsolved = topics.filter((x) => !used.has(x.t.id) && x.p.status !== 'not-started' && (pyqBy[x.t.id]?.questions.some((q) => statusOf(d.questionStats[q.id]) === 'unsolved')))
      .sort((a, b) => (pyqBy[b.t.id]?.score ?? 0) - (pyqBy[a.t.id]?.score ?? 0))[0]
    if (withUnsolved) {
      const n = pyqBy[withUnsolved.t.id].questions.filter((q) => statusOf(d.questionStats[q.id]) === 'unsolved').length
      out.push({ kind: 'pyq', title: `Solve ${n} PYQ${n > 1 ? 's' : ''} on ${withUnsolved.t.name}`, to: `/pyq?topic=${withUnsolved.t.id}`, why: `You have studied this topic and ${n} official PYQ${n > 1 ? 's are' : ' is'} still unsolved. ${pyqBy[withUnsolved.t.id].priority} priority.` })
    }
  } else {
    out.push({ kind: 'pyq', title: 'Load official PYQs', to: '/pyq', why: 'No verified PYQs are loaded yet. Import them (JSON/CSV) to unlock PYQ practice, pattern analysis and priority-based recommendations.' })
  }

  // 4. Revision
  const due = revisionDue(d)
  if (due[0]) {
    const p = topicProgress(d, due[0].id)
    const lastQ = p.revisionLog?.[p.revisionLog.length - 1]?.quality
    out.push({ kind: 'revise', title: `Revise ${due[0].name}${due.length > 1 ? ` (+${due.length - 1} more)` : ''}`, to: '/revision',
      why: `Revision ${Math.min(p.revision + 1, 4)} is due today${lastQ ? `; last time you rated it “${lastQ}”` : ''}. Spaced revision now stops it from fading.` })
  }

  // 5. Practice test
  const mocks = d.mocks.filter((m) => m.result)
  const last = mocks[mocks.length - 1]
  const daysSince = last?.submittedAt ? Math.floor((Date.now() - new Date(last.submittedAt).getTime()) / 86_400_000) : undefined
  const weakSubj = SYLLABUS.map((s) => ({ s, a: acc.bySubject[s.id] })).filter((x) => (x.a?.attempted ?? 0) >= 3).sort((a, b) => accuracy(a.a)! - accuracy(b.a)!)[0]
  out.push({
    kind: 'test', to: '/mock-tests',
    title: !last ? 'Take your first timed test' : daysSince! >= 5 ? 'Take a mixed timed test' : weakSubj ? `Subject test: ${weakSubj.s.name}` : 'Take a 2-mark timed test',
    why: !last ? 'A short timed test shows your speed and accuracy under GATE marking.' :
      daysSince! >= 5 ? `Your last test was ${daysSince} days ago. Regular tests build exam stamina.` :
        weakSubj ? `${weakSubj.s.name} has your lowest accuracy (${Math.round(accuracy(weakSubj.a)! * 100)}%).` : 'Mix in harder questions to keep improving.',
  })

  // 6. Daily target
  const logged = d.studyLog[toKey()] ?? 0
  const goal = d.settings.dailyGoalHours * 60
  out.push({ kind: 'target', to: '/planner',
    title: logged >= goal ? 'Daily goal reached' : `Study ${formatHours(goal - logged)} more today`,
    why: `Goal ${d.settings.dailyGoalHours}h, logged ${formatHours(logged)}. Planned split: ${d.timetable.map((b) => `${b.label.toLowerCase()} ${formatHours(b.minutes)}`).join(', ')}.` })

  return out
}

/** Preparation level derived only from tracked progress, never assumed. */
export function preparationLevel(completion: number, mocks: number) {
  if (completion >= 0.9 && mocks >= 3) return { label: 'Exam-ready', step: 5 }
  if (completion >= 0.65) return { label: 'Consolidating', step: 4 }
  if (completion >= 0.35) return { label: 'Building', step: 3 }
  if (completion >= 0.1) return { label: 'Foundation', step: 2 }
  return { label: 'Getting started', step: 1 }
}
