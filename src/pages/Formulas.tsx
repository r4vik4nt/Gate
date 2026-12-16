import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Bookmark, BookmarkCheck, Search as SearchIcon } from 'lucide-react'
import { useStore } from '../store/AppStore'
import { FORMULAS, FORMULA_CATEGORIES } from '../data/formulas'
import { SYLLABUS, SUBJECT_BY_ID } from '../data/syllabus'
import { Card, PageHeader, Section, Badge, cx } from '../components/ui'
import { NotesManager } from '../components/notes/NotesManager'
import { FormulaLines, SubjectChips } from '../components/FormulaLines'

export default function Formulas() {
  const { data, update } = useStore()
  const [params] = useSearchParams()
  const [q, setQ] = useState('')
  const [subjectId, setSubjectId] = useState(params.get('subject') ?? '')
  const [onlyBm, setOnlyBm] = useState(false)
  const bm = new Set(data.bookmarkedFormulas)

  const list = useMemo(() => {
    const t = q.trim().toLowerCase()
    return FORMULAS.filter((f) => (!subjectId || f.subjectId === subjectId) && (!onlyBm || bm.has(f.id)) && (!t || `${f.title} ${f.body}`.toLowerCase().includes(t)))
  }, [q, subjectId, onlyBm, data.bookmarkedFormulas]) // eslint-disable-line react-hooks/exhaustive-deps

  const toggle = (id: string) => update((d) => ({ ...d, bookmarkedFormulas: d.bookmarkedFormulas.includes(id) ? d.bookmarkedFormulas.filter((x) => x !== id) : [...d.bookmarkedFormulas, id] }))

  return (
    <>
      <PageHeader title="Formula Book" subtitle="Built-in reference for formulas, complexities, rules and shortcuts, plus your own entries." />
      <div className="space-y-8">
        <Section id="formulas-builtin" title="Reference sheet" subtitle={`${FORMULAS.length} built-in entries`}>
          <div className="mb-3 flex flex-col gap-2 sm:flex-row">
            <div className="relative flex-1"><SearchIcon size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-faint" /><input className="input pl-9" placeholder="Search formulas" value={q} onChange={(e) => setQ(e.target.value)} /></div>
            <button className={cx('btn-outline', onlyBm && 'border-brand-600 text-brand-600')} onClick={() => setOnlyBm(!onlyBm)}><Bookmark size={15} />Bookmarked</button>
          </div>
          <div className="mb-5"><SubjectChips value={subjectId} onChange={setSubjectId} ids={SYLLABUS.filter((s) => FORMULAS.some((f) => f.subjectId === s.id)).map((s) => ({ id: s.id, label: s.short, count: FORMULAS.filter((f) => f.subjectId === s.id).length }))} /></div>
          <div className="space-y-6">
            {FORMULA_CATEGORIES.map((cat) => {
              const items = list.filter((f) => f.category === cat)
              if (!items.length) return null
              return (
                <div key={cat}>
                  <h3 className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted"><span className="h-px w-4 bg-line" />{cat}<span className="h-px flex-1 bg-line" /></h3>
                  <div className="grid gap-4 md:grid-cols-2">
                    {items.map((f) => (
                      <Card key={f.id} className="!p-4">
                        <div className="mb-2 flex items-start gap-2 border-b border-line pb-2">
                          <h4 className="flex-1 text-[15px] font-semibold">{f.title}</h4>
                          <Badge>{SUBJECT_BY_ID[f.subjectId]?.short}</Badge>
                          <button onClick={() => toggle(f.id)} aria-label={bm.has(f.id) ? 'Remove bookmark' : 'Bookmark'}>{bm.has(f.id) ? <BookmarkCheck size={17} className="text-brand-600" /> : <Bookmark size={17} className="text-faint" />}</button>
                        </div>
                        <FormulaLines body={f.body} />
                      </Card>
                    ))}
                  </div>
                </div>
              )
            })}
            {list.length === 0 && <p className="text-sm text-muted">No built-in entries match.</p>}
          </div>
        </Section>
        <Section id="formulas-mine" title="My entries" subtitle="Formulas, definitions, algorithms and shortcuts you add">
          <NotesManager kinds={['formula', 'definition', 'algorithm', 'shortcut']} emptyText="Add formulas, important definitions, algorithms or exam shortcuts you want to revise." />
        </Section>
      </div>
    </>
  )
}
