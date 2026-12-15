import { Link } from 'react-router-dom'
import { useStore } from '../store/AppStore'
import { ALL_TOPICS, SUBJECT_BY_ID } from '../data/syllabus'
import { Card, PageHeader, Section } from '../components/ui'
import { NotesManager } from '../components/notes/NotesManager'

export default function Notes() {
  const { data } = useStore()
  const topicNotes = ALL_TOPICS.filter((t) => data.topicProgress[t.id]?.notes?.trim())
  return (
    <>
      <PageHeader title="My Notes" subtitle="Subject and topic notes. Search, bookmark, edit and delete." />
      <div className="space-y-8">
        <NotesManager kinds={['note']} emptyText="Add your first note. Tag it with a subject and topic so it shows up when you revise." />
        {topicNotes.length > 0 && (
          <Section id="topic-notes" title="Notes written in the Syllabus" defaultOpen={false}>
            <div className="grid gap-4 md:grid-cols-2">
              {topicNotes.map((t) => (
                <Card key={t.id} title={<Link to={`/syllabus/${t.subjectId}#${t.id}`} className="hover:underline">{SUBJECT_BY_ID[t.subjectId].short} · {t.name}</Link>}>
                  <p className="whitespace-pre-wrap text-sm text-muted">{data.topicProgress[t.id]!.notes}</p>
                </Card>
              ))}
            </div>
          </Section>
        )}
      </div>
    </>
  )
}
