import { lazy, Suspense } from 'react'
import { HashRouter, Route, Routes } from 'react-router-dom'
import { AppStoreProvider } from './store/AppStore'
import { Layout } from './components/layout/Layout'
import Dashboard from './pages/Dashboard'

// Pages are code-split so the dashboard loads fast.
const Syllabus = lazy(() => import('./pages/Syllabus'))
const Settings = lazy(() => import('./pages/Settings'))
const Pyq = lazy(() => import('./pages/Pyq'))
const Practice = lazy(() => import('./pages/Practice'))
const MockTests = lazy(() => import('./pages/MockTests'))
const MockExam = lazy(() => import('./pages/MockExam'))
const MockResult = lazy(() => import('./pages/MockResult'))
const Profile = lazy(() => import('./pages/Profile'))
const Revision = lazy(() => import('./pages/Revision'))
const Mistakes = lazy(() => import('./pages/Mistakes'))
const Notes = lazy(() => import('./pages/Notes'))
const Formulas = lazy(() => import('./pages/Formulas'))
const Planner = lazy(() => import('./pages/Planner'))
const Analytics = lazy(() => import('./pages/Analytics'))
const Predictions = lazy(() => import('./pages/Predictions'))
const StudyNotes = lazy(() => import('./pages/StudyNotes'))
const Shortcuts = lazy(() => import('./pages/Shortcuts'))

// HashRouter: GitHub Pages serves only real files, so URLs like /#/syllabus
// avoid 404s on refresh and deep links without any server configuration.
export default function App() {
  return (
    <AppStoreProvider>
      <HashRouter>
        <Suspense fallback={<div className="p-8 text-sm text-muted">Loading…</div>}>
          <Routes>
            {/* Exam interface is full-screen, without the sidebar, to minimise distractions */}
            <Route path="mock-tests/:id" element={<MockExam />} />
            <Route element={<Layout />}>
              <Route index element={<Dashboard />} />
              <Route path="syllabus" element={<Syllabus />} />
              <Route path="syllabus/:subjectId" element={<Syllabus />} />
              <Route path="pyq" element={<Pyq />} />
              <Route path="practice" element={<Practice />} />
              <Route path="mock-tests" element={<MockTests />} />
              <Route path="mock-tests/:id/result" element={<MockResult />} />
              <Route path="settings" element={<Settings />} />
              <Route path="profile" element={<Profile />} />
              <Route path="revision" element={<Revision />} />
              <Route path="mistakes" element={<Mistakes />} />
              <Route path="notes" element={<Notes />} />
              <Route path="formulas" element={<Formulas />} />
              <Route path="study-notes" element={<StudyNotes />} />
              <Route path="shortcuts" element={<Shortcuts />} />
              <Route path="planner" element={<Planner />} />
              <Route path="analytics" element={<Analytics />} />
              <Route path="predictions" element={<Predictions />} />
              <Route path="*" element={<Dashboard />} />
            </Route>
          </Routes>
        </Suspense>
      </HashRouter>
    </AppStoreProvider>
  )
}
