import { Link, useParams } from 'react-router-dom'
import { useEffect } from 'react'
import { ArrowLeft } from 'lucide-react'
import { SYLLABUS, SUBJECT_BY_ID } from '../data/syllabus'
import { useStore } from '../store/AppStore'
import { subjectStats, topicProgress, pct } from '../lib/progress'
import { Badge, Card, PageHeader, ProgressBar } from '../components/ui'
import type { StudyStatus } from '../types'

const STATUS: Record<StudyStatus, { label: string; tone: 'neutral' | 'warn' | 'ok' }> = {
  'not-started': { label: 'Not started', tone: 'neutral' },
  learning: { label: 'Learning', tone: 'warn' },
  completed: { label: 'Completed', tone: 'ok' },
}

/** Phase 1: read-only syllabus browser. Phase 2 adds status editing, checklists, notes and bookmarks. */
export default function Syllabus() {
  const { subjectId } = useParams()
  const { data } = useStore()
  const subject = subjectId ? SUBJECT_BY_ID[subjectId] : undefined

  useEffect(() => {
    const id = decodeURIComponent(window.location.hash.split('#')[2] ?? '')
    if (id) document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  })

  if (subjectId && !subject) return <p className="text-muted">Subject not found. <Link to="/syllabus" className="underline">Back</Link></p>

  if (!subject) {
    return (
      <>
        <PageHeader title="Syllabus" subtitle="All 12 GATE CSE subjects. Progress editing arrives in the next stage." />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {SYLLABUS.map((s) => {
            const st = subjectStats(data, s)
            return (
              <Link key={s.id} to={`/syllabus/${s.id}`} className="card card-pad transition hover:-translate-y-0.5 hover:shadow-md">
                <div className="mb-3 flex items-center gap-2">
                  <span className="h-3 w-3 rounded-full" style={{ background: s.color }} />
                  <h2 className="font-semibold">{s.name}</h2>
                </div>
                <div className="mb-2 text-xs text-muted">{s.topics.length} topics · {s.topics.reduce((a, t) => a + t.subtopics.length, 0)} subtopics</div>
                <ProgressBar value={st.completion} color={s.color} size="sm" />
                <div className="num mt-1.5 text-xs text-muted">{pct(st.completion)} complete</div>
              </Link>
            )
          })}
        </div>
      </>
    )
  }

  return (
    <>
      <Link to="/syllabus" className="mb-3 inline-flex items-center gap-1 text-sm text-muted hover:text-ink"><ArrowLeft size={15} />All subjects</Link>
      <PageHeader title={subject.name} subtitle={`${subject.topics.length} topics. Status editing, checklists and notes arrive in the next stage.`} />
      <div className="space-y-4">
        {subject.topics.map((t) => {
          const p = topicProgress(data, t.id)
          return (
            <Card key={t.id} className="scroll-mt-24" title={<span id={t.id}>{t.name}</span>} action={<Badge tone={STATUS[p.status].tone}>{STATUS[p.status].label}</Badge>}>
              <ul className="grid gap-1.5 text-sm sm:grid-cols-2">
                {t.subtopics.map((st) => (
                  <li key={st.id} className="flex items-center gap-2 text-muted">
                    <span className="h-1.5 w-1.5 rounded-full" style={{ background: subject.color }} />{st.name}
                  </li>
                ))}
              </ul>
            </Card>
          )
        })}
      </div>
    </>
  )
}
