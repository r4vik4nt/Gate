import { useEffect, useState } from 'react'
import { Play, Pause, Square, X } from 'lucide-react'
import { useStore } from '../../store/AppStore'
import { SYLLABUS, SUBJECT_BY_ID } from '../../data/syllabus'
import { addHistory, uid } from '../../lib/actions'
import { toKey } from '../../lib/date'
import { Card, cx } from '../ui'
import type { ActiveSession, SessionKind } from '../../types'

export const KIND_LABEL: Record<SessionKind, string> = { concept: 'Concept learning', pyq: 'PYQ solving', practice: 'Practice questions', revision: 'Revision', mock: 'Mock test / analysis' }

export const elapsedSec = (a: ActiveSession, now = Date.now()) => a.bankedSec + (a.runningSince ? (now - a.runningSince) / 1000 : 0)
const hms = (s: number) => `${Math.floor(s / 3600)}:${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`

/** Start / pause / complete a study session. Survives refresh (state is saved). Completing logs the time. */
export function SessionTimer() {
  const { data, update } = useStore()
  const a = data.activeSession
  const [, tick] = useState(0)
  const [kind, setKind] = useState<SessionKind>('concept')
  const [subjectId, setSubjectId] = useState('')
  const [topicId, setTopicId] = useState('')
  useEffect(() => { if (!a?.runningSince) return; const t = setInterval(() => tick((x) => x + 1), 1000); return () => clearInterval(t) }, [a?.runningSince])

  const set = (next?: ActiveSession) => update((d) => ({ ...d, activeSession: next }))
  const complete = () => {
    if (!a) return
    const minutes = Math.round(elapsedSec(a) / 60)
    update((d) => {
      const date = toKey()
      const base = { ...d, activeSession: undefined }
      if (minutes < 1) return base
      const label = `${KIND_LABEL[a.kind]}${a.subjectId ? ` · ${SUBJECT_BY_ID[a.subjectId].short}` : ''}`
      return addHistory({
        ...base,
        sessions: [...d.sessions, { id: uid(), date, start: a.startedAt, minutes, kind: a.kind, subjectId: a.subjectId, topicId: a.topicId, note: a.note }],
        studyLog: { ...d.studyLog, [date]: (d.studyLog[date] ?? 0) + minutes },
      }, 'session', `Study session: ${label}, ${minutes} min`)
    })
  }
  const subject = SUBJECT_BY_ID[a?.subjectId ?? subjectId]

  return (
    <Card title="Study session">
      {!a ? (
        <div className="space-y-3">
          <div className="grid gap-2 sm:grid-cols-3">
            <select className="input" value={kind} onChange={(e) => setKind(e.target.value as SessionKind)} aria-label="Session type">{Object.entries(KIND_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
            <select className="input" value={subjectId} onChange={(e) => { setSubjectId(e.target.value); setTopicId('') }} aria-label="Subject"><option value="">Any subject</option>{SYLLABUS.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
            <select className="input" value={topicId} disabled={!subject} onChange={(e) => setTopicId(e.target.value)} aria-label="Topic"><option value="">Any topic</option>{subject?.topics.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select>
          </div>
          <button className="btn-primary" onClick={() => set({ kind, subjectId: subjectId || undefined, topicId: topicId || undefined, startedAt: new Date().toISOString(), bankedSec: 0, runningSince: Date.now() })}><Play size={16} />Start session</button>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-4">
            <div className={cx('num font-display text-4xl font-bold', a.runningSince ? 'text-brand-600 dark:text-brand-400' : 'text-muted')}>{hms(elapsedSec(a))}</div>
            <div className="text-sm"><div className="font-medium">{KIND_LABEL[a.kind]}</div><div className="text-xs text-muted">{a.subjectId ? SUBJECT_BY_ID[a.subjectId].name : 'Any subject'}{!a.runningSince && ' · paused'}</div></div>
          </div>
          <textarea className="input min-h-16 text-sm" placeholder="Session notes (what you covered, doubts…)" value={a.note ?? ''} onChange={(e) => set({ ...a, note: e.target.value })} />
          <div className="flex flex-wrap gap-2">
            {a.runningSince
              ? <button className="btn-outline" onClick={() => set({ ...a, bankedSec: elapsedSec(a), runningSince: undefined })}><Pause size={16} />Pause</button>
              : <button className="btn-outline" onClick={() => set({ ...a, runningSince: Date.now() })}><Play size={16} />Resume</button>}
            <button className="btn-primary" onClick={complete}><Square size={15} />Complete and log</button>
            <button className="btn-ghost text-bad" onClick={() => confirm('Discard this session without logging time?') && set(undefined)}><X size={16} />Discard</button>
          </div>
          <p className="text-[11px] text-faint">Completing adds the time to today's study log. Sessions under 1 minute are not logged.</p>
        </div>
      )}
    </Card>
  )
}
