// Core domain types. Kept in one place so later phases (PYQ bank, mock engine,
// planner, revision) all share the same shapes.

export type StudyStatus = 'not-started' | 'learning' | 'completed'
export type Difficulty = 'easy' | 'medium' | 'hard'
export type RevisionStage = 0 | 1 | 2 | 3 | 4 // 0 = none, 1..3 = revisions, 4 = final

export interface Subtopic {
  id: string
  name: string
}

export interface Topic {
  id: string
  name: string
  subtopics: Subtopic[]
}

export interface Subject {
  id: string
  name: string
  short: string
  /** Tailwind-friendly accent hue used for charts/badges */
  color: string
  group: 'core' | 'math' | 'aptitude'
  topics: Topic[]
}

/** Manual progress the user records per topic (Phase 2 expands the UI). */
export interface TopicProgress {
  status: StudyStatus
  conceptsDone: string[] // subtopic ids ticked in the concept checklist
  pyqDone: number // 0-100 %
  practiceDone: number // 0-100 %
  revision: RevisionStage
  lastRevised?: string // ISO date
  difficulty?: Difficulty
  weak?: boolean
  bookmarked?: boolean
  notes?: string
}

export interface StudyTask {
  id: string
  title: string
  subjectId?: string
  date: string // YYYY-MM-DD
  minutes?: number
  done: boolean
  createdAt: string
}

/** Where a question came from. Official PYQs must never be mixed with generated content. */
export type QuestionSource = 'official-pyq' | 'original-practice' | 'mock' | 'conceptual-example'
export type QuestionType = 'MCQ' | 'MSQ' | 'NAT'

export interface Question {
  id: string
  source: QuestionSource
  /** Required when source === 'official-pyq' (e.g. 2024, set 1 => year 2024, paperSet "1") */
  year?: number
  paperSet?: string
  subjectId: string
  topicId?: string
  subtopicId?: string
  type: QuestionType
  marks: 1 | 2
  difficulty?: Difficulty
  question: string
  options?: string[] // MCQ / MSQ
  /** MCQ: [index]; MSQ: [indices]; NAT: [min, max] accepted range */
  answer: number[]
  explanation?: string
  tags?: string[]
  /** Where the question/answer was verified, e.g. official answer key URL */
  reference?: string
}

export interface MockAttemptSummary {
  id: string
  title: string
  date: string
  totalMarks: number
  scored: number
  correct: number
  incorrect: number
  unattempted: number
  durationSec: number
}

export type ThemePref = 'light' | 'dark' | 'system'

export interface Settings {
  theme: ThemePref
  examDate: string // YYYY-MM-DD
  dailyGoalHours: number
  revisionIntervals: number[] // days
  name: string
  sidebarCollapsed: boolean
}

export interface AppData {
  schemaVersion: number
  settings: Settings
  topicProgress: Record<string, TopicProgress> // key: topic id
  studyLog: Record<string, number> // YYYY-MM-DD -> minutes studied
  tasks: StudyTask[]
  mockAttempts: MockAttemptSummary[]
  questionAttempts: Record<string, { result: 'correct' | 'incorrect' | 'skipped'; at: string }>
}
