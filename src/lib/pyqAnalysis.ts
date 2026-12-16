import type { AppData, Question } from '../types'
import { ALL_TOPICS } from '../data/syllabus'
import { allQuestions } from './questions'

export type Priority = 'Very High' | 'High' | 'Medium' | 'Low'
export type Confidence = 'High' | 'Medium' | 'Low'

export interface TopicAnalysis {
  topicId: string
  subjectId: string
  name: string
  questions: Question[]
  count: number
  marks: number
  oneMark: number
  twoMark: number
  types: Record<string, number>
  years: number[] // years it appeared
  byYear: Record<number, { count: number; marks: number }>
  lastYear?: number
  frequency: number // share of loaded years it appeared in
  recentShare: number // share of the recent half of years it appeared in
  olderShare: number
  trend: 'rising' | 'steady' | 'falling' | 'n/a'
  calcIntensive: boolean
  concepts: { tag: string; years: number[]; count: number }[]
  difficulty: Record<string, number>
  score: number
  priority: Priority
  confidence: Confidence
  reason: string
  formats: string[]
}

/**
 * Historical PYQ analysis computed ONLY from official PYQs you have imported.
 * With no PYQs loaded it returns no topics, rather than inventing numbers.
 */
export function analysePyqs(d: AppData) {
  const pyqs = allQuestions(d).filter((q) => q.source === 'official-pyq' && q.year && q.yearVerified !== false)
  const years = [...new Set(pyqs.map((q) => q.year!))].sort((a, b) => a - b)
  const papers = new Set(pyqs.map((q) => `${q.year}-${q.paperSet ?? '1'}`)).size
  const mid = Math.floor(years.length / 2)
  const older = new Set(years.slice(0, mid)), recent = new Set(years.slice(mid))
  const datasetConfidence: Confidence = years.length >= 8 ? 'High' : years.length >= 4 ? 'Medium' : 'Low'

  const topics: TopicAnalysis[] = ALL_TOPICS.map((t) => {
    const qs = pyqs.filter((q) => q.topicId === t.id)
    const ys = [...new Set(qs.map((q) => q.year!))].sort((a, b) => a - b)
    const byYear: TopicAnalysis['byYear'] = {}
    const types: Record<string, number> = {}
    const difficulty: Record<string, number> = {}
    const tagYears = new Map<string, Set<number>>(), tagCount = new Map<string, number>()
    for (const q of qs) {
      const y = (byYear[q.year!] ??= { count: 0, marks: 0 }); y.count++; y.marks += q.marks
      types[q.type] = (types[q.type] ?? 0) + 1
      if (q.difficulty) difficulty[q.difficulty] = (difficulty[q.difficulty] ?? 0) + 1
      for (const tag of q.tags ?? []) {
        const k = tag.trim().toLowerCase(); if (!k) continue
        tagYears.set(k, (tagYears.get(k) ?? new Set()).add(q.year!)); tagCount.set(k, (tagCount.get(k) ?? 0) + 1)
      }
    }
    const marks = qs.reduce((a, q) => a + q.marks, 0)
    const frequency = years.length ? ys.length / years.length : 0
    const recentShare = recent.size ? ys.filter((y) => recent.has(y)).length / recent.size : 0
    const olderShare = older.size ? ys.filter((y) => older.has(y)).length / older.size : 0
    const trend: TopicAnalysis['trend'] = years.length < 4 || !qs.length ? 'n/a' : recentShare - olderShare > 0.25 ? 'rising' : olderShare - recentShare > 0.25 ? 'falling' : 'steady'
    const avgMarksPerYear = years.length ? marks / years.length : 0
    // Score: how often (50%), how many marks per paper (35%), how recent (15%)
    const score = qs.length ? 0.5 * frequency + 0.35 * Math.min(1, avgMarksPerYear / 4) + 0.15 * recentShare : 0
    const formats = Object.entries(qs.reduce((m, q) => { const k = `${q.marks}-mark ${q.type}`; m[k] = (m[k] ?? 0) + 1; return m }, {} as Record<string, number>))
      .sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} (${n})`)
    return {
      topicId: t.id, subjectId: t.subjectId, name: t.name, questions: qs, count: qs.length, marks,
      oneMark: qs.filter((q) => q.marks === 1).length, twoMark: qs.filter((q) => q.marks === 2).length,
      types, years: ys, byYear, lastYear: ys[ys.length - 1], frequency, recentShare, olderShare, trend,
      calcIntensive: qs.length > 0 && (types.NAT ?? 0) / qs.length >= 0.5,
      concepts: [...tagCount.entries()].map(([tag, count]) => ({ tag, count, years: [...tagYears.get(tag)!].sort() })).sort((a, b) => b.count - a.count),
      difficulty, score, priority: 'Low' as Priority, confidence: datasetConfidence, reason: '', formats,
    }
  })

  // Priority by rank among topics that appeared at all
  const seen = topics.filter((t) => t.count > 0).sort((a, b) => b.score - a.score)
  seen.forEach((t, i) => {
    const r = i / Math.max(1, seen.length)
    t.priority = r < 0.15 ? 'Very High' : r < 0.4 ? 'High' : r < 0.7 ? 'Medium' : 'Low'
    if (t.years.length <= 1 && t.confidence !== 'Low') t.confidence = 'Low'
    t.reason = `Appeared in ${t.years.length} of ${years.length} loaded year${years.length > 1 ? 's' : ''} (${t.count} question${t.count > 1 ? 's' : ''}, ${t.marks} marks; ${t.oneMark}×1-mark, ${t.twoMark}×2-mark)` +
      `${t.lastYear ? `, last in ${t.lastYear}` : ''}${t.trend === 'rising' ? ', more frequent in recent years' : t.trend === 'falling' ? ', less frequent in recent years' : ''}.`
  })
  for (const t of topics.filter((x) => !x.count)) {
    t.reason = years.length ? `Not found in the ${years.length} loaded year${years.length > 1 ? 's' : ''}. Still in the syllabus, so it can appear.` : 'No PYQs loaded yet.'
  }
  return { topics, years, papers, totalQuestions: pyqs.length, datasetConfidence }
}

export const PRIORITY_TONE: Record<Priority, 'bad' | 'warn' | 'brand' | 'neutral'> = { 'Very High': 'bad', High: 'warn', Medium: 'brand', Low: 'neutral' }
