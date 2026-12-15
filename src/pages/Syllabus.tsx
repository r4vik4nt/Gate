import { Link, useParams } from 'react-router-dom'
import { useEffect, useMemo, useState } from 'react'
import { ArrowLeft, Bookmark, BookmarkCheck, ChevronDown, AlertTriangle, Sigma, Check } from 'lucide-react'
import { SYLLABUS, SUBJECT_BY_ID } from '../data/syllabus'
import { useStore } from '../store/AppStore'
import { subjectStats, topicProgress, pct } from '../lib/progress'
import { patchTopic, setTopicStatus } from '../lib/actions'
import { questionAccuracy, accuracy } from '../lib/stats'
import { Badge, PageHeader, ProgressBar, cx } from '../components/ui'
import type { StudyStatus, Difficulty, Topic, Subject } from '../types'
import { prettyDate } from '../lib/date'

export const STATUS: Record<StudyStatus, { label: string; tone: 'neutral' | 'warn' | 'ok' }> = {
  'not-started': { label: 'Not started', tone: 'neutral' },
  learning: { label: 'Learning', tone: 'warn' },
  completed: { label: 'Completed', tone: 'ok' },
}
const REV = ['Not revised', '1st revision done', '2nd revision done', '3rd revision done', 'Final revision done']

type Filter = 'all' | StudyStatus | 'weak' | 'bookmarked'

export default function Syllabus() {
  const { subjectId } = useParams()
  const { data } = useStore()
  const subject = subjectId ? SUBJECT_BY_ID[subjectId] : undefined
  const acc = useMemo(() => questionAccuracy(data), [data])

  if (subjectId && !subject) return <p className="text-muted">Subject not found. <Link to="/syllabus" className="underline">Back</Link></p>
  if (subject) return <SubjectView subject={subject} acc={acc.byTopic} />

  return (
    <>
      <PageHeader title="Syllabus" subtitle="All 12 GATE CSE subjects. Open a subject to update your progress topic by topic." />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {SYLLABUS.map((s) => {
          const st = subjectStats(data, s)
          const a = accuracy(acc.bySubject[s.id])
          return (
            <Link key={s.id} to={`/syllabus/${s.id}`} className="card card-pad transition hover:-translate-y-0.5 hover:shadow-md">
              <div className="mb-3 flex items-center gap-2">
                <span className="h-3 w-3 rounded-full" style={{ background: s.color }} />
                <h2 className="flex-1 font-semibold">{s.name}</h2>
                {st.weak > 0 && <Badge tone="warn">{st.weak} weak</Badge>}
              </div>
              <ProgressBar value={st.completion} size="sm" />
              <div className="mt-2 grid grid-cols-3 text-xs text-muted">
                <span><b className="num text-ink">{pct(st.completion)}</b> done</span>
                <span><b className="num text-ink">{st.completed}/{st.total}</b> topics</span>
                <span>{a === undefined ? 'No attempts' : <><b className="num text-ink">{pct(a)}</b> accuracy</>}</span>
              </div>
            </Link>
          )
        })}
      </div>
    </>
  )
}

function SubjectView({ subject, acc }: { subject: Subject; acc: ReturnType<typeof questionAccuracy>['byTopic'] }) {
  const { data } = useStore()
  const [filter, setFilter] = useState<Filter>('all')
  const hashTopic = decodeURIComponent(window.location.hash.split('#')[2] ?? '')
  const [open, setOpen] = useState<string | null>(hashTopic || null)
  const st = subjectStats(data, subject)

  useEffect(() => {
    if (hashTopic) setTimeout(() => document.getElementById(hashTopic)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50)
  }, [hashTopic])

  const topics = subject.topics.filter((t) => {
    const p = topicProgress(data, t.id)
    if (filter === 'all') return true
    if (filter === 'weak') return p.weak
    if (filter === 'bookmarked') return p.bookmarked
    return p.status === filter
  })

  return (
    <>
      <Link to="/syllabus" className="mb-3 inline-flex items-center gap-1 text-sm text-muted hover:text-ink"><ArrowLeft size={15} />All subjects</Link>
      <PageHeader title={subject.name}
        subtitle={`${st.completed} of ${st.total} topics completed · ${pct(st.completion)} · PYQ ${pct(st.pyq)} · practice ${pct(st.practice)}`}
        actions={<Link to={`/formulas?subject=${subject.id}`} className="btn-outline"><Sigma size={16} />Formulas</Link>} />
      <div className="mb-4 flex flex-wrap gap-1.5">
        {(['all', 'not-started', 'learning', 'completed', 'weak', 'bookmarked'] as Filter[]).map((f) => (
          <button key={f} onClick={() => setFilter(f)}
            className={cx('rounded-full border px-3 py-1 text-xs', filter === f ? 'border-brand-600 bg-brand-600 text-white' : 'border-line text-muted hover:text-ink')}>
            {f === 'all' ? 'All' : f in STATUS ? STATUS[f as StudyStatus].label : f === 'weak' ? 'Weak' : 'Bookmarked'}
          </button>
        ))}
      </div>
      <div className="space-y-3">
        {topics.map((t) => (
          <TopicCard key={t.id} topic={t} open={open === t.id} onToggle={() => setOpen(open === t.id ? null : t.id)} acc={acc[t.id]} />
        ))}
        {topics.length === 0 && <p className="py-8 text-center text-sm text-muted">No topics match this filter.</p>}
      </div>
    </>
  )
}

function TopicCard({ topic: t, open, onToggle, acc }: { topic: Topic; open: boolean; onToggle: () => void; acc?: { attempted: number; correct: number } }) {
  const { data, update } = useStore()
  const p = topicProgress(data, t.id)
  const patch = (x: Parameters<typeof patchTopic>[2]) => update((d) => patchTopic(d, t.id, x))
  const a = acc && acc.attempted ? acc.correct / acc.attempted : undefined

  return (
    <div id={t.id} className="card scroll-mt-24 overflow-hidden">
      <button onClick={onToggle} className="flex w-full items-center gap-3 p-4 text-left sm:px-5" aria-expanded={open}>
        <ChevronDown size={18} className={cx('shrink-0 text-faint transition-transform', !open && '-rotate-90')} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-medium">{t.name}</span>
            {p.weak && <AlertTriangle size={14} className="text-warn" aria-label="Weak topic" />}
            {p.bookmarked && <BookmarkCheck size={14} className="text-brand-600" aria-label="Bookmarked" />}
          </div>
          <div className="mt-1 flex flex-wrap gap-x-3 text-[11px] text-muted">
            <span>{p.conceptsDone.length}/{t.subtopics.length} concepts</span>
            <span>PYQ {p.pyqDone}%</span>
            <span>Practice {p.practiceDone}%</span>
            {a !== undefined && <span>Accuracy {Math.round(a * 100)}% ({acc!.attempted} Qs)</span>}
            {p.nextRevision && <span>Revise {prettyDate(p.nextRevision)}</span>}
          </div>
        </div>
        <Badge tone={STATUS[p.status].tone}>{STATUS[p.status].label}</Badge>
      </button>

      {open && (
        <div className="space-y-5 border-t border-line p-4 sm:px-5">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex rounded-xl bg-sunken p-1 text-sm">
              {(Object.keys(STATUS) as StudyStatus[]).map((s) => (
                <button key={s} onClick={() => update((d) => setTopicStatus(d, t.id, s, t.name))}
                  className={cx('rounded-lg px-3 py-1.5', p.status === s ? 'bg-surface font-medium shadow-sm' : 'text-muted')}>
                  {STATUS[s].label}
                </button>
              ))}
            </div>
            <button onClick={() => patch({ weak: !p.weak })} className={cx('btn-outline py-1.5 text-xs', p.weak && 'border-warn text-warn')}>
              <AlertTriangle size={14} />{p.weak ? 'Marked weak' : 'Mark weak'}
            </button>
            <button onClick={() => patch({ bookmarked: !p.bookmarked })} className={cx('btn-outline py-1.5 text-xs', p.bookmarked && 'border-brand-600 text-brand-600')}>
              {p.bookmarked ? <BookmarkCheck size={14} /> : <Bookmark size={14} />}{p.bookmarked ? 'Bookmarked' : 'Bookmark'}
            </button>
          </div>

          <div>
            <div className="label">Concept checklist</div>
            <ul className="grid gap-1 sm:grid-cols-2">
              {t.subtopics.map((s) => {
                const done = p.conceptsDone.includes(s.id)
                return (
                  <li key={s.id}>
                    <button onClick={() => patch({ conceptsDone: done ? p.conceptsDone.filter((x) => x !== s.id) : [...p.conceptsDone, s.id] })}
                      className="flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left text-sm hover:bg-sunken">
                      <span className={cx('grid h-4.5 w-4.5 shrink-0 place-items-center rounded border', done ? 'border-brand-600 bg-brand-600 text-white' : 'border-line')}>
                        {done && <Check size={12} strokeWidth={3} />}
                      </span>
                      <span className={cx(done && 'text-muted line-through')}>{s.name}</span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            {([['pyqDone', 'PYQ completion'], ['practiceDone', 'Practice question completion']] as const).map(([k, label]) => (
              <div key={k}>
                <div className="label flex justify-between"><span>{label}</span><span className="num normal-case">{p[k]}%</span></div>
                <input type="range" min={0} max={100} step={5} value={p[k]} onChange={(e) => patch({ [k]: Number(e.target.value) })}
                  className="w-full accent-brand-600" aria-label={label} />
              </div>
            ))}
            <div>
              <label className="label" htmlFor={`${t.id}-diff`}>Topic difficulty (for you)</label>
              <select id={`${t.id}-diff`} className="input" value={p.difficulty ?? ''} onChange={(e) => patch({ difficulty: (e.target.value || undefined) as Difficulty | undefined })}>
                <option value="">Not set</option><option value="easy">Easy</option><option value="medium">Medium</option><option value="hard">Hard</option>
              </select>
            </div>
            <div>
              <div className="label">Revision status</div>
              <div className="flex h-[38px] items-center text-sm">
                {REV[p.revision]}{p.nextRevision && <span className="ml-2 text-xs text-muted">· next {prettyDate(p.nextRevision)}</span>}
              </div>
              {p.status !== 'completed' && <p className="text-[11px] text-faint">Revisions are scheduled once you mark the topic completed.</p>}
            </div>
          </div>

          <div>
            <label className="label" htmlFor={`${t.id}-notes`}>Personal notes</label>
            <textarea id={`${t.id}-notes`} className="input min-h-24" placeholder="Key ideas, traps, links…" value={p.notes ?? ''}
              onChange={(e) => patch({ notes: e.target.value })} />
          </div>
          <div className="flex flex-wrap gap-2 text-xs">
            <Link className="btn-outline py-1.5 text-xs" to={`/practice?topic=${t.id}`}>Practise this topic</Link>
            <Link className="btn-outline py-1.5 text-xs" to={`/pyq?topic=${t.id}`}>PYQs for this topic</Link>
            <Link className="btn-outline py-1.5 text-xs" to={`/notes?topic=${t.id}`}>Topic notes</Link>
          </div>
        </div>
      )}
    </div>
  )
}
