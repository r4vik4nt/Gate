import osMemory from './os-memory.md?raw'

// Built-in study notes. Rk's own notes are added here as Markdown files
// (images go in public/notes/<id>/). Never put copyrighted book text here.
export interface StudyNote {
  id: string
  title: string
  subjectId: string
  topicIds: string[]
  author: string
  updated: string
  md: string
}

export const STUDY_NOTES: StudyNote[] = [
  { id: 'os-memory', title: 'Memory management & virtual memory', subjectId: 'os', topicIds: ['os.memory'], author: 'Rk', updated: '2026-12-05', md: osMemory },
]
