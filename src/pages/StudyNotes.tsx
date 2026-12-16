import { Link, useSearchParams } from 'react-router-dom'
import { Archive, BookOpen, NotebookPen, Timer } from 'lucide-react'
import { STUDY_NOTES } from '../data/notes'
import { SUBJECT_BY_ID, ALL_TOPICS } from '../data/syllabus'
import { Markdown, headingsOf } from '../components/Markdown'
import { Card, PageHeader, Badge, cx } from '../components/ui'

const TOPIC_NAME = Object.fromEntries(ALL_TOPICS.map((t) => [t.id, t.name]))

export default function StudyNotes() {
  const [params, setParams] = useSearchParams()
  const note = STUDY_NOTES.find((n) => n.id === params.get('id')) ?? STUDY_NOTES[0]
  const toc = headingsOf(note.md)
  const jump = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })

  return (
    <>
      <PageHeader title="Study Notes" subtitle="Full topic notes with diagrams, formulas, worked examples and GATE traps. Your own short notes live in My Notes." />
      <div className="grid gap-6 lg:grid-cols-[240px_minmax(0,1fr)]">
        <aside className="space-y-4 lg:sticky lg:top-20 lg:self-start">
          <Card title="Notes">
            <ul className="space-y-1">
              {STUDY_NOTES.map((n) => (
                <li key={n.id}>
                  <button onClick={() => setParams({ id: n.id })} className={cx('w-full rounded-lg px-2.5 py-2 text-left text-sm', n.id === note.id ? 'bg-brand-50 font-medium text-brand-700 dark:bg-brand-500/10 dark:text-brand-300' : 'hover:bg-sunken')}>
                    <div>{n.title}</div><div className="text-[11px] text-muted">{SUBJECT_BY_ID[n.subjectId]?.name}</div>
                  </button>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-xs text-muted">Send more notes in the project and they will be added here the same way.</p>
          </Card>
          <Card title="On this page" className="hidden lg:block">
            <ol className="space-y-1 text-[13px]">
              {toc.map((h) => <li key={h.id}><button className="text-left text-muted hover:text-ink" onClick={() => jump(h.id)}>{h.text}</button></li>)}
            </ol>
          </Card>
        </aside>
        <article className="card card-pad min-w-0">
          <div className="mb-4 flex flex-wrap items-start gap-2">
            <div className="flex-1">
              <h2 className="font-display text-2xl font-semibold">{note.title}</h2>
              <p className="mt-1 text-xs text-muted">By {note.author} · {note.updated} · {note.topicIds.map((t) => TOPIC_NAME[t]).join(', ')}</p>
            </div>
            <Badge tone="brand"><BookOpen size={12} className="mr-1 inline" />Your notes</Badge>
          </div>
          <div className="mb-6 flex flex-wrap gap-2">
            {note.topicIds.map((t) => (
              <span key={t} className="contents">
                <Link className="btn-outline py-1.5 text-sm" to={`/pyq?topic=${t}`}><Archive size={14} />PYQs on {TOPIC_NAME[t]}</Link>
                <Link className="btn-outline py-1.5 text-sm" to="/mock-tests"><Timer size={14} />Topic test</Link>
              </span>
            ))}
            <Link className="btn-ghost py-1.5 text-sm" to="/notes"><NotebookPen size={14} />My Notes</Link>
          </div>
          <Markdown md={note.md} />
        </article>
      </div>
    </>
  )
}
