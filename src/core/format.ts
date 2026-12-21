import { SENSORS } from './sensors'
import type { SensorId, Severity } from './types'

export type Units = 'metric' | 'imperial'

const KM_TO_MILES = 0.621371
const CONVERT: Record<string, { unit: string; to: (v: number) => number }> = {
  '°C': { unit: '°F', to: (v) => v * 1.8 + 32 },
  'km/h': { unit: 'mph', to: (v) => v * KM_TO_MILES },
}

/** Converts a reading into the driver's chosen units. */
export function toUnits(sensor: SensorId, value: number, units: Units): number {
  const conversion = units === 'imperial' ? CONVERT[SENSORS[sensor].unit] : undefined
  return conversion ? conversion.to(value) : value
}

export function unitOf(sensor: SensorId, units: Units): string {
  const { unit } = SENSORS[sensor]
  return units === 'imperial' ? (CONVERT[unit]?.unit ?? unit) : unit
}

export function formatValue(sensor: SensorId, value: number, units: Units): string {
  if (!Number.isFinite(value)) return '-'
  const decimals = SENSORS[sensor].decimals
  return toUnits(sensor, value, units).toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })
}

export const formatReading = (sensor: SensorId, value: number, units: Units) =>
  `${formatValue(sensor, value, units)} ${unitOf(sensor, units)}`

const rounded = (sensor: SensorId, value: number, units: Units) =>
  Number(toUnits(sensor, value, units).toFixed(1)).toLocaleString('en-US')

/** A limit such as 110 °C, without trailing zeros. */
export const formatLimit = (sensor: SensorId, value: number, units: Units) =>
  `${rounded(sensor, value, units)} ${unitOf(sensor, units)}`

export function formatRange(sensor: SensorId, units: Units): string {
  const [min, max] = SENSORS[sensor].normal
  return `${rounded(sensor, min, units)} to ${formatLimit(sensor, max, units)}`
}

export function distanceParts(km: number, units: Units): { value: string; unit: string } {
  const distance = units === 'imperial' ? km * KM_TO_MILES : km
  return { value: distance.toFixed(distance >= 20 ? 0 : 1), unit: units === 'imperial' ? 'mi' : 'km' }
}

export function formatDistance(km: number, units: Units): string {
  const { value, unit } = distanceParts(km, units)
  return `${value} ${unit}`
}

/** For use in sentences: "about 5 min", or "less than 1 min". */
export const aboutMinutes = (minutes: number) => (minutes < 1 ? 'less than 1 min' : `about ${formatMinutes(minutes)}`)
export const formatMinutes = (minutes: number) => (minutes < 1 ? 'less than 1 min' : `${Math.round(minutes)} min`)

export function formatUptime(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000))
  const parts = [Math.floor(total / 3600), Math.floor(total / 60) % 60, total % 60]
  return parts.map((n) => String(n).padStart(2, '0')).join(':')
}

export const formatPkr = (min: number, max: number) => `Rs. ${min.toLocaleString('en-US')} to ${max.toLocaleString('en-US')}`

export const SEVERITY_LABEL: Record<Severity, string> = { good: 'Good', minor: 'Minor', warn: 'Watch Out', crit: 'Stop Now' }
