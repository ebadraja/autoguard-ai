import { Search, X } from 'lucide-react'
import { describeEvent } from '../../core/session'
import { SENSORS } from '../../core/sensors'
import { SENSOR_IDS, type AnomalyEvent, type SensorId } from '../../core/types'
import { Button } from '../ui/Button'

export interface Filters {
  sensor: SensorId | 'all'
  severity: AnomalyEvent['severity'] | 'all'
  /** Minutes back from now; 0 means the whole session. */
  minutes: number
  text: string
}

export const NO_FILTERS: Filters = { sensor: 'all', severity: 'all', minutes: 0, text: '' }

export function applyFilters(events: AnomalyEvent[], f: Filters): AnomalyEvent[] {
  const since = f.minutes > 0 ? Date.now() - f.minutes * 60_000 : 0
  const text = f.text.trim().toLowerCase()
  return events.filter(
    (e) =>
      (f.sensor === 'all' || e.sensor === f.sensor) &&
      (f.severity === 'all' || e.severity === f.severity) &&
      e.at >= since &&
      (!text || [describeEvent(e), SENSORS[e.sensor].label, SENSORS[e.sensor].part, e.dtc ?? ''].join(' ').toLowerCase().includes(text)),
  )
}

const FIELD = 'h-10 rounded-md border border-border-strong bg-surface px-3 text-text lcd:h-12 mobile:h-11 mobile:w-full'

interface FilterBarProps {
  filters: Filters
  onChange: (filters: Filters) => void
}

export function FilterBar({ filters, onChange }: FilterBarProps) {
  const set = (change: Partial<Filters>) => onChange({ ...filters, ...change })
  const filtered = JSON.stringify(filters) !== JSON.stringify(NO_FILTERS)
  return (
    <div className="flex flex-wrap items-center gap-3 border-b border-border p-4">
      <select aria-label="Sensor" value={filters.sensor} onChange={(e) => set({ sensor: e.target.value as Filters['sensor'] })} className={FIELD}>
        <option value="all">All sensors</option>
        {SENSOR_IDS.map((id) => (
          <option key={id} value={id}>
            {SENSORS[id].label}
          </option>
        ))}
      </select>
      <select aria-label="How serious" value={filters.severity} onChange={(e) => set({ severity: e.target.value as Filters['severity'] })} className={FIELD}>
        <option value="all">Any seriousness</option>
        <option value="crit">Stop Now</option>
        <option value="warn">Watch Out</option>
        <option value="minor">Minor</option>
      </select>
      <select aria-label="Time range" value={filters.minutes} onChange={(e) => set({ minutes: Number(e.target.value) })} className={FIELD}>
        <option value={0}>Whole session</option>
        <option value={1}>Last minute</option>
        <option value={5}>Last 5 minutes</option>
        <option value={15}>Last 15 minutes</option>
      </select>
      <div className="relative min-w-[180px] flex-1">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-faint" aria-hidden="true" />
        <input aria-label="Search problems" placeholder="Search problems or codes" value={filters.text} onChange={(e) => set({ text: e.target.value })} className={`${FIELD} w-full !pl-9 placeholder:text-text-muted`} />
      </div>
      <Button variant="ghost" icon={X} disabled={!filtered} onClick={() => onChange(NO_FILTERS)}>
        Clear filters
      </Button>
    </div>
  )
}
