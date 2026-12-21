import { motion } from 'framer-motion'
import { ArrowDown, ArrowRight, ArrowUp } from 'lucide-react'
import { memo } from 'react'
import { formatValue, unitOf, type Units } from '../../core/format'
import { SENSORS } from '../../core/sensors'
import type { SensorId, Severity } from '../../core/types'
import { Badge } from '../ui/Badge'
import { Card } from '../ui/Card'
import { Sparkline } from '../ui/Sparkline'

const TREND = {
  up: { icon: ArrowUp, label: 'rising' },
  down: { icon: ArrowDown, label: 'falling' },
  flat: { icon: ArrowRight, label: 'steady' },
}

interface KPICardProps {
  sensor: SensorId
  value: number
  severity: Severity
  trend: keyof typeof TREND
  recent: number[]
  units: Units
}

export const KPICard = memo(function KPICard({ sensor, value, severity, trend, recent, units }: KPICardProps) {
  const { icon: TrendIcon, label } = TREND[trend]
  if (!Number.isFinite(value))
    return (
      <Card as="article" className="flex min-w-0 flex-col gap-3 lcd:!p-4">
        <h3 className="truncate text-small text-text-muted">{SENSORS[sensor].label}</h3>
        <p className="text-h3 text-text-muted">Not reported by this car</p>
        <p className="text-small text-text-muted">{sensor === 'oil' ? 'Most cars only have an oil warning light, not a pressure reading.' : 'Your car does not share this reading.'}</p>
      </Card>
    )
  return (
    <Card as="article" lift className="flex min-w-0 flex-col gap-3 lcd:!p-4">
      {severity === 'crit' && <span className="crit-ring" aria-hidden="true" />}
      <div className="flex min-h-[22px] lcd:min-h-9 items-center justify-between gap-2">
        <h3 className="truncate text-small text-text-muted lcd:whitespace-normal lcd:leading-tight" title={SENSORS[sensor].label}>
          {SENSORS[sensor].label}
        </h3>
        <Badge severity={severity} />
      </div>
      <motion.div
        className="flex origin-left items-baseline gap-1.5"
        animate={{ scale: severity === 'crit' ? [1, 1.04, 1] : 1 }}
        transition={{ duration: 0.4 }}
      >
        <span className="text-kpi tabular-nums lcd:text-kpi-lcd">{formatValue(sensor, value, units)}</span>
        <span className="text-small text-text-muted">{unitOf(sensor, units)}</span>
        <TrendIcon size={20} className="ml-auto self-center text-text-faint" role="img" aria-label={label} />
      </motion.div>
      <Sparkline values={recent} severity={severity} minSpan={SENSORS[sensor].noise * 8} className="h-9 w-full lcd:h-6" />
    </Card>
  )
})
