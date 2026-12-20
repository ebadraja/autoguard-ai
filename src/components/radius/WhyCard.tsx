import { formatLimit, formatReading, toUnits, unitOf } from '../../core/format'
import { SENSORS } from '../../core/sensors'
import type { RadiusResult } from '../../core/types'
import { usePrefs } from '../../store/usePrefs'
import { Card } from '../ui/Card'

export function WhyCard({ radius }: { radius: RadiusResult }) {
  const units = usePrefs((s) => s.units)
  const { cause, state, minutes } = radius

  const lines: string[] = []
  if (!cause) {
    lines.push('All readings are steady.', 'We check every two seconds for anything heading towards a dangerous level.')
  } else {
    const { sensor, value, limit, ratePerMinute } = cause
    const name = `Your ${SENSORS[sensor].label.toLowerCase().replace('rpm', 'RPM').replace(' temp', ' temperature')}`
    const high = limit > SENSORS[sensor].normal[0]
    const dangerous = formatLimit(sensor, limit, units)
    const now = formatReading(sensor, value, units)
    if (state === 'passed') {
      lines.push(
        `${name} is ${now}.`,
        `That is ${high ? 'above' : 'below'} the safe limit of ${dangerous}.`,
        'Driving on could cause serious damage or leave you stranded.',
      )
    } else if (state === 'steady') {
      lines.push(`${name} is ${now}, outside its normal range.`, `It is not moving towards the danger level of ${dangerous}.`)
    } else {
      const change = Math.abs(toUnits(sensor, value + ratePerMinute, units) - toUnits(sensor, value, units))
      lines.push(
        `${name} is ${now} and ${high ? 'rising' : 'falling'} by about ${change.toFixed(change < 1 ? 2 : 1)} ${unitOf(sensor, units)} per minute of driving.`,
        `It becomes dangerous at ${dangerous}, in about ${Math.max(1, Math.round((minutes ?? 0) / 0.75))} min.`,
        'We took a quarter off to leave you a safety margin.',
      )
    }
  }

  return (
    <Card as="section">
      <h2 className="mb-3 text-h3">{state === 'passed' ? 'Why you need to stop' : 'Why this number'}</h2>
      <ul className="flex flex-col gap-2">
        {lines.map((line) => (
          <li key={line} className="flex gap-3">
            <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-pill bg-teal" aria-hidden="true" />
            {line}
          </li>
        ))}
      </ul>
    </Card>
  )
}
