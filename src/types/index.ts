// Core domain types shared by every module (syllabus, questions, mocks, planner, revision, analytics).

export type StudyStatus = 'not-started' | 'learning' | 'completed'
export type Difficulty = 'easy' | 'medium' | 'hard'
/** 0 = not revised, 1..3 = first/second/third revision done, 4 = final revision done */
export type RevisionStage = 0 | 1 | 2 | 3 | 4

export interface Subtopic { id: string; name: string }
export interface Topic { id: string; name: string; subtopics: Subtopic[] }
export interface Subject {
  id: string
  name: string
  short: string
  color: string
  group: 'core' | 'math' | 'aptitude'
  topics: Topic[]
}

export interface RevisionLogEntry { at: string; quality: 'again' | 'hard' | 'good' | 'easy' }

/** Manual progress per topic. Nothing here is ever set automatically to "completed". */
export interface TopicProgress {
  status: StudyStatus
  conceptsDone: string[]
  pyqDone: number // 0-100 % (manual)
  practiceDone: number // 0-100 % (manual)
  revision: RevisionStage
  lastRevised?: string // ISO
  /** Next revision due date (YYYY-MM-DD), set by the adaptive scheduler */
  nextRevision?: string
  revisionLog?: RevisionLogEntry[]
  difficulty?: Difficulty
  weak?: boolean
  bookmarked?: boolean
  notes?: string
  completedAt?: string
}

export interface StudyTask {
  id: string
  title: string
  subjectId?: string
  date: string // YYYY-MM-DD (week targets: that week's Monday; month targets: the 1st)
  scope?: 'day' | 'week' | 'month'
  minutes?: number
  done: boolean
  createdAt: string
}

/** Where a question came from. Official PYQs are never mixed with generated content. */
export type QuestionSource = 'official-pyq' | 'original-practice' | 'mock' | 'conceptual-example'
export type QuestionType = 'MCQ' | 'MSQ' | 'NAT'

export interface Question {
  id: string
  source: QuestionSource
  year?: number // required for official-pyq
  paperSet?: string
  subjectId: string
  topicId?: string
  subtopicId?: string
  type: QuestionType
  marks: 1 | 2
  difficulty?: Difficulty
  question: string
  options?: string[]
  /** MCQ: [index]; MSQ: [indices]; NAT: [min, max] accepted range (inclusive) */
  answer: number[]
  explanation?: string
  tags?: string[]
  reference?: string
  /** false when the year comes from a single source that could not be cross-checked */
  yearVerified?: boolean
}

export type MistakeCategory =
  | 'conceptual' | 'calculation' | 'formula' | 'misread' | 'time-pressure' | 'guess' | 'silly'

export interface QuestionAttempt {
  at: string
  correct: boolean
  skipped?: boolean
  timeSec: number
  mode: PracticeMode | 'mock'
  response?: number[] | string
}

export interface QuestionStat {
  attempts: QuestionAttempt[]
  bookmarked?: boolean
  /** Confirmed mistake category for the latest wrong attempt */
  mistake?: MistakeCategory
  mistakeNote?: string
  /** Spaced retry for wrong questions (YYYY-MM-DD) */
  retryOn?: string
}

export type PracticeMode = 'learn' | 'practice' | 'exam' | 'revision' | 'challenge'

/** A mock test definition (built from filters + count) */
export interface MockConfig {
  title: string
  kind: 'full' | 'subject' | 'topic' | 'pyq' | 'one-mark' | 'two-mark' | 'mixed' | 'custom'
  questionIds: string[]
  durationMin: number
}

export interface MockResponse {
  qid: string
  response?: number[] | string
  status: 'not-visited' | 'not-answered' | 'answered' | 'review' | 'answered-review'
  timeSec: number
}

export interface MockAttempt {
  id: string
  title: string
  kind: MockConfig['kind']
  startedAt: string
  submittedAt?: string
  durationMin: number
  responses: MockResponse[]
  /** Computed at submission */
  result?: MockResult
  /** Per-question confirmed mistake categories */
  mistakes?: Record<string, MistakeCategory>
}

export interface MockResult {
  totalMarks: number
  scored: number
  positive: number
  negative: number
  correct: number
  incorrect: number
  unattempted: number
  timeUsedSec: number
}

export interface Note {
  id: string
  kind: 'note' | 'formula' | 'definition' | 'shortcut' | 'algorithm'
  title: string
  body: string
  subjectId?: string
  topicId?: string
  bookmarked?: boolean
  createdAt: string
  updatedAt: string
}

export type SessionKind = 'concept' | 'pyq' | 'practice' | 'revision' | 'mock'

export interface StudySession {
  id: string
  date: string // YYYY-MM-DD
  start: string // ISO
  minutes: number
  kind: SessionKind
  subjectId?: string
  topicId?: string
  note?: string
}

export interface ActiveSession {
  kind: SessionKind
  subjectId?: string
  topicId?: string
  note?: string
  startedAt: string
  /** seconds banked before the current run */
  bankedSec: number
  /** ms timestamp while running; undefined while paused */
  runningSince?: number
}

export interface TimetableBlock { id: string; kind: SessionKind; label: string; minutes: number }

export interface HistoryEvent { at: string; type: string; text: string }

export type ThemePref = 'light' | 'dark' | 'system'

export interface Settings {
  theme: ThemePref
  examDate: string
  dailyGoalHours: number
  revisionIntervals: number[]
  name: string
  sidebarCollapsed: boolean
  backupReminderDays: number
}

export interface AppData {
  schemaVersion: number
  settings: Settings
  topicProgress: Record<string, TopicProgress>
  studyLog: Record<string, number> // YYYY-MM-DD -> minutes
  tasks: StudyTask[]
  /** Questions you imported (JSON/CSV). Built-in questions ship with the app. */
  customQuestions: Question[]
  questionStats: Record<string, QuestionStat>
  mocks: MockAttempt[]
  notes: Note[]
  sessions: StudySession[]
  timetable: TimetableBlock[]
  dayNotes: Record<string, string>
  history: HistoryEvent[]
  bookmarkedFormulas: string[]
  activeSession?: ActiveSession
  lastBackupAt?: string
  /** ms timestamp of the last save; used to pick the newest copy on load */
  updatedAt?: number
}
