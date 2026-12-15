import { useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Flag, Timer, X } from 'lucide-react'
import type { MistakeCategory, PracticeMode, Question } from '../../types'
import { useStore } from '../../store/AppStore'
import { isAnswered, isCorrect, type Response } from '../../lib/questions'
import { addHistory, recordAttempt, setMistake, toggleBookmark, MISTAKE_LABEL } from '../../lib/actions'
import { QuestionView } from './QuestionView'
import { Card, cx } from '../ui'

export const MODE_INFO: Record<PracticeMode, { label: string; hint: string }> = {
  learn: { label: 'Learn', hint: 'Answers and explanations shown immediately. Nothing is scored.' },
  practice: { label: 'Practice', hint: 'Answer first, then check. Every attempt is tracked.' },
  exam: { label: 'Exam', hint: 'Timed (≈1.5 min per 1-mark, 3 min per 2-mark). Results only at the end.' },
  revision: { label: 'Revision', hint: 'Your bookmarked and previously wrong questions.' },
  challenge: { label: 'Challenge', hint: 'Medium and hard questions, shuffled.' },
}

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

export function PracticeSession({ questions, mode, onExit }: { questions: Question[]; mode: PracticeMode; onExit: () => void }) {
  const { data, update } = useStore()
  const [idx, setIdx] = useState(0)
  const [responses, setResponses] = useState<Record<string, Response>>({})
  const [checked, setChecked] = useState<Record<string, boolean>>({})
  const [times, setTimes] = useState<Record<string, number>>({})
  const [done, setDone] = useState(false)
  const shownAt = useRef(Date.now())
  const examSeconds = questions.reduce((a, q) => a + (q.marks === 1 ? 90 : 180), 0)
  const [left, setLeft] = useState(examSeconds)
  const q = questions[idx]

  // Track time spent on each question
  const flushTime = () => {
    if (!q) return
    const dt = (Date.now() - shownAt.current) / 1000
    shownAt.current = Date.now()
    setTimes((t) => ({ ...t, [q.id]: (t[q.id] ?? 0) + dt }))
    return dt
  }

  useEffect(() => {
    if (mode !== 'exam' || done) return
    const id = setInterval(() => setLeft((l) => l - 1), 1000)
    return () => clearInterval(id)
  }, [mode, done])
  useEffect(() => { if (mode === 'exam' && left <= 0 && !done) finish() }) // auto-submit on time-up

  const go = (i: number) => { flushTime(); setIdx(Math.max(0, Math.min(questions.length - 1, i))) }

  const check = () => {
    const dt = flushTime() ?? 0
    const t = (times[q.id] ?? 0) + dt
    setChecked((c) => ({ ...c, [q.id]: true }))
    update((d) => recordAttempt(d, q, responses[q.id], t, mode))
  }

  function finish() {
    const dt = flushTime() ?? 0
    const finalTimes = { ...times, [q.id]: (times[q.id] ?? 0) + dt }
    update((d) => {
      let next = d
      if (mode !== 'learn') {
        for (const x of questions) if (!checked[x.id]) next = recordAttempt(next, x, responses[x.id], finalTimes[x.id] ?? 0, mode)
      }
      const c = questions.filter((x) => isCorrect(x, responses[x.id])).length
      return mode === 'learn' ? next : addHistory(next, 'practice', `${MODE_INFO[mode].label} session: ${c}/${questions.length} correct`)
    })
    setTimes(finalTimes)
    setDone(true)
  }

  if (!questions.length) return null
  if (done) return <Summary questions={questions} responses={responses} times={times} mode={mode} onExit={onExit} />

  const reveal = mode === 'learn' || (!!checked[q.id] && mode !== 'exam')
  const stat = data.questionStats[q.id]

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <button onClick={onExit} className="btn-ghost -ml-2"><X size={16} />Exit</button>
        <span className="text-sm font-medium">{MODE_INFO[mode].label} mode</span>
        <span className="num text-sm text-muted">{idx + 1} / {questions.length}</span>
        {mode === 'exam' && (
          <span className={cx('num ml-auto flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-sm font-semibold', left < 60 ? 'bg-red-50 text-bad dark:bg-red-500/15' : 'bg-sunken')}>
            <Timer size={15} />{fmt(Math.max(left, 0))}
          </span>
        )}
      </div>
      <div className="flex gap-1 overflow-x-auto pb-1">
        {questions.map((x, i) => {
          const st = checked[x.id] && mode !== 'exam' ? (isCorrect(x, responses[x.id]) ? 'ok' : 'bad') : isAnswered(x, responses[x.id]) ? 'ans' : 'none'
          return (
            <button key={x.id} onClick={() => go(i)} aria-label={`Question ${i + 1}`}
              className={cx('num h-7 min-w-7 shrink-0 rounded-md text-xs', i === idx && 'ring-2 ring-brand-500',
                st === 'ok' ? 'bg-ok text-white' : st === 'bad' ? 'bg-bad text-white' : st === 'ans' ? 'bg-brand-600 text-white' : 'bg-sunken text-muted')}>
              {i + 1}
            </button>
          )
        })}
      </div>
      <Card>
        <QuestionView q={q} number={idx + 1} response={responses[q.id]} reveal={reveal}
          onChange={reveal && mode !== 'learn' ? undefined : (r) => setResponses((x) => ({ ...x, [q.id]: r }))}
          bookmarked={stat?.bookmarked} onBookmark={() => update((d) => toggleBookmark(d, q.id))} />
      </Card>
      <div className="flex flex-wrap items-center gap-2">
        <button className="btn-outline" onClick={() => go(idx - 1)} disabled={idx === 0}><ChevronLeft size={16} />Previous</button>
        {(mode === 'practice' || mode === 'revision' || mode === 'challenge') && !checked[q.id] && (
          <button className="btn-primary" onClick={check}>{isAnswered(q, responses[q.id]) ? 'Check answer' : 'Skip and show answer'}</button>
        )}
        {idx < questions.length - 1
          ? <button className="btn-outline" onClick={() => go(idx + 1)}>Next<ChevronRight size={16} /></button>
          : null}
        <button className="btn-outline ml-auto" onClick={() => { if (mode !== 'exam' || confirm('Submit and see results?')) finish() }}>
          <Flag size={16} />Finish session
        </button>
      </div>
    </div>
  )
}

function Summary({ questions, responses, times, mode, onExit }: {
  questions: Question[]; responses: Record<string, Response>; times: Record<string, number>; mode: PracticeMode; onExit: () => void
}) {
  const { data, update } = useStore()
  const res = questions.map((q) => ({ q, ans: isAnswered(q, responses[q.id]), ok: isCorrect(q, responses[q.id]), t: times[q.id] ?? 0 }))
  const correct = res.filter((r) => r.ok).length
  const wrong = res.filter((r) => r.ans && !r.ok)
  const skipped = res.filter((r) => !r.ans).length
  const attempted = correct + wrong.length
  const totalT = res.reduce((a, r) => a + r.t, 0)
  const [open, setOpen] = useState<string | null>(null)

  return (
    <div className="space-y-5">
      <Card title={`${MODE_INFO[mode].label} session complete`}>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
          {[['Correct', correct], ['Incorrect', wrong.length], ['Skipped', skipped],
            ['Accuracy', attempted ? `${Math.round((correct / attempted) * 100)}%` : '—'], ['Avg time / Q', fmt(totalT / questions.length)]].map(([l, v]) => (
            <div key={l as string}><div className="text-xs text-muted">{l}</div><div className="num text-2xl font-semibold">{v}</div></div>
          ))}
        </div>
        {mode === 'learn' && <p className="mt-3 text-xs text-muted">Learn mode is not scored or tracked.</p>}
      </Card>

      {mode !== 'learn' && wrong.length > 0 && (
        <Card title="Why did you get these wrong?">
          <p className="mb-3 text-xs text-muted">A category is suggested from your time and the question type. Confirm or change it: this feeds your Mistake Notebook and recommendations.</p>
          <ul className="space-y-2">
            {wrong.map(({ q }) => (
              <li key={q.id} className="flex flex-col gap-2 rounded-xl bg-sunken p-3 sm:flex-row sm:items-center">
                <span className="line-clamp-2 flex-1 text-sm">{q.question}</span>
                <select className="input sm:w-56" value={data.questionStats[q.id]?.mistake ?? ''}
                  onChange={(e) => update((d) => setMistake(d, q.id, e.target.value as MistakeCategory))}>
                  {Object.entries(MISTAKE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <Card title="Review answers">
        <ul className="divide-y divide-line">
          {res.map(({ q, ok, ans, t }, i) => (
            <li key={q.id} className="py-2">
              <button onClick={() => setOpen(open === q.id ? null : q.id)} className="flex w-full items-center gap-3 text-left text-sm">
                <span className={cx('num grid h-6 w-6 shrink-0 place-items-center rounded-md text-xs text-white', ok ? 'bg-ok' : ans ? 'bg-bad' : 'bg-faint')}>{i + 1}</span>
                <span className="line-clamp-1 flex-1">{q.question}</span>
                <span className="num text-xs text-muted">{fmt(t)}</span>
              </button>
              {open === q.id && <div className="mt-3"><QuestionView q={q} response={responses[q.id]} reveal /></div>}
            </li>
          ))}
        </ul>
      </Card>
      <button className="btn-primary" onClick={onExit}>Back to questions</button>
    </div>
  )
}
