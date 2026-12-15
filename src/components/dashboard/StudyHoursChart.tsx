import { Bar, BarChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { lastNDays, prettyDate, formatHours } from '../../lib/date'

/** Hours studied per day for the last `days` days, with the daily goal as a reference line. */
export default function StudyHoursChart({ log, goalHours, days = 7 }: {
  log: Record<string, number>; goalHours: number; days?: number
}) {
  const rows = lastNDays(days).map((k) => ({
    key: k,
    label: days <= 7 ? prettyDate(k, { weekday: 'short' }) : prettyDate(k, { day: 'numeric' }),
    hours: +((log[k] ?? 0) / 60).toFixed(2),
  }))
  return (
    <div className="h-56 w-full" role="img" aria-label={`Study hours over the last ${days} days`}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={rows} margin={{ top: 8, right: 8, left: -18, bottom: 0 }} barCategoryGap="28%">
          <CartesianGrid vertical={false} stroke="var(--c-line)" strokeDasharray="3 3" />
          <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: 'var(--c-faint)', fontSize: 11 }} interval={0} />
          <YAxis tickLine={false} axisLine={false} tick={{ fill: 'var(--c-faint)', fontSize: 11 }}
            domain={[0, (max: number) => Math.max(goalHours, Math.ceil(max))]} allowDecimals={false} />
          <ReferenceLine y={goalHours} stroke="var(--color-accent)" strokeDasharray="4 4"
            label={{ value: `Goal ${goalHours}h`, position: 'insideTopRight', fill: 'var(--c-muted)', fontSize: 11 }} />
          <Tooltip cursor={{ fill: 'var(--c-sunken)' }} content={({ active, payload }) => {
            if (!active || !payload?.length) return null
            const r = payload[0].payload as (typeof rows)[number]
            return (
              <div className="card px-3 py-2 text-xs shadow-lg">
                <div className="font-medium">{prettyDate(r.key, { weekday: 'short', day: 'numeric', month: 'short' })}</div>
                <div className="num text-muted">{formatHours(r.hours * 60)} studied</div>
              </div>
            )
          }} />
          <Bar dataKey="hours" fill="var(--color-brand-600)" radius={[4, 4, 0, 0]} maxBarSize={36} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
