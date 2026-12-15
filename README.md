# GATE CSE 2027 · Preparation & Mock Test Platform

A personal, offline-first preparation system for GATE Computer Science (CSE) 2027.
Built with React + Vite + TypeScript + Tailwind CSS + Recharts and hosted free on GitHub Pages.
No backend, no paid services, no accounts: your data stays in your browser.

> **Status:** Phase 1 complete, plus Stage 1 (UI/UX redesign) of the intelligent-companion roadmap.
> Sidebar items with a small grey dot are scheduled for later stages and show a clear "not implemented yet" page.

---


## Features in this version

| Area | What works now |
|---|---|
| Navigation | 14 sections in 6 groups (Overview, Learn, Practice, Plan, Insights, System); collapsible desktop sidebar (remembered); mobile bottom bar with Home / Syllabus / Mock Tests / Planner / More |
| Dashboard | Four sections: **Top** (welcome, countdown, preparation level, streak, today's study ring with quick logging, quick actions), **Progress** (syllabus, PYQ, mock, total hours), **Today's focus** ("What should I study today?" with a reason for every item, needs-attention, today's targets), **Performance** (7/14-day study chart, recent mocks, subject progress); sections expand/collapse and remember their state. Earlier Phase 1 cards: greeting, countdown to exam, strategy pipeline, syllabus ring, today's study vs 8h goal with quick logging, total hours and streak, PYQ completion, today's targets (add / tick / delete, missed-task count), 14-day study-hours chart, mock-test card, revision-due and weak-topic counters, exam pattern, subject-wise progress for all 12 subjects |
| Syllabus | Read-only browser of all 12 subjects → topics → subtopics (editing arrives in Phase 2) |
| Search | Global search over pages, subjects, topics and subtopics (press `/`) |
| Theme | Light / dark / system, no flash on load |
| Data | Auto-save to browser storage, JSON export/import, reset with typed confirmation, multi-tab sync |
| Routing | `HashRouter`, so refresh and deep links work on GitHub Pages |

## Roadmap (Master Prompt 2 stages)

1. ✅ UI/UX redesign
2. Persistent preparation memory (IndexedDB, history, backup reminders, My Preparation Profile)
3. PYQ analysis engine (verified PYQ import, topic priorities with reasons, GATE 2027 predictions as estimates)
4. Personalised study recommendations (extends `src/lib/recommend.ts`)
5. Mock test engine + advanced analytics (mistake classification)
6. Smart adaptive revision scheduler
7. Daily study assistant (timetable, session timer, end-of-day report)
8. Performance analytics
9. Final testing and GitHub Pages deployment

The current "What should I study today?" list uses only data you have tracked (revisions due, weak flags,
topics in progress, next unstarted topic, remaining daily hours). It never assumes a topic is done.

## Architecture

```
src/
  config/        exam.ts (GATE pattern & marking rules — edit if the pattern changes), nav.ts
  data/          syllabus.ts (subjects → topics → subtopics, stable ids)
  types/         shared domain types: progress, tasks, questions (with source labels), attempts
  lib/           storage (load/save/migrate), date helpers, progress/streak/revision calculations
  store/         AppStore.tsx — single React context, debounced auto-save, theme
  components/
    ui/          design-system primitives: Card, ProgressBar, ProgressRing, Badge, StatCard…
    layout/      Layout, Sidebar, Search
    dashboard/   TodayTasks, StudyLogger, StudyHoursChart (lazy-loaded Recharts)
  pages/         Dashboard, Syllabus, Settings, ComingSoon
.github/workflows/deploy.yml   build + deploy to GitHub Pages on every push to main
```

**Data model.** Everything is one versioned `AppData` object (`src/types/index.ts`) saved under the key
`gate-cse-2027:data`. `migrate()` fills any missing fields so old backups keep working after upgrades.

**Question content rules.** Every question carries a `source` field:
`official-pyq` | `original-practice` | `mock` | `conceptual-example`.
Official PYQs require `year` and should carry a `reference` (official paper/answer key).
Generated questions are never labelled as PYQs. The PYQ bank (Phase 3) will import questions from
JSON/CSV so new questions need no code changes.

**Planned modules.** Phase 2 syllabus tracker · Phase 3 PYQ bank & filters · Phase 4 CBT mock engine ·
Phase 5 results & analytics · Phase 6 revision, notes, formula book, mistake notebook ·
Phase 7 planner & session timer · Phase 8 backup/CSV & final testing · Phase 9 live deployment.
An optional AI assistant would run as a separate serverless proxy (API key kept server-side), never in this frontend.

## Run locally

Requires Node.js 20+ (22 recommended).

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # type-check + production build into dist/
npm run preview    # serve the production build
```

## Deploy to GitHub Pages (step by step)

1. **Create the repository.** On github.com → **New repository** → name it e.g. `gate-cse-2027` →
   Public (free Pages needs a public repo on a free plan) → *don't* add a README → **Create repository**.
2. **Push the project.** In this folder:
   ```bash
   git init
   git add .
   git commit -m "Phase 1: setup, design system, navigation, dashboard"
   git branch -M main
   git remote add origin https://github.com/<your-username>/gate-cse-2027.git
   git push -u origin main
   ```
   (No git? On the empty repo page click **uploading an existing file**, drag in everything
   *except* `node_modules` and `dist`, and commit. Make sure the hidden `.github` folder is included.)
3. **Turn on Pages with Actions.** Repo → **Settings → Pages → Build and deployment → Source: GitHub Actions**.
4. **Run the deployment.** Repo → **Actions** → "Deploy to GitHub Pages". It runs automatically on every push
   to `main` (or click **Run workflow**). Wait for the green tick (~1–2 min).
5. **Open the site.** `https://<your-username>.github.io/gate-cse-2027/` (the link is also shown on the
   Pages settings screen and in the workflow's *deploy* step).
6. **Update later.** Change code → `git add . && git commit -m "..." && git push`. The site redeploys automatically.

**Base path:** `vite.config.ts` uses `base: './'`, which works for any repository name because routing is
hash-based. To pin an absolute path set `BASE_PATH=/your-repo/` in the build step.

## Your data: storage limits and backups

- Data lives in **this browser on this device only** (localStorage). Nothing is uploaded.
- It is lost if you clear site data / browsing history, use a private window, or change browser/device.
- **Back up weekly:** Settings → *Export JSON backup*. Restore anywhere with *Import backup*.
- Phone and laptop do not sync automatically: export on one, import on the other.

## Maintenance

- Exam pattern or marking change → edit `src/config/exam.ts` only.
- Syllabus change → edit `src/data/syllabus.ts`. **Never rename an existing `id`**: saved progress is keyed by it.
- New fields in saved data → add a default in `defaultData()` and keep `migrate()` tolerant.
- Before every push: `npm run build` must pass.

## Disclaimer

Countdown date is tentative until the official GATE 2027 schedule is published (editable in Settings).
Any future "estimated score" or "trend" view is an estimate from your own data and historical patterns, never a
guaranteed score, rank or question prediction.
