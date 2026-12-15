import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search as SearchIcon } from 'lucide-react'
import { SYLLABUS } from '../../data/syllabus'
import { NAV } from '../../config/nav'

interface Hit { label: string; sub: string; to: string }

/** Global search over pages, subjects, topics and subtopics. Press "/" to focus. */
export function Search() {
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const ref = useRef<HTMLInputElement>(null)
  const nav = useNavigate()

  const index = useMemo<Hit[]>(() => {
    const hits: Hit[] = NAV.map((n) => ({ label: n.label, sub: 'Page', to: n.path }))
    for (const s of SYLLABUS) {
      hits.push({ label: s.name, sub: 'Subject', to: `/syllabus/${s.id}` })
      for (const t of s.topics) {
        hits.push({ label: t.name, sub: s.name, to: `/syllabus/${s.id}#${t.id}` })
        for (const st of t.subtopics) hits.push({ label: st.name, sub: `${s.short} · ${t.name}`, to: `/syllabus/${s.id}#${t.id}` })
      }
    }
    return hits
  }, [])

  const results = useMemo(() => {
    const term = q.trim().toLowerCase()
    if (!term) return []
    return index.filter((h) => h.label.toLowerCase().includes(term) || h.sub.toLowerCase().includes(term)).slice(0, 8)
  }, [q, index])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName
      if (e.key === '/' && tag !== 'INPUT' && tag !== 'TEXTAREA') {
        e.preventDefault()
        ref.current?.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const go = (h: Hit) => {
    nav(h.to)
    setQ('')
    setOpen(false)
    ref.current?.blur()
  }

  return (
    <div className="relative w-full max-w-md">
      <SearchIcon size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-faint" />
      <input
        ref={ref}
        value={q}
        onChange={(e) => { setQ(e.target.value); setOpen(true); setActive(0) }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 120)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(a + 1, results.length - 1)) }
          if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)) }
          if (e.key === 'Enter' && results[active]) go(results[active])
          if (e.key === 'Escape') ref.current?.blur()
        }}
        placeholder="Search topics, subjects, pages…"
        className="input pl-9 pr-8"
        aria-label="Search"
      />
      <kbd className="pointer-events-none absolute right-2.5 top-1/2 hidden -translate-y-1/2 rounded border border-line px-1.5 text-[10px] text-faint sm:block">/</kbd>
      {open && results.length > 0 && (
        <ul className="card absolute z-40 mt-2 w-full overflow-hidden p-1" role="listbox">
          {results.map((h, i) => (
            <li key={`${h.to}-${h.label}-${i}`}>
              <button
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => go(h)}
                className={`flex w-full flex-col rounded-lg px-3 py-2 text-left ${i === active ? 'bg-sunken' : ''}`}
              >
                <span className="text-sm">{h.label}</span>
                <span className="text-[11px] text-muted">{h.sub}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
