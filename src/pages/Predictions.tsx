import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Telescope, ChevronDown, Info } from 'lucide-react'
import { useStore } from '../store/AppStore'
import { SYLLABUS, SUBJECT_BY_ID } from '../data/syllabus'
import { analysePyqs, PRIORITY_TONE, type Priority, type TopicAnalysis } from '../lib/pyqAnalysis'
import { questionAccuracy, accuracy } from '../lib/stats'
import { topicProgress } from '../lib/progress'
import { Card, PageHeader, Section, EmptyState, Badge, cx } from '../components/ui'

export default function Predictions() {
  const { data } = useStore()
  const a = useMemo(() => analysePyqs(data), [data])
  const acc = useMemo(() => questionAccuracy(data), [data])
  const [subjectId, setSubjectId] = useState('')
  const [prio, setPrio] = useState<Priority | ''>('')
  const [open, setOpen] = useState<string | null>(null)

  if (!a.totalQuestions) {
    return (
      <>
        <PageHeader title="GATE 2027 Predictions" subtitle="Evidence-based topic priorities from verified PYQs." />
        <EmptyState icon={<Telescope size={24} />} title="No official PYQs loaded, so no analysis yet">
          This page only analyses verified GATE CSE PYQs that you import. It never invents historical frequencies. Import papers in <Link to="/pyq" className="underline">PYQ Explorer</Link> (add <code>tags</code> such as “round robin” or “normalization” to group similar questions).
        </EmptyState>
      </>
    )
  }

  const rows = a.topics.filter((t) => (!subjectId || t.subjectId === subjectId) && (!prio || t.priority === prio))
    .sort((x, y) => y.score - x.score || x.name.localeCompare(y.name))
  const counts = a.topics.reduce((m, t) => { if (t.count) m[t.priority] = (m[t.priority] ?? 0) + 1; return m }, {} as Record<string, number>)
  const rising = a.topics.filter((t) => t.trend === 'rising')
  const falling = a.topics.filter((t) => t.trend === 'falling')
  const calc = a.topics.filter((t) => t.calcIntensive)

  const recommendation = (t: TopicAnalysis) => {
    const p = topicProgress(data, t.topicId)
    const ac = accuracy(acc.byTopic[t.topicId])
    if (!t.count) return 'Cover the basics; no evidence of frequent questions in the loaded papers.'
    if (p.status === 'not-started') return `Start this topic soon: ${t.priority.toLowerCase()} priority in past papers.`
    if (ac !== undefined && ac < 0.6) return `Your accuracy is ${Math.round(ac * 100)}%. Re-learn and drill the repeated concepts below.`
    if (p.status === 'completed' && (ac ?? 0) >= 0.8) return 'In good shape. Keep it in spaced revision and do timed PYQs.'
    return t.calcIntensive ? 'Practise numericals (NAT) under time limits.' : 'Solve all PYQs on it, then mixed practice.'
  }

  return (
    <>
      <PageHeader title="GATE 2027 Predictions" subtitle={`Based on ${a.totalQuestions} verified PYQs from ${a.years.length} year${a.years.length > 1 ? 's' : ''} (${a.years[0]}–${a.years[a.years.length - 1]}), ${a.papers} paper${a.papers > 1 ? 's' : ''}.`} />
      <div className="mb-6 flex gap-2 rounded-xl border border-line bg-surface p-4 text-sm text-muted">
        <Info size={16} className="mt-0.5 shrink-0 text-brand-600" />
        <p><b className="text-ink">Historical evidence</b> (counts, years, marks) is computed directly from the built-in PYQ bank and any PYQs you imported. Questions whose year could not be cross-checked are left out. The bank skips questions that need a figure, so counts are a sample of each paper, not the full paper. <b className="text-ink">Priority and outlook</b> are estimates from that history: frequency (50%), marks per paper (35%) and recency (15%). They are not guarantees, and any syllabus topic can appear. Overall confidence: <b className="text-ink">{a.datasetConfidence}</b> ({a.years.length} year{a.years.length > 1 ? 's' : ''} loaded; 8+ gives high confidence).</p>
      </div>
      <div className="space-y-8">
        <Section id="pred-summary" title="Pattern summary">
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <Card title="Priority mix">{(['Very High', 'High', 'Medium', 'Low'] as Priority[]).map((p) => <div key={p} className="flex justify-between text-sm"><span>{p}</span><span className="num font-semibold">{counts[p] ?? 0}</span></div>)}<p className="mt-2 text-xs text-muted">{a.topics.filter((t) => !t.count).length} syllabus topics not seen in loaded papers.</p></Card>
            <Card title="More frequent recently">{rising.length ? rising.slice(0, 6).map((t) => <div key={t.topicId} className="text-sm">• {t.name}</div>) : <p className="text-sm text-muted">Needs 4+ years loaded.</p>}</Card>
            <Card title="Less frequent recently">{falling.length ? falling.slice(0, 6).map((t) => <div key={t.topicId} className="text-sm">• {t.name}</div>) : <p className="text-sm text-muted">Needs 4+ years loaded.</p>}</Card>
            <Card title="Calculation-intensive">{calc.length ? calc.slice(0, 6).map((t) => <div key={t.topicId} className="text-sm">• {t.name}</div>) : <p className="text-sm text-muted">Topics where most PYQs are NAT.</p>}</Card>
          </div>
        </Section>

        <Section id="pred-topics" title="Topic priorities and GATE 2027 outlook">
          <div className="mb-3 flex flex-wrap gap-2">
            <select className="input w-56" value={subjectId} onChange={(e) => setSubjectId(e.target.value)} aria-label="Subject"><option value="">All subjects</option>{SYLLABUS.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
            <select className="input w-44" value={prio} onChange={(e) => setPrio(e.target.value as Priority | '')} aria-label="Priority"><option value="">All priorities</option><option>Very High</option><option>High</option><option>Medium</option><option>Low</option></select>
          </div>
          <div className="space-y-2">
            {rows.map((t) => (
              <div key={t.topicId} className="card overflow-hidden">
                <button className="flex w-full items-center gap-3 p-4 text-left" onClick={() => setOpen(open === t.topicId ? null : t.topicId)} aria-expanded={open === t.topicId}>
                  <ChevronDown size={16} className={cx('shrink-0 text-faint transition-transform', open !== t.topicId && '-rotate-90')} />
                  <div className="min-w-0 flex-1">
                    <div className="font-medium">{t.name} <span className="text-xs font-normal text-muted">· {SUBJECT_BY_ID[t.subjectId].short}</span></div>
                    <div className="mt-0.5 text-xs text-muted">{t.reason}</div>
                  </div>
                  <YearStrip years={a.years} hit={t.byYear} />
                  <Badge tone={PRIORITY_TONE[t.priority]}>{t.count ? t.priority : 'No data'}</Badge>
                </button>
                {open === t.topicId && (
                  <div className="grid gap-5 border-t border-line p-4 text-sm md:grid-cols-2">
                    <div className="space-y-3">
                      <div className="label">Historical evidence</div>
                      <div>Questions: <b className="num">{t.count}</b> · Marks: <b className="num">{t.marks}</b> ({t.oneMark}×1, {t.twoMark}×2)</div>
                      <div>Types: {Object.entries(t.types).map(([k, v]) => `${k} ${v}`).join(', ') || '—'}{t.calcIntensive && <Badge tone="warn">calculation-heavy</Badge>}</div>
                      {Object.keys(t.difficulty).length > 0 && <div>Difficulty (as tagged): {Object.entries(t.difficulty).map(([k, v]) => `${k} ${v}`).join(', ')}</div>}
                      <div>Year-wise: {t.years.length ? t.years.map((y) => `${y} (${t.byYear[y].count}Q/${t.byYear[y].marks}M)`).join(', ') : '—'}</div>
                      <div><div className="label mt-2">Repeated concepts (from tags)</div>
                        {t.concepts.length ? <ul className="space-y-1">{t.concepts.slice(0, 8).map((c) => <li key={c.tag}>• {c.tag} <span className="text-xs text-muted">— {c.count}× in {c.years.join(', ')}</span></li>)}</ul> : <p className="text-muted">Add tags to imported PYQs to group similar questions.</p>}
                      </div>
                      {t.questions.length > 0 && <Link className="btn-outline py-1.5 text-xs" to={`/pyq?topic=${t.topicId}`}>Open these PYQs</Link>}
                    </div>
                    <div className="space-y-3 rounded-xl bg-sunken p-4">
                      <div className="label">GATE 2027 outlook (estimate)</div>
                      <div>Priority: <b>{t.count ? t.priority : 'Low (no evidence)'}</b> · Confidence: <b>{t.count ? t.confidence : 'Low'}</b></div>
                      <div>Expected formats, from history: {t.formats.length ? t.formats.join(', ') : 'unknown'}</div>
                      <div>Possible variations: {t.concepts.length ? t.concepts.slice(0, 5).map((c) => c.tag).join(', ') : 'any subtopic of ' + t.name}</div>
                      <div><b>Recommendation:</b> {recommendation(t)}</div>
                      <p className="text-[11px] text-faint">Estimate only. Past frequency does not guarantee any question in GATE 2027.</p>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </Section>
      </div>
    </>
  )
}

function YearStrip({ years, hit }: { years: number[]; hit: Record<number, { count: number }> }) {
  const ys = years.slice(-12)
  return (
    <div className="hidden gap-0.5 sm:flex" aria-label="Year-wise appearance">
      {ys.map((y) => <span key={y} title={`${y}: ${hit[y]?.count ?? 0} question(s)`} className={cx('h-4 w-2 rounded-sm', hit[y] ? (hit[y].count > 1 ? 'bg-brand-700' : 'bg-brand-400') : 'bg-sunken')} />)}
    </div>
  )
}
