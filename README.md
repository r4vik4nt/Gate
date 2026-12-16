# GATE CSE 2027 · Preparation & Mock Test Platform

A personal, offline-first preparation companion for GATE Computer Science (CSE) 2027.
React + Vite + TypeScript + Tailwind CSS + Recharts, hosted free on GitHub Pages.
No backend, no paid services, no accounts: your data stays in your browser.

> **Status:** Master Prompt 1 (phases 1–9) and Master Prompt 2 (stages 1–9) are implemented and tested
> against a production build. The content update adds a built-in bank of ~980 official PYQs, Study Notes,
> Shortcuts & Tricks, a cleaner Formula Book and ready-made tests.

---

## Features

| Section | What it does |
|---|---|
| **Dashboard** | Countdown, preparation level, streak, today's study ring + quick log, progress cards, "What should I study today?" with a WHY for every item, needs-attention list, important PYQ topics, today's targets, study-hours chart, recent mocks, 30-day preparation progress, subject progress |
| **Syllabus** | 12 subjects → 63 topics → subtopics. Per topic: status, weak flag, bookmark, concept checklist, PYQ / practice progress, difficulty, revision status, notes, links into practice |
| **PYQ Bank** | Browse imported official PYQs by subject, topic, subtopic, year, marks, type, difficulty, status, text |
| **Practice** | Question Explorer with filters and 5 modes: Learn (answer shown after each), Practice (check answer), Exam (timer, results at end), Revision (wrong / due-for-retry questions), Challenge (hard + 2-mark) |
| **Mock Tests** | Full-length GATE pattern (65 Q, 100 marks, 180 min, GA + CS), subject / topic / PYQ-only / 1-mark / 2-mark / mixed / custom tests. Full-screen CBT-style exam: palette with GATE status colours, save & next, mark for review, clear, section tabs, auto-submit at 0:00, resume after reload |
| **Mock Result** | Score with GATE negative marking, accuracy, time per question, subject / type / topic breakdown, mistake classification (suggested by the app, **you confirm or change it**), trend, full solutions |
| **Profile** | "My GATE Preparation Profile": strong / weak subjects and topics (needs ≥ 3 attempts), habits, history timeline |
| **Revision** | Spaced repetition 1-3-7-15-30 days, "Revision due today", Again / Hard / Good / Easy adjusts the next date; repeated "Again" flags the topic weak |
| **Mistakes** | Every wrong attempt with category, note and retry date; repeated-mistake patterns |
| **Study Notes** | Full topic notes with diagrams (`src/data/notes/*.md`, images in `public/notes/`). First note: Rk's *Memory management & virtual memory* |
| **Shortcuts & Tricks** | ~35 fast methods with "use when" conditions and worked examples (`src/data/shortcuts.ts`) |
| **Notes / Formulas** | Notes, formulas, definitions, shortcuts, algorithms (search, edit, tag by topic); ~33 built-in formulas, bookmarkable |
| **Planner** | Session timer (start / pause / complete, survives reload), editable daily timetable (default 8 h), day / week / month targets, missed tasks with "move to today", calendar heatmap, end-of-day report, daily notes |
| **Analytics** | Daily / weekly / monthly reports, patterns with actionable recommendations, accuracy by subject / type, **estimated score range** (from your last ≤ 5 mocks, needs ≥ 2, clearly labelled as an estimate, not a GATE score or rank), CSV export |
| **Predictions** | Topic priority (Very High / High / Medium / Low) with reasons, frequency, marks per year, trend and confidence, computed **only** from the PYQs you imported. A separate "GATE 2027 outlook" section is framed as an estimate, never a guarantee |
| **Settings** | Name, exam date, daily goal, theme, backup reminder interval, JSON backup / restore, CSV exports (study log, mocks, questions), reset with typed `RESET` |

Rules built into the app:

- Generated questions are labelled **Original practice** and can never appear as PYQs. Only imports with
  `source: "official-pyq"` and a `year` count as PYQs.
- Tasks are never ticked automatically, and a topic is never assumed complete unless you mark it.
- Predictions and score ranges are estimates from your data, never guarantees.

## Question bank

Built in:

- **~980 official GATE CS/IT PYQs** (`src/data/pyq/gfg-pyq.json`, loaded as a separate chunk). Question text and
  answer keys come from Rk's GfG topic-wise PYQ book. The book's own worked solutions are **not** copied (the repo is
  public). Years were checked against the official 2024–2026 papers (year, set and marks taken from the paper when
  matched) and against the GATE Wallah topic-wise PYQ book. Questions whose year could only be read from one source
  carry `yearVerified: false`, show a "year unverified" badge, and are left out of Predictions. Questions that need a
  figure, or whose maths did not survive text extraction (lost exponents, stacked fractions), were left out.
  The script that builds the file is kept outside the repo; rebuild it if you get a cleaner source.
- **72 original practice questions** (`source: original-practice`, two sets), used by the ready-made practice tests.
Add your own through **PYQ Bank → Import** (JSON or CSV). Templates: `samples/questions-template.json`,
`samples/questions-template.csv` (also downloadable inside the app).

| Field | Notes |
|---|---|
| `id` | Unique. Re-importing the same id replaces the question |
| `source` | `official-pyq` (needs `year`), `original-practice`, `mock`, `conceptual-example` |
| `year`, `paperSet` | e.g. `2024`, `Set 1` (official PYQs) |
| `subjectId`, `topicId`, `subtopicId` | Ids from `src/data/syllabus.ts`, e.g. `os`, `os.deadlock` |
| `type`, `marks`, `difficulty` | `MCQ` / `MSQ` / `NAT`, `1` / `2`, `easy` / `medium` / `hard` |
| `question`, `options` | Text; 4 options for MCQ / MSQ |
| `answer` | JSON: MCQ `[2]` (0-based), MSQ `[0,2]`, NAT `[min,max]`. CSV: `C`, `A\|C`, `45` or `0.30\|0.31` |
| `explanation`, `reference`, `tags` | Optional. CSV tags separated by `\|` |

Only import official questions you have copied from the official GATE papers (IISc / IIT GATE websites),
with the correct year and answer key. Invalid rows are rejected with a reason.

## Architecture

```
src/
  config/      exam.ts (GATE pattern & marking: edit here if the pattern changes), nav.ts
  data/        syllabus.ts (stable ids), formulas.ts, questions/original-practice.ts
  types/       the full data model (AppData)
  lib/         storage (IndexedDB + localStorage, migrate), actions, questions (filter/validate/import),
               mock (plan + scoring), pyqAnalysis, recommend, profile, analytics, stats, progress, report, date
  store/       AppStore.tsx: single context, debounced auto-save, flush on tab close, multi-tab sync
  components/  ui/, layout/ (sidebar, mobile nav, search, backup reminder), questions/, notes/,
               planner/, charts/, dashboard/
  pages/       one file per section, plus MockExam (full-screen) and MockResult
```

**Data model.** One `AppData` object (`src/types/index.ts`): settings, topicProgress, studyLog, tasks,
customQuestions, questionStats (attempts, mistakes, retry dates), mocks, notes, sessions, timetable,
dayNotes, history, activeSession, lastBackupAt. Schema version 2; `migrate()` upgrades older saves,
including Phase 1 data.

## Run locally

Requires Node.js 20+ (22 recommended).

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # type-check + production build into dist/
npm run preview    # serve the production build
```

## Deploy to GitHub Pages

The live site is built by `.github/workflows/deploy.yml` on every push to `main`.

1. Repo → **Settings → Pages → Source: GitHub Actions** (one-time).
2. Upload or push the project files (never `node_modules` or `dist`). Include the hidden `.github` folder.
   Web upload: **Add file → Upload files**, drag the files in, commit to `main`.
3. Repo → **Actions** → wait for the green tick on "Deploy to GitHub Pages" (1–2 min).
4. Open `https://<username>.github.io/<repo>/`.

**SHA-256 repositories:** if the repo was created with SHA-256 commit ids, `actions/checkout@v4` fails.
The workflow therefore uses `git clone --depth 1 https://github.com/${{ github.repository }} .` instead.
Keep that line when editing the workflow. (It assumes a public repository.)

`vite.config.ts` uses `base: './'`, which works for any repository name because routing is hash-based.

## Your data: storage and backups

- Saved in **IndexedDB**, mirrored to localStorage, in this browser on this device only. The app asks
  the browser for persistent storage, but clearing site data or using a private window still erases it.
- The newest of the two copies is loaded; pending changes are flushed when the tab is hidden or closed.
- **Back up weekly:** Settings → *Export JSON backup*. A banner reminds you after N days (configurable).
- Phone and laptop do not sync: export on one, import on the other.

## Optional AI assistant (not included)

The free GitHub Pages version has no AI features and contains no API keys. If you add one later:

- Put the key in a separate serverless function (e.g. Cloudflare Workers or Vercel) as a secret
  environment variable. **Never** put it in frontend code or commit it to GitHub.
- The browser calls your function; the function calls the model API and returns only the answer.
  Add rate limiting and restrict allowed origins to your Pages URL.
- Keep it optional: the app must keep working when the function is unreachable.

## Maintenance

- Exam pattern or marking change → `src/config/exam.ts` only.
- Syllabus change → `src/data/syllabus.ts`. **Never rename an existing `id`**: saved progress is keyed by it.
- New saved fields → add a default in `defaultData()` and keep `migrate()` tolerant; bump `SCHEMA_VERSION`.
- Before every push: `npm run build` must pass.

## Disclaimer

The exam date is a placeholder until the official GATE 2027 schedule is published (editable in Settings).
Priorities, predictions and the estimated score range are estimates from your own data and imported
historical questions. They are never a guaranteed score, rank, or question.
