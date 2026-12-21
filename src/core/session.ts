import { codeFor } from './dtc'
import { SENSORS, SEVERITY_RANK } from './sensors'
import { SENSOR_IDS, type AnomalyEvent, type Detection, type PerSensor, type Reading, type SensorStats, type Severity } from './types'

/** Four hours of readings. */
const MAX_READINGS = 7200
const MAX_EVENTS = 2000
/** An ongoing problem is logged again every 20 seconds. */
const REPEAT_TICKS = 10
/** Healthy readings in a row before a problem counts as cleared. */
const CLEAR_TICKS = 3

interface Tracker {
  level: Severity
  lastLogged: number
  healthy: number
}

/** In-memory log for the current session. Nothing is written to disk. */
export class Session {
  readonly startedAt: number
  readings: Reading[] = []
  /** Newest first. Replaced, never mutated, so React sees every change. */
  events: AnomalyEvent[] = []
  readonly stats: PerSensor<SensorStats>
  private nextId = 1
  private readonly trackers: PerSensor<Tracker>

  constructor(startedAt: number) {
    this.startedAt = startedAt
    const each = <T>(make: () => T) => Object.fromEntries(SENSOR_IDS.map((id) => [id, make()])) as PerSensor<T>
    this.stats = each(() => ({ count: 0, sum: 0, min: Infinity, max: -Infinity }))
    this.trackers = each((): Tracker => ({ level: 'good', lastLogged: 0, healthy: 0 }))
  }

  /** Stores a reading and returns any new events. */
  record(reading: Reading, detections: Detection[]): AnomalyEvent[] {
    this.readings.push(reading)
    if (this.readings.length > MAX_READINGS) this.readings.shift()

    const added: AnomalyEvent[] = []
    const cleared = new Set<string>()

    for (const { sensor, value, severity, spike } of detections) {
      const stat = this.stats[sensor]
      if (!Number.isFinite(value)) continue
      stat.count += 1
      stat.sum += value
      stat.min = Math.min(stat.min, value)
      stat.max = Math.max(stat.max, value)

      const tracker = this.trackers[sensor]
      const add = (kind: AnomalyEvent['kind'], level: AnomalyEvent['severity'], status: AnomalyEvent['status']) =>
        added.push({ id: this.nextId++, at: reading.at, sensor, value, severity: level, kind, dtc: codeFor(sensor, level), status })

      if (severity === 'good') {
        if (spike) add('spike', 'minor', 'cleared')
        if (tracker.level !== 'good' && ++tracker.healthy >= CLEAR_TICKS) {
          tracker.level = 'good'
          cleared.add(sensor)
        }
        continue
      }

      tracker.healthy = 0
      if (SEVERITY_RANK[severity] > SEVERITY_RANK[tracker.level]) {
        add('limit', severity, 'active')
        tracker.level = severity
        tracker.lastLogged = reading.tick
      } else if (severity !== 'minor' && reading.tick - tracker.lastLogged >= REPEAT_TICKS) {
        add('ongoing', severity, 'active')
        tracker.lastLogged = reading.tick
      }
    }

    if (added.length > 0 || cleared.size > 0) {
      const existing = this.events.map((e) =>
        e.status === 'active' && cleared.has(e.sensor) ? { ...e, status: 'cleared' as const } : e,
      )
      this.events = [...added.reverse(), ...existing].slice(0, MAX_EVENTS)
    }
    return added
  }
}

/** Plain-English headline for a logged problem. */
export function describeEvent({ sensor, value, kind, severity }: AnomalyEvent): string {
  if (kind === 'spike') return `Sudden jump: ${SENSORS[sensor].label}`
  const high = value > SENSORS[sensor].normal[1]
  const text: PerSensor<[high: string, low: string]> = {
    coolant: ['Engine is too hot', 'Engine is running cold'],
    oil: ['Oil pressure is high', 'Oil pressure is too low'],
    rpm: ['Engine is spinning too fast', 'Engine is idling too slowly'],
    speed: ['Speed is very high', 'Speed reading is too low'],
    load: ['Engine is working too hard', 'Engine load is low'],
    intake: ['Air entering the engine is hot', 'Air entering the engine is cold'],
    maf: ['Too much air is reaching the engine', 'Too little air is reaching the engine'],
    battery: ['Battery voltage is high', severity === 'minor' ? 'Battery charge is slightly low' : 'Battery is losing power'],
  }
  const headline = text[sensor][high ? 0 : 1]
  return kind === 'ongoing' ? `${headline} (still happening)` : headline
}

/** One-line advice for a logged problem. */
export function adviceFor({ sensor, severity, kind }: Pick<AnomalyEvent, 'sensor' | 'severity' | 'kind'>): string {
  if (kind === 'spike') return 'This was brief and the reading went back to normal. No action needed unless it keeps happening.'
  if (severity === 'minor') return 'Nothing urgent. Keep an eye on it and mention it at your next service.'
  const advice: PerSensor<[warn: string, crit: string]> = {
    coolant: ['Slow down, turn off the AC and plan a stop soon.', 'Pull over and switch off the engine. Never open the radiator cap while it is hot.'],
    oil: ['Stop soon and check the oil level.', 'Pull over and switch off the engine right away to avoid serious damage.'],
    rpm: ['Ease off the accelerator.', 'Ease off the accelerator and shift to a higher gear.'],
    speed: ['Slow down.', 'Slow down.'],
    load: ['Ease off the accelerator and avoid steep climbs.', 'Pull over and let the engine rest before driving on.'],
    intake: ['Avoid heavy traffic and hard acceleration.', 'Pull over and let the engine cool.'],
    maf: ['Have the air filter checked this week.', 'Pull over and have the air intake checked.'],
    battery: ['Turn off the AC, radio and other extras, and drive to a mechanic.', 'Pull over somewhere safe. The engine could switch off without warning.'],
  }
  return advice[sensor][severity === 'crit' ? 1 : 0]
}
