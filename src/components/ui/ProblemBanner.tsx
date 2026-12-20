import { AnimatePresence, motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { formatLimit, formatReading } from '../../core/format'
import { SENSORS } from '../../core/sensors'
import { adviceFor } from '../../core/session'
import { usePrefs } from '../../store/usePrefs'
import { useSimulation } from '../../store/useSimulation'
import { buttonClass } from './Button'
import { SEVERITY_STYLE } from './severity'

interface ProblemBannerProps {
  links: { to: string; label: string }[]
  /** Only show once a reading is critical. */
  criticalOnly?: boolean
}

/** The most serious current problem, what to do, and where to read more. */
export function ProblemBanner({ links, criticalOnly = false }: ProblemBannerProps) {
  const fault = useSimulation((s) => s.faults[0])
  const units = usePrefs((s) => s.units)
  const shown = fault && (!criticalOnly || fault.severity === 'crit') ? fault : undefined

  return (
    <AnimatePresence initial={false} mode="popLayout">
      {shown &&
        (() => {
          const { icon: Icon, accent, text, bg, border } = SEVERITY_STYLE[shown.severity]
          const spec = SENSORS[shown.sensor]
          const high = shown.value > spec.normal[1]
          const limit = shown.severity === 'crit' ? (high ? spec.critHigh : spec.critLow) : high ? spec.warnHigh : spec.warnLow
          return (
            <motion.section
              key={shown.dtc.code + shown.severity}
              role="alert"
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className={`flex items-center gap-4 rounded-md border p-4 mobile:flex-wrap ${bg} ${border}`}
            >
              <Icon size={32} className={`shrink-0 ${accent}`} aria-hidden="true" />
              <div className="min-w-0 flex-1 mobile:basis-[70%]">
                <h2 className={`text-h3 ${text}`}>
                  {shown.severity === 'crit' ? 'Stop now: ' : 'Watch out: '}
                  {shown.dtc.title.charAt(0).toLowerCase() + shown.dtc.title.slice(1)}
                </h2>
                <p>
                  {adviceFor({ ...shown, kind: 'limit' })}{' '}
                  <span className="whitespace-nowrap text-text-faint">
                    {spec.label}: {formatReading(shown.sensor, shown.value, units)}
                    {limit !== undefined && ` (limit ${formatLimit(shown.sensor, limit, units)})`}
                  </span>
                </p>
              </div>
              <div className="flex shrink-0 gap-2 mobile:w-full mobile:[&>a]:flex-1">
                {links.map((l, i) => (
                  <Link key={l.to} to={l.to} className={buttonClass(i === 0 ? 'primary' : 'secondary')}>
                    {l.label}
                  </Link>
                ))}
              </div>
            </motion.section>
          )
        })()}
    </AnimatePresence>
  )
}
