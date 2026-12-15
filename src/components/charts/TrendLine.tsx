import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, ReferenceLine } from 'recharts'

export interface TrendPoint { label: string; value: number; detail?: string }

/** Single-series line chart (one hue, no legend) with hover tooltip. */
export default function TrendLine({ data, unit = '%', domain = [0, 100], height = 220, refY, refLabel }: {
  data: TrendPoint[]; unit?: string; domain?: [number, number | 'auto']; height?: number; refY?: number; refLabel?: string
}) {
  return (
    <div style={{ height }} className="w-full" role="img" aria-label={`Trend of ${data.length} points`}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 10, right: 12, left: -14, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="var(--c-line)" strokeDasharray="3 3" />
          <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: 'var(--c-faint)', fontSize: 11 }} minTickGap={12} />
          <YAxis tickLine={false} axisLine={false} tick={{ fill: 'var(--c-faint)', fontSize: 11 }} domain={domain} allowDecimals={false} />
          {refY !== undefined && <ReferenceLine y={refY} stroke="var(--color-accent)" strokeDasharray="4 4" label={{ value: refLabel, position: 'insideTopRight', fill: 'var(--c-muted)', fontSize: 11 }} />}
          <Tooltip cursor={{ stroke: 'var(--c-line)' }} content={({ active, payload }) => {
            if (!active || !payload?.length) return null
            const p = payload[0].payload as TrendPoint
            return <div className="card px-3 py-2 text-xs shadow-lg"><div className="font-medium">{p.label}</div><div className="num text-muted">{p.value}{unit}</div>{p.detail && <div className="text-muted">{p.detail}</div>}</div>
          }} />
          <Line type="monotone" dataKey="value" stroke="var(--color-brand-600)" strokeWidth={2} dot={{ r: 4, strokeWidth: 2, fill: 'var(--c-surface)' }} activeDot={{ r: 5 }} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
