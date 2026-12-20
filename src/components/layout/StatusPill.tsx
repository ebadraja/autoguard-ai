import type { Severity } from '../../core/types'
import { useSimulation } from '../../store/useSimulation'
import { SEVERITY_STYLE } from '../ui/severity'

const LABEL: Record<Severity, string> = { good: 'All Good', minor: 'All Good', warn: 'Watch Out', crit: 'Stop Now' }

/** Worst current status across all sensors. Minor readings are informational, so they stay "All Good". */
export function StatusPill() {
  const overall = useSimulation((s) => s.overall)
  const shown = overall === 'minor' ? 'good' : overall
  const { icon: Icon, bg, text, border, accent } = SEVERITY_STYLE[shown]
  return (
    <span role="status" className={`relative inline-flex h-9 items-center gap-2 whitespace-nowrap rounded-pill border px-4 font-bold mobile:px-3 ${bg} ${text} ${border}`}>
      {shown === 'crit' && <span className="crit-ring !rounded-pill" aria-hidden="true" />}
      <Icon size={20} className={accent} aria-hidden="true" />
      <span className="sr-only">Vehicle status:</span>
      {LABEL[shown]}
    </span>
  )
}
