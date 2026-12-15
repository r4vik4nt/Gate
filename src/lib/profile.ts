import type { AppData } from '../types'
import { SYLLABUS, ALL_TOPICS } from '../data/syllabus'
import { overallStats, subjectStats, topicProgress, revisionDue, studyStreak } from './progress'
import { questionAccuracy, accuracy, repeatedMistakes } from './stats'
import { preparationLevel } from './recommend'
import { toKey } from './date'

const MIN_ATTEMPTS = 3 // never call a subject/topic strong or weak from fewer answers

/**
 * "My GATE Preparation Profile": derived on the fly from everything you track,
 * so it updates automatically after every session, test or revision.
 */
export function computeProfile(d: AppData) {
  const o = overallStats(d)
  const acc = questionAccuracy(d)
  const mocks = d.mocks.filter((m) => m.result).sort((a, b) => (a.submittedAt ?? '').localeCompare(b.submittedAt ?? ''))
  const latest = mocks[mocks.length - 1]

  const subjects = SYLLABUS.map((s) => ({ s, st: subjectStats(d, s), a: acc.bySubject[s.id] }))
  const scoredSubjects = subjects.filter((x) => (x.a?.attempted ?? 0) >= MIN_ATTEMPTS)
  const strongSubjects = scoredSubjects.filter((x) => accuracy(x.a)! >= 0.7).sort((x, y) => accuracy(y.a)! - accuracy(x.a)!)
  const weakSubjects = scoredSubjects.filter((x) => accuracy(x.a)! < 0.5).sort((x, y) => accuracy(x.a)! - accuracy(y.a)!)

  const topics = ALL_TOPICS.map((t) => ({ t, p: topicProgress(d, t.id), a: acc.byTopic[t.id] }))
  const strongTopics = topics.filter((x) => (x.a?.attempted ?? 0) >= MIN_ATTEMPTS && accuracy(x.a)! >= 0.75)
  const weakTopics = topics.filter((x) => x.p.weak || ((x.a?.attempted ?? 0) >= MIN_ATTEMPTS && accuracy(x.a)! < 0.5))

  const totalMinutes = Object.values(d.studyLog).reduce((a, b) => a + b, 0)
  const today = toKey()
  const revised = topics.filter((x) => x.p.revision > 0).length
  const completed = topics.filter((x) => x.p.status === 'completed').length

  return {
    level: preparationLevel(o.completion, mocks.length),
    overall: o,
    studied: subjects.filter((x) => x.st.completed + x.st.learning > 0).map((x) => x.s),
    notStartedTopics: topics.filter((x) => x.p.status === 'not-started').length,
    completedTopics: completed,
    difficultTopics: topics.filter((x) => x.p.difficulty === 'hard'),
    strongSubjects, weakSubjects, strongTopics, weakTopics,
    latestMock: latest,
    mockCount: mocks.length,
    avgAccuracy: accuracy(acc.total),
    questionsAttempted: acc.total.attempted,
    wrongNow: acc.total.wrong,
    repeatedMistakes: repeatedMistakes(d).length,
    bookmarkedQuestions: Object.values(d.questionStats).filter((s) => s.bookmarked).length,
    totalMinutes,
    streak: studyStreak(d.studyLog),
    revision: { revised, completed, due: revisionDue(d).length },
    upcomingTargets: d.tasks.filter((t) => !t.done && t.date >= today).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 8),
    pendingTargets: d.tasks.filter((t) => (t.scope ?? 'day') === 'day' && !t.done && t.date < today).length,
    completedTargets: d.tasks.filter((t) => t.done).length,
    notes: d.notes.length,
  }
}
export type Profile = ReturnType<typeof computeProfile>
