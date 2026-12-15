import { lazy, Suspense, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Flame, Timer, CalendarDays, RefreshCcw, AlertTriangle, ChevronRight, Info, Sparkles, PlayCircle,
  BookOpen, Target, Archive,
} from 'lucide-react'
import { useStore } from '../store/AppStore'
import { SYLLABUS } from '../data/syllabus'
import { EXAM_PATTERN } from '../config/exam'
import { overallStats, subjectStats, revisionDue, studyStreak, pct } from '../lib/progress'
import { recommendToday, preparationLevel, type Recommendation } from '../lib/recommend'
import { analysePyqs, PRIORITY_TONE } from '../lib/pyqAnalysis'
import { computeProfile } from '../lib/profile'
import { ALL_TOPICS } from '../data/syllabus'
import { addDays } from '../lib/date'
import { daysBetween, formatHours, fromKey, toKey, prettyDate } from '../lib/date'
import { Card, ProgressBar, ProgressRing, EmptyState, Section, Stat, Badge, cx } from '../components/ui'
import { TodayTasks } from '../components/dashboard/TodayTasks'
import { QuickLog } from '../components/dashboard/QuickLog'

// Recharts is the heaviest dependency: load it after the first paint.
const StudyHoursChart = lazy(() => import('../components/dashboard/StudyHoursChart'))
const TrendLine = lazy(() => import('../components/charts/TrendLine'))

const REC_ICON: Record<Recommendation['kind'], typeof RefreshCcw> = {
  study: Sparkles, weak: AlertTriangle, pyq: Archive, revise: RefreshCcw, test: Timer, target: Target,
}

function greeting() {
  const h = new Date().getHours()
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'
}

export default function Dashboard() {
  const { data } = useStore()
  const [range, setRange] = useState<7 | 14>(7)
  const [allSubjects, setAllSubjects] = useState(false)
  const o = overallStats(data)
  const daysLeft = Math.max(daysBetween(new Date(), fromKey(data.settings.examDate)), 0)
  const today = data.studyLog[toKey()] ?? 0
  const goal = data.settings.dailyGoalHours * 60
  const totalMinutes = Object.values(data.studyLog).reduce((a, b) => a + b, 0)
  const streak = studyStreak(data.studyLog)
  const due = revisionDue(data)
  const profile = computeProfile(data)
  const weak = profile.weakTopics.map((x) => ({ s: SYLLABUS.find((s) => s.id === x.t.subjectId)!, t: x.t }))
  const pyq = analysePyqs(data)
  const importantPyqs = pyq.topics.filter((t) => t.count && (t.priority === 'Very High' || t.priority === 'High')).sort((a, b) => b.score - a.score).slice(0, 5)
  // Preparation progress: cumulative completed topics over the last 30 days (from completion dates)
  const progressSeries = Array.from({ length: 30 }, (_, i) => {
    const day = toKey(addDays(new Date(), i - 29))
    const n = ALL_TOPICS.filter((t) => { const p = data.topicProgress[t.id]; return p?.status === 'completed' && (p.completedAt ? p.completedAt.slice(0, 10) <= day : true) }).length
    return { label: prettyDate(day, { day: 'numeric', month: 'short' }), value: Math.round((n / ALL_TOPICS.length) * 1000) / 10, detail: `${n} topics completed` }
  })
  const mocks = data.mocks.filter((m) => m.result).map((m) => ({ id: m.id, title: m.title, date: m.submittedAt ?? m.startedAt, scored: m.result!.scored, totalMarks: m.result!.totalMarks }))
  const lastMock = mocks[mocks.length - 1]
  const level = preparationLevel(o.completion, mocks.length)
  const recs = recommendToday(data)

  const subjects = SYLLABUS.map((s) => ({ s, st: subjectStats(data, s) }))
  const shownSubjects = allSubjects ? subjects : [...subjects].sort((a, b) => b.st.completion - a.st.completion).slice(0, 6)

  return (
    <div className="space-y-8">
      {/* ── TOP ─────────────────────────────────────────── */}
      <section className="card overflow-hidden">
        <div className="grid gap-6 p-6 sm:p-7 lg:grid-cols-[1.4fr_1fr]">
          <div className="flex flex-col justify-between gap-5">
            <div>
              <p className="text-sm text-muted">{new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}</p>
              <h1 className="mt-1 text-2xl font-bold sm:text-3xl">{greeting()}{data.settings.name ? `, ${data.settings.name}` : ''}.</h1>
            </div>
            <div className="grid grid-cols-3 gap-4 sm:flex sm:flex-wrap sm:gap-x-8 sm:gap-y-4">
              <div>
                <div className="text-xs font-medium uppercase tracking-wide text-muted">Countdown</div>
                <div className="mt-1 flex items-baseline gap-1.5">
                  <span className="num font-display text-3xl font-bold text-brand-600 sm:text-4xl dark:text-brand-400">{daysLeft}</span>
                  <span className="text-sm text-muted">days</span>
                </div>
                <div className="text-[11px] text-faint">
                  {prettyDate(data.settings.examDate, { day: 'numeric', month: 'short', year: 'numeric' })} · <Link to="/settings" className="underline hover:text-ink">tentative</Link>
                </div>
              </div>
              <div>
                <div className="text-xs font-medium uppercase tracking-wide text-muted">Preparation level</div>
                <div className="mt-1 font-display text-base font-semibold sm:text-xl">{level.label}</div>
                <div className="mt-2 flex gap-1" aria-label={`Level ${level.step} of 5`}>
                  {[1, 2, 3, 4, 5].map((i) => <span key={i} className={cx('h-1.5 w-4 rounded-full sm:w-7', i <= level.step ? 'bg-brand-600' : 'bg-sunken')} />)}
                </div>
                <div className="mt-1 hidden text-[11px] text-faint sm:block">From your tracked syllabus and tests</div>
              </div>
              <div>
                <div className="text-xs font-medium uppercase tracking-wide text-muted">Streak</div>
                <div className="mt-1 flex items-center gap-1.5 font-display text-base font-semibold sm:text-xl"><Flame size={20} className="text-accent" />{streak} {streak === 1 ? 'day' : 'days'}</div>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-4 rounded-2xl bg-sunken p-4 sm:gap-5 sm:p-5">
            <ProgressRing value={today / goal} size={96} stroke={9}>
              <div>
                <div className="num text-lg font-semibold">{formatHours(today)}</div>
                <div className="text-[10px] uppercase tracking-wide text-muted">of {data.settings.dailyGoalHours}h</div>
              </div>
            </ProgressRing>
            <div className="min-w-0 flex-1 space-y-3">
              <div>
                <div className="font-semibold">Today's study</div>
                <div className="text-xs text-muted">{today >= goal ? 'Goal reached. Well done.' : `${formatHours(goal - today)} to go`}</div>
              </div>
              <QuickLog />
            </div>
          </div>
        </div>
        {/* Quick actions */}
        <div className="grid grid-cols-2 border-t border-line sm:grid-cols-4">
          {[
            { to: '/mock-tests', icon: PlayCircle, label: 'Start a mock test' },
            { to: '/revision', icon: RefreshCcw, label: `Revise (${due.length} due)` },
            { to: '/syllabus', icon: BookOpen, label: 'Open syllabus' },
            { to: '/pyq', icon: Archive, label: 'Solve PYQs' },
          ].map(({ to, icon: Icon, label }, i) => (
            <Link key={to} to={to} className={cx('flex items-center gap-2 px-5 py-3.5 text-sm font-medium text-muted transition hover:bg-sunken hover:text-ink',
              i % 2 === 1 && 'border-l border-line', i >= 2 && 'border-t border-line sm:border-t-0', i === 2 && 'sm:border-l')}>
              <Icon size={17} className="text-brand-600 dark:text-brand-400" />{label}
            </Link>
          ))}
        </div>
      </section>

      {/* ── PROGRESS ────────────────────────────────────── */}
      <Section id="progress" title="Progress">
        <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
          <Stat label="Syllabus" value={pct(o.completion)} progress={o.completion} sub={`${o.completed} of ${o.topics} topics completed`} />
          <Stat label="PYQ completion" value={pct(o.pyq)} progress={o.pyq} sub={`Practice questions ${pct(o.practice)}`} />
          <Stat label="Mock tests" value={lastMock ? `${lastMock.scored.toFixed(1)}` : '—'}
            sub={lastMock ? `Latest of ${mocks.length} · out of ${lastMock.totalMarks}` : 'No tests taken yet'} />
          <Stat label="Total study" value={formatHours(totalMinutes)} sub={`${Object.keys(data.studyLog).filter((k) => data.studyLog[k] > 0).length} days logged`} />
        </div>
      </Section>

      {/* ── INTELLIGENCE ────────────────────────────────── */}
      <Section id="today" title="Today's focus" subtitle="Built from your syllabus progress, accuracy, mistakes, revision schedule, loaded PYQs and tests. Each item says why.">
        <div className="grid gap-6 lg:grid-cols-5">
          <Card className="lg:col-span-3" title="What should I study today?">
            <ol className="space-y-2">
              {recs.map((r, i) => {
                const Icon = REC_ICON[r.kind]
                return (
                  <li key={i}>
                    <Link to={r.to} className="group flex gap-3 rounded-xl p-3 transition hover:bg-sunken">
                      <span className="num grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-brand-50 text-xs font-semibold text-brand-700 dark:bg-brand-500/15 dark:text-brand-400">{i + 1}</span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 text-sm font-medium"><Icon size={15} className="text-faint" />{r.title}</div>
                        <p className="mt-0.5 text-xs leading-relaxed text-muted">{r.why}</p>
                      </div>
                      <ChevronRight size={16} className="mt-1 text-faint opacity-0 transition group-hover:opacity-100" />
                    </Link>
                  </li>
                )
              })}
            </ol>
          </Card>
          <div className="space-y-6 lg:col-span-2">
            <Card title="Needs attention">
              <div className="space-y-2 text-sm">
                <Link to="/revision" className="flex items-center gap-3 rounded-xl bg-sunken px-3 py-2.5 hover:bg-line/60">
                  <RefreshCcw size={16} className="text-brand-600 dark:text-brand-400" />
                  <span className="flex-1">Revision due today</span>
                  <span className="num font-semibold">{due.length}</span>
                </Link>
                <Link to="/syllabus" className="flex items-center gap-3 rounded-xl bg-sunken px-3 py-2.5 hover:bg-line/60">
                  <AlertTriangle size={16} className="text-warn" />
                  <span className="flex-1">Weak topics</span>
                  <span className="num font-semibold">{weak.length}</span>
                </Link>
                {weak.slice(0, 4).map(({ s, t }) => (
                  <Link key={t.id} to={`/syllabus/${s.id}#${t.id}`} className="block truncate pl-3 text-xs text-muted hover:text-ink">• {s.short}: {t.name}</Link>
                ))}
              </div>
            </Card>
            <Card title="Important PYQ topics" action={<Link to="/predictions" className="text-xs text-muted hover:text-ink">Analysis →</Link>}>
              <div className="space-y-2 text-sm">
                {importantPyqs.length ? importantPyqs.map((t) => (
                  <Link key={t.topicId} to={`/pyq?topic=${t.topicId}`} className="flex items-center gap-2 hover:opacity-80">
                    <span className="flex-1 truncate">{t.name}</span><span className="num text-xs text-muted">{t.years.length}/{pyq.years.length} yrs</span><Badge tone={PRIORITY_TONE[t.priority]}>{t.priority}</Badge>
                  </Link>
                )) : (
                  <div className="flex items-center gap-3 rounded-xl border border-dashed border-line px-3 py-2.5 text-muted">
                    <Archive size={16} />
                    <span className="flex-1 text-xs">{pyq.totalQuestions ? 'Not enough PYQ data to rank topics yet.' : 'Import verified PYQs in PYQ Explorer to see which topics appear most.'}</span>
                  </div>
                )}
              </div>
            </Card>
          </div>
        </div>
        <div className="mt-6"><TodayTasks /></div>
      </Section>

      {/* ── PERFORMANCE ─────────────────────────────────── */}
      <Section id="performance" title="Performance">
        <div className="grid gap-6 lg:grid-cols-5">
          <Card className="lg:col-span-3" title="Study hours"
            action={
              <div className="flex rounded-lg bg-sunken p-0.5 text-xs">
                {([7, 14] as const).map((d) => (
                  <button key={d} onClick={() => setRange(d)} className={cx('rounded-md px-2.5 py-1', range === d ? 'bg-surface font-medium shadow-sm' : 'text-muted')}>{d} days</button>
                ))}
              </div>
            }>
            {totalMinutes === 0 ? (
              <EmptyState icon={<CalendarDays size={22} />} title="No study time logged yet">
                Log time with the buttons in “Today's study”. The chart fills in day by day.
              </EmptyState>
            ) : (
              <Suspense fallback={<div className="h-56 animate-pulse rounded-xl bg-sunken" />}>
                <StudyHoursChart log={data.studyLog} goalHours={data.settings.dailyGoalHours} days={range} />
              </Suspense>
            )}
          </Card>
          <Card className="lg:col-span-2" title="Recent mock tests" action={<Link to="/mock-tests" className="text-xs text-muted hover:text-ink">All tests →</Link>}>
            {lastMock ? (
              <ul className="divide-y divide-line text-sm">
                {mocks.slice(-4).reverse().map((m) => (
                  <li key={m.id} className="flex items-center justify-between py-2.5">
                    <div><div className="font-medium">{m.title}</div><div className="text-xs text-muted">{prettyDate(m.date.slice(0, 10))}</div></div>
                    <span className="num font-semibold">{m.scored.toFixed(1)}<span className="text-xs text-muted">/{m.totalMarks}</span></span>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState icon={<Timer size={22} />} title="No mock tests yet">
                Your scores and trend will appear here after your first test.
              </EmptyState>
            )}
          </Card>
        </div>

        <Card className="mt-6" title="Preparation progress (syllabus completed, last 30 days)">
          {o.completed === 0 ? <EmptyState icon={<BookOpen size={22} />} title="No completed topics yet">Mark topics Completed in the Syllabus; this chart tracks your progress day by day.</EmptyState> :
            <Suspense fallback={<div className="h-56 animate-pulse rounded-xl bg-sunken" />}><TrendLine data={progressSeries} domain={[0, 'auto']} /></Suspense>}
        </Card>

        <Card className="mt-6" title="Subject-wise progress"
          action={<button onClick={() => setAllSubjects(!allSubjects)} className="text-xs text-muted hover:text-ink">{allSubjects ? 'Show top 6' : `Show all ${SYLLABUS.length}`}</button>}>
          <div className="grid grid-cols-1 gap-x-8 gap-y-3 md:grid-cols-2">
            {shownSubjects.map(({ s, st }) => (
              <Link key={s.id} to={`/syllabus/${s.id}`} className="-mx-2 min-w-0 rounded-xl px-2 py-2 hover:bg-sunken">
                <div className="mb-1.5 flex items-center gap-2 text-sm">
                  <span className="flex-1 truncate font-medium">{s.name}</span>
                  {st.weak > 0 && <span className="text-[11px] text-warn">{st.weak} weak</span>}
                  <span className="num text-xs text-muted">{st.completed}/{st.total}</span>
                  <span className="num w-10 text-right text-xs font-semibold">{pct(st.completion)}</span>
                </div>
                <ProgressBar value={st.completion} size="sm" label={`${s.name} completion`} />
              </Link>
            ))}
          </div>
        </Card>
      </Section>

      <Section id="pattern" title="Exam pattern and marking" defaultOpen={false}>
        <Card>
          <div className="grid gap-4 text-sm sm:grid-cols-3">
            {EXAM_PATTERN.sections.map((s) => (
              <div key={s.id}>
                <div className="text-muted">{s.name}</div>
                <div className="num mt-1 font-semibold">{s.questions} questions · {s.marks} marks</div>
                <div className="text-xs text-muted">{s.oneMark} × 1-mark, {s.twoMark} × 2-mark</div>
              </div>
            ))}
            <div>
              <div className="text-muted">Duration</div>
              <div className="num mt-1 font-semibold">{EXAM_PATTERN.durationMinutes} minutes · {EXAM_PATTERN.totalMarks} marks</div>
            </div>
          </div>
          <div className="mt-4 flex gap-2 rounded-xl bg-sunken p-3 text-xs text-muted">
            <Info size={14} className="mt-0.5 shrink-0" />
            <span>MCQ wrong answer: −1/3 (1-mark), −2/3 (2-mark). MSQ and NAT: no negative marking, no partial credit. Rules live in <code>src/config/exam.ts</code>.</span>
          </div>
        </Card>
      </Section>
    </div>
  )
}
