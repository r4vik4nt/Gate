import { useState, type ReactNode } from 'react'
import { ChevronDown } from 'lucide-react'

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(' ')
}

export function Card({ title, action, children, className }: {
  title?: ReactNode; action?: ReactNode; children: ReactNode; className?: string
}) {
  return (
    <section className={cx('card card-pad', className)}>
      {(title || action) && (
        <header className="mb-4 flex items-center justify-between gap-3">
          {title && <h2 className="text-[15px] font-semibold">{title}</h2>}
          {action}
        </header>
      )}
      {children}
    </section>
  )
}

export function ProgressBar({ value, color, size = 'md', label }: {
  value: number; color?: string; size?: 'sm' | 'md'; label?: string
}) {
  const v = Math.max(0, Math.min(1, value))
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(v * 100)}
      className={cx('w-full overflow-hidden rounded-full bg-sunken', size === 'sm' ? 'h-1.5' : 'h-2.5')}
    >
      <div
        className="h-full rounded-full bg-brand-600 transition-[width] duration-500"
        style={{ width: `${v * 100}%`, background: color }}
      />
    </div>
  )
}

export function ProgressRing({ value, size = 120, stroke = 10, children }: {
  value: number; size?: number; stroke?: number; children?: ReactNode
}) {
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const v = Math.max(0, Math.min(1, value))
  return (
    <div className="relative inline-grid place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} className="stroke-sunken" />
        <circle
          cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} strokeLinecap="round"
          className="stroke-brand-600 transition-[stroke-dashoffset] duration-700"
          strokeDasharray={c} strokeDashoffset={c * (1 - v)}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">{children}</div>
    </div>
  )
}

export function Badge({ children, tone = 'neutral' }: {
  children: ReactNode; tone?: 'neutral' | 'brand' | 'ok' | 'warn' | 'bad'
}) {
  const tones = {
    neutral: 'bg-sunken text-muted',
    brand: 'bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-400',
    ok: 'bg-green-50 text-green-700 dark:bg-green-500/15 dark:text-green-400',
    warn: 'bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400',
    bad: 'bg-red-50 text-red-700 dark:bg-red-500/15 dark:text-red-400',
  }
  return <span className={cx('inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium', tones[tone])}>{children}</span>
}

export function StatCard({ icon, label, value, sub, children }: {
  icon: ReactNode; label: string; value: ReactNode; sub?: ReactNode; children?: ReactNode
}) {
  return (
    <div className="card card-pad flex flex-col gap-3">
      <div className="flex items-center gap-2 text-sm text-muted">
        <span className="grid h-8 w-8 place-items-center rounded-lg bg-sunken text-brand-600 dark:text-brand-400">{icon}</span>
        {label}
      </div>
      <div className="num text-2xl font-semibold">{value}</div>
      {sub && <div className="text-xs text-muted">{sub}</div>}
      {children}
    </div>
  )
}

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-bold sm:text-[28px]">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  )
}

export function EmptyState({ icon, title, children }: { icon: ReactNode; title: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-line px-4 py-8 text-center">
      <div className="text-faint">{icon}</div>
      <div className="text-sm font-medium">{title}</div>
      {children && <div className="max-w-sm text-xs text-muted">{children}</div>}
    </div>
  )
}


/** Expandable section. Open/closed state is remembered per `id` on this device. */
export function Section({ id, title, subtitle, defaultOpen = true, action, children }: {
  id: string; title: string; subtitle?: ReactNode; defaultOpen?: boolean; action?: ReactNode; children: ReactNode
}) {
  const key = `gate-cse-2027:section:${id}`
  const [open, setOpen] = useState(() => {
    const v = localStorage.getItem(key)
    return v === null ? defaultOpen : v === '1'
  })
  const toggle = () => { setOpen(!open); localStorage.setItem(key, open ? '0' : '1') }
  return (
    <section>
      <div className="mb-3 flex items-center gap-3">
        <button onClick={toggle} className="group flex flex-1 items-center gap-2 text-left" aria-expanded={open}>
          <ChevronDown size={18} className={cx('text-faint transition-transform', !open && '-rotate-90')} />
          <div>
            <h2 className="text-lg font-semibold">{title}</h2>
            {subtitle && <p className="text-xs text-muted">{subtitle}</p>}
          </div>
        </button>
        {action}
      </div>
      {open && children}
    </section>
  )
}

export function Stat({ label, value, sub, progress }: { label: string; value: ReactNode; sub?: ReactNode; progress?: number }) {
  return (
    <div className="card card-pad">
      <div className="text-xs font-medium uppercase tracking-wide text-muted">{label}</div>
      <div className="num mt-2 text-[28px] font-semibold leading-none">{value}</div>
      {progress !== undefined && <div className="mt-3"><ProgressBar value={progress} size="sm" label={label} /></div>}
      {sub && <div className="mt-2 text-xs text-muted">{sub}</div>}
    </div>
  )
}
