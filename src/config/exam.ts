// GATE CSE examination pattern.
// Source: GATE CS pattern used in recent papers (65 questions / 100 marks / 180 min).
// If IISc/IIT announce a change for GATE 2027, edit THIS FILE ONLY;
// the mock test engine (Phase 4) reads every rule from here.

export const EXAM_PATTERN = {
  name: 'GATE CSE (CS)',
  durationMinutes: 180,
  totalQuestions: 65,
  totalMarks: 100,
  sections: [
    { id: 'GA', name: 'General Aptitude', questions: 10, marks: 15, oneMark: 5, twoMark: 5 },
    { id: 'CS', name: 'Engineering Mathematics + Core CS', questions: 55, marks: 85, oneMark: 25, twoMark: 30 },
  ],
  negativeMarking: {
    // MCQ: 1/3 of the question's marks deducted for a wrong answer
    MCQ: { 1: 1 / 3, 2: 2 / 3 },
    // MSQ and NAT: no negative marking, no partial credit
    MSQ: { 1: 0, 2: 0 },
    NAT: { 1: 0, 2: 0 },
  },
  msqPartialCredit: false,
} as const

export const STRATEGY_STEPS = [
  { id: 'concept', label: 'Concept', hint: 'Understand the theory' },
  { id: 'topic-qs', label: 'Topic questions', hint: 'Drill each topic' },
  { id: 'pyq', label: 'PYQs', hint: 'Official past papers' },
  { id: 'practice', label: 'Practice tests', hint: 'Timed sets' },
  { id: 'revision', label: 'Revision', hint: 'Spaced 1-3-7-15-30' },
  { id: 'mock', label: 'Full mocks', hint: '180 min, 100 marks' },
] as const

/** Placeholder until the official GATE 2027 schedule is published. Editable in Settings. */
export const DEFAULT_EXAM_DATE = '2027-02-06'
export const DEFAULT_REVISION_INTERVALS = [1, 3, 7, 15, 30]
