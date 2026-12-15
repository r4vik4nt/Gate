import { NavLink } from 'react-router-dom'
import { PanelLeftClose, PanelLeftOpen } from 'lucide-react'
import { NAV_GROUPS } from '../../config/nav'
import { cx } from '../ui'
import { useStore } from '../../store/AppStore'
import { daysBetween, fromKey } from '../../lib/date'

/**
 * Sidebar. `collapsed` renders an icon-only rail (desktop). In the mobile drawer it is always expanded.
 */
export function Sidebar({ collapsed = false, onNavigate, onToggle }: {
  collapsed?: boolean; onNavigate?: () => void; onToggle?: () => void
}) {
  const { data } = useStore()
  const days = Math.max(daysBetween(new Date(), fromKey(data.settings.examDate)), 0)
  return (
    <nav className="flex h-full flex-col" aria-label="Main">
      <div className={cx('flex items-center gap-3 pb-4 pt-5', collapsed ? 'justify-center px-2' : 'px-5')}>
        <img src="./favicon.svg" alt="" className="h-9 w-9 shrink-0" />
        {!collapsed && (
          <div className="leading-tight">
            <div className="font-display text-[15px] font-bold">GATE CSE 2027</div>
            <div className="text-xs text-muted">Preparation companion</div>
          </div>
        )}
      </div>

      <div className={cx('flex-1 overflow-y-auto pb-2', collapsed ? 'px-2' : 'px-3')}>
        {NAV_GROUPS.map((g) => (
          <div key={g.label} className="mt-3 first:mt-0">
            {collapsed ? (
              <div className="mx-auto my-2 h-px w-6 bg-line first:hidden" />
            ) : (
              <div className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-faint">{g.label}</div>
            )}
            <ul className="space-y-0.5">
              {g.items.map(({ path, label, icon: Icon, stage }) => (
                <li key={path}>
                  <NavLink
                    to={path}
                    end={path === '/'}
                    onClick={onNavigate}
                    title={collapsed ? label : undefined}
                    className={({ isActive }) =>
                      cx(
                        'relative flex items-center gap-3 rounded-xl text-sm transition-colors',
                        collapsed ? 'h-10 justify-center' : 'px-3 py-2',
                        isActive
                          ? 'bg-brand-50 font-medium text-brand-700 dark:bg-brand-500/15 dark:text-brand-400'
                          : 'text-muted hover:bg-sunken hover:text-ink',
                      )
                    }
                  >
                    {({ isActive }) => (
                      <>
                        {isActive && !collapsed && <span className="absolute -left-3 top-1.5 bottom-1.5 w-1 rounded-r-full bg-brand-600" />}
                        <Icon size={18} strokeWidth={1.9} className="shrink-0" />
                        {!collapsed && <span className="flex-1 truncate">{label}</span>}
                        {!collapsed && stage > 0 && (
                          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-line" title={`Coming in stage ${stage}`} aria-label="Coming soon" />
                        )}
                      </>
                    )}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className={cx('border-t border-line', collapsed ? 'p-2' : 'p-3')}>
        {!collapsed && (
          <div className="mb-2 rounded-xl bg-sunken px-3 py-2.5 text-xs text-muted">
            <span className="num text-base font-semibold text-ink">{days}</span> days to exam
          </div>
        )}
        {onToggle && (
          <button onClick={onToggle} className={cx('btn-ghost w-full', collapsed ? 'px-0' : 'justify-start')}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}>
            {collapsed ? <PanelLeftOpen size={18} /> : <><PanelLeftClose size={18} />Collapse</>}
          </button>
        )}
      </div>
    </nav>
  )
}
