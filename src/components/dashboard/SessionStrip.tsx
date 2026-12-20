import { Activity, Timer } from 'lucide-react'
import { formatUptime } from '../../core/format'
import { DEMO_SCALE } from '../../core/sensors'
import { useNow } from '../../hooks/useNow'
import { useSimulation } from '../../store/useSimulation'
import { Card } from '../ui/Card'

/** Problems per hour of (scaled) driving. */
export function anomalyRate(count: number, uptimeMs: number): string {
  const drivingHours = (uptimeMs / 3_600_000) * DEMO_SCALE
  return count === 0 || drivingHours <= 0 ? '0' : (count / drivingHours).toFixed(1)
}

export function SessionStrip() {
  const now = useNow()
  const startedAt = useSimulation((s) => s.session.startedAt)
  const count = useSimulation((s) => s.events.length)
  const uptime = Math.max(0, now - startedAt)
  const items = [
    { icon: Activity, label: 'Anomaly rate', value: `${anomalyRate(count, uptime)} per driving hour` },
    { icon: Timer, label: 'Session uptime', value: formatUptime(uptime) },
  ]
  return (
    <Card className="flex items-center justify-between !py-3 mobile:flex-col mobile:items-start mobile:gap-2">
      {items.map(({ icon: Icon, label, value }) => (
        <p key={label} className="flex items-center gap-2 text-text-muted">
          <Icon size={16} strokeWidth={2.5} className="text-teal" aria-hidden="true" />
          {label}
          <span className="font-semibold tabular-nums text-text">{value}</span>
        </p>
      ))}
    </Card>
  )
}
