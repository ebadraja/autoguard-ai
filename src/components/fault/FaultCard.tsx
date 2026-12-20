import { CalendarClock, Car, ChevronDown, Lightbulb, Puzzle, ShieldAlert } from 'lucide-react'
import { useId, useState } from 'react'
import { formatPkr, formatReading, SEVERITY_LABEL } from '../../core/format'
import { SENSORS } from '../../core/sensors'
import type { DtcEntry, SensorId, Urgency } from '../../core/types'
import { usePrefs } from '../../store/usePrefs'
import { Card } from '../ui/Card'
import { Pill } from '../ui/Pill'
import { SEVERITY_STYLE } from '../ui/severity'

const URGENCY: Record<Urgency, string> = { NOW: 'Fix it now', THIS_WEEK: 'Fix it this week', NEXT_SERVICE: 'Fix it at your next service' }
const DTC_LEVEL = { CRITICAL: 'crit', WARNING: 'warn', INFORMATIONAL: 'minor' } as const

interface FaultCardProps {
  dtc: DtcEntry
  /** Present when the problem is happening right now; the live severity then wins. */
  live?: { sensor: SensorId; value: number; severity: 'warn' | 'crit' }
}

export function FaultCard({ dtc, live }: FaultCardProps) {
  const [showNote, setShowNote] = useState(false)
  const noteId = useId()
  const units = usePrefs((s) => s.units)

  const level = live?.severity ?? DTC_LEVEL[dtc.severity]
  const { icon: Icon, bg, border, text, accent } = SEVERITY_STYLE[level]
  const drive =
    level === 'crit'
      ? { label: 'Do not drive', severity: 'crit' as const }
      : level === 'warn' || !dtc.safeToDrive
        ? { label: 'Drive with caution', severity: 'warn' as const }
        : { label: 'Safe to drive', severity: 'good' as const }
  const driveStyle = SEVERITY_STYLE[drive.severity]
  const urgency = live?.severity === 'crit' ? 'NOW' : dtc.urgency

  return (
    <Card as="article" padded={false} className="overflow-hidden">
      <header className={`flex items-center gap-4 border-b p-5 mobile:flex-wrap mobile:p-4 ${bg} ${border}`}>
        <Icon size={40} className={`shrink-0 ${accent}`} aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <p className={`font-bold uppercase ${text}`}>{SEVERITY_LABEL[level]}</p>
          <h3 className="text-h2">{dtc.title}</h3>
          {live && (
            <p>
              {SENSORS[live.sensor].label} is {formatReading(live.sensor, live.value, units)} right now.
            </p>
          )}
        </div>
        <p className="shrink-0 rounded-md border border-border-strong bg-surface px-4 py-2 text-center mobile:w-full">
          <span className="block text-small text-text-muted">Problem code</span>
          <span className="font-mono text-h3">{dtc.code}</span>
        </p>
      </header>

      <div className="flex flex-col gap-5 p-5 mobile:p-4">
        <div className="flex flex-wrap gap-2">
          <Pill icon={ShieldAlert} iconClass={accent}>
            How serious: {SEVERITY_LABEL[level]}
          </Pill>
          <Pill icon={Car} iconClass={driveStyle.accent} className={`font-bold ${driveStyle.bg} ${driveStyle.border} ${driveStyle.text}`}>
            {drive.label}
          </Pill>
          <Pill icon={CalendarClock} iconClass="text-teal">
            {URGENCY[urgency]}
          </Pill>
          <Pill icon={Puzzle} iconClass="text-teal">
            Part: {dtc.part}
          </Pill>
        </div>

        <div className="grid grid-cols-2 gap-6 mobile:grid-cols-1 mobile:gap-4">
          <section>
            <h4 className="mb-2 text-h3">What does this mean?</h4>
            <p>{dtc.plain}</p>
          </section>
          <section>
            <h4 className="mb-2 text-h3">Why might this happen?</h4>
            <ul className="flex flex-col gap-1.5">
              {dtc.causes.map((cause) => (
                <li key={cause} className="flex gap-3">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-pill bg-teal" aria-hidden="true" />
                  {cause}
                </li>
              ))}
            </ul>
          </section>
        </div>

        <section className="flex gap-3 rounded-md border border-warn-border bg-warn-bg p-4">
          <Lightbulb size={20} className="mt-0.5 shrink-0 text-warn-fg" aria-hidden="true" />
          <div>
            <h4 className="font-semibold text-warn-text">What should you do?</h4>
            <p>{dtc.action}</p>
          </div>
        </section>

        <dl className="grid grid-cols-2 gap-6 border-t border-border pt-4 mobile:grid-cols-1 mobile:gap-3">
          <div>
            <dt className="text-small text-text-muted">Rough repair cost</dt>
            <dd className="font-semibold">{formatPkr(dtc.costMin, dtc.costMax)}</dd>
          </div>
          <div>
            <dt className="text-small text-text-muted">Part you may need</dt>
            <dd className="font-semibold">{dtc.part}</dd>
          </div>
        </dl>

        <section className="rounded-md border border-border">
          <button
            type="button"
            aria-expanded={showNote}
            aria-controls={noteId}
            onClick={() => setShowNote(!showNote)}
            className="flex h-12 w-full items-center justify-between rounded-md px-4 font-semibold text-accent-text hover:bg-bg-alt"
          >
            Show this to your mechanic
            <ChevronDown size={20} className={`transition-transform ${showNote ? 'rotate-180' : ''}`} aria-hidden="true" />
          </button>
          {showNote && (
            <div id={noteId} className="border-t border-border p-4">
              <p className="font-mono text-mono">
                {dtc.code}: {dtc.technical}
              </p>
              <p className="mt-2">{dtc.mechanicNote}</p>
              {live && (
                <p className="mt-2 text-text-muted">
                  Live reading: {SENSORS[live.sensor].label} {formatReading(live.sensor, live.value, units)}
                </p>
              )}
            </div>
          )}
        </section>
      </div>
    </Card>
  )
}
