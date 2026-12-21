import { SENSORS } from './sensors'
import type { Reading, SensorId } from './types'

const TREND_READINGS = 10

/** Direction over the last 10 readings, ignoring movement that is only noise. */
export function trendOf(sensor: SensorId, history: Reading[]): 'up' | 'down' | 'flat' {
  const values = history.slice(-TREND_READINGS).map((r) => r.values[sensor]).filter(Number.isFinite)
  if (values.length < 4) return 'flat'
  const half = Math.floor(values.length / 2)
  const mean = (list: number[]) => list.reduce((a, b) => a + b, 0) / list.length
  const change = mean(values.slice(-half)) - mean(values.slice(0, half))
  if (Math.abs(change) < SENSORS[sensor].noise * 1.2) return 'flat'
  return change > 0 ? 'up' : 'down'
}
