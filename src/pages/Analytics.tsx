import { lazy, Suspense, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Lightbulb, Download } from 'lucide-react'
import { useStore } from '../store/AppStore'
import { SYLLABUS, ALL_TOPICS, SUBJECT_BY_ID } from '../data/syllabus'
import { periodReport, insights, estimatedRange, type Period } from '../lib/analytics'
import { questionAccuracy, accuracy } from '../lib/stats'
import { subjectStats, overallStats, pct, studyStreak, topicProgress } from '../lib/progress'
import { allQuestions, lastAttempt } from '../lib/questions'
import { downloadFile, toCsv } from '../lib/storage'
import { formatHours, lastNDays, toKey } from '../lib/date'
import { Card, PageHeader, Section, Stat, EmptyState, ProgressBar, cx } from '../components/ui'

const Bars = lazy(() => import('../components/charts/Bars'))
const TrendLine = lazy(() => import('../components/charts/TrendLine'))
const Fallback = () => <div className="h-56 animate-pulse rounded-xl bg-sunken" />

export default function Analytics() {
  const { data } = useStore()
  const [period, setPeriod] = useState<Period>('day')
  const rep = useMemo(() => periodReport(data, period), [data, period])
  const acc = useMemo(() => questionAccuracy(data), [data])
  const tips = useMemo(() => insights(data), [data])
  const est = estimatedRange(data)
  const o = overallStats(data)
  const mocks = data.mocks.filter((m) => m.result).sort((a, b) => (a.submittedAt ?? '').localeCompare(b.submittedAt ?? ''))
  const last30 = lastNDays(30).filter((k) => (data.studyLog[k] ?? 0) > 0).length
  const pyqs = allQuestions(data).filter((q) => q.source === 'official-pyq')
  const pyqTried = pyqs.filter((q) => lastAttempt(data.questionStats[q.id])).length
  const pyqOk = pyqs.filter((q) => lastAttempt(data.questionStats[q.id])?.correct).length
  const revLogs = ALL_TOPICS.flatMap((t) => topicProgress(data, t.id).revisionLog ?? [])
  const revGood = revLogs.filter((l) => l.quality === 'good' || l.quality === 'easy').length
  const completed = ALL_TOPICS.filter((t) => topicProgress(data, t.id).status === 'completed').length
  const revised = ALL_TOPICS.filter((t) => topicProgress(data, t.id).revision > 0).length
  const avgT = (m: 1 | 2) => {
    const xs = allQuestions(data).filter((q) => q.marks === m).map((q) => lastAttempt(data.questionStats[q.id])).filter((a) => a && !a.skipped && a.timeSec > 0)
    return xs.length ? xs.reduce((s, a) => s + a!.timeSec, 0) / xs.length : undefined
  }
  const topicRows = ALL_TOPICS.filter((t) => acc.byTopic[t.id]?.attempted).map((t) => ({ t, a: acc.byTopic[t.id] })).sort((x, y) => accuracy(x.a)! - accuracy(y.a)!)

  const exportCsv = () => {
    const rows: (string | number | undefined)[][] = [['Section', 'Name', 'Completion %', 'Attempted', 'Correct', 'Accuracy %', 'Extra']]
    for (const s of SYLLABUS) { const st = subjectStats(data, s), a = acc.bySubject[s.id]; rows.push(['Subject', s.name, Math.round(st.completion * 100), a?.attempted ?? 0, a?.correct ?? 0, a?.attempted ? Math.round((a.correct / a.attempted) * 100) : '', `PYQ ${Math.round(st.pyq * 100)}%`]) }
    for (const { t, a } of topicRows) rows.push(['Topic', `${SUBJECT_BY_ID[t.subjectId].short}: ${t.name}`, '', a.attempted, a.correct, Math.round((a.correct / a.attempted) * 100), ''])
    for (const m of mocks) rows.push(['Mock', `${m.title} (${(m.submittedAt ?? '').slice(0, 10)})`, '', m.result!.correct + m.result!.incorrect, m.result!.correct, '', `Score ${m.result!.scored}/${m.result!.totalMarks}, negative ${m.result!.negative}`])
    for (const k of Object.keys(data.studyLog).sort()) rows.push(['Study day', k, '', '', '', '', `${data.studyLog[k]} min`])
    downloadFile(`gate-cse-2027-performance-${toKey()}.csv`, toCsv(rows), 'text/csv')
  }

  return (
    <>
      <PageHeader title="Performance Analytics" subtitle="All charts use your stored data only." actions={<button className="btn-outline" onClick={exportCsv}><Download size={16} />Export CSV report</button>} />
      <div className="space-y-8">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <Stat label="Syllabus" value={pct(o.completion)} progress={o.completion} />
          <Stat label="Overall accuracy" value={accuracy(acc.total) === undefined ? '—' : pct(accuracy(acc.total)!)} sub={`${acc.total.attempted} questions`} />
          <Stat label="Consistency" value={`${last30}/30`} sub={`days studied · ${studyStreak(data.studyLog)}-day streak`} />
          <Stat label="Avg time per question" value={avgT(1) === undefined && avgT(2) === undefined ? '—' : `${avgT(1) ? Math.round(avgT(1)!) + 's' : '—'} / ${avgT(2) ? Math.round(avgT(2)!) + 's' : '—'}`} sub="1-mark / 2-mark (budget 90s / 180s)" />
        </div>

        <Section id="an-insights" title="Insights and actions">
          {tips.length === 0 ? <p className="text-sm text-muted">No patterns yet. Insights appear once you have logged study time and answered at least 10 questions.</p> : (
            <div className="grid gap-4 md:grid-cols-2">
              {tips.map((t, i) => (
                <Card key={i}>
                  <div className="flex gap-3"><Lightbulb size={18} className="mt-0.5 shrink-0 text-accent" />
                    <div><div className="font-medium">{t.title}</div><p className="mt-1 text-sm text-muted">{t.detail}</p><p className="mt-2 text-sm"><b>Do this:</b> {t.action}</p></div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </Section>

        <Section id="an-period" title="Daily, weekly and monthly reports" action={
          <div className="flex rounded-lg bg-sunken p-0.5 text-xs">
            {(['day', 'week', 'month'] as Period[]).map((p) => <button key={p} onClick={() => setPeriod(p)} className={cx('rounded-md px-2.5 py-1', period === p ? 'bg-surface font-medium shadow-sm' : 'text-muted')}>{p === 'day' ? 'Daily' : p === 'week' ? 'Weekly' : 'Monthly'}</button>)}
          </div>}>
          <div className="grid gap-6 lg:grid-cols-2">
            <Card title="Study hours"><Suspense fallback={<Fallback />}><Bars data={rep.map((b) => ({ label: b.label, value: Math.round((b.minutes / 60) * 10) / 10, detail: `${b.days} day(s) studied, ${b.sessions} session(s)` }))} unit="h" refY={period === 'day' ? data.settings.dailyGoalHours : undefined} refLabel="Goal" /></Suspense></Card>
            <Card title="Questions solved">
              <Suspense fallback={<Fallback />}><Bars data={rep.map((b) => ({ label: b.label, value: b.attempted, detail: b.attempted ? `${Math.round((b.correct / b.attempted) * 100)}% accuracy` : undefined }))} /></Suspense>
            </Card>
          </div>
          <Card className="mt-6">
            <div className="overflow-x-auto"><table className="w-full text-sm">
              <thead><tr className="text-left text-xs text-muted"><th className="py-1.5 font-medium">Period</th><th className="text-right font-medium">Hours</th><th className="text-right font-medium">Days</th><th className="text-right font-medium">Questions</th><th className="text-right font-medium">Accuracy</th><th className="text-right font-medium">Targets done</th></tr></thead>
              <tbody className="divide-y divide-line">{[...rep].reverse().map((b) => (
                <tr key={b.key}><td className="py-1.5">{b.label}</td><td className="num text-right">{formatHours(b.minutes)}</td><td className="num text-right">{b.days}</td><td className="num text-right">{b.attempted}</td><td className="num text-right">{b.attempted ? `${Math.round((b.correct / b.attempted) * 100)}%` : '—'}</td><td className="num text-right">{b.tasksDone}</td></tr>
              ))}</tbody>
            </table></div>
          </Card>
        </Section>

        <Section id="an-mocks" title="Mock test progression">
          <div className="grid gap-6 lg:grid-cols-3">
            <Card className="lg:col-span-2" title="Score % over time">
              {mocks.length < 2 ? <EmptyState icon={<Lightbulb size={20} />} title="Take at least 2 tests to see a trend" /> :
                <Suspense fallback={<Fallback />}><TrendLine data={mocks.map((m, i) => ({ label: `#${i + 1}`, value: Math.round((m.result!.scored / m.result!.totalMarks) * 1000) / 10, detail: m.title }))} /></Suspense>}
            </Card>
            <Card title="Estimated score range">
              {est ? (
                <div>
                  <div className="num font-display text-3xl font-bold">{est.low}–{est.high}</div>
                  <div className="text-sm text-muted">out of 100 (average {est.mean})</div>
                  <p className="mt-3 text-xs leading-relaxed text-muted">An <b>estimate</b> from your last {est.n} mock result{est.n > 1 ? 's' : ''} ({est.fullLength} full-length), scaled to 100 marks: average ± one standard deviation. It is <b>not</b> an actual GATE score, normalised score or rank prediction. Practice mocks differ from the real paper.</p>
                </div>
              ) : <p className="text-sm text-muted">Needs at least 2 submitted mock tests.</p>}
            </Card>
          </div>
        </Section>

        <Section id="an-subjects" title="Subject-wise performance">
          <Card>
            <div className="overflow-x-auto"><table className="w-full text-sm">
              <thead><tr className="text-left text-xs text-muted"><th className="py-1.5 font-medium">Subject</th><th className="w-40 font-medium">Syllabus</th><th className="text-right font-medium">PYQ %</th><th className="text-right font-medium">Answered</th><th className="text-right font-medium">Accuracy</th><th className="text-right font-medium">Avg time</th></tr></thead>
              <tbody className="divide-y divide-line">{SYLLABUS.map((s) => {
                const st = subjectStats(data, s), a = acc.bySubject[s.id]
                return (
                  <tr key={s.id}>
                    <td className="py-2"><Link className="hover:underline" to={`/syllabus/${s.id}`}>{s.name}</Link></td>
                    <td><div className="flex items-center gap-2"><ProgressBar value={st.completion} size="sm" /><span className="num w-9 text-xs">{pct(st.completion)}</span></div></td>
                    <td className="num text-right">{pct(st.pyq)}</td>
                    <td className="num text-right">{a?.attempted ?? 0}</td>
                    <td className={cx('num text-right', a && accuracy(a)! < 0.5 && a.attempted >= 3 && 'text-bad', a && accuracy(a)! >= 0.7 && a.attempted >= 3 && 'text-ok')}>{a?.attempted ? pct(accuracy(a)!) : '—'}</td>
                    <td className="num text-right">{a?.attempted ? `${Math.round(a.timeSec / a.attempted)}s` : '—'}</td>
                  </tr>
                )
              })}</tbody>
            </table></div>
          </Card>
        </Section>

        <Section id="an-topics" title="Topic-wise accuracy" subtitle="Weakest first">
          <Card>
            {topicRows.length === 0 ? <p className="text-sm text-muted">Answer questions to see topic accuracy.</p> : (
              <ul className="space-y-3">{topicRows.map(({ t, a }) => (
                <li key={t.id}><div className="mb-1 flex justify-between text-sm"><span>{t.name} <span className="text-xs text-muted">· {SUBJECT_BY_ID[t.subjectId].short}</span></span><span className="num text-xs">{pct(accuracy(a)!)} · {a.attempted} Q</span></div><ProgressBar value={accuracy(a)!} size="sm" /></li>
              ))}</ul>
            )}
          </Card>
        </Section>

        <Section id="an-other" title="PYQs and revision">
          <div className="grid gap-4 md:grid-cols-3">
            <Stat label="PYQ success rate" value={pyqTried ? pct(pyqOk / pyqTried) : '—'} sub={`${pyqTried} of ${pyqs.length} loaded PYQs attempted`} />
            <Stat label="Revision completion" value={completed ? pct(revised / completed) : '—'} sub={`${revised} of ${completed} completed topics revised at least once`} progress={completed ? revised / completed : 0} />
            <Stat label="Revision effectiveness" value={revLogs.length ? pct(revGood / revLogs.length) : '—'} sub={`${revLogs.length} revisions rated; share rated good/easy`} />
          </div>
        </Section>
      </div>
    </>
  )
}
