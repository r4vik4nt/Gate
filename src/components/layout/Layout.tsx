import { useEffect, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { Moon, Sun, X, CloudCheck, CloudOff, HardDriveDownload } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Sidebar } from './Sidebar'
import { MobileNav } from './MobileNav'
import { Search } from './Search'
import { useStore } from '../../store/AppStore'
import { cx } from '../ui'

export function Layout() {
  const [drawer, setDrawer] = useState(false)
  const { data, update, setTheme, savedAt } = useStore()
  const loc = useLocation()
  const collapsed = data.settings.sidebarCollapsed
  const theme = data.settings.theme
  const isDark = theme === 'dark' || (theme === 'system' && matchMedia('(prefers-color-scheme: dark)').matches)

  useEffect(() => {
    window.scrollTo(0, 0)
    setDrawer(false)
  }, [loc.pathname])

  const toggleSidebar = () =>
    update((d) => ({ ...d, settings: { ...d.settings, sidebarCollapsed: !d.settings.sidebarCollapsed } }))

  return (
    <div className="flex min-h-full">
      {/* Desktop sidebar (collapsible) */}
      <aside className={cx('sticky top-0 hidden h-screen shrink-0 border-r border-line bg-surface transition-[width] duration-200 lg:block', collapsed ? 'w-[68px]' : 'w-[272px]')}>
        <Sidebar collapsed={collapsed} onToggle={toggleSidebar} />
      </aside>

      {/* Mobile full menu */}
      {drawer && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setDrawer(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 max-w-[85%] border-r border-line bg-surface shadow-xl">
            <button className="btn-ghost absolute right-2 top-4" onClick={() => setDrawer(false)} aria-label="Close menu">
              <X size={18} />
            </button>
            <Sidebar onNavigate={() => setDrawer(false)} />
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-line bg-canvas/85 px-4 py-3 backdrop-blur sm:px-6">
          <img src="./favicon.svg" alt="" className="h-8 w-8 lg:hidden" />
          <Search />
          <div className="ml-auto flex items-center gap-1">
            <span
              className="hidden items-center gap-1.5 text-xs text-muted sm:flex"
              title={savedAt ? `Saved in this browser at ${savedAt.toLocaleTimeString()}` : 'Could not save: browser storage is full or disabled'}
            >
              {savedAt ? <CloudCheck size={15} className="text-ok" /> : <CloudOff size={15} className="text-bad" />}
              {savedAt ? 'Saved' : 'Not saved'}
            </span>
            <button
              className="btn-ghost"
              onClick={() => setTheme(isDark ? 'light' : 'dark')}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {isDark ? <Sun size={18} /> : <Moon size={18} />}
            </button>
          </div>
        </header>
        <BackupReminder />
        <main key={loc.pathname} className="page-enter mx-auto w-full max-w-7xl flex-1 px-4 pb-24 pt-6 sm:px-6 lg:px-8 lg:pb-10">
          <Outlet />
        </main>
      </div>

      <MobileNav onMore={() => setDrawer(true)} />
    </div>
  )
}

/** Shows when the last backup is older than the reminder interval and there is data worth backing up. */
function BackupReminder() {
  const { data } = useStore()
  const [hidden, setHidden] = useState(() => sessionStorage.getItem('gate-cse-2027:backup-dismissed') === '1')
  const days = data.settings.backupReminderDays
  if (!days || hidden) return null
  const hasData = data.history.length > 5 || Object.keys(data.studyLog).length > 2
  const last = data.lastBackupAt ? new Date(data.lastBackupAt).getTime() : 0
  const age = (Date.now() - last) / 86_400_000
  if (!hasData || age < days) return null
  return (
    <div className="flex items-center gap-3 border-b border-amber-200 bg-amber-50 px-4 py-2 text-sm text-amber-900 sm:px-6 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-200">
      <HardDriveDownload size={16} className="shrink-0" />
      <span className="flex-1">{last ? `Last backup was ${Math.floor(age)} days ago.` : 'You have not backed up yet.'} Your data lives only in this browser.</span>
      <Link to="/settings" className="font-medium underline">Back up now</Link>
      <button aria-label="Dismiss for this session" onClick={() => { sessionStorage.setItem('gate-cse-2027:backup-dismissed', '1'); setHidden(true) }}><X size={15} /></button>
    </div>
  )
}
