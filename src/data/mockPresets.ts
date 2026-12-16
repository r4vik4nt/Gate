import type { MockConfig, Question } from '../types'

// Ready-made tests: original-practice sets (never labelled as PYQs) and official-paper PYQ sets.
// Each preset picks questions by rule, so presets grow automatically when built-in sets grow.
export interface MockPreset {
  id: string
  title: string
  blurb: string
  kind: MockConfig['kind']
  pick: (pool: Question[]) => Question[]
}

const original = (pool: Question[]) => pool.filter((q) => q.source === 'original-practice')
const inSubjects = (ids: string[]) => (q: Question) => ids.includes(q.subjectId)

const paper = (year: number, set: number): MockPreset => ({
  id: `paper-${year}-${set}`, title: `GATE ${year} Set ${set} (PYQs)`, kind: 'pyq',
  blurb: `Questions from the official ${year} Set ${set} paper that are in your bank: GA first, then 1-mark, then 2-mark`,
  pick: (p) => p.filter((q) => q.source === 'official-pyq' && q.year === year && q.paperSet === `Set ${set}`)
    .sort((a, b) => (a.subjectId === 'ga' ? 0 : 1) - (b.subjectId === 'ga' ? 0 : 1) || a.marks - b.marks),
})

export const PAPER_PRESETS: MockPreset[] = [paper(2026, 1), paper(2026, 2), paper(2025, 1), paper(2025, 2), paper(2024, 1), paper(2024, 2)]

export const MOCK_PRESETS: MockPreset[] = [
  { id: 'mini-a', title: 'Mini Mock A', blurb: 'Set 1 · every subject, GATE marking', kind: 'mixed',
    pick: (p) => original(p).filter((q) => q.id.startsWith('op-')) },
  { id: 'mini-b', title: 'Mini Mock B', blurb: 'Set 2 · every subject, GATE marking', kind: 'mixed',
    pick: (p) => original(p).filter((q) => q.id.startsWith('op2-')) },
  { id: 'one-mark-sprint', title: '1-mark speed sprint', blurb: 'All 1-mark questions · build speed', kind: 'one-mark',
    pick: (p) => original(p).filter((q) => q.marks === 1) },
  { id: 'two-mark-challenge', title: '2-mark challenge', blurb: 'All 2-mark questions · deeper problems', kind: 'two-mark',
    pick: (p) => original(p).filter((q) => q.marks === 2) },
  { id: 'math-apti', title: 'Maths + Aptitude', blurb: 'Engineering Maths, Discrete Maths, General Aptitude', kind: 'custom',
    pick: (p) => original(p).filter(inSubjects(['em', 'dm', 'ga'])) },
  { id: 'systems', title: 'Systems core', blurb: 'OS, COA, Computer Networks, Databases', kind: 'custom',
    pick: (p) => original(p).filter(inSubjects(['os', 'coa', 'cn', 'dbms'])) },
  { id: 'theory', title: 'Theory core', blurb: 'Algorithms, P&DS, TOC, Compiler, Digital Logic', kind: 'custom',
    pick: (p) => original(p).filter(inSubjects(['algo', 'pds', 'toc', 'cd', 'dl'])) },
]
