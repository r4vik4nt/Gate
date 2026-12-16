import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Play, RotateCcw, Trash2, CheckCircle2, AlertCircle, Zap } from 'lucide-react'
import { MOCK_PRESETS, PAPER_PRESETS, type MockPreset } from '../data/mockPresets'
import { useStore } from '../store/AppStore'
import { SYLLABUS, SUBJECT_BY_ID } from '../data/syllabus'
import { EXAM_PATTERN } from '../config/exam'
import { allQuestions } from '../lib/questions'
import { newAttempt, planFullMock, scaledMinutes } from '../lib/mock'
import { prettyDate } from '../lib/date'
import { Card, PageHeader, EmptyState, Badge, cx } from '../components/ui'
import type { MockAttempt, MockConfig, Question } from '../types'

type Kind = MockConfig['kind']
const KINDS: { kind: Kind; label: string; hint: string }[] = [
  { kind: 'subject', label: 'Subject-wise', hint: 'One subject' },
  { kind: 'topic', label: 'Topic / chapter-wise', hint: 'One topic' },
  { kind: 'pyq', label: 'PYQ-based', hint: 'Official PYQs only' },
  { kind: 'one-mark', label: '1-mark test', hint: 'Speed and accuracy' },
  { kind: 'two-mark', label: '2-mark test', hint: 'Deeper problems' },
  { kind: 'mixed', label: 'Mixed practice', hint: 'Everything, shuffled' },
  { kind: 'custom', label: 'Custom', hint: 'Your filters' },
]

function shuffle<T>(a: T[]): T[] {
  const r = [...a]
  for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]] }
  return r
}

export default function MockTests() {
  const { data, update } = useStore()
  const nav = useNavigate()
  const pool = useMemo(() => allQuestions(data), [data])
  const full = useMemo(() => planFullMock(pool, data), [pool, data])
  const [kind, setKind] = useState<Kind>('mixed')
  const [subjectId, setSubjectId] = useState(SYLLABUS[0].id)
  const [topicId, setTopicId] = useState(SYLLABUS[0].topics[0].id)
  const [count, setCount] = useState(15)
  const [type, setType] = useState('')
  const [marks, setMarks] = useState('')
  const [minutes, setMinutes] = useState<number | ''>('')

  const candidates: Question[] = useMemo(() => pool.filter((q) => {
    switch (kind) {
      case 'subject': return q.subjectId === subjectId
      case 'topic': return q.topicId === topicId
      case 'pyq': return q.source === 'official-pyq'
      case 'one-mark': return q.marks === 1
      case 'two-mark': return q.marks === 2
      case 'custom': return (!subjectId || q.subjectId === subjectId) && (!type || q.type === type) && (!marks || q.marks === Number(marks))
      default: return true
    }
  }), [pool, kind, subjectId, topicId, type, marks])

  const start = (cfg: MockConfig) => {
    const a = newAttempt(cfg)
    update((d) => ({ ...d, mocks: [...d.mocks, a] }))
    nav(`/mock-tests/${a.id}`)
  }

  const buildCustom = () => {
    const qs = shuffle(candidates).slice(0, count)
    const label = KINDS.find((k) => k.kind === kind)!.label
    const scope = kind === 'subject' || (kind === 'custom' && subjectId) ? ` · ${SUBJECT_BY_ID[subjectId].name}` : kind === 'topic' ? ` · ${SYLLABUS.flatMap((s) => s.topics).find((t) => t.id === topicId)?.name}` : ''
    start({ title: `${label}${scope}`, kind, questionIds: qs.map((q) => q.id), durationMin: minutes || scaledMinutes(qs) })
  }

  const inProgress = data.mocks.filter((m) => !m.submittedAt)
  const done = data.mocks.filter((m) => m.result).slice().reverse()
  const subject = SUBJECT_BY_ID[subjectId]
  const n = Math.min(count, candidates.length)

  return (
    <>
      <PageHeader title="Mock Tests" subtitle="GATE-style computer-based tests with a real timer, question palette and GATE marking." />
      <div className="space-y-6">
        {inProgress.length > 0 && (
          <Card title="Resume">
            <ul className="divide-y divide-line">
              {inProgress.map((m) => (
                <li key={m.id} className="flex items-center gap-3 py-2.5 text-sm">
                  <span className="flex-1">{m.title} <span className="text-xs text-muted">· started {prettyDate(m.startedAt.slice(0, 10))}</span></span>
                  <Link className="btn-primary py-1.5" to={`/mock-tests/${m.id}`}><RotateCcw size={15} />Resume</Link>
                  <button className="btn-ghost text-bad" aria-label="Discard test" onClick={() => confirm('Discard this unfinished test?') && update((d) => ({ ...d, mocks: d.mocks.filter((x) => x.id !== m.id) }))}><Trash2 size={15} /></button>
                </li>
              ))}
            </ul>
          </Card>
        )}

        <Card title="Full-length GATE CSE mock" action={<Badge tone="brand">{EXAM_PATTERN.totalQuestions} Q · {EXAM_PATTERN.totalMarks} marks · {EXAM_PATTERN.durationMinutes} min</Badge>}>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {Object.entries(full.need).map(([k, need]) => {
              const ok = full.have[k] >= need
              return (
                <div key={k} className="rounded-xl bg-sunken px-3 py-2 text-sm">
                  <div className="text-xs text-muted">{k}</div>
                  <div className="num flex items-center gap-1.5 font-semibold">{ok ? <CheckCircle2 size={14} className="text-ok" /> : <AlertCircle size={14} className="text-warn" />}{Math.min(full.have[k], need)} / {need}</div>
                </div>
              )
            })}
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button className="btn-primary" disabled={!full.ok}
              onClick={() => start({ title: 'Full-length GATE CSE mock', kind: 'full', questionIds: full.questions.map((q) => q.id), durationMin: EXAM_PATTERN.durationMinutes })}>
              <Play size={16} />Start full mock
            </button>
            {!full.ok && <p className="text-xs text-muted">Your question bank is too small for the exact GATE pattern. Import more questions (PYQ Explorer or Practice Arena → Import) or use a shorter test below.</p>}
          </div>
        </Card>

        <Card title="Previous-year papers" action={<span className="text-xs text-muted">Official PYQs from your bank</span>}>
          <PresetGrid presets={PAPER_PRESETS} pool={pool} done={done} start={start} />
          <p className="mt-3 text-xs text-muted">Each set holds the questions of that paper that are in the bank (questions that need a figure are left out), so a set is shorter than the real 65-question paper. Time is scaled to the marks.</p>
        </Card>

        <Card title="Ready-made practice tests" action={<span className="text-xs text-muted">Original practice questions, not PYQs</span>}>
          <PresetGrid presets={MOCK_PRESETS} pool={pool} done={done} start={start} />
        </Card>

        <Card title="Build a test">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
            {KINDS.map((k) => (
              <button key={k.kind} onClick={() => { setKind(k.kind); if (!subjectId && k.kind !== 'custom') setSubjectId(SYLLABUS[0].id) }} className={cx('rounded-xl border px-3 py-2 text-left', kind === k.kind ? 'border-brand-600 bg-brand-50 dark:bg-brand-500/10' : 'border-line hover:bg-sunken')}>
                <div className="text-sm font-medium">{k.label}</div><div className="text-[11px] text-muted">{k.hint}</div>
              </button>
            ))}
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {(kind === 'subject' || kind === 'topic' || kind === 'custom') && (
              <div><label className="label">Subject</label>
                <select className="input" value={subjectId} onChange={(e) => { setSubjectId(e.target.value); const s = SUBJECT_BY_ID[e.target.value]; if (s) setTopicId(s.topics[0].id) }}>
                  {kind === 'custom' && <option value="">All subjects</option>}
                  {SYLLABUS.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select></div>
            )}
            {kind === 'topic' && subject && (
              <div><label className="label">Topic</label>
                <select className="input" value={topicId} onChange={(e) => setTopicId(e.target.value)}>{subject.topics.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select></div>
            )}
            {kind === 'custom' && (<>
              <div><label className="label">Type</label><select className="input" value={type} onChange={(e) => setType(e.target.value)}><option value="">Any</option><option>MCQ</option><option>MSQ</option><option>NAT</option></select></div>
              <div><label className="label">Marks</label><select className="input" value={marks} onChange={(e) => setMarks(e.target.value)}><option value="">Any</option><option value="1">1 mark</option><option value="2">2 marks</option></select></div>
            </>)}
            <div><label className="label">Questions</label><input type="number" min={1} max={65} className="input" value={count} onChange={(e) => setCount(Math.max(1, Number(e.target.value) || 1))} /></div>
            <div><label className="label">Minutes</label><input type="number" min={1} className="input" placeholder={`Auto (${scaledMinutes(candidates.slice(0, n))})`} value={minutes} onChange={(e) => setMinutes(e.target.value ? Math.max(1, Number(e.target.value)) : '')} /></div>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button className="btn-primary" disabled={!n} onClick={buildCustom}><Play size={16} />Start ({n} questions)</button>
            <span className="text-xs text-muted">{candidates.length} matching questions in your bank. Auto time uses the GATE ratio (180 min per 100 marks).</span>
          </div>
        </Card>

        <Card title="Test history">
          {done.length === 0 ? (
            <EmptyState icon={<Play size={22} />} title="No tests submitted yet">Results, analysis and comparisons appear here after your first test.</EmptyState>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead><tr className="text-left text-xs text-muted"><th className="py-2 font-medium">Date</th><th className="font-medium">Test</th><th className="text-right font-medium">Score</th><th className="text-right font-medium">Accuracy</th><th /></tr></thead>
                <tbody className="divide-y divide-line">
                  {done.map((m) => {
                    const r = m.result!
                    const att = r.correct + r.incorrect
                    return (
                      <tr key={m.id}>
                        <td className="py-2.5 text-muted">{prettyDate((m.submittedAt ?? m.startedAt).slice(0, 10))}</td>
                        <td>{m.title}</td>
                        <td className="num text-right font-semibold">{r.scored}<span className="text-xs font-normal text-muted">/{r.totalMarks}</span></td>
                        <td className="num text-right">{att ? `${Math.round((r.correct / att) * 100)}%` : '—'}</td>
                        <td className="text-right"><Link className="text-xs text-brand-600 hover:underline dark:text-brand-400" to={`/mock-tests/${m.id}/result`}>Analysis →</Link></td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>
    </>
  )
}

function PresetGrid({ presets, pool, done, start }: { presets: MockPreset[]; pool: Question[]; done: MockAttempt[]; start: (c: MockConfig) => void }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {presets.map((p) => {
        const qs = p.pick(pool)
        const marks = qs.reduce((a, q) => a + q.marks, 0)
        const taken = done.filter((m) => m.title === p.title)
        const best = taken.length ? Math.max(...taken.map((m) => m.result!.scored)) : null
        return (
          <div key={p.id} className="flex flex-col rounded-xl border border-line p-3">
            <div className="flex items-center gap-1.5 font-medium"><Zap size={14} className="shrink-0 text-brand-600" />{p.title}</div>
            <div className="mt-0.5 flex-1 text-xs text-muted">{p.blurb}</div>
            <div className="num mt-2 text-xs text-muted">{qs.length} Q · {marks} marks · {scaledMinutes(qs)} min{best !== null && <> · best {best}/{marks}</>}</div>
            <button className="btn-outline mt-3 py-1.5 text-sm" disabled={!qs.length}
              onClick={() => start({ title: p.title, kind: p.kind, questionIds: qs.map((q) => q.id), durationMin: scaledMinutes(qs) })}>
              <Play size={14} />{taken.length ? 'Retake' : 'Start'}
            </button>
          </div>
        )
      })}
    </div>
  )
}
