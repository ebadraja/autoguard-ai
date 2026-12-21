import { SENSORS } from './sensors'
import { SENSOR_IDS, type Detection, type Reading, type SensorId, type Severity } from './types'

export const Z_LIMIT = 2.5
/** 60 seconds of readings. */
export const Z_WINDOW = 30
const Z_MIN_READINGS = 8

/** Severity comes from the sensor's own documented limits. */
export function classify(sensor: SensorId, value: number): Severity {
  const s = SENSORS[sensor]
  if ((s.critHigh !== undefined && value > s.critHigh) || (s.critLow !== undefined && value < s.critLow)) return 'crit'
  if ((s.warnHigh !== undefined && value > s.warnHigh) || (s.warnLow !== undefined && value < s.warnLow)) return 'warn'
  return value < s.normal[0] || value > s.normal[1] ? 'minor' : 'good'
}

export function zScore(all: number[], value: number): number {
  const window = all.filter(Number.isFinite)
  if (window.length < Z_MIN_READINGS) return 0
  const mean = window.reduce((a, b) => a + b, 0) / window.length
  const std = Math.sqrt(window.reduce((a, b) => a + (b - mean) ** 2, 0) / window.length)
  return std === 0 ? 0 : (value - mean) / std
}

/**
 * A spike is unusual against the last minute (z-score) AND a large jump from the
 * previous reading. The jump test keeps ordinary noise and slow ramps quiet.
 */
export function detect(previous: Reading[], current: Reading): Detection[] {
  const window = previous.slice(-Z_WINDOW)
  const last = window[window.length - 1]
  return SENSOR_IDS.map((sensor) => {
    const value = current.values[sensor]
    if (!Number.isFinite(value)) return { sensor, value, severity: 'good' as const, spike: false, z: 0 }
    const z = zScore(window.map((r) => r.values[sensor]), value)
    const jump = last ? value - last.values[sensor] : 0
    const spike = Math.abs(z) > Z_LIMIT && Math.abs(jump) >= SENSORS[sensor].minJump && Math.sign(jump) === Math.sign(z)
    return { sensor, value, severity: classify(sensor, value), spike, z }
  })
}
