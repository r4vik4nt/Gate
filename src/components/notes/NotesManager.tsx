import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Plus, Search as SearchIcon, Bookmark, BookmarkCheck, Pencil, Trash2, X } from 'lucide-react'
import type { Note } from '../../types'
import { useStore } from '../../store/AppStore'
import { SYLLABUS, SUBJECT_BY_ID, ALL_TOPICS } from '../../data/syllabus'
import { uid, addHistory } from '../../lib/actions'
import { Card, EmptyState, Badge, cx } from '../ui'

const KIND_LABEL: Record<Note['kind'], string> = { note: 'Note', formula: 'Formula', definition: 'Definition', shortcut: 'Exam shortcut', algorithm: 'Algorithm' }
const TOPIC = Object.fromEntries(ALL_TOPICS.map((t) => [t.id, t]))

/** Add, edit, search, bookmark and delete notes of the given kinds. */
export function NotesManager({ kinds, emptyText }: { kinds: Note['kind'][]; emptyText: string }) {
  const { data, update } = useStore()
  const [params] = useSearchParams()
  const [q, setQ] = useState('')
  const [subjectId, setSubjectId] = useState(params.get('subject') ?? params.get('topic')?.split('.')[0] ?? '')
  const [topicId] = useState(params.get('topic') ?? '')
  const [onlyBm, setOnlyBm] = useState(false)
  const [editing, setEditing] = useState<Partial<Note> | null>(null)

  const notes = useMemo(() => {
    const t = q.trim().toLowerCase()
    return data.notes
      .filter((n) => kinds.includes(n.kind))
      .filter((n) => (!subjectId || n.subjectId === subjectId) && (!topicId || subjectId !== topicId.split('.')[0] || n.topicId === topicId) && (!onlyBm || n.bookmarked))
      .filter((n) => !t || `${n.title} ${n.body}`.toLowerCase().includes(t))
      .sort((a, b) => Number(!!b.bookmarked) - Number(!!a.bookmarked) || b.updatedAt.localeCompare(a.updatedAt))
  }, [data.notes, kinds, q, subjectId, topicId, onlyBm])

  const save = () => {
    if (!editing?.title?.trim()) return
    const now = new Date().toISOString()
    update((d) => {
      if (editing.id) return { ...d, notes: d.notes.map((n) => (n.id === editing.id ? { ...n, ...editing, updatedAt: now } as Note : n)) }
      const n: Note = { id: uid(), kind: editing.kind ?? kinds[0], title: editing.title!.trim(), body: editing.body ?? '', subjectId: editing.subjectId || undefined, topicId: editing.topicId || undefined, createdAt: now, updatedAt: now }
      return addHistory({ ...d, notes: [...d.notes, n] }, 'note', `Added ${KIND_LABEL[n.kind].toLowerCase()}: ${n.title}`)
    })
    setEditing(null)
  }
  const edSubject = editing?.subjectId ? SUBJECT_BY_ID[editing.subjectId] : undefined

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <SearchIcon size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-faint" />
          <input className="input pl-9" placeholder="Search" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search notes" />
        </div>
        <select className="input sm:w-56" value={subjectId} onChange={(e) => setSubjectId(e.target.value)} aria-label="Subject filter">
          <option value="">All subjects</option>{SYLLABUS.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
        <button className={cx('btn-outline', onlyBm && 'border-brand-600 text-brand-600')} onClick={() => setOnlyBm(!onlyBm)}><Bookmark size={15} />Bookmarked</button>
        <button className="btn-primary" onClick={() => setEditing({ kind: kinds[0], subjectId: subjectId || undefined, topicId: topicId || undefined })}><Plus size={16} />Add</button>
      </div>

      {editing && (
        <Card title={editing.id ? 'Edit entry' : 'New entry'} action={<button onClick={() => setEditing(null)} aria-label="Cancel"><X size={18} /></button>}>
          <div className="space-y-3">
            <div className="grid gap-2 sm:grid-cols-3">
              {kinds.length > 1 && (
                <select className="input" value={editing.kind} onChange={(e) => setEditing({ ...editing, kind: e.target.value as Note['kind'] })} aria-label="Kind">
                  {kinds.map((k) => <option key={k} value={k}>{KIND_LABEL[k]}</option>)}
                </select>
              )}
              <select className="input" value={editing.subjectId ?? ''} onChange={(e) => setEditing({ ...editing, subjectId: e.target.value || undefined, topicId: undefined })} aria-label="Subject">
                <option value="">No subject</option>{SYLLABUS.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
              <select className="input" value={editing.topicId ?? ''} disabled={!edSubject} onChange={(e) => setEditing({ ...editing, topicId: e.target.value || undefined })} aria-label="Topic">
                <option value="">No topic</option>{edSubject?.topics.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
            </div>
            <input className="input" placeholder="Title" value={editing.title ?? ''} onChange={(e) => setEditing({ ...editing, title: e.target.value })} autoFocus />
            <textarea className="input min-h-40 font-mono text-[13px]" placeholder="Write here. Plain text; line breaks are kept." value={editing.body ?? ''} onChange={(e) => setEditing({ ...editing, body: e.target.value })} />
            <div className="flex gap-2"><button className="btn-primary" onClick={save} disabled={!editing.title?.trim()}>Save</button><button className="btn-ghost" onClick={() => setEditing(null)}>Cancel</button></div>
          </div>
        </Card>
      )}

      {notes.length === 0 ? <EmptyState icon={<Pencil size={22} />} title="Nothing here yet">{emptyText}</EmptyState> : (
        <div className="grid gap-4 md:grid-cols-2">
          {notes.map((n) => (
            <Card key={n.id} className="flex flex-col">
              <div className="mb-2 flex items-start gap-2">
                <div className="min-w-0 flex-1">
                  <h3 className="font-semibold">{n.title}</h3>
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    {kinds.length > 1 && <Badge tone="brand">{KIND_LABEL[n.kind]}</Badge>}
                    {n.subjectId && <Badge>{SUBJECT_BY_ID[n.subjectId]?.short}</Badge>}
                    {n.topicId && <Badge>{TOPIC[n.topicId]?.name}</Badge>}
                  </div>
                </div>
                <button aria-label={n.bookmarked ? 'Remove bookmark' : 'Bookmark'} onClick={() => update((d) => ({ ...d, notes: d.notes.map((x) => (x.id === n.id ? { ...x, bookmarked: !x.bookmarked } : x)) }))}>
                  {n.bookmarked ? <BookmarkCheck size={17} className="text-brand-600" /> : <Bookmark size={17} className="text-faint" />}
                </button>
              </div>
              <p className="flex-1 whitespace-pre-wrap text-sm leading-relaxed text-muted">{n.body}</p>
              <div className="mt-3 flex items-center gap-1 text-xs text-faint">
                <span className="flex-1">Updated {new Date(n.updatedAt).toLocaleDateString()}</span>
                <button className="btn-ghost px-2 py-1 text-xs" onClick={() => setEditing(n)}><Pencil size={13} />Edit</button>
                <button className="btn-ghost px-2 py-1 text-xs hover:text-bad" onClick={() => confirm(`Delete "${n.title}"?`) && update((d) => ({ ...d, notes: d.notes.filter((x) => x.id !== n.id) }))}><Trash2 size={13} />Delete</button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
