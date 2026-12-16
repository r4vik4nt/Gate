import {
  LayoutDashboard, BookOpenCheck, Archive, Timer, PencilRuler, CalendarCheck, RefreshCcw,
  Sigma, NotebookPen, BookOpen, Lightbulb, AlertTriangle, BarChart3, Settings, Telescope, UserRound, type LucideIcon,
} from 'lucide-react'

export interface NavItem {
  path: string
  label: string
  icon: LucideIcon
  /** Build stage that delivers the feature; 0 = available now (shows a 'soon' dot otherwise). */
  stage: number
  blurb: string
  /** Shown in the mobile bottom bar */
  mobile?: boolean
}

export interface NavGroup {
  label: string
  items: NavItem[]
}

// Paths are kept stable across redesigns so bookmarks keep working.
export const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Overview',
    items: [
      { path: '/', label: 'Home', icon: LayoutDashboard, stage: 0, blurb: 'Your daily command centre.', mobile: true },
      { path: '/profile', label: 'My Preparation Profile', icon: UserRound, stage: 0, blurb: 'Your preparation level, strengths, weaknesses and history, updated automatically from what you do here.' },
    ],
  },
  {
    label: 'Learn',
    items: [
      { path: '/syllabus', label: 'Syllabus', icon: BookOpenCheck, stage: 0, blurb: 'All subjects, topics and subtopics.', mobile: true },
      { path: '/study-notes', label: 'Study Notes', icon: BookOpen, stage: 0, blurb: 'Full topic notes with diagrams, worked examples and GATE traps.' },
      { path: '/formulas', label: 'Formula Book', icon: Sigma, stage: 0, blurb: 'Formulas, complexities, shortcuts and definitions by subject.' },
      { path: '/shortcuts', label: 'Shortcuts & Tricks', icon: Lightbulb, stage: 0, blurb: 'Fast methods for common GATE question patterns, with when to use each.' },
      { path: '/notes', label: 'My Notes', icon: NotebookPen, stage: 0, blurb: 'Subject and topic notes with search and bookmarks.' },
    ],
  },
  {
    label: 'Practice',
    items: [
      { path: '/pyq', label: 'PYQ Explorer', icon: Archive, stage: 0, blurb: 'Verified official PYQs by year, subject, topic, marks and type, with Learn / Practice / Exam / Revision / Challenge modes.' },
      { path: '/practice', label: 'Practice Arena', icon: PencilRuler, stage: 0, blurb: 'Original practice questions, always labelled separately from official PYQs.' },
      { path: '/mock-tests', label: 'Mock Tests', icon: Timer, stage: 0, blurb: 'GATE-style CBT: 180-minute timer, question palette, MCQ/MSQ/NAT, mark for review, detailed reports.', mobile: true },
      { path: '/mistakes', label: 'Mistake Notebook', icon: AlertTriangle, stage: 0, blurb: 'Every wrong answer with its mistake category (conceptual, calculation, misreading…) and a retry date.' },
    ],
  },
  {
    label: 'Plan',
    items: [
      { path: '/planner', label: 'Study Planner', icon: CalendarCheck, stage: 0, blurb: '8-hour timetable, study session timer, targets and end-of-day reports.', mobile: true },
      { path: '/revision', label: 'Smart Revision', icon: RefreshCcw, stage: 0, blurb: 'Adaptive spaced revision (1-3-7-15-30 days) with a daily “Revision due today” queue.' },
    ],
  },
  {
    label: 'Insights',
    items: [
      { path: '/analytics', label: 'Performance Analytics', icon: BarChart3, stage: 0, blurb: 'Daily, weekly and monthly reports, accuracy trends and actionable patterns.' },
      { path: '/predictions', label: 'GATE 2027 Predictions', icon: Telescope, stage: 0, blurb: 'Evidence-based topic priorities from verified PYQs. Estimates, never guarantees.' },
    ],
  },
  {
    label: 'System',
    items: [
      { path: '/settings', label: 'Settings', icon: Settings, stage: 0, blurb: 'Theme, exam date, goals, backup and reset.' },
    ],
  },
]

export const NAV: NavItem[] = NAV_GROUPS.flatMap((g) => g.items)
