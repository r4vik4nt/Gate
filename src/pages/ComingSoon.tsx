import { Construction } from 'lucide-react'
import { useLocation } from 'react-router-dom'
import { NAV } from '../config/nav'
import { PageHeader } from '../components/ui'

/** Placeholder for sections delivered in later build phases. */
export default function ComingSoon() {
  const { pathname } = useLocation()
  const item = NAV.find((n) => n.path === pathname)
  return (
    <>
      <PageHeader title={item?.label ?? 'Coming soon'} subtitle={item?.blurb} />
      <div className="card flex flex-col items-center gap-3 px-6 py-16 text-center">
        <Construction size={32} className="text-accent" />
        <h2 className="text-lg font-semibold">Coming in stage {item?.stage ?? '?'}</h2>
        <p className="max-w-md text-sm text-muted">
          This section is part of the build plan but not implemented yet. Nothing here is a placeholder pretending to work.
        </p>
      </div>
    </>
  )
}
