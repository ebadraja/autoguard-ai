import { BASELINE } from '../src/core/sensors'
import type { PerSensor, Reading } from '../src/core/types'

/** Readings 20 driving seconds apart, oldest first. */
export function readings(rows: Partial<PerSensor<number>>[]): Reading[] {
  return rows.map((values, i) => ({ tick: i + 1, at: i * 2000, driveSeconds: i * 20, values: { ...BASELINE, ...values } }))
}

/** A straight line from one value to another over n readings. */
export const ramp = (from: number, to: number, n: number) => Array.from({ length: n }, (_, i) => from + ((to - from) * i) / (n - 1))
