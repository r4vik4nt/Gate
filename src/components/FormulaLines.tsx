// Renders a formula entry body (one fact per line) as tidy rows:
// "Label: value" lines become a two-column row; other lines are shown as formulas.
export function FormulaLines({ body }: { body: string }) {
  const lines = body.split('\n').map((l) => l.trim()).filter(Boolean)
  return (
    <dl className="divide-y divide-line/70">
      {lines.map((l, i) => {
        const m = l.match(/^([^:=⇒]{2,48}):\s+(.+)$/)
        return m ? (
          <div key={i} className="grid gap-x-3 py-1.5 sm:grid-cols-[minmax(0,11rem)_minmax(0,1fr)]">
            <dt className="text-[12.5px] font-medium text-muted">{m[1]}</dt>
            <dd className="font-mono text-[12.5px] leading-relaxed text-ink">{m[2]}</dd>
          </div>
        ) : (
          <div key={i} className="py-1.5 font-mono text-[12.5px] leading-relaxed text-ink">{l}</div>
        )
      })}
    </dl>
  )
}

export function SubjectChips({ value, onChange, ids }: { value: string; onChange: (v: string) => void; ids: { id: string; label: string; count?: number }[] }) {
  return (
    <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
      {[{ id: '', label: 'All' }, ...ids].map((s) => (
        <button key={s.id || 'all'} onClick={() => onChange(s.id)}
          className={'shrink-0 rounded-full border px-3 py-1 text-xs ' + (value === s.id ? 'border-brand-600 bg-brand-600 text-white' : 'border-line text-muted hover:bg-sunken')}>
          {s.label}{'count' in s && s.count !== undefined ? <span className="ml-1 opacity-70">{s.count}</span> : null}
        </button>
      ))}
    </div>
  )
}
