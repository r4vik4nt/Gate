import { useState } from 'react'
import { Check, Plus, Trash2, ListTodo } from 'lucide-react'
import { useStore } from '../../store/AppStore'
import { SYLLABUS, SUBJECT_BY_ID } from '../../data/syllabus'
import { toKey } from '../../lib/date'
import { Card, EmptyState, cx } from '../ui'

/** Today's targets: add, tick off and delete. The full planner (Phase 7) builds on the same task data. */
export function TodayTasks() {
  const { data, addTask, toggleTask, deleteTask } = useStore()
  const today = toKey()
  const isDay = (t: { scope?: string }) => (t.scope ?? 'day') === 'day'
  const tasks = data.tasks.filter((t) => isDay(t) && t.date === today)
  const missed = data.tasks.filter((t) => isDay(t) && t.date < today && !t.done).length
  const [title, setTitle] = useState('')
  const [subjectId, setSubjectId] = useState('')

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) return
    addTask({ title: title.trim(), subjectId: subjectId || undefined, date: today, scope: 'day' })
    setTitle('')
  }

  const done = tasks.filter((t) => t.done).length
  return (
    <Card
      title="Today's targets"
      action={<span className="num text-xs text-muted">{done}/{tasks.length} done{missed > 0 && <span className="text-warn"> · {missed} missed earlier</span>}</span>}
    >
      <form onSubmit={submit} className="mb-3 flex flex-col gap-2 sm:flex-row">
        <input className="input flex-1" placeholder="e.g. TOC: pumping lemma + 20 PYQs" value={title} onChange={(e) => setTitle(e.target.value)} aria-label="New task" />
        <select className="input sm:w-36" value={subjectId} onChange={(e) => setSubjectId(e.target.value)} aria-label="Subject">
          <option value="">Subject</option>
          {SYLLABUS.map((s) => <option key={s.id} value={s.id}>{s.short}</option>)}
        </select>
        <button className="btn-primary" type="submit"><Plus size={16} />Add</button>
      </form>
      {tasks.length === 0 ? (
        <EmptyState icon={<ListTodo size={22} />} title="No targets for today yet">
          Add what you plan to finish today. Unfinished tasks are counted as missed tomorrow.
        </EmptyState>
      ) : (
        <ul className="divide-y divide-line">
          {tasks.map((t) => {
            const s = t.subjectId ? SUBJECT_BY_ID[t.subjectId] : undefined
            return (
              <li key={t.id} className="group flex items-center gap-3 py-2.5">
                <button
                  onClick={() => toggleTask(t.id)}
                  aria-label={t.done ? 'Mark not done' : 'Mark done'}
                  className={cx('grid h-5 w-5 shrink-0 place-items-center rounded-md border transition',
                    t.done ? 'border-brand-600 bg-brand-600 text-white' : 'border-line hover:border-brand-500')}
                >
                  {t.done && <Check size={13} strokeWidth={3} />}
                </button>
                <span className={cx('flex-1 text-sm', t.done && 'text-faint line-through')}>{t.title}</span>
                {s && (
                  <span className="flex items-center gap-1.5 text-[11px] text-muted">
                    <span className="h-2 w-2 rounded-full" style={{ background: s.color }} />{s.short}
                  </span>
                )}
                <button onClick={() => deleteTask(t.id)} className="text-faint opacity-0 transition hover:text-bad group-hover:opacity-100 focus:opacity-100" aria-label="Delete task">
                  <Trash2 size={15} />
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </Card>
  )
}
