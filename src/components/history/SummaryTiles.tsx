import { ListChecks } from 'lucide-react'
import { countBySeverity } from '../../core/reports'
import type { AnomalyEvent } from '../../core/types'
import { Card } from '../ui/Card'
import { SEVERITY_STYLE } from '../ui/severity'

export function SummaryTiles({ events }: { events: AnomalyEvent[] }) {
  const counts = countBySeverity(events)
  const tiles = [
    { label: 'Total', value: events.length, icon: ListChecks, color: 'text-teal' },
    { label: 'Stop Now', value: counts.crit, icon: SEVERITY_STYLE.crit.icon, color: SEVERITY_STYLE.crit.accent },
    { label: 'Watch Out', value: counts.warn, icon: SEVERITY_STYLE.warn.icon, color: SEVERITY_STYLE.warn.accent },
    { label: 'Minor', value: counts.minor, icon: SEVERITY_STYLE.minor.icon, color: SEVERITY_STYLE.minor.accent },
  ]
  return (
    <div className="grid grid-cols-4 gap-4 mobile:grid-cols-2 mobile:gap-3">
      {tiles.map(({ label, value, icon: Icon, color }) => (
        <Card key={label} className="flex items-center gap-4 lcd:!p-4">
          <Icon size={24} className={`shrink-0 ${color}`} aria-hidden="true" />
          <div>
            <p className="text-kpi tabular-nums">{value}</p>
            <p className="text-small text-text-muted">{label}</p>
          </div>
        </Card>
      ))}
    </div>
  )
}
