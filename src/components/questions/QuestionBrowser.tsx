import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Play, Bookmark, Search as SearchIcon } from 'lucide-react'
import type { PracticeMode, Question, QuestionType, Difficulty } from '../../types'
import { useStore } from '../../store/AppStore'
import { SYLLABUS, SUBJECT_BY_ID } from '../../data/syllabus'
import { allQuestions, filterQuestions, statusOf, type QuestionFilter } from '../../lib/questions'
import { PracticeSession, MODE_INFO } from './PracticeSession'
import { QuestionMeta } from './QuestionView'
import { Card, EmptyState, cx } from '../ui'

function shuffle<T>(a: T[]): T[] {
  const r = [...a]
  for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]] }
  return r
}

/** Filter + list + start a session. `pyq` limits to official PYQs; otherwise everything except PYQs. */
export function QuestionBrowser({ pyq }: { pyq: boolean }) {
  const { data } = useStore()
  const [params] = useSearchParams()
  const initialTopic = params.get('topic') ?? undefined
  const [f, setF] = useState<QuestionFilter>({
    source: pyq ? 'official-pyq' : 'any-practice',
    topicId: initialTopic, subjectId: initialTopic?.split('.')[0],
  })
  const [mode, setMode] = useState<PracticeMode>('practice')
  const [count, setCount] = useState(10)
  const [session, setSession] = useState<Question[] | null>(null)

  const pool = useMemo(() => allQuestions(data), [data])
  const scoped = useMemo(() => pool.filter((q) => (pyq ? q.source === 'official-pyq' : q.source !== 'official-pyq')), [pool, pyq])
  const list = useMemo(() => filterQuestions(pool, data, f), [pool, data, f])
  const years = useMemo(() => [...new Set(scoped.map((q) => q.year).filter(Boolean))].sort((a, b) => b! - a!) as number[], [scoped])
  const subject = f.subjectId ? SUBJECT_BY_ID[f.subjectId] : undefined
  const set = (p: Partial<QuestionFilter>) => setF((x) => ({ ...x, ...p }))

  const start = (startAt?: Question) => {
    let qs = list
    if (mode === 'revision') qs = list.filter((q) => { const s = data.questionStats[q.id]; return s?.bookmarked || statusOf(s) === 'incorrect' })
    if (mode === 'challenge') qs = shuffle(list.filter((q) => q.difficulty !== 'easy'))
    else if (mode === 'exam') qs = shuffle(qs)
    if (startAt) qs = [startAt, ...qs.filter((q) => q.id !== startAt.id)]
    setSession(qs.slice(0, count))
  }

  if (session) return <PracticeSession questions={session} mode={mode} onExit={() => setSession(null)} />

  const sel = 'input py-1.5 text-sm'
  const revisionPool = list.filter((q) => { const s = data.questionStats[q.id]; return s?.bookmarked || statusOf(s) === 'incorrect' }).length
  const available = mode === 'revision' ? revisionPool : mode === 'challenge' ? list.filter((q) => q.difficulty !== 'easy').length : list.length

  return (
    <div className="space-y-5">
      <Card>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          <select className={sel} value={f.subjectId ?? ''} onChange={(e) => set({ subjectId: e.target.value || undefined, topicId: undefined, subtopicId: undefined })} aria-label="Subject">
            <option value="">All subjects</option>{SYLLABUS.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
          <select className={sel} value={f.topicId ?? ''} disabled={!subject} onChange={(e) => set({ topicId: e.target.value || undefined, subtopicId: undefined })} aria-label="Topic">
            <option value="">All topics</option>{subject?.topics.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
          <select className={sel} value={f.subtopicId ?? ''} disabled={!f.topicId} onChange={(e) => set({ subtopicId: e.target.value || undefined })} aria-label="Subtopic">
            <option value="">All subtopics</option>{subject?.topics.find((t) => t.id === f.topicId)?.subtopics.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
          {pyq ? (
            <select className={sel} value={f.year ?? ''} onChange={(e) => set({ year: e.target.value ? Number(e.target.value) : undefined })} aria-label="Year">
              <option value="">All years</option>{years.map((y) => <option key={y} value={y}>{y}</option>)}
            </select>
          ) : (
            <select className={sel} value={f.source ?? ''} onChange={(e) => set({ source: (e.target.value || 'any-practice') as QuestionFilter['source'] })} aria-label="Source">
              <option value="any-practice">All non-PYQ sources</option><option value="original-practice">Original practice</option><option value="mock">Mock questions</option><option value="conceptual-example">Conceptual examples</option>
            </select>
          )}
          <select className={sel} value={f.marks ?? ''} onChange={(e) => set({ marks: e.target.value ? (Number(e.target.value) as 1 | 2) : undefined })} aria-label="Marks">
            <option value="">1 and 2 marks</option><option value="1">1 mark</option><option value="2">2 marks</option>
          </select>
          <select className={sel} value={f.type ?? ''} onChange={(e) => set({ type: (e.target.value || undefined) as QuestionType | undefined })} aria-label="Type">
            <option value="">MCQ, MSQ, NAT</option><option>MCQ</option><option>MSQ</option><option>NAT</option>
          </select>
          <select className={sel} value={f.difficulty ?? ''} onChange={(e) => set({ difficulty: (e.target.value || undefined) as Difficulty | undefined })} aria-label="Difficulty">
            <option value="">Any difficulty</option><option value="easy">Easy</option><option value="medium">Medium</option><option value="hard">Hard</option>
          </select>
          <select className={sel} value={f.status ?? ''} onChange={(e) => set({ status: (e.target.value || undefined) as QuestionFilter['status'] })} aria-label="Status">
            <option value="">Solved and unsolved</option><option value="unsolved">Unsolved</option><option value="correct">Solved correctly</option><option value="incorrect">Answered wrong</option><option value="bookmarked">Bookmarked</option>
          </select>
        </div>
        <div className="relative mt-2">
          <SearchIcon size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-faint" />
          <input className="input pl-9" placeholder="Search question text or tags" value={f.search ?? ''} onChange={(e) => set({ search: e.target.value })} />
        </div>
      </Card>

      <Card>
        <div className="mb-3 flex flex-wrap gap-1.5">
          {(Object.keys(MODE_INFO) as PracticeMode[]).map((m) => (
            <button key={m} onClick={() => setMode(m)} className={cx('rounded-full border px-3 py-1 text-xs', mode === m ? 'border-brand-600 bg-brand-600 text-white' : 'border-line text-muted hover:text-ink')}>{MODE_INFO[m].label}</button>
          ))}
        </div>
        <p className="mb-3 text-xs text-muted">{MODE_INFO[mode].hint}</p>
        <div className="flex flex-wrap items-center gap-2">
          <label className="text-sm text-muted" htmlFor="qcount">Questions</label>
          <input id="qcount" type="number" min={1} max={200} className="input w-20 py-1.5" value={count} onChange={(e) => setCount(Math.max(1, Number(e.target.value) || 1))} />
          <button className="btn-primary" disabled={!available} onClick={() => start()}><Play size={16} />Start {MODE_INFO[mode].label.toLowerCase()} ({Math.min(count, available)})</button>
          <span className="text-xs text-muted">{available} available with these filters</span>
        </div>
      </Card>

      <div>
        <div className="mb-2 text-sm text-muted"><span className="num font-semibold text-ink">{list.length}</span> questions</div>
        {list.length === 0 ? (
          <EmptyState icon={<SearchIcon size={22} />} title={scoped.length ? 'No questions match these filters' : pyq ? 'No official PYQs loaded yet' : 'No questions yet'}>
            {pyq && !scoped.length ? 'This app never invents PYQs. Import verified questions from official GATE papers using the panel below (JSON or CSV).' : 'Try removing a filter.'}
          </EmptyState>
        ) : (
          <ul className="card divide-y divide-line">
            {list.slice(0, 200).map((q) => {
              const s = data.questionStats[q.id]
              const st = statusOf(s)
              return (
                <li key={q.id}>
                  <button onClick={() => start(q)} className="flex w-full gap-3 px-4 py-3 text-left hover:bg-sunken">
                    <span className={cx('mt-1.5 h-2 w-2 shrink-0 rounded-full', st === 'correct' ? 'bg-ok' : st === 'incorrect' ? 'bg-bad' : 'bg-line')} title={st} />
                    <div className="min-w-0 flex-1">
                      <div className="line-clamp-2 text-sm">{q.question}</div>
                      <div className="mt-1.5"><QuestionMeta q={q} /></div>
                    </div>
                    {s?.bookmarked && <Bookmark size={15} className="mt-1 shrink-0 text-brand-600" />}
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </div>
  )
}
