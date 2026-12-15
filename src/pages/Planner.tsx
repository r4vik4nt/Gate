import { useState } from 'react'
import { ChevronLeft, ChevronRight, Plus, Trash2, Check, Pencil } from 'lucide-react'
import { useStore } from '../store/AppStore'
import { SYLLABUS, SUBJECT_BY_ID } from '../data/syllabus'
import { SessionTimer, KIND_LABEL } from '../components/planner/SessionTimer'
import { dayReport } from '../lib/report'
import { studyStreak } from '../lib/progress'
import { uid } from '../lib/actions'
import { DEFAULT_TIMETABLE } from '../lib/storage'
import { addDays, formatHours, fromKey, monthStart, prettyDate, toKey, weekStart } from '../lib/date'
import { Card, PageHeader, Section, ProgressBar, cx } from '../components/ui'
import type { SessionKind, StudyTask } from '../types'

export default function Planner() {
  const { data, update } = useStore()
  const [day, setDay] = useState(toKey())
  const [month, setMonth] = useState(monthStart())
  const goal = data.settings.dailyGoalHours * 60
  const planned = data.timetable.reduce((a, b) => a + b.minutes, 0)
  const r = dayReport(data, day)

  return (
    <>
      <PageHeader title="Study Planner" subtitle={`${data.settings.dailyGoalHours}-hour daily plan, session timer, targets, calendar and daily reports. Tasks are only completed when you tick them.`} />
      <div className="space-y-8">
        <div className="grid gap-6 lg:grid-cols-2">
          <SessionTimer />
          <Card title="Daily timetable" action={<span className={cx('num text-xs', planned === goal ? 'text-ok' : 'text-warn')}>{formatHours(planned)} of {formatHours(goal)}</span>}>
            <ul className="space-y-2">
              {data.timetable.map((b) => (
                <li key={b.id} className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
                  <select className="input w-full py-1.5 text-xs sm:w-40" value={b.kind} aria-label="Block type"
                    onChange={(e) => update((d) => ({ ...d, timetable: d.timetable.map((x) => (x.id === b.id ? { ...x, kind: e.target.value as SessionKind } : x)) }))}>
                    {Object.entries(KIND_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                  <input className="input min-w-0 flex-1 py-1.5 text-sm" value={b.label} aria-label="Block label"
                    onChange={(e) => update((d) => ({ ...d, timetable: d.timetable.map((x) => (x.id === b.id ? { ...x, label: e.target.value } : x)) }))} />
                  <input type="number" min={0} step={15} className="input num w-20 py-1.5 text-sm" value={b.minutes} aria-label="Minutes"
                    onChange={(e) => update((d) => ({ ...d, timetable: d.timetable.map((x) => (x.id === b.id ? { ...x, minutes: Math.max(0, Number(e.target.value) || 0) } : x)) }))} />
                  <span className="w-6 text-xs text-muted">min</span>
                  <button className="text-faint hover:text-bad" aria-label="Remove block" onClick={() => update((d) => ({ ...d, timetable: d.timetable.filter((x) => x.id !== b.id) }))}><Trash2 size={15} /></button>
                </li>
              ))}
            </ul>
            <div className="mt-3 flex gap-2">
              <button className="btn-outline py-1.5 text-xs" onClick={() => update((d) => ({ ...d, timetable: [...d.timetable, { id: uid(), kind: 'practice', label: 'New block', minutes: 30 }] }))}><Plus size={14} />Add block</button>
              <button className="btn-ghost py-1.5 text-xs" onClick={() => confirm('Reset timetable to the default 8-hour split?') && update((d) => ({ ...d, timetable: DEFAULT_TIMETABLE.map((b) => ({ ...b })) }))}>Reset to default</button>
            </div>
          </Card>
        </div>

        <Section id="plan-targets" title="Targets">
          <div className="grid gap-6 lg:grid-cols-3">
            <TargetList scope="day" date={toKey()} title="Today" />
            <TargetList scope="week" date={toKey(weekStart())} title={`This week (from ${prettyDate(toKey(weekStart()))})`} />
            <TargetList scope="month" date={toKey(monthStart())} title={new Date().toLocaleDateString(undefined, { month: 'long', year: 'numeric' })} />
          </div>
          <MissedTasks />
        </Section>

        <Section id="plan-calendar" title="Calendar and daily report" subtitle={`Current streak: ${studyStreak(data.studyLog)} days`}>
          <div className="grid gap-6 lg:grid-cols-5">
            <Card className="lg:col-span-2" title={month.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}
              action={<div className="flex gap-1"><button className="btn-ghost px-2" aria-label="Previous month" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}><ChevronLeft size={16} /></button><button className="btn-ghost px-2" aria-label="Next month" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}><ChevronRight size={16} /></button></div>}>
              <Calendar month={month} selected={day} onSelect={setDay} />
            </Card>
            <Card className="lg:col-span-3" title={`Report · ${prettyDate(day, { weekday: 'long', day: 'numeric', month: 'short' })}`}>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <div><div className="text-xs text-muted">Planned</div><div className="num text-lg font-semibold">{formatHours(r.plannedMin)}</div></div>
                <div><div className="text-xs text-muted">Actual</div><div className="num text-lg font-semibold">{formatHours(r.actualMin)}</div></div>
                <div><div className="text-xs text-muted">Questions</div><div className="num text-lg font-semibold">{r.questions}</div></div>
                <div><div className="text-xs text-muted">Accuracy</div><div className="num text-lg font-semibold">{r.accuracy === undefined ? '—' : `${Math.round(r.accuracy * 100)}%`}</div></div>
              </div>
              <div className="mt-3"><ProgressBar value={r.actualMin / Math.max(1, r.plannedMin)} label="Actual vs planned" /></div>
              <div className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
                <div><div className="label">Subjects studied</div>{r.subjects.length ? r.subjects.join(', ') : <span className="text-muted">None recorded</span>}</div>
                <div><div className="label">Targets</div>{r.completed.length} done · {r.pending.length} pending{r.pending.length > 0 && <ul className="mt-1 text-xs text-muted">{r.pending.map((t) => <li key={t.id}>• {t.title}</li>)}</ul>}</div>
              </div>
              {r.sessions.length > 0 && (
                <div className="mt-4"><div className="label">Sessions</div>
                  <ul className="space-y-1 text-sm">{r.sessions.map((s) => <li key={s.id} className="flex justify-between gap-3"><span>{KIND_LABEL[s.kind]}{s.subjectId ? ` · ${SUBJECT_BY_ID[s.subjectId].short}` : ''}{s.note ? <span className="text-xs text-muted"> — {s.note}</span> : ''}</span><span className="num text-muted">{formatHours(s.minutes)}</span></li>)}</ul>
                </div>
              )}
              <div className="mt-4"><div className="label">For tomorrow</div><ul className="list-disc space-y-1 pl-5 text-sm">{r.tips.map((t, i) => <li key={i}>{t}</li>)}</ul></div>
              <div className="mt-4">
                <label className="label" htmlFor="daynote">Daily notes</label>
                <textarea id="daynote" className="input min-h-20 text-sm" placeholder="How did the day go?" value={data.dayNotes[day] ?? ''} onChange={(e) => update((d) => ({ ...d, dayNotes: { ...d.dayNotes, [day]: e.target.value } }))} />
              </div>
            </Card>
          </div>
        </Section>
      </div>
    </>
  )
}

function TargetList({ scope, date, title }: { scope: NonNullable<StudyTask['scope']>; date: string; title: string }) {
  const { data, addTask, toggleTask, deleteTask, editTask } = useStore()
  const [text, setText] = useState('')
  const [subjectId, setSubjectId] = useState('')
  const [editing, setEditing] = useState<string | null>(null)
  const tasks = data.tasks.filter((t) => (t.scope ?? 'day') === scope && t.date === date)
  return (
    <Card title={title} action={<span className="num text-xs text-muted">{tasks.filter((t) => t.done).length}/{tasks.length}</span>}>
      <form className="mb-3 flex gap-1.5" onSubmit={(e) => { e.preventDefault(); if (text.trim()) { addTask({ title: text.trim(), date, scope, subjectId: subjectId || undefined }); setText('') } }}>
        <input className="input min-w-0 py-1.5 text-sm" placeholder="Add target" value={text} onChange={(e) => setText(e.target.value)} aria-label={`New ${scope} target`} />
        <select className="input w-24 py-1.5 text-xs" value={subjectId} onChange={(e) => setSubjectId(e.target.value)} aria-label="Subject"><option value="">—</option>{SYLLABUS.map((s) => <option key={s.id} value={s.id}>{s.short}</option>)}</select>
        <button className="btn-primary px-2.5 py-1.5" aria-label="Add"><Plus size={16} /></button>
      </form>
      <ul className="space-y-1">
        {tasks.map((t) => (
          <li key={t.id} className="group flex items-center gap-2 text-sm">
            <button onClick={() => toggleTask(t.id)} aria-label={t.done ? 'Mark not done' : 'Mark done'} className={cx('grid h-4.5 w-4.5 shrink-0 place-items-center rounded border', t.done ? 'border-brand-600 bg-brand-600 text-white' : 'border-line')}>{t.done && <Check size={12} strokeWidth={3} />}</button>
            {editing === t.id ? (
              <input className="input flex-1 py-1 text-sm" autoFocus defaultValue={t.title} onBlur={(e) => { if (e.target.value.trim()) editTask(t.id, { title: e.target.value.trim() }); setEditing(null) }} onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()} />
            ) : <span className={cx('flex-1', t.done && 'text-faint line-through')}>{t.title}{t.subjectId && <span className="ml-1.5 text-[11px] text-muted">{SUBJECT_BY_ID[t.subjectId]?.short}</span>}</span>}
            <button className="text-faint opacity-0 group-hover:opacity-100 focus:opacity-100" aria-label="Edit" onClick={() => setEditing(t.id)}><Pencil size={13} /></button>
            <button className="text-faint opacity-0 hover:text-bad group-hover:opacity-100 focus:opacity-100" aria-label="Delete" onClick={() => deleteTask(t.id)}><Trash2 size={13} /></button>
          </li>
        ))}
        {tasks.length === 0 && <li className="text-xs text-muted">No targets yet.</li>}
      </ul>
    </Card>
  )
}

function MissedTasks() {
  const { data, editTask, deleteTask } = useStore()
  const today = toKey()
  const missed = data.tasks.filter((t) => (t.scope ?? 'day') === 'day' && !t.done && t.date < today).sort((a, b) => b.date.localeCompare(a.date))
  if (!missed.length) return null
  return (
    <Card className="mt-6" title={`Missed targets (${missed.length})`}>
      <ul className="divide-y divide-line">
        {missed.slice(0, 20).map((t) => (
          <li key={t.id} className="flex flex-wrap items-center gap-2 py-2 text-sm">
            <span className="flex-1">{t.title}</span><span className="text-xs text-muted">{prettyDate(t.date)}</span>
            <button className="btn-outline py-1 text-xs" onClick={() => editTask(t.id, { date: today })}>Move to today</button>
            <button className="btn-ghost py-1 text-xs hover:text-bad" onClick={() => deleteTask(t.id)}>Delete</button>
          </li>
        ))}
      </ul>
    </Card>
  )
}

function Calendar({ month, selected, onSelect }: { month: Date; selected: string; onSelect: (k: string) => void }) {
  const { data } = useStore()
  const start = weekStart(month)
  const days = Array.from({ length: 42 }, (_, i) => addDays(start, i))
  const goal = data.settings.dailyGoalHours * 60
  const today = toKey()
  return (
    <div>
      <div className="mb-1 grid grid-cols-7 text-center text-[11px] text-faint">{['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => <span key={i}>{d}</span>)}</div>
      <div className="grid grid-cols-7 gap-1">
        {days.map((d) => {
          const k = toKey(d)
          const min = data.studyLog[k] ?? 0
          const inMonth = d.getMonth() === month.getMonth()
          const tasks = data.tasks.filter((t) => (t.scope ?? 'day') === 'day' && t.date === k)
          const level = min === 0 ? 0 : min < goal * 0.25 ? 1 : min < goal * 0.5 ? 2 : min < goal * 0.9 ? 3 : 4
          return (
            <button key={k} onClick={() => onSelect(k)} title={`${prettyDate(k)}: ${formatHours(min)}${tasks.length ? `, ${tasks.filter((t) => t.done).length}/${tasks.length} targets` : ''}`}
              className={cx('relative aspect-square rounded-lg text-xs transition', !inMonth && 'opacity-35', k === selected && 'ring-2 ring-brand-500',
                ['bg-sunken text-muted', 'bg-brand-100 text-brand-700 dark:bg-brand-500/25 dark:text-brand-100', 'bg-brand-400/60 text-ink', 'bg-brand-500 text-white', 'bg-brand-700 text-white'][level])}>
              <span className={cx('num', k === today && 'font-bold underline')}>{fromKey(k).getDate()}</span>
              {tasks.some((t) => !t.done) && k < today && <span className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-warn" />}
            </button>
          )
        })}
      </div>
      <div className="mt-2 flex items-center gap-1.5 text-[11px] text-faint">Less<span className="h-3 w-3 rounded bg-sunken" /><span className="h-3 w-3 rounded bg-brand-100" /><span className="h-3 w-3 rounded bg-brand-400/60" /><span className="h-3 w-3 rounded bg-brand-500" /><span className="h-3 w-3 rounded bg-brand-700" />More · <span className="h-1.5 w-1.5 rounded-full bg-warn" /> missed target</div>
    </div>
  )
}
