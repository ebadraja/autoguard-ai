import { format } from 'date-fns'
import { memo, useMemo } from 'react'
import { CartesianGrid, Line, LineChart, ReferenceArea, ReferenceDot, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { formatRange, formatReading, toUnits, unitOf, type Units } from '../../core/format'
import { SENSORS } from '../../core/sensors'
import type { AnomalyEvent, Reading, SensorId, Severity } from '../../core/types'
import { Badge } from '../ui/Badge'
import { Card } from '../ui/Card'

const MAX_POINTS = 160
const AXIS_STYLE = { fontSize: 12, fontWeight: 500, fill: 'var(--color-text-faint)' }

interface SensorChartProps {
  sensor: SensorId
  history: Reading[]
  events: AnomalyEvent[]
  severity: Severity
  rangeMs: number
  units: Units
}

export const SensorChart = memo(function SensorChart({ sensor, history, events, severity, rangeMs, units }: SensorChartProps) {
  const spec = SENSORS[sensor]
  const end = history[history.length - 1]?.at ?? 0
  const start = end - rangeMs
  const convert = (v: number) => toUnits(sensor, v, units)

  const data = useMemo(() => {
    const visible = history.filter((r) => r.at >= start)
    const step = Math.ceil(visible.length / MAX_POINTS)
    return visible
      .filter((_, i) => (visible.length - 1 - i) % step === 0)
      .map((r) => ({ at: r.at, value: toUnits(sensor, r.values[sensor], units) }))
  }, [history, start, sensor, units])

  const [low, high] = [convert(spec.axis[0]), convert(spec.axis[1])]
  const marks = events.filter((e) => e.sensor === sensor && e.at >= start)

  return (
    <Card as="section" className="min-w-0" aria-label={`${spec.label} chart`}>
      <div className="mb-3 flex items-center justify-between gap-3">
        <h3 className="text-h3">{spec.label}</h3>
        <Badge severity={severity} />
      </div>
      <div className="h-[180px]">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 6, right: 8, bottom: 0, left: -12 }}>
            <CartesianGrid vertical={false} stroke="var(--color-border)" strokeDasharray="4 4" />
            <ReferenceArea y1={convert(spec.normal[0])} y2={convert(spec.normal[1])} fill="var(--color-good-fg)" fillOpacity={0.08} ifOverflow="hidden" />
            {spec.critHigh !== undefined && <ReferenceArea y1={convert(spec.critHigh)} y2={high} fill="var(--color-crit-fg)" fillOpacity={0.08} ifOverflow="hidden" />}
            {spec.critLow !== undefined && <ReferenceArea y1={low} y2={convert(spec.critLow)} fill="var(--color-crit-fg)" fillOpacity={0.08} ifOverflow="hidden" />}
            <XAxis
              dataKey="at"
              type="number"
              scale="time"
              domain={[start, end]}
              ticks={[0, 1, 2, 3].map((i) => start + ((i + 0.5) * rangeMs) / 4)}
              tickFormatter={(t: number) => format(t, 'h:mm:ss')}
              tick={AXIS_STYLE}
              axisLine={false}
              tickLine={false}
            />
            <YAxis domain={[low, high]} ticks={[0, 1, 2, 3, 4].map((i) => low + ((high - low) * i) / 4)} interval={0} tickFormatter={(v: number) => String(high - low < 20 ? Math.round(v * 10) / 10 : Math.round(v))} tick={AXIS_STYLE} axisLine={false} tickLine={false} width={52} />
            <Tooltip
              isAnimationActive={false}
              content={({ active, payload }) => {
                const point = payload?.[0]?.payload as { at: number; value: number } | undefined
                return active && point ? (
                  <div className="rounded-md border border-border bg-surface px-3 py-2 text-small shadow-md">
                    <p className="font-bold">
                      {point.value.toFixed(spec.decimals)} {unitOf(sensor, units)}
                    </p>
                    <p className="text-text-muted">{format(point.at, 'h:mm:ss a')}</p>
                  </div>
                ) : null
              }}
            />
            <Line dataKey="value" type="monotone" stroke="var(--color-accent-text)" strokeWidth={2} dot={false} activeDot={{ r: 4 }} isAnimationActive={false} />
            {marks.map((e) => (
              <ReferenceDot key={e.id} x={e.at} y={convert(e.value)} r={3} fill="var(--color-crit-fg)" stroke="none" ifOverflow="hidden" />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
      <p className="mt-2 text-small text-text-muted">
        Now {formatReading(sensor, history[history.length - 1]?.values[sensor] ?? 0, units)}. Safe range {formatRange(sensor, units)}.
      </p>
    </Card>
  )
})
