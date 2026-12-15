import { useState } from 'react'
import { useStore } from '../../store/AppStore'
import { formatHours } from '../../lib/date'

/** Manual study-time logging (a session timer arrives with the Study Planner). Negative minutes correct mistakes. */
export function QuickLog() {
  const { logMinutes } = useStore()
  const [custom, setCustom] = useState('')
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {[30, 60, 120].map((m) => (
        <button key={m} className="btn-outline px-3 py-1.5 text-xs" onClick={() => logMinutes(m)}>+{formatHours(m)}</button>
      ))}
      <form className="flex gap-1.5" onSubmit={(e) => {
        e.preventDefault()
        const m = Number(custom)
        if (Number.isFinite(m) && m !== 0) logMinutes(Math.round(m))
        setCustom('')
      }}>
        <input className="input w-20 px-2 py-1.5 text-xs" inputMode="numeric" placeholder="min" value={custom}
          onChange={(e) => setCustom(e.target.value)} aria-label="Minutes to log (negative to correct)" />
        <button className="btn-outline px-3 py-1.5 text-xs" type="submit">Log</button>
      </form>
    </div>
  )
}
