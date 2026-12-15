import { useMemo, useState } from 'react'
import { Play, AlertTriangle } from 'lucide-react'
import { useStore } from '../store/AppStore'
import { SYLLABUS } from '../data/syllabus'
import { allQuestions, statusOf } from '../lib/questions'
import { MISTAKE_LABEL, setMistake } from '../lib/actions'
import { prettyDate } from '../lib/date'
import { Card, PageHeader, EmptyState, cx } from '../components/ui'
import { QuestionView, QuestionMeta } from '../components/questions/QuestionView'
import { PracticeSession } from '../components/questions/PracticeSession'
import type { MistakeCategory, Question } from '../types'

export default function Mistakes() {
  const { data, update } = useStore()
  const [cat, setCat] = useState<MistakeCategory | ''>('')
  const [subjectId, setSubjectId] = useState('')
  const [showFixed, setShowFixed] = useState(false)
  const [open, setOpen] = useState<string | null>(null)
  const [session, setSession] = useState<Question[] | null>(null)

  const rows = useMemo(() => allQuestions(data).map((q) => {
    const s = data.questionStats[q.id]
    const wrong = s?.attempts.filter((a) => !a.correct && !a.skipped) ?? []
    return { q, s, wrong: wrong.length, last: wrong[wrong.length - 1], fixed: statusOf(s) === 'correct' }
  }).filter((r) => r.wrong > 0), [data])

  const list = rows.filter((r) => (showFixed || !r.fixed) && (!cat || r.s?.mistake === cat) && (!subjectId || r.q.subjectId === subjectId))
    .sort((a, b) => b.wrong - a.wrong || (b.last?.at ?? '').localeCompare(a.last?.at ?? ''))
  const counts = rows.filter((r) => !r.fixed).reduce((c, r) => { const k = r.s?.mistake ?? 'conceptual'; c[k] = (c[k] ?? 0) + 1; return c }, {} as Record<string, number>)
  const frequent = rows.filter((r) => r.wrong >= 2 && !r.fixed)

  if (session) return <PracticeSession questions={session} mode="revision" onExit={() => setSession(null)} />

  return (
    <>
      <PageHeader title="Mistake Notebook" subtitle="Every question you got wrong in practice or mocks, why, and when to retry it."
        actions={list.length > 0 && <button className="btn-primary" onClick={() => setSession(list.slice(0, 30).map((r) => r.q))}><Play size={16} />Retry {Math.min(list.length, 30)}</button>} />
      {rows.length === 0 ? <EmptyState icon={<AlertTriangle size={22} />} title="No mistakes recorded yet">Wrong answers from Practice Arena, PYQ Explorer and mock tests are collected here automatically.</EmptyState> : (
        <div className="space-y-6">
          <div className="flex flex-wrap gap-2">
            <button onClick={() => setCat('')} className={cx('rounded-full border px-3 py-1 text-xs', !cat ? 'border-brand-600 bg-brand-600 text-white' : 'border-line text-muted')}>All open ({rows.filter((r) => !r.fixed).length})</button>
            {(Object.keys(MISTAKE_LABEL) as MistakeCategory[]).map((k) => (
              <button key={k} onClick={() => setCat(k)} className={cx('rounded-full border px-3 py-1 text-xs', cat === k ? 'border-brand-600 bg-brand-600 text-white' : 'border-line text-muted')}>{MISTAKE_LABEL[k]} ({counts[k] ?? 0})</button>
            ))}
          </div>
          {frequent.length > 0 && (
            <Card title="Frequently incorrect">
              <p className="mb-2 text-xs text-muted">Wrong two or more times and not yet answered correctly.</p>
              <ul className="space-y-1 text-sm">{frequent.slice(0, 6).map((r) => <li key={r.q.id} className="line-clamp-1">• <span className="num text-bad">{r.wrong}×</span> {r.q.question}</li>)}</ul>
            </Card>
          )}
          <div className="flex flex-wrap items-center gap-3">
            <select className="input w-56" value={subjectId} onChange={(e) => setSubjectId(e.target.value)} aria-label="Subject"><option value="">All subjects</option>{SYLLABUS.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
            <label className="flex items-center gap-2 text-sm text-muted"><input type="checkbox" checked={showFixed} onChange={(e) => setShowFixed(e.target.checked)} className="accent-brand-600" />Include ones I have since answered correctly</label>
          </div>
          <ul className="space-y-3">
            {list.map(({ q, s, wrong, last, fixed }) => (
              <li key={q.id} className="card p-4">
                <button className="w-full text-left" onClick={() => setOpen(open === q.id ? null : q.id)}>
                  <QuestionMeta q={q} />
                  <p className="mt-2 line-clamp-2 text-sm">{q.question}</p>
                </button>
                <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
                  <span className="text-xs text-muted">Wrong {wrong}× · last {last ? prettyDate(last.at.slice(0, 10)) : ''}{s?.retryOn && !fixed ? ` · retry ${prettyDate(s.retryOn)}` : ''}{fixed && <span className="text-ok"> · now correct</span>}</span>
                  <div className="flex-1" />
                  <select className="input py-1.5 text-sm sm:w-56" value={s?.mistake ?? 'conceptual'} onChange={(e) => update((d) => setMistake(d, q.id, e.target.value as MistakeCategory))} aria-label="Mistake category">
                    {Object.entries(MISTAKE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                </div>
                <input className="input mt-2 py-1.5 text-sm" placeholder="Why was it wrong? What to remember next time…" defaultValue={s?.mistakeNote ?? ''}
                  onBlur={(e) => update((d) => setMistake(d, q.id, d.questionStats[q.id]?.mistake ?? 'conceptual', e.target.value))} />
                {open === q.id && <div className="mt-4 border-t border-line pt-4"><QuestionView q={q} response={last?.response as never} reveal /></div>}
              </li>
            ))}
            {list.length === 0 && <li className="py-6 text-center text-sm text-muted">No mistakes match these filters.</li>}
          </ul>
        </div>
      )}
    </>
  )
}
