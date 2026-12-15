import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { RefreshCcw, Play, AlertTriangle, Sigma } from 'lucide-react'
import { useStore } from '../store/AppStore'
import { ALL_TOPICS, SUBJECT_BY_ID } from '../data/syllabus'
import { FORMULAS } from '../data/formulas'
import { revisionDue, topicProgress } from '../lib/progress'
import { reviewTopic, addHistory } from '../lib/actions'
import { allQuestions, statusOf } from '../lib/questions'
import { addDays, toKey, prettyDate } from '../lib/date'
import { Card, PageHeader, Section, EmptyState, Badge } from '../components/ui'
import { PracticeSession } from '../components/questions/PracticeSession'
import type { Question, RevisionLogEntry } from '../types'

const STAGES = ['Not revised', 'First revision', 'Second revision', 'Third revision', 'Final revision']
const QUALITY: { q: RevisionLogEntry['quality']; label: string; hint: string }[] = [
  { q: 'again', label: 'Forgot', hint: 'Revise tomorrow' },
  { q: 'hard', label: 'Hard', hint: 'Shorter gap' },
  { q: 'good', label: 'Good', hint: 'Next stage' },
  { q: 'easy', label: 'Easy', hint: 'Longer gap' },
]

export default function Revision() {
  const { data, update } = useStore()
  const [session, setSession] = useState<Question[] | null>(null)
  const today = toKey()
  const due = revisionDue(data)
  const pool = useMemo(() => allQuestions(data), [data])

  const retryDue = pool.filter((q) => { const s = data.questionStats[q.id]; return s?.retryOn && s.retryOn <= today && statusOf(s) !== 'correct' })
  const wrongPyqs = pool.filter((q) => q.source === 'official-pyq' && statusOf(data.questionStats[q.id]) === 'incorrect')
  const bookmarked = pool.filter((q) => data.questionStats[q.id]?.bookmarked)
  const mockMistakes = pool.filter((q) => data.questionStats[q.id]?.attempts.some((a) => a.mode === 'mock' && !a.correct && !a.skipped) && statusOf(data.questionStats[q.id]) !== 'correct')
  const weak = ALL_TOPICS.filter((t) => topicProgress(data, t.id).weak)
  const relearn = ALL_TOPICS.filter((t) => (topicProgress(data, t.id).revisionLog ?? []).slice(-3).filter((l) => l.quality === 'again').length >= 2)
  const dueSubjects = new Set(due.map((t) => t.subjectId))
  const formulas = FORMULAS.filter((f) => data.bookmarkedFormulas.includes(f.id) || dueSubjects.has(f.subjectId))
  const conceptNotes = data.notes.filter((n) => n.bookmarked || (n.topicId && due.some((t) => t.id === n.topicId)))

  const upcoming = ALL_TOPICS.map((t) => ({ t, p: topicProgress(data, t.id) })).filter((x) => x.p.nextRevision && x.p.nextRevision > today && x.p.nextRevision <= toKey(addDays(new Date(), 14)))
    .sort((a, b) => a.p.nextRevision!.localeCompare(b.p.nextRevision!))
  const stageCounts = [0, 1, 2, 3, 4].map((s) => ALL_TOPICS.filter((t) => { const p = topicProgress(data, t.id); return p.status === 'completed' && p.revision === s }).length)

  if (session) return <PracticeSession questions={session} mode="revision" onExit={() => setSession(null)} />

  const qBlock = (title: string, qs: Question[], empty: string) => (
    <Card title={title} action={qs.length > 0 && <button className="btn-primary py-1.5 text-xs" onClick={() => setSession(qs.slice(0, 30))}><Play size={14} />Revise {Math.min(qs.length, 30)}</button>}>
      {qs.length === 0 ? <p className="text-sm text-muted">{empty}</p> : (
        <ul className="space-y-1.5 text-sm">{qs.slice(0, 5).map((q) => <li key={q.id} className="line-clamp-1 text-muted">• {q.question}</li>)}{qs.length > 5 && <li className="text-xs text-faint">+{qs.length - 5} more</li>}</ul>
      )}
    </Card>
  )

  return (
    <>
      <PageHeader title="Smart Revision" subtitle={`Adaptive spaced revision on intervals of ${data.settings.revisionIntervals.join(', ')} days (change in Settings).`} />
      <div className="space-y-8">
        <Section id="rev-today" title="Revision due today" subtitle="Rate how well you remembered each topic. The next date adapts to your answer.">
          {due.length === 0 ? (
            <EmptyState icon={<RefreshCcw size={22} />} title="No topic revisions due">Topics enter the schedule when you mark them Completed in the Syllabus (first revision after {data.settings.revisionIntervals[0]} day).</EmptyState>
          ) : (
            <div className="space-y-3">
              {due.map((t) => {
                const p = topicProgress(data, t.id)
                return (
                  <Card key={t.id}>
                    <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
                      <div className="min-w-0 flex-1">
                        <Link to={`/syllabus/${t.subjectId}#${t.id}`} className="font-medium hover:underline">{t.name}</Link>
                        <div className="text-xs text-muted">{SUBJECT_BY_ID[t.subjectId].name} · {STAGES[Math.min(p.revision + 1, 4)]} due{p.weak && <span className="text-warn"> · weak topic</span>}</div>
                        {p.notes && <p className="mt-1 line-clamp-2 text-xs text-muted">{p.notes}</p>}
                      </div>
                      <div className="grid grid-cols-4 gap-1.5">
                        {QUALITY.map((x) => (
                          <button key={x.q} className="btn-outline flex-col gap-0 px-2.5 py-1.5" title={x.hint}
                            onClick={() => update((d) => addHistory(reviewTopic(d, t.id, x.q), 'revision', `Revised ${t.name} (${x.label.toLowerCase()})`))}>
                            <span className="text-xs font-medium">{x.label}</span><span className="text-[10px] text-faint">{x.hint}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </Card>
                )
              })}
            </div>
          )}
          {relearn.length > 0 && (
            <div className="mt-4 flex gap-2 rounded-xl bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-500/10 dark:text-amber-300">
              <AlertTriangle size={16} className="mt-0.5 shrink-0" />
              <span>Relearn the underlying concept (you forgot these in 2 of the last 3 revisions): {relearn.map((t) => t.name).join(', ')}.</span>
            </div>
          )}
        </Section>

        <Section id="rev-questions" title="Questions to revise">
          <div className="grid gap-4 lg:grid-cols-2">
            {qBlock('Retry due (wrong answers)', retryDue, 'Wrong answers come back here the next day, then a week after you get them right.')}
            {qBlock('Incorrect PYQs', wrongPyqs, 'No incorrect official PYQs.')}
            {qBlock('Bookmarked questions', bookmarked, 'Bookmark questions while practising to see them here.')}
            {qBlock('Previous mock test mistakes', mockMistakes, 'Mistakes from submitted mock tests appear here until you get them right.')}
          </div>
        </Section>

        <Section id="rev-material" title="Formulas, concepts and weak topics" defaultOpen={false}>
          <div className="grid gap-4 lg:grid-cols-3">
            <Card title="Formula revision" action={<Link to="/formulas" className="text-xs text-muted hover:text-ink">Formula Book →</Link>}>
              {formulas.length === 0 ? <p className="text-sm text-muted">Bookmark formulas, or have topics due, to see them here.</p> :
                <ul className="space-y-1.5 text-sm">{formulas.slice(0, 8).map((f) => <li key={f.id} className="flex items-center gap-2"><Sigma size={13} className="text-faint" />{f.title}</li>)}</ul>}
            </Card>
            <Card title="Important concepts" action={<Link to="/notes" className="text-xs text-muted hover:text-ink">Notes →</Link>}>
              {conceptNotes.length === 0 ? <p className="text-sm text-muted">Bookmarked notes and notes for due topics appear here.</p> :
                <ul className="space-y-1.5 text-sm">{conceptNotes.slice(0, 8).map((n) => <li key={n.id}>• {n.title}</li>)}</ul>}
            </Card>
            <Card title="Weak topics">
              {weak.length === 0 ? <p className="text-sm text-muted">No weak topics flagged.</p> :
                <ul className="space-y-1.5 text-sm">{weak.map((t) => <li key={t.id}><Link className="hover:underline" to={`/syllabus/${t.subjectId}#${t.id}`}>• {t.name}</Link></li>)}</ul>}
            </Card>
          </div>
        </Section>

        <Section id="rev-schedule" title="Schedule" defaultOpen={false}>
          <div className="grid gap-4 lg:grid-cols-2">
            <Card title="Revision stages (completed topics)">
              <ul className="space-y-2 text-sm">{STAGES.map((s, i) => <li key={s} className="flex justify-between"><span className="text-muted">{i === 0 ? 'Awaiting first revision' : `${s} done`}</span><span className="num font-semibold">{stageCounts[i]}</span></li>)}</ul>
            </Card>
            <Card title="Next 14 days">
              {upcoming.length === 0 ? <p className="text-sm text-muted">Nothing scheduled in the next two weeks.</p> :
                <ul className="space-y-1.5 text-sm">{upcoming.map(({ t, p }) => <li key={t.id} className="flex justify-between gap-3"><span>{t.name}</span><Badge>{prettyDate(p.nextRevision!)}</Badge></li>)}</ul>}
            </Card>
          </div>
        </Section>
      </div>
    </>
  )
}
