import { Bookmark, BookmarkCheck, CheckCircle2, XCircle } from 'lucide-react'
import type { Question } from '../../types'
import { SUBJECT_BY_ID, ALL_TOPICS } from '../../data/syllabus'
import { SOURCE_LABEL, answerText, isCorrect, type Response } from '../../lib/questions'
import { Badge, cx } from '../ui'

const TOPIC_NAME = Object.fromEntries(ALL_TOPICS.map((t) => [t.id, t.name]))

export function QuestionMeta({ q }: { q: Question }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <Badge tone={q.source === 'official-pyq' ? 'brand' : 'neutral'}>
        {SOURCE_LABEL[q.source]}{q.year ? ` · GATE ${q.year}${q.paperSet ? ` (${/^\d+$/.test(q.paperSet) ? `set ${q.paperSet}` : q.paperSet})` : ''}` : ''}
      </Badge>
      {q.source === 'official-pyq' && q.yearVerified === false && <span title="Year from one source only; not cross-checked against a second source"><Badge tone="warn">year unverified</Badge></span>}
      <Badge>{q.type}</Badge>
      <Badge>{q.marks} mark{q.marks > 1 ? 's' : ''}</Badge>
      {q.difficulty && <Badge tone={q.difficulty === 'hard' ? 'bad' : q.difficulty === 'medium' ? 'warn' : 'ok'}>{q.difficulty}</Badge>}
      <span className="text-[11px] text-muted">{SUBJECT_BY_ID[q.subjectId]?.short}{q.topicId ? ` · ${TOPIC_NAME[q.topicId] ?? ''}` : ''}</span>
    </div>
  )
}

/** Renders a question with MCQ (radio), MSQ (checkbox) or NAT (number) input. `reveal` shows the answer. */
export function QuestionView({ q, response, onChange, reveal, bookmarked, onBookmark, number }: {
  q: Question; response: Response; onChange?: (r: Response) => void; reveal?: boolean
  bookmarked?: boolean; onBookmark?: () => void; number?: number
}) {
  const sel = Array.isArray(response) ? response : []
  const correct = reveal ? isCorrect(q, response) : undefined
  const pick = (i: number) => {
    if (!onChange) return
    if (q.type === 'MCQ') onChange([i])
    else onChange(sel.includes(i) ? sel.filter((x) => x !== i) : [...sel, i].sort())
  }
  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <QuestionMeta q={q} />
        {onBookmark && (
          <button onClick={onBookmark} className="btn-ghost -mr-2 -mt-1 px-2" aria-label={bookmarked ? 'Remove bookmark' : 'Bookmark question'}>
            {bookmarked ? <BookmarkCheck size={18} className="text-brand-600" /> : <Bookmark size={18} />}
          </button>
        )}
      </div>
      <div className="whitespace-pre-wrap text-[15px] leading-relaxed">
        {number !== undefined && <span className="num mr-2 font-semibold text-muted">Q{number}.</span>}{q.question}
      </div>
      {q.type === 'NAT' ? (
        <div>
          <input className="input num max-w-xs" inputMode="text" placeholder="Enter a number" disabled={!onChange}
            value={typeof response === 'string' ? response : ''} onChange={(e) => onChange?.(e.target.value.replace(/[^0-9.\-eE]/g, ''))}
            aria-label="Numerical answer" />
          <p className="mt-1 text-[11px] text-faint">Numerical answer type. No negative marking.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {q.type === 'MSQ' && <p className="text-[11px] text-faint">One or more options are correct. Select all that apply. No negative marking.</p>}
          {q.options?.map((o, i) => {
            const chosen = sel.includes(i)
            const isAns = q.answer.includes(i)
            return (
              <button key={i} onClick={() => pick(i)} disabled={!onChange}
                className={cx('flex w-full items-start gap-3 rounded-xl border px-3.5 py-2.5 text-left text-sm transition',
                  reveal && isAns ? 'border-ok bg-green-50 dark:bg-green-500/10'
                    : reveal && chosen && !isAns ? 'border-bad bg-red-50 dark:bg-red-500/10'
                      : chosen ? 'border-brand-600 bg-brand-50 dark:bg-brand-500/10' : 'border-line hover:bg-sunken')}>
                <span className={cx('num grid h-6 w-6 shrink-0 place-items-center border text-xs font-semibold', q.type === 'MCQ' ? 'rounded-full' : 'rounded-md',
                  chosen ? 'border-brand-600 bg-brand-600 text-white' : 'border-line text-muted')}>{String.fromCharCode(65 + i)}</span>
                <span className="whitespace-pre-wrap pt-0.5">{o}</span>
              </button>
            )
          })}
        </div>
      )}
      {reveal && (
        <div className={cx('rounded-xl p-4 text-sm', correct ? 'bg-green-50 dark:bg-green-500/10' : 'bg-sunken')}>
          <div className="mb-1 flex items-center gap-2 font-medium">
            {response === undefined ? null : correct ? <CheckCircle2 size={16} className="text-ok" /> : <XCircle size={16} className="text-bad" />}
            Correct answer: <span className="num">{answerText(q)}</span>
          </div>
          {q.explanation && <p className="whitespace-pre-wrap leading-relaxed text-muted">{q.explanation}</p>}
          {q.reference && <p className="mt-2 text-xs text-faint">Reference: {q.reference}</p>}
        </div>
      )}
    </div>
  )
}
