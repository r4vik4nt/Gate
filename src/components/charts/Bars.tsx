import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, ReferenceLine } from 'recharts'

export interface BarPoint { label: string; value: number; detail?: string }

/** Single-series bar chart (one hue, no legend) with hover tooltip. */
export default function Bars({ data, unit = '', height = 220, refY, refLabel }: { data: BarPoint[]; unit?: string; height?: number; refY?: number; refLabel?: string }) {
  return (
    <div style={{ height }} className="w-full" role="img" aria-label={`Bar chart of ${data.length} values`}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 8, left: -16, bottom: 0 }} barCategoryGap="28%">
          <CartesianGrid vertical={false} stroke="var(--c-line)" strokeDasharray="3 3" />
          <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: 'var(--c-faint)', fontSize: 11 }} minTickGap={6} />
          <YAxis tickLine={false} axisLine={false} tick={{ fill: 'var(--c-faint)', fontSize: 11 }} allowDecimals={false} />
          {refY !== undefined && <ReferenceLine y={refY} stroke="var(--color-accent)" strokeDasharray="4 4" label={{ value: refLabel, position: 'insideTopRight', fill: 'var(--c-muted)', fontSize: 11 }} />}
          <Tooltip cursor={{ fill: 'var(--c-sunken)' }} content={({ active, payload }) => {
            if (!active || !payload?.length) return null
            const p = payload[0].payload as BarPoint
            return <div className="card px-3 py-2 text-xs shadow-lg"><div className="font-medium">{p.label}</div><div className="num text-muted">{p.value}{unit}</div>{p.detail && <div className="text-muted">{p.detail}</div>}</div>
          }} />
          <Bar dataKey="value" fill="var(--color-brand-600)" radius={[4, 4, 0, 0]} maxBarSize={36} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
