import { NavLink } from 'react-router-dom'
import { MoreHorizontal } from 'lucide-react'
import { NAV } from '../../config/nav'
import { cx } from '../ui'

/** Bottom tab bar for phones: 4 primary destinations + "More" (opens the full menu). */
export function MobileNav({ onMore }: { onMore: () => void }) {
  const items = NAV.filter((n) => n.mobile)
  const cls = 'flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px]'
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 flex border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden" aria-label="Quick">
      {items.map(({ path, label, icon: Icon }) => (
        <NavLink key={path} to={path} end={path === '/'}
          className={({ isActive }) => cx(cls, isActive ? 'text-brand-600 dark:text-brand-400' : 'text-muted')}>
          <Icon size={20} strokeWidth={1.9} />
          {label.replace('Study ', '')}
        </NavLink>
      ))}
      <button onClick={onMore} className={cx(cls, 'text-muted')}>
        <MoreHorizontal size={20} />More
      </button>
    </nav>
  )
}
