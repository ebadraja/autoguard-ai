import { BatteryCharging, CircleGauge, Cog, Fuel, Thermometer, Wind, type LucideIcon } from 'lucide-react'
import { DTC_DATABASE } from '../../core/dtc'
import type { DtcCategory } from '../../core/types'
import { LIFT } from '../ui/Card'

export const CATEGORIES: { id: DtcCategory; label: string; icon: LucideIcon }[] = [
  { id: 'engine', label: 'Engine and oil', icon: Cog },
  { id: 'cooling', label: 'Cooling', icon: Thermometer },
  { id: 'electrical', label: 'Battery and electrical', icon: BatteryCharging },
  { id: 'fuel', label: 'Fuel and air', icon: Fuel },
  { id: 'exhaust', label: 'Exhaust', icon: Wind },
  { id: 'drivetrain', label: 'Gearbox and brakes', icon: CircleGauge },
]

interface CategoryGridProps {
  active: DtcCategory | null
  onSelect: (category: DtcCategory | null) => void
}

export function CategoryGrid({ active, onSelect }: CategoryGridProps) {
  return (
    <div role="group" aria-label="Browse by part of the car" className="grid grid-cols-6 gap-3 lcd:grid-cols-3 mobile:grid-cols-2">
      {CATEGORIES.map(({ id, label, icon: Icon }) => {
        const selected = id === active
        return (
          <button
            key={id}
            type="button"
            aria-pressed={selected}
            onClick={() => onSelect(selected ? null : id)}
            className={`flex min-h-[104px] flex-col items-start justify-between rounded-md border p-4 text-left shadow-sm ${LIFT} ${
              selected ? 'border-accent bg-accent text-white' : 'border-border bg-surface'
            }`}
          >
            <Icon size={24} className={selected ? '' : 'text-teal'} aria-hidden="true" />
            <span>
              <span className="block font-semibold">{label}</span>
              <span className={`text-small ${selected ? '' : 'text-text-muted'}`}>{DTC_DATABASE.filter((e) => e.category === id).length} codes</span>
            </span>
          </button>
        )
      })}
    </div>
  )
}
