import type { AppData, Question, QuestionStat, QuestionType, QuestionSource, Difficulty } from '../types'
import { ORIGINAL_PRACTICE } from '../data/questions/original-practice'
import { ORIGINAL_PRACTICE_2 } from '../data/questions/original-practice-2'

export const BUILT_IN_QUESTIONS = [...ORIGINAL_PRACTICE, ...ORIGINAL_PRACTICE_2]

/** Built-in official PYQ bank (loaded once at startup from src/data/pyq). */
let PYQ_BANK: Question[] = []
export const setBuiltInPyqs = (qs: Question[]) => { PYQ_BANK = qs }
export const builtInPyqCount = () => PYQ_BANK.length
export async function loadBuiltInPyqs() {
  const m = await import('../data/pyq/gfg-pyq.json')
  setBuiltInPyqs(m.default as unknown as Question[])
}
import { SUBJECT_BY_ID, ALL_TOPICS } from '../data/syllabus'
import { EXAM_PATTERN } from '../config/exam'

export const SOURCE_LABEL: Record<QuestionSource, string> = {
  'official-pyq': 'Official PYQ',
  'original-practice': 'Original practice',
  mock: 'Mock question',
  'conceptual-example': 'Conceptual example',
}

export function allQuestions(d: AppData): Question[] {
  const custom = new Map(d.customQuestions.map((q) => [q.id, q]))
  return [...[...BUILT_IN_QUESTIONS, ...PYQ_BANK].filter((q) => !custom.has(q.id)), ...d.customQuestions]
}

export type Response = number[] | string | undefined

export function isAnswered(q: Question, r: Response): boolean {
  if (r === undefined) return false
  if (q.type === 'NAT') return typeof r === 'string' && r.trim() !== '' && Number.isFinite(Number(r))
  return Array.isArray(r) && r.length > 0
}

/** Exact GATE grading: MCQ single correct option, MSQ all-and-only correct options, NAT within range. */
export function isCorrect(q: Question, r: Response): boolean {
  if (!isAnswered(q, r)) return false
  if (q.type === 'NAT') {
    const v = Number(r)
    const [lo, hi] = [q.answer[0], q.answer[1] ?? q.answer[0]]
    return v >= Math.min(lo, hi) - 1e-9 && v <= Math.max(lo, hi) + 1e-9
  }
  const a = [...(r as number[])].sort()
  const b = [...q.answer].sort()
  return a.length === b.length && a.every((x, i) => x === b[i])
}

/** Marks for one response under the GATE pattern in config/exam.ts */
export function marksFor(q: Question, r: Response): number {
  if (!isAnswered(q, r)) return 0
  if (isCorrect(q, r)) return q.marks
  return -(EXAM_PATTERN.negativeMarking[q.type][q.marks] ?? 0)
}

export function answerText(q: Question): string {
  if (q.type === 'NAT') return q.answer[0] === q.answer[1] || q.answer[1] === undefined ? `${q.answer[0]}` : `${q.answer[0]} to ${q.answer[1]}`
  return q.answer.map((i) => String.fromCharCode(65 + i)).join(', ')
}

// ── Per-question status helpers
export function lastAttempt(s?: QuestionStat) { return s?.attempts[s.attempts.length - 1] }
export function statusOf(s?: QuestionStat): 'unsolved' | 'correct' | 'incorrect' | 'skipped' {
  const a = lastAttempt(s)
  if (!a) return 'unsolved'
  return a.skipped ? 'skipped' : a.correct ? 'correct' : 'incorrect'
}

export interface QuestionFilter {
  subjectId?: string; topicId?: string; subtopicId?: string
  year?: number; marks?: 1 | 2; type?: QuestionType; difficulty?: Difficulty
  status?: 'unsolved' | 'correct' | 'incorrect' | 'bookmarked'
  source?: QuestionSource | 'any-practice'
  search?: string
}

export function filterQuestions(qs: Question[], d: AppData, f: QuestionFilter): Question[] {
  const term = f.search?.trim().toLowerCase()
  return qs.filter((q) => {
    if (f.source === 'any-practice' ? q.source === 'official-pyq' : f.source && q.source !== f.source) return false
    if (f.subjectId && q.subjectId !== f.subjectId) return false
    if (f.topicId && q.topicId !== f.topicId) return false
    if (f.subtopicId && q.subtopicId !== f.subtopicId) return false
    if (f.year && q.year !== f.year) return false
    if (f.marks && q.marks !== f.marks) return false
    if (f.type && q.type !== f.type) return false
    if (f.difficulty && q.difficulty !== f.difficulty) return false
    const s = d.questionStats[q.id]
    if (f.status === 'bookmarked' && !s?.bookmarked) return false
    if (f.status && f.status !== 'bookmarked' && statusOf(s) !== f.status) return false
    if (term && !(`${q.question} ${q.tags?.join(' ') ?? ''}`.toLowerCase().includes(term))) return false
    return true
  })
}

// ── Import (JSON / CSV) with validation
export interface ImportResult { ok: Question[]; errors: string[] }

const TOPIC_IDS = new Set(ALL_TOPICS.map((t) => t.id))

export function validateQuestion(raw: Record<string, unknown>, row: string): { q?: Question; error?: string } {
  const err = (m: string) => ({ error: `${row}: ${m}` })
  const id = String(raw.id ?? '').trim()
  if (!id) return err('missing id')
  const source = String(raw.source ?? '') as QuestionSource
  if (!['official-pyq', 'original-practice', 'mock', 'conceptual-example'].includes(source)) return err(`invalid source "${source}"`)
  const subjectId = String(raw.subjectId ?? '')
  if (!SUBJECT_BY_ID[subjectId]) return err(`unknown subjectId "${subjectId}"`)
  const topicId = raw.topicId ? String(raw.topicId) : undefined
  if (topicId && !TOPIC_IDS.has(topicId)) return err(`unknown topicId "${topicId}"`)
  const type = String(raw.type ?? '').toUpperCase() as QuestionType
  if (!['MCQ', 'MSQ', 'NAT'].includes(type)) return err('type must be MCQ, MSQ or NAT')
  const marks = Number(raw.marks)
  if (marks !== 1 && marks !== 2) return err('marks must be 1 or 2')
  const question = String(raw.question ?? '').trim()
  if (!question) return err('missing question text')
  const year = raw.year !== undefined && raw.year !== '' ? Number(raw.year) : undefined
  if (source === 'official-pyq' && !(year && year >= 1990 && year <= 2100)) return err('official-pyq needs a valid year')
  const options = Array.isArray(raw.options) ? raw.options.map(String) : undefined
  const answer = (Array.isArray(raw.answer) ? raw.answer : [raw.answer]).map(Number)
  if (answer.some((n) => !Number.isFinite(n)) || !answer.length) return err('answer must be numbers')
  if (type !== 'NAT') {
    if (!options || options.length < 2) return err(`${type} needs at least 2 options`)
    if (answer.some((i) => i < 0 || i >= options.length || !Number.isInteger(i))) return err('answer index out of range (0-based)')
    if (type === 'MCQ' && answer.length !== 1) return err('MCQ needs exactly one answer index')
  } else if (answer.length === 1) answer.push(answer[0])
  const difficulty = ['easy', 'medium', 'hard'].includes(String(raw.difficulty)) ? (raw.difficulty as Difficulty) : undefined
  return {
    q: {
      id, source, subjectId, topicId, type, marks: marks as 1 | 2, question, options, answer, year, difficulty,
      subtopicId: raw.subtopicId ? String(raw.subtopicId) : undefined,
      paperSet: raw.paperSet ? String(raw.paperSet) : undefined,
      explanation: raw.explanation ? String(raw.explanation) : undefined,
      reference: raw.reference ? String(raw.reference) : undefined,
      tags: Array.isArray(raw.tags) ? raw.tags.map(String) : typeof raw.tags === 'string' && raw.tags ? raw.tags.split('|') : undefined,
    },
  }
}

export function parseJsonQuestions(text: string): ImportResult {
  const parsed = JSON.parse(text)
  const list: unknown[] = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.questions) ? parsed.questions : []
  return collect(list.map((r, i) => validateQuestion(r as Record<string, unknown>, `Item ${i + 1}`)))
}

/** Minimal RFC-4180 CSV parser (quoted fields, commas and newlines inside quotes). */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = [], cell = '', q = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (q) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++ }
      else if (c === '"') q = false
      else cell += c
    } else if (c === '"') q = true
    else if (c === ',') { row.push(cell); cell = '' }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++
      row.push(cell); rows.push(row); row = []; cell = ''
    } else cell += c
  }
  if (cell || row.length) { row.push(cell); rows.push(row) }
  return rows.filter((r) => r.some((c) => c.trim() !== ''))
}

/**
 * CSV columns: id,source,year,paperSet,subjectId,topicId,subtopicId,type,marks,difficulty,question,
 * optionA,optionB,optionC,optionD,answer,explanation,reference,tags
 * answer: MCQ "B"; MSQ "A|C"; NAT "12" or "0.30|0.31" (range). tags separated by |
 */
export function parseCsvQuestions(text: string): ImportResult {
  const [head, ...rows] = parseCsv(text)
  if (!head) return { ok: [], errors: ['Empty file'] }
  const h = head.map((x) => x.trim())
  return collect(rows.map((r, i) => {
    const o: Record<string, unknown> = {}
    h.forEach((k, j) => { o[k] = r[j]?.trim() ?? '' })
    const options = ['optionA', 'optionB', 'optionC', 'optionD'].map((k) => o[k] as string).filter(Boolean)
    const type = String(o.type).toUpperCase()
    const ans = String(o.answer ?? '').split('|').map((x) => x.trim()).filter(Boolean)
    o.options = options.length ? options : undefined
    o.answer = type === 'NAT' ? ans.map(Number) : ans.map((x) => x.toUpperCase().charCodeAt(0) - 65)
    return validateQuestion(o, `Row ${i + 2}`)
  }))
}

function collect(results: { q?: Question; error?: string }[]): ImportResult {
  const ok: Question[] = [], errors: string[] = []
  const seen = new Set<string>()
  for (const r of results) {
    if (r.error) errors.push(r.error)
    else if (r.q) {
      if (seen.has(r.q.id)) errors.push(`Duplicate id "${r.q.id}" in file (kept first)`)
      else { seen.add(r.q.id); ok.push(r.q) }
    }
  }
  return { ok, errors }
}

export const CSV_TEMPLATE =
  'id,source,year,paperSet,subjectId,topicId,subtopicId,type,marks,difficulty,question,optionA,optionB,optionC,optionD,answer,explanation,reference,tags\n' +
  'my-001,original-practice,,,os,os.deadlock,,MCQ,1,easy,"Which is NOT a necessary condition for deadlock?",Mutual exclusion,Hold and wait,Preemption,Circular wait,C,"No preemption is the condition; preemption breaks deadlock.",,deadlock\n'
