import { CircleCheck, OctagonAlert } from 'lucide-react'
import { classify } from '../../core/anomaly'
import { distanceParts, formatMinutes, toUnits, unitOf } from '../../core/format'
import type { RadiusResult } from '../../core/types'
import { usePrefs } from '../../store/usePrefs'
import { Card } from '../ui/Card'

/** Red below 5 km, amber to 20 km, green beyond. */
const ZONES = [
  { from: 0, to: 5, className: 'bg-crit-fg' },
  { from: 5, to: 20, className: 'bg-warn-fg' },
  { from: 20, to: 50, className: 'bg-good-fg' },
]
const zoneOf = (km: number) => (km < 5 ? 0 : km < 20 ? 1 : 2)

function SeverityBar({ km }: { km: number }) {
  const zone = zoneOf(km)
  const { from, to } = ZONES[zone] ?? { from: 0, to: 5 }
  const position = ((zone + Math.min(1, (km - from) / (to - from))) / ZONES.length) * 100
  return (
    <div className="relative py-1.5" aria-hidden="true">
      <div className="flex gap-1">
        {ZONES.map((z, i) => (
          <span key={z.from} className={`h-2 flex-1 rounded-pill ${z.className} ${i === zone ? '' : 'opacity-25'}`} />
        ))}
      </div>
      <div className="absolute inset-x-0 top-0 transition-transform duration-[400ms] ease-out" style={{ transform: `translateX(${position}%)` }}>
        <span className="block h-5 w-5 -translate-x-1/2 rounded-pill border-4 border-surface bg-text shadow-md" />
      </div>
    </div>
  )
}

function headline({ state, km, stationary, cause }: RadiusResult): string {
  if (state === 'steady') return 'Drive gently and get it checked'
  if (stationary) return 'Switch off the engine soon'
  if (km < 1) return 'Pull over now'
  // The trend shows up here before the reading itself leaves its safe range.
  const stillInRange = cause && ['good', 'minor'].includes(classify(cause.sensor, cause.value))
  return stillInRange ? 'Early warning: plan a stop soon' : 'Pull over soon'
}

export function RadiusCard({ radius }: { radius: RadiusResult }) {
  const units = usePrefs((s) => s.units)
  const { state, km, minutes, stationary, speedKmh } = radius

  if (state === 'passed') {
    return (
      <Card as="section" aria-label="Safe driving distance" className="!border-crit-border !bg-crit-bg">
        <span className="crit-ring" aria-hidden="true" />
        <h2 className="flex items-center gap-2 font-semibold text-crit-fg">
          <OctagonAlert size={20} aria-hidden="true" /> Immediate stop
        </h2>
        <p className="my-3 whitespace-nowrap text-hero uppercase text-crit-fg">Stop now</p>
        <p>Do not drive any further. Pull over, switch on your hazard lights and turn off the engine.</p>
      </Card>
    )
  }

  if (state === 'clear') {
    return (
      <Card as="section" aria-label="Safe driving distance">
        <h2 className="font-semibold text-text-muted">Safe driving distance</h2>
        <p className="my-3 flex items-center gap-3 text-display text-good-fg">
          <CircleCheck size={32} aria-hidden="true" /> No limit right now
        </p>
        <p>Nothing is getting worse, so you can drive normally. If that changes, your safe distance will appear here.</p>
      </Card>
    )
  }

  const distance = distanceParts(km, units)
  const speed = `${Math.round(toUnits('speed', speedKmh, units))} ${unitOf('speed', units)}`
  const showTime = stationary && minutes !== null
  return (
    <Card as="section" aria-label="Safe driving distance">
      <h2 className="font-semibold text-text-muted">{showTime ? 'Safe running time' : 'Safe driving distance'}</h2>
      <p className="my-3 flex items-baseline gap-2">
        <span className="text-hero tabular-nums">{showTime ? Math.max(1, Math.round(minutes)) : distance.value}</span>
        <span className="text-h2 text-text-muted">{showTime ? 'min' : distance.unit}</span>
      </p>
      {!showTime && <SeverityBar km={km} />}
      <p className="mt-2 text-h3">{headline(radius)}</p>
      <p className="text-text-muted">
        {minutes === null
          ? 'The warning is not getting worse. This is the most we will suggest.'
          : showTime
            ? 'You are parked. Switch off the engine before this time runs out.'
            : `About ${formatMinutes(minutes)} at your current speed of ${speed}.`}
      </p>
    </Card>
  )
}
