import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams, Link } from 'react-router-dom'
import { Clock, ChevronLeft, LayoutGrid, X } from 'lucide-react'
import { useStore } from '../store/AppStore'
import { allQuestions, isAnswered, type Response } from '../lib/questions'
import { scoreAttempt, sectionOf } from '../lib/mock'
import { recordAttempt, addHistory } from '../lib/actions'
import { QuestionView } from '../components/questions/QuestionView'
import { cx } from '../components/ui'
import type { MockAttempt, MockResponse } from '../types'

const STATUS_STYLE: Record<MockResponse['status'], string> = {
  'not-visited': 'bg-sunken text-muted border border-line',
  'not-answered': 'bg-red-500 text-white',
  answered: 'bg-green-600 text-white',
  review: 'bg-violet-600 text-white rounded-full',
  'answered-review': 'bg-violet-600 text-white rounded-full ring-2 ring-green-500 ring-offset-1 ring-offset-surface',
}
const STATUS_LABEL: Record<MockResponse['status'], string> = {
  'not-visited': 'Not visited', 'not-answered': 'Not answered', answered: 'Answered',
  review: 'Marked for review', 'answered-review': 'Answered & marked for review (will be evaluated)',
}
const hms = (s: number) => `${String(Math.floor(s / 3600)).padStart(2, '0')}:${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`

/** GATE-style computer-based test interface. Responses auto-save to this browser after every action. */
export default function MockExam() {
  const { id } = useParams()
  const nav = useNavigate()
  const { data, update } = useStore()
  const attempt = data.mocks.find((m) => m.id === id)
  const qmap = useMemo(() => new Map(allQuestions(data).map((q) => [q.id, q])), [data])
  const [idx, setIdx] = useState(0)
  const [draft, setDraft] = useState<Response>(undefined)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [now, setNow] = useState(Date.now())
  const shownAt = useRef(Date.now())

  const endAt = attempt ? new Date(attempt.startedAt).getTime() + attempt.durationMin * 60_000 : 0
  const left = Math.max(0, Math.round((endAt - now) / 1000))

  const patch = (fn: (a: MockAttempt) => MockAttempt) =>
    update((d) => ({ ...d, mocks: d.mocks.map((m) => (m.id === id ? fn(m) : m)) }))

  // Load the saved response of the current question into the draft; mark "not visited" → "not answered"
  useEffect(() => {
    if (!attempt) return
    const r = attempt.responses[idx]
    setDraft(r?.response)
    shownAt.current = Date.now()
    if (r?.status === 'not-visited') patch((a) => ({ ...a, responses: a.responses.map((x, i) => (i === idx ? { ...x, status: 'not-answered' } : x)) }))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idx, attempt?.id])

  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t) }, [])

  // Auto-submit when time is over (also when reopening an expired test)
  const submitRef = useRef<() => void>(undefined)
  const submittedOnce = useRef(false)
  useEffect(() => {
    if (attempt && !attempt.submittedAt && left === 0 && !submittedOnce.current) { submittedOnce.current = true; submitRef.current?.() }
  })

  if (!attempt) return <div className="p-8">Test not found. <Link className="underline" to="/mock-tests">Back to mock tests</Link></div>
  if (attempt.submittedAt) return <div className="p-8">This test was already submitted. <Link className="underline" to={`/mock-tests/${attempt.id}/result`}>View result</Link></div>

  const questions = attempt.responses.map((r) => qmap.get(r.qid))
  const q = questions[idx]
  const sections = [...new Set(questions.map((x) => (x ? sectionOf(x) : 'CS')))]
  const multiSection = sections.length > 1 && attempt.kind === 'full'

  const spent = () => (Date.now() - shownAt.current) / 1000
  const commit = (status: (answered: boolean) => MockResponse['status'], response: Response, nextIdx: number) => {
    const dt = spent()
    shownAt.current = Date.now()
    patch((a) => ({
      ...a,
      responses: a.responses.map((x, i) => (i === idx ? { ...x, response, status: status(!!q && isAnswered(q, response)), timeSec: x.timeSec + dt } : x)),
    }))
    setIdx(Math.min(Math.max(nextIdx, 0), attempt.responses.length - 1))
  }
  const goTo = (i: number) => { // navigating away without saving discards the draft, as in the real exam
    const dt = spent(); shownAt.current = Date.now()
    patch((a) => ({ ...a, responses: a.responses.map((x, j) => (j === idx ? { ...x, timeSec: x.timeSec + dt } : x)) }))
    setIdx(i); setPaletteOpen(false)
  }

  const submit = () => {
    const dt = spent()
    update((d) => {
      const a0 = d.mocks.find((m) => m.id === id)!
      const a = { ...a0, responses: a0.responses.map((x, i) => (i === idx ? { ...x, timeSec: x.timeSec + dt } : x)) }
      const result = scoreAttempt(a, qmap)
      let next = { ...d, mocks: d.mocks.map((m) => (m.id === id ? { ...a, submittedAt: new Date().toISOString(), result } : m)) }
      for (const r of a.responses) {
        const qq = qmap.get(r.qid)
        if (!qq) continue
        const counted = r.status === 'answered' || r.status === 'answered-review'
        next = recordAttempt(next, qq, counted ? r.response : undefined, r.timeSec, 'mock')
      }
      return addHistory(next, 'mock', `${a.title}: ${result.scored}/${result.totalMarks}`)
    })
    nav(`/mock-tests/${id}/result`, { replace: true })
  }

  submitRef.current = submit

  const counts = attempt.responses.reduce((c, r) => ({ ...c, [r.status]: (c[r.status] ?? 0) + 1 }), {} as Record<string, number>)

  const palette = (
    <div className="space-y-4">
      <ul className="grid grid-cols-2 gap-2 text-[11px] text-muted">
        {(Object.keys(STATUS_LABEL) as MockResponse['status'][]).map((s) => (
          <li key={s} className="flex items-center gap-2"><span className={cx('num grid h-6 w-6 shrink-0 place-items-center rounded-md text-[10px]', STATUS_STYLE[s])}>{counts[s] ?? 0}</span>{STATUS_LABEL[s]}</li>
        ))}
      </ul>
      {(multiSection ? sections : ['all']).map((sec) => (
        <div key={sec}>
          {multiSection && <div className="mb-2 text-xs font-semibold">{sec === 'GA' ? 'General Aptitude' : 'Technical (CS)'}</div>}
          <div className="grid grid-cols-6 gap-1.5 sm:grid-cols-7 lg:grid-cols-5 xl:grid-cols-6">
            {attempt.responses.map((r, i) => (multiSection && questions[i] && sectionOf(questions[i]!) !== sec ? null : (
              <button key={r.qid} onClick={() => goTo(i)} aria-label={`Question ${i + 1}: ${STATUS_LABEL[r.status]}`}
                className={cx('num h-9 rounded-md text-xs font-semibold', STATUS_STYLE[r.status], i === idx && 'outline-2 outline-offset-1 outline-brand-500')}>
                {i + 1}
              </button>
            )))}
          </div>
        </div>
      ))}
    </div>
  )

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-line bg-surface px-4 py-2.5">
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-semibold">{attempt.title}</div>
          <div className="text-[11px] text-muted">Auto-saved in this browser · MCQ wrong: −1/3 or −2/3 · MSQ/NAT: no negative</div>
        </div>
        <div className={cx('num flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold', left < 300 ? 'bg-red-50 text-bad dark:bg-red-500/15' : 'bg-sunken')} aria-live="polite">
          <Clock size={15} />{hms(left)}
        </div>
        <button className="btn-outline lg:hidden" onClick={() => setPaletteOpen(true)} aria-label="Question palette"><LayoutGrid size={16} /></button>
      </header>

      {multiSection && (
        <div className="flex gap-1 border-b border-line bg-surface px-4">
          {sections.map((s) => {
            const first = questions.findIndex((x) => x && sectionOf(x) === s)
            const active = q && sectionOf(q) === s
            return <button key={s} onClick={() => goTo(first)} className={cx('border-b-2 px-3 py-2 text-sm', active ? 'border-brand-600 font-medium' : 'border-transparent text-muted')}>{s === 'GA' ? 'General Aptitude' : 'Technical (CS)'}</button>
          })}
        </div>
      )}

      <div className="flex flex-1">
        <main className="flex min-w-0 flex-1 flex-col">
          <div className="flex-1 overflow-y-auto p-4 sm:p-6">
            {q ? (
              <QuestionView q={q} number={idx + 1} response={draft} onChange={setDraft} />
            ) : <p className="text-muted">This question is no longer in your question bank.</p>}
          </div>
          <div className="sticky bottom-0 flex flex-wrap gap-2 border-t border-line bg-surface p-3">
            <button className="btn-outline" onClick={() => commit((ans) => (ans ? 'answered-review' : 'review'), draft, idx + 1)}>Mark for review &amp; next</button>
            <button className="btn-outline" onClick={() => { setDraft(undefined); patch((a) => ({ ...a, responses: a.responses.map((x, i) => (i === idx ? { ...x, response: undefined, status: 'not-answered' } : x)) })) }}>Clear response</button>
            <div className="flex-1" />
            <button className="btn-outline" disabled={idx === 0} onClick={() => goTo(idx - 1)}><ChevronLeft size={16} />Previous</button>
            <button className="btn-primary" onClick={() => commit((ans) => (ans ? 'answered' : 'not-answered'), draft, idx + 1)}>Save &amp; next</button>
          </div>
        </main>
        <aside className="hidden w-80 shrink-0 flex-col border-l border-line bg-surface p-4 lg:flex">
          <div className="flex-1 overflow-y-auto">{palette}</div>
          <button className="btn-danger mt-4 w-full" onClick={() => setConfirmOpen(true)}>Submit test</button>
        </aside>
      </div>

      {paletteOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setPaletteOpen(false)} />
          <div className="absolute inset-x-0 bottom-0 max-h-[80vh] overflow-y-auto rounded-t-2xl bg-surface p-4">
            <div className="mb-3 flex items-center justify-between"><span className="font-semibold">Question palette</span><button onClick={() => setPaletteOpen(false)} aria-label="Close"><X size={18} /></button></div>
            {palette}
            <button className="btn-danger mt-4 w-full" onClick={() => { setPaletteOpen(false); setConfirmOpen(true) }}>Submit test</button>
          </div>
        </div>
      )}

      {confirmOpen && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4" role="dialog" aria-modal="true" aria-labelledby="submit-title">
          <div className="card w-full max-w-md p-6">
            <h2 id="submit-title" className="text-lg font-semibold">Submit the test?</h2>
            <p className="mt-1 text-sm text-muted">You cannot change answers after submitting. Time left: <span className="num">{hms(left)}</span></p>
            <ul className="mt-4 space-y-1.5 text-sm">
              {(Object.keys(STATUS_LABEL) as MockResponse['status'][]).map((s) => (
                <li key={s} className="flex justify-between"><span className="text-muted">{STATUS_LABEL[s]}</span><span className="num font-semibold">{counts[s] ?? 0}</span></li>
              ))}
            </ul>
            <p className="mt-3 text-xs text-muted">Unsaved changes on the current question are not counted (use Save &amp; Next first).</p>
            <div className="mt-5 flex justify-end gap-2">
              <button className="btn-outline" onClick={() => setConfirmOpen(false)}>Keep working</button>
              <button className="btn-danger" onClick={submit}>Yes, submit</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
