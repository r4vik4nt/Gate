import { useMemo, useState } from 'react'
import { Search as SearchIcon, Lightbulb } from 'lucide-react'
import { SHORTCUTS } from '../data/shortcuts'
import { SYLLABUS, SUBJECT_BY_ID } from '../data/syllabus'
import { Card, PageHeader, Badge } from '../components/ui'
import { SubjectChips } from '../components/FormulaLines'

export default function Shortcuts() {
  const [q, setQ] = useState('')
  const [subjectId, setSubjectId] = useState('')
  const list = useMemo(() => {
    const t = q.trim().toLowerCase()
    return SHORTCUTS.filter((s) => (!subjectId || s.subjectId === subjectId) &&
      (!t || `${s.title} ${s.when} ${s.steps.join(' ')}`.toLowerCase().includes(t)))
  }, [q, subjectId])

  return (
    <>
      <PageHeader title="Shortcuts & Tricks" subtitle="Fast methods for common GATE question patterns. Each trick says when it applies; check the conditions before using it." />
      <div className="mb-3 relative"><SearchIcon size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-faint" /><input className="input pl-9" placeholder="Search tricks (e.g. cache, subnet, master theorem)" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      <div className="mb-5"><SubjectChips value={subjectId} onChange={setSubjectId} ids={SYLLABUS.filter((s) => SHORTCUTS.some((x) => x.subjectId === s.id)).map((s) => ({ id: s.id, label: s.short, count: SHORTCUTS.filter((x) => x.subjectId === s.id).length }))} /></div>
      <div className="grid gap-4 md:grid-cols-2">
        {list.map((s) => (
          <Card key={s.id} className="!p-4">
            <div className="mb-1 flex items-start gap-2">
              <Lightbulb size={17} className="mt-0.5 shrink-0 text-warn" />
              <h3 className="flex-1 text-[15px] font-semibold">{s.title}</h3>
              <Badge>{SUBJECT_BY_ID[s.subjectId]?.short}</Badge>
            </div>
            <p className="mb-3 pl-6 text-xs text-muted"><span className="font-medium">Use when:</span> {s.when}</p>
            <ol className="space-y-1.5 pl-6 text-sm">
              {s.steps.map((st, i) => (
                <li key={i} className="flex gap-2"><span className="num grid h-5 w-5 shrink-0 place-items-center rounded-full bg-sunken text-[11px] font-semibold text-muted">{i + 1}</span><span>{st}</span></li>
              ))}
            </ol>
            {s.example && (
              <div className="ml-6 mt-3 rounded-lg bg-sunken px-3 py-2 text-[13px]">
                <span className="text-muted">Example: </span>{s.example.q} <span className="text-muted">→</span> <span className="font-mono font-medium">{s.example.a}</span>
              </div>
            )}
          </Card>
        ))}
        {!list.length && <p className="text-sm text-muted">No tricks match.</p>}
      </div>
    </>
  )
}
