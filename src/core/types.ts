import type { Extras } from './extras'

export const SENSOR_IDS = ['coolant', 'oil', 'rpm', 'speed', 'load', 'intake', 'maf', 'battery'] as const
export type SensorId = (typeof SENSOR_IDS)[number]

export const SCENARIO_IDS = ['normal', 'coolant', 'oil', 'battery', 'load'] as const
export type ScenarioId = (typeof SCENARIO_IDS)[number]

/** good < minor < warn < crit. Minor is informational only. */
export type Severity = 'good' | 'minor' | 'warn' | 'crit'
export type PerSensor<T> = Record<SensorId, T>

export interface SensorSpec {
  label: string
  part: string
  unit: string
  decimals: number
  normal: [number, number]
  warnHigh?: number
  warnLow?: number
  critHigh?: number
  critLow?: number
  /** Largest random deviation per reading. */
  noise: number
  /** Smallest reading-to-reading jump that can count as a spike. */
  minJump: number
  axis: [number, number]
}

export interface Scenario {
  id: ScenarioId
  label: string
  short: string
  description: string
  targets: Partial<PerSensor<{ to: number; seconds: number }>>
  spikes: { tick: number; sensor: SensorId; delta: number }[]
}

export interface Reading {
  tick: number
  /** Wall-clock time in ms. */
  at: number
  /** Scaled driving time in seconds. */
  driveSeconds: number
  /** NaN when the car does not report that sensor. */
  values: PerSensor<number>
  /** Extra readings for the Car Insights screen, when available. */
  extra?: Extras
}

/** Anything that can supply readings: the simulator, or a real car through an OBD-II adapter. */
export interface SensorSource {
  setScenario(id: ScenarioId): void
  next(at: number): Reading
}

export interface Detection {
  sensor: SensorId
  value: number
  severity: Severity
  spike: boolean
  z: number
}

export interface AnomalyEvent {
  id: number
  at: number
  sensor: SensorId
  value: number
  severity: Exclude<Severity, 'good'>
  kind: 'limit' | 'ongoing' | 'spike'
  dtc: string | null
  status: 'active' | 'cleared'
}

export interface RadiusResult {
  /**
   * clear: nothing to worry about. steady: a warning that is not getting worse.
   * approaching: heading for a critical limit. passed: beyond it, stop now.
   */
  state: 'clear' | 'steady' | 'approaching' | 'passed'
  km: number
  /** Minutes of driving left, safety buffer included. Null when nothing is worsening. */
  minutes: number | null
  stationary: boolean
  speedKmh: number
  cause: { sensor: SensorId; value: number; limit: number; ratePerMinute: number } | null
  at: number
}

export type Urgency = 'NOW' | 'THIS_WEEK' | 'NEXT_SERVICE'
export type DtcCategory = 'engine' | 'cooling' | 'electrical' | 'fuel' | 'exhaust' | 'drivetrain'

export interface DtcEntry {
  code: string
  category: DtcCategory
  technical: string
  title: string
  plain: string
  severity: 'INFORMATIONAL' | 'WARNING' | 'CRITICAL'
  safeToDrive: boolean
  urgency: Urgency
  causes: string[]
  action: string
  costMin: number
  costMax: number
  part: string
  mechanicNote: string
}

export interface ActiveFault {
  sensor: SensorId
  value: number
  severity: 'warn' | 'crit'
  dtc: DtcEntry
}

export interface SensorStats {
  count: number
  sum: number
  min: number
  max: number
}
