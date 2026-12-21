import { classify } from './anomaly'
import { SENSORS } from './sensors'
import { SENSOR_IDS, type RadiusResult, type Reading, type SensorId } from './types'

export const SAFETY_FACTOR = 0.75
export const MAX_KM = 50
export const DANGER_ZONE_KM = 0.2
/** Trends further out than this are not worth alarming the driver about. */
const HORIZON_SECONDS = 30 * 60
const TREND_READINGS = 8
const MIN_TREND_READINGS = 4
const MIN_FIT = 0.7

/** Signed distance to the critical limit: positive is safe, negative is past it. */
export function distanceToCritical(sensor: SensorId, value: number): { distance: number; limit: number } | null {
  const { critHigh, critLow } = SENSORS[sensor]
  if (critHigh !== undefined) return { distance: critHigh - value, limit: critHigh }
  if (critLow !== undefined) return { distance: value - critLow, limit: critLow }
  return null
}

/** Least-squares slope per second, plus how well a straight line explains the points. */
function fitLine(points: { x: number; y: number }[]): { slope: number; fit: number } {
  const n = points.length
  const mx = points.reduce((a, p) => a + p.x, 0) / n
  const my = points.reduce((a, p) => a + p.y, 0) / n
  let sxy = 0
  let sxx = 0
  let syy = 0
  for (const { x, y } of points) {
    sxy += (x - mx) * (y - my)
    sxx += (x - mx) ** 2
    syy += (y - my) ** 2
  }
  if (sxx === 0 || syy === 0) return { slope: 0, fit: 0 }
  return { slope: sxy / sxx, fit: sxy ** 2 / (sxx * syy) }
}

/**
 * How fast a sensor is closing in on its critical limit, per driving second. Zero if it is not.
 * Uses the steeper of the long and short trend, so a problem that just began is not underestimated.
 */
function approachRate(sensor: SensorId, readings: Reading[]): number {
  const recent = readings.slice(-TREND_READINGS)
  const first = recent[0]
  const last = recent[recent.length - 1]
  if (recent.length < MIN_TREND_READINGS || !first || !last) return 0
  const points = recent.map((r) => ({ x: r.driveSeconds, y: distanceToCritical(sensor, r.values[sensor])?.distance ?? 0 }))
  const { slope, fit } = fitLine(points)
  const closed = -slope * (last.driveSeconds - first.driveSeconds)
  if (closed < SENSORS[sensor].noise * 3 || fit < MIN_FIT) return 0
  return Math.max(-slope, -fitLine(points.slice(-MIN_TREND_READINGS)).slope)
}

/** How far the driver can safely continue, from readings on the scaled driving clock (oldest first). */
export function computeRadius(readings: Reading[]): RadiusResult {
  const current = readings[readings.length - 1]
  if (!current) throw new Error('computeRadius needs at least one reading')

  const speeds = readings.slice(-5).map((r) => r.values.speed).filter(Number.isFinite)
  const speedKmh = speeds.length > 0 ? speeds.reduce((a, b) => a + b, 0) / speeds.length : 0
  const common = { speedKmh, stationary: speedKmh < 1, at: current.at }

  const candidates = SENSOR_IDS.flatMap((sensor) => {
    const value = current.values[sensor]
    const d = Number.isFinite(value) ? distanceToCritical(sensor, value) : null
    return d ? [{ sensor, value, ...d, rate: approachRate(sensor, readings) }] : []
  })
  const toCause = (c: (typeof candidates)[number]) => ({
    sensor: c.sensor,
    value: c.value,
    limit: c.limit,
    ratePerMinute: c.rate * 60,
  })

  const passed = candidates
    .filter((c) => c.distance < 0)
    .sort((a, b) => a.distance / a.limit - b.distance / b.limit)[0]
  if (passed) return { ...common, state: 'passed', km: 0, minutes: 0, cause: toCause(passed) }

  const approaching = candidates
    .filter((c) => c.rate > 0)
    .map((c) => ({ ...c, seconds: c.distance / c.rate }))
    .filter((c) => c.seconds <= HORIZON_SECONDS)
    .sort((a, b) => a.seconds - b.seconds)[0]
  if (approaching) {
    const safeSeconds = approaching.seconds * SAFETY_FACTOR
    const km = Math.min(MAX_KM, (speedKmh / 3600) * safeSeconds)
    return { ...common, state: 'approaching', km, minutes: safeSeconds / 60, cause: toCause(approaching) }
  }

  const warned = candidates.find((c) => classify(c.sensor, c.value) === 'warn')
  return warned
    ? { ...common, state: 'steady', km: MAX_KM, minutes: null, cause: toCause(warned) }
    : { ...common, state: 'clear', km: MAX_KM, minutes: null, cause: null }
}
