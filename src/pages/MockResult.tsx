import { lazy, Suspense, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, TrendingUp, TrendingDown, Minus } from 'lucide-react'
import { useStore } from '../store/AppStore'
import { allQuestions, isAnswered, isCorrect, marksFor } from '../lib/questions'
import { breakdown, type Breakdown } from '../lib/mock'
import { MISTAKE_LABEL, suggestMistake } from '../lib/actions'
import { prettyDate } from '../lib/date'
import { Card, PageHeader, cx } from '../components/ui'
import { QuestionView } from '../components/questions/QuestionView'
import type { MistakeCategory } from '../types'

const TrendLine = lazy(() => import('../components/charts/TrendLine'))
const mmss = (s: number) => `${Math.floor(s / 60)}m ${String(Math.round(s % 60)).padStart(2, '0')}s`
const accOf = (b: Breakdown) => (b.correct + b.incorrect ? b.correct / (b.correct + b.incorrect) : undefined)

export default function MockResult() {
  const { id } = useParams()
  const { data, update } = useStore()
  const a = data.mocks.find((m) => m.id === id)
  const qmap = useMemo(() => new Map(allQuestions(data).map((q) => [q.id, q])), [data])
  const [view, setView] = useState<'all' | 'wrong' | 'skipped'>('wrong')
  const [open, setOpen] = useState<string | null>(null)

  if (!a?.result) return <p className="text-muted">Result not found. <Link to="/mock-tests" className="underline">Back</Link></p>
  const r = a.result
  const attempted = r.correct + r.incorrect
  const acc = attempted ? r.correct / attempted : 0
  const subjects = breakdown(a, qmap, 'subject')
  const topics = breakdown(a, qmap, 'topic')
  const types = breakdown(a, qmap, 'type')
  const n = a.responses.length
  const ideal = (a.durationMin * 60) / Math.max(1, n)

  // Mistakes: confirmed category or a suggestion
  const wrongQs = a.responses.filter((x) => { const q = qmap.get(x.qid); return q && (x.status === 'answered' || x.status === 'answered-review') && isAnswered(q, x.response) && !isCorrect(q, x.response) })
  const mistakeOf = (qid: string, t: number): { cat: MistakeCategory; confirmed: boolean } => {
    const c = a.mistakes?.[qid]
    return c ? { cat: c, confirmed: true } : { cat: suggestMistake(qmap.get(qid)!, t), confirmed: false }
  }
  const setCat = (qid: string, cat: MistakeCategory) =>
    update((d) => ({
      ...d,
      mocks: d.mocks.map((m) => (m.id === a.id ? { ...m, mistakes: { ...(m.mistakes ?? {}), [qid]: cat } } : m)),
      questionStats: { ...d.questionStats, [qid]: { ...(d.questionStats[qid] ?? { attempts: [] }), mistake: cat } },
    }))
  const catCounts = wrongQs.reduce((c, x) => { const k = mistakeOf(x.qid, x.timeSec).cat; c[k] = (c[k] ?? 0) + 1; return c }, {} as Record<string, number>)

  // Feedback (rule-based, from this test only)
  const ranked = topics.filter((t) => t.correct + t.incorrect > 0)
  const weakest = [...topics].sort((x, y) => (accOf(x) ?? 0.5) - (accOf(y) ?? 0.5) || y.incorrect - x.incorrect).filter((t) => t.incorrect || t.unattempted).slice(0, 3)
  const strongest = [...ranked].sort((x, y) => (accOf(y) ?? 0) - (accOf(x) ?? 0) || y.correct - x.correct).filter((t) => t.correct > 0 && (accOf(t) ?? 0) >= 0.6).slice(0, 3)
  const reviseNow = topics.filter((t) => t.incorrect > 0)
  const morePractice = topics.filter((t) => t.unattempted > 0 && !t.incorrect)
  const actions: string[] = []
  if (r.negative >= 2) actions.push(`You lost ${r.negative} marks to negative marking. In MCQs, answer only when you can eliminate at least two options.`)
  if (r.unattempted / n > 0.3) actions.push(`${r.unattempted} of ${n} questions were left unattempted. Do a quick first pass for 1-mark questions, then return to 2-mark ones.`)
  const slow = a.responses.filter((x) => x.timeSec > ideal * 2).length
  if (slow) actions.push(`${slow} question${slow > 1 ? 's' : ''} took more than twice the per-question budget (${mmss(ideal)}). Move on and mark for review instead.`)
  if (catCounts.calculation >= 2) actions.push('Several calculation errors: write intermediate steps on the scribble pad and re-check units before entering NAT answers.')
  if (catCounts.conceptual >= 2) actions.push('Several conceptual mistakes: re-learn the listed topics before attempting more questions on them.')
  if (types.find((t) => t.key === 'NAT' && (accOf(t) ?? 1) < 0.5)) actions.push('NAT accuracy is below 50%. Practise numerical questions in Practice mode with no options to lean on.')
  if (!actions.length) actions.push('Solid attempt. Keep the same approach and increase difficulty with a Challenge-mode practice set.')
  const nextTest = weakest[0] ? `Topic-wise test on ${weakest[0].label}` : r.unattempted / n > 0.3 ? '1-mark speed test' : 'Full-length or mixed test'

  // Comparison with previous attempts
  const history = data.mocks.filter((m) => m.result).sort((x, y) => (x.submittedAt ?? '').localeCompare(y.submittedAt ?? ''))
  const idx = history.findIndex((m) => m.id === a.id)
  const prev = history.slice(0, idx).filter((m) => m.kind === a.kind).pop() ?? history[idx - 1]
  const pctOf = (m: typeof a) => Math.round((m.result!.scored / Math.max(1, m.result!.totalMarks)) * 1000) / 10
  const delta = prev ? pctOf(a) - pctOf(prev) : undefined

  const reviewList = a.responses.filter((x) => {
    const q = qmap.get(x.qid)
    if (!q) return false
    const counted = (x.status === 'answered' || x.status === 'answered-review') && isAnswered(q, x.response)
    return view === 'all' || (view === 'skipped' ? !counted : counted && !isCorrect(q, x.response))
  })

  return (
    <>
      <Link to="/mock-tests" className="mb-3 inline-flex items-center gap-1 text-sm text-muted hover:text-ink"><ArrowLeft size={15} />Mock tests</Link>
      <PageHeader title={a.title} subtitle={`Submitted ${prettyDate((a.submittedAt ?? a.startedAt).slice(0, 10), { day: 'numeric', month: 'short', year: 'numeric' })} · ${n} questions · ${a.durationMin} min`} />
      <div className="space-y-6">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <Card><div className="text-xs uppercase tracking-wide text-muted">Score</div><div className="num mt-1 text-3xl font-semibold">{r.scored}<span className="text-base text-muted">/{r.totalMarks}</span></div>
            {delta !== undefined && <div className={cx('mt-1 flex items-center gap-1 text-xs', delta > 0 ? 'text-ok' : delta < 0 ? 'text-bad' : 'text-muted')}>{delta > 0 ? <TrendingUp size={13} /> : delta < 0 ? <TrendingDown size={13} /> : <Minus size={13} />}{delta > 0 ? '+' : ''}{delta.toFixed(1)} pts % vs previous</div>}</Card>
          <Card><div className="text-xs uppercase tracking-wide text-muted">Accuracy</div><div className="num mt-1 text-3xl font-semibold">{Math.round(acc * 100)}%</div><div className="text-xs text-muted">{r.correct} correct of {attempted} attempted</div></Card>
          <Card><div className="text-xs uppercase tracking-wide text-muted">Marks</div><div className="num mt-1 text-sm">+{r.positive} earned</div><div className="num text-sm text-bad">−{r.negative} negative</div><div className="text-xs text-muted">{r.incorrect} wrong · {r.unattempted} unattempted</div></Card>
          <Card><div className="text-xs uppercase tracking-wide text-muted">Time</div><div className="num mt-1 text-xl font-semibold">{mmss(r.timeUsedSec)}</div><div className="text-xs text-muted">{mmss(r.timeUsedSec / n)} per question (budget {mmss(ideal)})</div></Card>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <Card title="Feedback">
            <div className="space-y-4 text-sm">
              <FeedbackList title="Biggest weaknesses" items={weakest.map((t) => `${t.label}: ${t.correct}/${t.correct + t.incorrect + t.unattempted} correct${t.incorrect ? `, ${t.incorrect} wrong` : ''}`)} empty="None identified in this test." />
              <FeedbackList title="Strongest areas" items={strongest.map((t) => `${t.label}: ${Math.round((accOf(t) ?? 0) * 100)}% accuracy`)} empty="Not enough correct answers yet to call any area strong." />
              <FeedbackList title="Revise immediately" items={reviseNow.map((t) => t.label)} empty="No wrong answers." />
              <FeedbackList title="Needs more practice" items={morePractice.map((t) => t.label)} empty="Everything was attempted." />
              <div><div className="label">Recommended next test</div><p>{nextTest}</p></div>
              <FeedbackList title="Specific actions" items={actions} />
            </div>
          </Card>
          <div className="space-y-6">
            <Card title="Subject-wise score"><BreakdownTable rows={subjects} /></Card>
            <Card title="MCQ / MSQ / NAT"><BreakdownTable rows={types} /></Card>
          </div>
        </div>

        <Card title="Topic-wise performance"><BreakdownTable rows={topics} /></Card>

        {wrongQs.length > 0 && (
          <Card title="Mistake classification">
            <p className="mb-3 text-xs text-muted">Suggested categories (from time spent and question type) are marked “suggested”. Confirm or change each one.</p>
            <div className="mb-4 flex flex-wrap gap-2">{Object.entries(catCounts).map(([k, v]) => <span key={k} className="rounded-full bg-sunken px-3 py-1 text-xs">{MISTAKE_LABEL[k as MistakeCategory]}: <b className="num">{v}</b></span>)}</div>
            <ul className="space-y-2">
              {wrongQs.map((x) => {
                const q = qmap.get(x.qid)!
                const m = mistakeOf(x.qid, x.timeSec)
                return (
                  <li key={x.qid} className="flex flex-col gap-2 rounded-xl bg-sunken p-3 sm:flex-row sm:items-center">
                    <span className="num text-xs text-muted">Q{a.responses.indexOf(x) + 1} · {mmss(x.timeSec)}</span>
                    <span className="line-clamp-2 flex-1 text-sm">{q.question}</span>
                    <select className="input sm:w-56" value={m.cat} onChange={(e) => setCat(x.qid, e.target.value as MistakeCategory)}>
                      {Object.entries(MISTAKE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}{!m.confirmed && k === m.cat ? ' (suggested)' : ''}</option>)}
                    </select>
                  </li>
                )
              })}
            </ul>
          </Card>
        )}

        {history.length >= 2 && (
          <Card title="Progress across tests (score %)">
            <Suspense fallback={<div className="h-56 animate-pulse rounded-xl bg-sunken" />}>
              <TrendLine data={history.map((m, i) => ({ label: `#${i + 1}`, value: pctOf(m), detail: `${m.title} · ${m.result!.scored}/${m.result!.totalMarks}` }))} />
            </Suspense>
          </Card>
        )}

        <Card title="Solutions" action={
          <div className="flex rounded-lg bg-sunken p-0.5 text-xs">
            {(['wrong', 'skipped', 'all'] as const).map((v) => <button key={v} onClick={() => setView(v)} className={cx('rounded-md px-2.5 py-1 capitalize', view === v ? 'bg-surface font-medium shadow-sm' : 'text-muted')}>{v === 'skipped' ? 'Unattempted' : v}</button>)}
          </div>}>
          <ul className="divide-y divide-line">
            {reviewList.map((x) => {
              const q = qmap.get(x.qid)!
              const i = a.responses.indexOf(x)
              const counted = (x.status === 'answered' || x.status === 'answered-review') && isAnswered(q, x.response)
              const m = counted ? marksFor(q, x.response) : 0
              return (
                <li key={x.qid} className="py-2">
                  <button className="flex w-full items-center gap-3 text-left text-sm" onClick={() => setOpen(open === x.qid ? null : x.qid)}>
                    <span className={cx('num grid h-6 w-6 shrink-0 place-items-center rounded-md text-xs text-white', !counted ? 'bg-faint' : m > 0 ? 'bg-ok' : 'bg-bad')}>{i + 1}</span>
                    <span className="line-clamp-1 flex-1">{q.question}</span>
                    <span className={cx('num text-xs', m > 0 ? 'text-ok' : m < 0 ? 'text-bad' : 'text-muted')}>{m > 0 ? '+' : ''}{Math.round(m * 100) / 100}</span>
                    <span className="num w-16 text-right text-xs text-muted">{mmss(x.timeSec)}</span>
                  </button>
                  {open === x.qid && <div className="mt-3"><QuestionView q={q} response={counted ? x.response : undefined} reveal /></div>}
                </li>
              )
            })}
            {reviewList.length === 0 && <li className="py-6 text-center text-sm text-muted">Nothing in this view.</li>}
          </ul>
        </Card>
      </div>
    </>
  )
}

function FeedbackList({ title, items, empty }: { title: string; items: string[]; empty?: string }) {
  return (
    <div>
      <div className="label">{title}</div>
      {items.length ? <ul className="list-disc space-y-1 pl-5">{items.map((x, i) => <li key={i}>{x}</li>)}</ul> : <p className="text-muted">{empty}</p>}
    </div>
  )
}

function BreakdownTable({ rows }: { rows: Breakdown[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead><tr className="text-left text-xs text-muted"><th className="py-1.5 font-medium" /><th className="text-right font-medium">Score</th><th className="text-right font-medium">✓</th><th className="text-right font-medium">✗</th><th className="text-right font-medium">—</th><th className="text-right font-medium">Accuracy</th></tr></thead>
        <tbody className="divide-y divide-line">
          {rows.map((b) => {
            const acc = accOf(b)
            return (
              <tr key={b.key}>
                <td className="py-2 pr-2">{b.label}</td>
                <td className="num text-right">{b.scored}/{b.total}</td>
                <td className="num text-right text-ok">{b.correct}</td>
                <td className="num text-right text-bad">{b.incorrect}</td>
                <td className="num text-right text-muted">{b.unattempted}</td>
                <td className="num text-right">{acc === undefined ? '—' : `${Math.round(acc * 100)}%`}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
