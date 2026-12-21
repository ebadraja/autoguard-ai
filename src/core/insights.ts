import { EXTRAS, type ExtraId } from './extras'
import type { Units } from './format'
import type { Reading, Severity } from './types'

/** The demo car's tank. A real car does not report its tank size, so range uses this too. */
export const TANK_LITRES = 40
/** Grams of air per litre of petrol: a 14.7 to 1 mixture and 745 g per litre. */
const AIR_PER_LITRE = 14.7 * 745
const KM_TO_MILES = 0.621371

const finite = (v: number | undefined): v is number => v !== undefined && Number.isFinite(v)

/** Litres of petrol per hour, worked out from how much air the engine takes in. */
export const fuelLitresPerHour = (maf: number) => (maf * 3600) / AIR_PER_LITRE

export interface Economy {
  /** Litres per 100 km right now, or null when nearly stopped. */
  now: number | null
  /** Litres per hour right now, useful when idling. */
  perHour: number | null
  /** Average over the session. */
  average: number | null
  litres: number
  km: number
}

export function economy(history: Reading[]): Economy {
  let litres = 0
  let km = 0
  for (let i = 1; i < history.length; i++) {
    const a = history[i - 1]
    const b = history[i]
    if (!a || !b || !finite(b.values.maf) || !finite(b.values.speed)) continue
    const hours = (b.driveSeconds - a.driveSeconds) / 3600
    litres += fuelLitresPerHour(b.values.maf) * hours
    km += b.values.speed * hours
  }
  const last = history[history.length - 1]
  const perHour = last && finite(last.values.maf) ? fuelLitresPerHour(last.values.maf) : null
  const speed = last?.values.speed
  return {
    now: perHour !== null && finite(speed) && speed >= 5 ? (perHour / speed) * 100 : null,
    perHour,
    average: km > 0.2 ? (litres / km) * 100 : null,
    litres,
    km,
  }
}

/** Kilometres left in the tank at a given consumption. */
export const rangeKm = (fuelPercent: number, litresPer100: number) => ((fuelPercent / 100) * TANK_LITRES * 100) / litresPer100

export interface Verdict {
  severity: Severity
  title: string
  text: string
}

/** What the fuel trims say about the air and fuel mixture. */
export function mixtureVerdict(stft: number, ltft: number): Verdict {
  const total = stft + ltft
  if (total > 20)
    return { severity: 'crit', title: 'Running very lean', text: 'The engine is adding a lot of extra fuel to make up for too much air. Look for a vacuum leak, a dirty air flow sensor or a weak fuel pump.' }
  if (total > 10)
    return { severity: 'warn', title: 'Running lean', text: 'The engine is adding extra fuel. Common causes are a small vacuum leak, a dirty air flow sensor or a clogged fuel filter.' }
  if (total < -20)
    return { severity: 'crit', title: 'Running very rich', text: 'The engine is cutting a lot of fuel. Check for leaking injectors, high fuel pressure or a faulty oxygen sensor.' }
  if (total < -10)
    return { severity: 'warn', title: 'Running rich', text: 'The engine is cutting fuel. A dirty air filter, leaking injector or faulty oxygen sensor are common causes.' }
  return { severity: 'good', title: 'Mixture is balanced', text: 'The engine needs only small fuel corrections, which is normal.' }
}

/** Whether the engine is getting enough air for how hard the driver is pressing. */
export function breathingVerdict(throttle: number, load: number, timing: number | undefined): Verdict {
  if (finite(timing) && timing < 5 && load > 50)
    return { severity: 'warn', title: 'Timing pulled back', text: 'The engine computer is delaying the spark to protect the engine. This happens with heat, poor fuel or knocking.' }
  if (throttle > 60 && load > 85)
    return { severity: 'warn', title: 'Working very hard', text: 'The pedal is pressed far and the engine is near its limit. Ease off, especially on hills or with a heavy load.' }
  return { severity: 'good', title: 'Breathing normally', text: 'Air intake, throttle and spark timing match how you are driving.' }
}

/** Whether the alternator is charging the battery while the engine runs. */
export function chargingVerdict(volts: number, rpm: number): Verdict {
  if (!finite(rpm) || rpm < 400) return volts >= 12.4
    ? { severity: 'good', title: 'Battery is charged', text: 'The engine is off, and the battery holds a healthy charge.' }
    : { severity: 'warn', title: 'Battery is low', text: 'The battery is low with the engine off. It may struggle to start the car.' }
  if (volts < 13.2) return { severity: volts < 12.4 ? 'crit' : 'warn', title: 'Not charging properly', text: 'The engine is running but the battery is not being charged. Have the alternator and its belt checked.' }
  if (volts > 14.9) return { severity: 'warn', title: 'Charging too high', text: 'The voltage is higher than it should be, which can damage the battery. Have the voltage regulator checked.' }
  return { severity: 'good', title: 'Charging normally', text: 'The alternator is keeping the battery topped up.' }
}

export interface DrivingStyle {
  score: number
  harshAccel: number
  harshBrake: number
  /** Share of time, from 0 to 1. */
  highRev: number
  highLoad: number
  idle: number
  tips: string[]
}

/** About 0.3 g: a firm push or stop that passengers notice. */
const HARSH_ACCEL = 10
const HARSH_BRAKE = -11

/** Scores the session's driving from speed, engine speed and load. */
export function drivingStyle(history: Reading[]): DrivingStyle | null {
  const usable = history.filter((r) => finite(r.values.speed) && finite(r.values.rpm))
  if (usable.length < 5) return null
  let harshAccel = 0
  let harshBrake = 0
  for (let i = 1; i < usable.length; i++) {
    const a = usable[i - 1]
    const b = usable[i]
    if (!a || !b) continue
    const rate = (b.values.speed - a.values.speed) / Math.max(1, b.driveSeconds - a.driveSeconds)
    if (rate >= HARSH_ACCEL) harshAccel++
    if (rate <= HARSH_BRAKE) harshBrake++
  }
  const share = (test: (r: Reading) => boolean) => usable.filter(test).length / usable.length
  const highRev = share((r) => r.values.rpm > 4500)
  const highLoad = share((r) => r.values.load > 85)
  const idle = share((r) => r.values.speed < 2 && r.values.rpm > 400)
  const score = Math.round(Math.max(0, Math.min(100, 100 - Math.min(30, (harshAccel + harshBrake) * 5) - highRev * 40 - highLoad * 30 - idle * 10)))
  const tips: string[] = []
  if (harshAccel + harshBrake > 0) tips.push('Ease into the pedals: sudden starts and stops wear brakes and tyres and use more fuel.')
  if (highRev > 0.05) tips.push('Change up a gear sooner. Running above 4,500 RPM for long adds engine wear.')
  if (highLoad > 0.05) tips.push('The engine spent a lot of time near full load. Give it a rest on long climbs.')
  if (idle > 0.2) tips.push('Switch off the engine during long waits. Idling burns fuel for nothing.')
  if (tips.length === 0) tips.push('Smooth and steady. Keep it up.')
  return { score, harshAccel, harshBrake, highRev, highLoad, idle, tips }
}

/** Formats an extra reading in the driver's units. */
export function formatExtra(id: ExtraId, value: number, units: Units): string {
  const { unit, decimals } = EXTRAS[id]
  if (!Number.isFinite(value)) return '-'
  const show = (v: number, u: string, d = decimals) => `${v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d })}${u ? ` ${u}` : ''}`
  if (unit === '°C') return units === 'imperial' ? show(value * 1.8 + 32, '°F') : show(value, '°C')
  if (unit === 'km') return units === 'imperial' ? show(value * KM_TO_MILES, 'mi') : show(value, 'km')
  if (unit === 's') {
    const minutes = Math.floor(value / 60)
    return minutes >= 60 ? `${Math.floor(minutes / 60)} h ${minutes % 60} min` : `${minutes} min`
  }
  if (unit === '°') return `${show(value, '')}°`
  return show(value, unit)
}

/** Fuel use in the driver's units: litres per 100 km, or miles per gallon. */
export function formatEconomy(litresPer100: number, units: Units): string {
  return units === 'imperial' ? `${(235.215 / litresPer100).toFixed(1)} mpg` : `${litresPer100.toFixed(1)} L/100 km`
}
