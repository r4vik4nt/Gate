import { lazy, Suspense } from 'react'
import { HashRouter, Route, Routes } from 'react-router-dom'
import { AppStoreProvider } from './store/AppStore'
import { Layout } from './components/layout/Layout'
import Dashboard from './pages/Dashboard'

// Secondary pages are code-split so the dashboard loads fast.
const Syllabus = lazy(() => import('./pages/Syllabus'))
const Settings = lazy(() => import('./pages/Settings'))
const ComingSoon = lazy(() => import('./pages/ComingSoon'))

const PLANNED = ['/profile', '/predictions', '/pyq', '/mock-tests', '/practice', '/planner', '/revision', '/formulas', '/notes', '/mistakes', '/analytics']

// HashRouter: GitHub Pages serves only real files, so URLs like /#/syllabus
// avoid 404s on refresh and deep links without any server configuration.
export default function App() {
  return (
    <AppStoreProvider>
      <HashRouter>
        <Suspense fallback={<div className="p-8 text-sm text-muted">Loading…</div>}>
          <Routes>
            <Route element={<Layout />}>
              <Route index element={<Dashboard />} />
              <Route path="syllabus" element={<Syllabus />} />
              <Route path="syllabus/:subjectId" element={<Syllabus />} />
              <Route path="settings" element={<Settings />} />
              {PLANNED.map((p) => <Route key={p} path={p.slice(1)} element={<ComingSoon />} />)}
              <Route path="*" element={<Dashboard />} />
            </Route>
          </Routes>
        </Suspense>
      </HashRouter>
    </AppStoreProvider>
  )
}
