import { useRef, useState } from 'react'
import { Download, Upload, RotateCcw, ShieldAlert, Info } from 'lucide-react'
import { useStore } from '../store/AppStore'
import { downloadFile, migrate, toCsv } from '../lib/storage'
import { addHistory } from '../lib/actions'
import { toKey } from '../lib/date'
import { Card, PageHeader, cx } from '../components/ui'
import type { ThemePref } from '../types'

export default function Settings() {
  const { data, update, replaceAll, reset } = useStore()
  const s = data.settings
  const fileRef = useRef<HTMLInputElement>(null)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [confirmText, setConfirmText] = useState('')

  const set = <K extends keyof typeof s>(k: K, v: (typeof s)[K]) =>
    update((d) => ({ ...d, settings: { ...d.settings, [k]: v } }))

  const exportJson = () => {
    const at = new Date().toISOString()
    downloadFile(`gate-cse-2027-backup-${toKey()}.json`, JSON.stringify({ app: 'gate-cse-2027', exportedAt: at, data: { ...data, lastBackupAt: at } }, null, 2))
    update((d) => addHistory({ ...d, lastBackupAt: at }, 'backup', 'Exported a JSON backup'))
    setMsg({ ok: true, text: 'Backup downloaded. Keep it somewhere safe (Google Drive, email to yourself, a USB stick).' })
  }

  const importJson = async (file: File) => {
    try {
      const parsed = JSON.parse(await file.text())
      const payload = parsed?.app === 'gate-cse-2027' ? parsed.data : parsed
      if (!payload || typeof payload !== 'object' || !('settings' in payload)) throw new Error('Not a GATE CSE 2027 backup file')
      if (!confirm('Replace ALL current data with this backup? Export first if unsure.')) return
      replaceAll(migrate(payload))
      setMsg({ ok: true, text: `Restored backup from ${file.name}.` })
    } catch (e) {
      setMsg({ ok: false, text: `Import failed: ${(e as Error).message}` })
    }
  }

  const usedKb = Math.round(JSON.stringify(data).length / 1024)
  const exportCsv = (kind: 'mocks' | 'questions' | 'study') => {
    const rows: (string | number | undefined)[][] = []
    if (kind === 'mocks') {
      rows.push(['Date', 'Test', 'Type', 'Score', 'Total', 'Correct', 'Incorrect', 'Unattempted', 'Negative', 'Time (min)'])
      for (const m of data.mocks.filter((x) => x.result)) rows.push([(m.submittedAt ?? '').slice(0, 10), m.title, m.kind, m.result!.scored, m.result!.totalMarks, m.result!.correct, m.result!.incorrect, m.result!.unattempted, m.result!.negative, Math.round(m.result!.timeUsedSec / 60)])
    } else if (kind === 'questions') {
      rows.push(['Question id', 'Attempts', 'Correct', 'Wrong', 'Last result', 'Mistake category', 'Bookmarked'])
      for (const [id, s] of Object.entries(data.questionStats)) { const l = s.attempts[s.attempts.length - 1]; rows.push([id, s.attempts.length, s.attempts.filter((a) => a.correct).length, s.attempts.filter((a) => !a.correct && !a.skipped).length, l ? (l.skipped ? 'skipped' : l.correct ? 'correct' : 'wrong') : '', s.mistake, s.bookmarked ? 'yes' : '']) }
    } else {
      rows.push(['Date', 'Minutes', 'Sessions', 'Targets done', 'Targets pending'])
      const days = new Set([...Object.keys(data.studyLog), ...data.tasks.map((t) => t.date)])
      for (const k of [...days].sort()) rows.push([k, data.studyLog[k] ?? 0, data.sessions.filter((x) => x.date === k).length, data.tasks.filter((t) => t.date === k && t.done).length, data.tasks.filter((t) => t.date === k && !t.done).length])
    }
    downloadFile(`gate-cse-2027-${kind}-${toKey()}.csv`, toCsv(rows), 'text/csv')
  }

  return (
    <>
      <PageHeader title="Settings" subtitle="Personalise the platform and manage your data." />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Profile and goals">
          <div className="space-y-4">
            <div>
              <label className="label" htmlFor="name">Your name</label>
              <input id="name" className="input" value={s.name} onChange={(e) => set('name', e.target.value)} placeholder="Shown in the dashboard greeting" />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label" htmlFor="exam">GATE 2027 exam date</label>
                <input id="exam" type="date" className="input" value={s.examDate} onChange={(e) => e.target.value && set('examDate', e.target.value)} />
                <p className="mt-1 text-[11px] text-faint">Tentative until the official schedule is announced.</p>
              </div>
              <div>
                <label className="label" htmlFor="goal">Daily study goal (hours)</label>
                <input id="goal" type="number" min={1} max={16} className="input" value={s.dailyGoalHours}
                  onChange={(e) => set('dailyGoalHours', Math.min(16, Math.max(1, Number(e.target.value) || 1)))} />
              </div>
            </div>
            <div>
              <label className="label" htmlFor="intervals">Spaced revision intervals (days)</label>
              <input id="intervals" className="input" defaultValue={s.revisionIntervals.join(', ')}
                onBlur={(e) => {
                  const v = e.target.value.split(/[,\s]+/).map(Number).filter((n) => n > 0)
                  if (v.length) set('revisionIntervals', v)
                }} />
              <p className="mt-1 text-[11px] text-faint">Default 1, 3, 7, 15, 30. Used by the Revision Center.</p>
            </div>
          </div>
        </Card>

        <Card title="Appearance">
          <div className="label">Theme</div>
          <div className="grid grid-cols-3 gap-2">
            {(['light', 'dark', 'system'] as ThemePref[]).map((t) => (
              <button key={t} onClick={() => set('theme', t)}
                className={cx('btn border capitalize', s.theme === t ? 'border-brand-600 bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-400' : 'border-line hover:bg-sunken')}>
                {t}
              </button>
            ))}
          </div>
        </Card>

        <Card title="Backup and restore">
          <div className="space-y-4 text-sm">
            <div className="flex flex-wrap gap-2">
              <button className="btn-primary" onClick={exportJson}><Download size={16} />Export JSON backup</button>
              <button className="btn-outline" onClick={() => fileRef.current?.click()}><Upload size={16} />Import backup</button>
              <input ref={fileRef} type="file" accept="application/json,.json" hidden
                onChange={(e) => { const f = e.target.files?.[0]; if (f) importJson(f); e.target.value = '' }} />
            </div>
            {msg && <p className={msg.ok ? 'text-ok' : 'text-bad'}>{msg.text}</p>}
            <div>
              <div className="label">CSV reports</div>
              <div className="flex flex-wrap gap-2">
                <button className="btn-outline py-1.5 text-xs" onClick={() => exportCsv('mocks')}><Download size={14} />Mock tests</button>
                <button className="btn-outline py-1.5 text-xs" onClick={() => exportCsv('questions')}><Download size={14} />Question attempts</button>
                <button className="btn-outline py-1.5 text-xs" onClick={() => exportCsv('study')}><Download size={14} />Study log</button>
              </div>
            </div>
            <div>
              <label className="label" htmlFor="remind">Backup reminder (days, 0 = off)</label>
              <input id="remind" type="number" min={0} max={60} className="input w-28" value={data.settings.backupReminderDays} onChange={(e) => set('backupReminderDays', Math.max(0, Number(e.target.value) || 0))} />
            </div>
            <div className="flex gap-2 rounded-xl bg-sunken p-3 text-xs text-muted">
              <Info size={14} className="mt-0.5 shrink-0" />
              <div className="space-y-1">
                <p>Your data lives only in <b>this browser on this device</b> (IndexedDB, with a localStorage copy; about {usedKb} KB). There is no server.</p>
                <p>Last backup: <b>{data.lastBackupAt ? new Date(data.lastBackupAt).toLocaleString() : 'never'}</b>.</p>
                <p>It is lost if you clear site data, use a private window, or switch browser or device. Export a backup at least weekly and import it on any new device.</p>
              </div>
            </div>
          </div>
        </Card>

        <Card title={<span className="flex items-center gap-2 text-bad"><ShieldAlert size={17} />Reset all data</span>}>
          <p className="mb-3 text-sm text-muted">Deletes progress, study log, tasks, tests and settings from this browser. This cannot be undone.</p>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input className="input" placeholder='Type "RESET" to confirm' value={confirmText} onChange={(e) => setConfirmText(e.target.value)} />
            <button className="btn-danger" disabled={confirmText !== 'RESET'}
              onClick={() => { reset(); setConfirmText(''); setMsg({ ok: true, text: 'All data reset.' }) }}>
              <RotateCcw size={16} />Reset
            </button>
          </div>
        </Card>
      </div>
    </>
  )
}
