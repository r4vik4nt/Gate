import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useStore } from '../store/AppStore'
import { computeProfile } from '../lib/profile'
import { accuracy } from '../lib/stats'
import { formatHours, prettyDate } from '../lib/date'
import { pct } from '../lib/progress'
import { Card, PageHeader, ProgressBar, Stat, cx } from '../components/ui'

export default function Profile() {
  const { data } = useStore()
  const p = useMemo(() => computeProfile(data), [data])
  const [histN, setHistN] = useState(30)
  const history = [...data.history].reverse()

  return (
    <>
      <PageHeader title="My GATE Preparation Profile" subtitle="Built automatically from your tracked topics, questions, tests, study time and revisions. Strong/weak needs at least 3 answered questions." />
      <div className="space-y-6">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <Stat label="Preparation level" value={<span className="font-display text-xl">{p.level.label}</span>} sub={`Stage ${p.level.step} of 5`} />
          <Stat label="Syllabus" value={pct(p.overall.completion)} progress={p.overall.completion} sub={`${p.completedTopics} completed · ${p.notStartedTopics} not started`} />
          <Stat label="Average accuracy" value={p.avgAccuracy === undefined ? '—' : pct(p.avgAccuracy)} sub={`${p.questionsAttempted} questions answered`} />
          <Stat label="Latest mock" value={p.latestMock ? `${p.latestMock.result!.scored}` : '—'} sub={p.latestMock ? `of ${p.latestMock.result!.totalMarks} · ${p.mockCount} tests taken` : 'No tests yet'} />
          <Stat label="Total study" value={formatHours(p.totalMinutes)} sub={`${p.streak}-day streak`} />
          <Stat label="PYQ completion" value={pct(p.overall.pyq)} progress={p.overall.pyq} />
          <Stat label="Revision" value={`${p.revision.revised}/${p.revision.completed}`} sub={`completed topics revised · ${p.revision.due} due now`} />
          <Stat label="Mistakes" value={p.wrongNow} sub={`${p.repeatedMistakes} repeated · ${p.bookmarkedQuestions} bookmarked Qs`} />
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <Card title="Strong subjects">
            <List items={p.strongSubjects.map((x) => ({ k: x.s.id, label: x.s.name, v: accuracy(x.a)!, to: `/syllabus/${x.s.id}` }))} empty="Answer at least 3 questions in a subject with 70%+ accuracy to see it here." />
          </Card>
          <Card title="Weak subjects">
            <List items={p.weakSubjects.map((x) => ({ k: x.s.id, label: x.s.name, v: accuracy(x.a)!, to: `/syllabus/${x.s.id}` }))} empty="No subject below 50% accuracy (with 3+ answers)." bad />
          </Card>
          <Card title="Strong topics">
            <List items={p.strongTopics.map((x) => ({ k: x.t.id, label: x.t.name, v: accuracy(x.a)!, to: `/syllabus/${x.t.subjectId}#${x.t.id}` }))} empty="Topics with 75%+ accuracy (3+ answers) appear here." />
          </Card>
          <Card title="Weak topics">
            <List items={p.weakTopics.map((x) => ({ k: x.t.id, label: x.t.name, v: accuracy(x.a), to: `/syllabus/${x.t.subjectId}#${x.t.id}`, note: x.p.weak ? 'flagged' : undefined }))} empty="Topics you flag as weak or answer below 50% appear here." bad />
          </Card>
          <Card title="Subjects studied">
            {p.studied.length ? <div className="flex flex-wrap gap-2">{p.studied.map((s) => <Link key={s.id} to={`/syllabus/${s.id}`} className="rounded-full bg-sunken px-3 py-1 text-sm hover:bg-line">{s.name}</Link>)}</div>
              : <p className="text-sm text-muted">Mark topics as Learning or Completed in the Syllabus.</p>}
            {p.difficultTopics.length > 0 && <p className="mt-3 text-xs text-muted">Topics you rated hard: {p.difficultTopics.map((x) => x.t.name).join(', ')}</p>}
          </Card>
          <Card title="Upcoming targets" action={<span className="text-xs text-muted">{p.completedTargets} done · {p.pendingTargets} missed</span>}>
            {p.upcomingTargets.length ? (
              <ul className="space-y-1.5 text-sm">{p.upcomingTargets.map((t) => <li key={t.id} className="flex justify-between gap-3"><span>{t.title}</span><span className="text-xs text-muted">{prettyDate(t.date)}</span></li>)}</ul>
            ) : <p className="text-sm text-muted">No upcoming targets. Add some in the Study Planner.</p>}
          </Card>
        </div>

        <Card title="Preparation history" action={<span className="text-xs text-muted">{data.history.length} events</span>}>
          {history.length === 0 ? <p className="text-sm text-muted">Completed topics, sessions, tests, revisions and imports are logged here automatically.</p> : (
            <>
              <ol className="relative space-y-3 border-l border-line pl-5">
                {history.slice(0, histN).map((e, i) => (
                  <li key={i} className="text-sm">
                    <span className={cx('absolute -left-[5px] mt-1.5 h-2.5 w-2.5 rounded-full', e.type === 'mock' ? 'bg-brand-600' : e.type === 'topic' ? 'bg-ok' : 'bg-faint')} />
                    <div>{e.text}</div>
                    <div className="text-[11px] text-faint">{new Date(e.at).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</div>
                  </li>
                ))}
              </ol>
              {history.length > histN && <button className="btn-ghost mt-3 text-xs" onClick={() => setHistN(histN + 50)}>Show more</button>}
            </>
          )}
        </Card>
      </div>
    </>
  )
}

function List({ items, empty, bad }: { items: { k: string; label: string; v?: number; to: string; note?: string }[]; empty: string; bad?: boolean }) {
  if (!items.length) return <p className="text-sm text-muted">{empty}</p>
  return (
    <ul className="space-y-3">
      {items.slice(0, 8).map((x) => (
        <li key={x.k}>
          <Link to={x.to} className="block hover:opacity-80">
            <div className="mb-1 flex justify-between text-sm"><span>{x.label}{x.note && <span className="ml-2 text-[11px] text-warn">{x.note}</span>}</span><span className="num text-xs text-muted">{x.v === undefined ? '' : pct(x.v)}</span></div>
            {x.v !== undefined && <ProgressBar value={x.v} size="sm" color={bad ? 'var(--color-warn)' : undefined} />}
          </Link>
        </li>
      ))}
    </ul>
  )
}
