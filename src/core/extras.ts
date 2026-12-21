/**
 * Readings beyond the eight core sensors. They are not used to raise alerts;
 * the Car Insights screen explains them. Each one is a standard OBD-II mode 01 PID.
 */
export const EXTRA_IDS = [
  'throttle',
  'map',
  'timing',
  'stft',
  'ltft',
  'o2',
  'oilTemp',
  'fuelLevel',
  'ambient',
  'baro',
  'catTemp',
  'runTime',
  'distSinceClear',
  'distWithMil',
  'warmups',
] as const
export type ExtraId = (typeof EXTRA_IDS)[number]
export type Extras = Partial<Record<ExtraId, number>>

export type ExtraUnit = '%' | 'kPa' | '°' | 'V' | '°C' | 's' | 'km' | ''

export interface ExtraSpec {
  label: string
  unit: ExtraUnit
  decimals: number
  /** Mode 01 PID, two hex digits. */
  pid: string
  decode: (a: number, b: number) => number
}

const word = (a: number, b: number) => a * 256 + b
const trim = (a: number) => a / 1.28 - 100

export const EXTRAS: Record<ExtraId, ExtraSpec> = {
  throttle: { label: 'Throttle position', unit: '%', decimals: 0, pid: '11', decode: (a) => (a * 100) / 255 },
  map: { label: 'Intake manifold pressure', unit: 'kPa', decimals: 0, pid: '0B', decode: (a) => a },
  timing: { label: 'Ignition timing advance', unit: '°', decimals: 1, pid: '0E', decode: (a) => a / 2 - 64 },
  stft: { label: 'Short-term fuel trim', unit: '%', decimals: 1, pid: '06', decode: trim },
  ltft: { label: 'Long-term fuel trim', unit: '%', decimals: 1, pid: '07', decode: trim },
  o2: { label: 'Oxygen sensor (before catalyst)', unit: 'V', decimals: 2, pid: '14', decode: (a) => a / 200 },
  oilTemp: { label: 'Engine oil temperature', unit: '°C', decimals: 0, pid: '5C', decode: (a) => a - 40 },
  fuelLevel: { label: 'Fuel level', unit: '%', decimals: 0, pid: '2F', decode: (a) => (a * 100) / 255 },
  ambient: { label: 'Outside air temperature', unit: '°C', decimals: 0, pid: '46', decode: (a) => a - 40 },
  baro: { label: 'Air pressure outside', unit: 'kPa', decimals: 0, pid: '33', decode: (a) => a },
  catTemp: { label: 'Catalytic converter temperature', unit: '°C', decimals: 0, pid: '3C', decode: (a, b) => word(a, b) / 10 - 40 },
  runTime: { label: 'Engine running time', unit: 's', decimals: 0, pid: '1F', decode: word },
  distSinceClear: { label: 'Distance since codes were cleared', unit: 'km', decimals: 0, pid: '31', decode: word },
  distWithMil: { label: 'Distance driven with warning light on', unit: 'km', decimals: 0, pid: '21', decode: word },
  warmups: { label: 'Engine warm-ups since codes were cleared', unit: '', decimals: 0, pid: '30', decode: (a) => a },
}

/** One of the car's built-in self-tests (readiness monitors). */
export interface Monitor {
  name: string
  /** What the test checks, in plain words. */
  checks: string
  complete: boolean
}

/** What the car's computer says about itself (mode 01 PID 01). */
export interface CarStatus {
  /** The check-engine warning light. */
  mil: boolean
  codeCount: number
  monitors: Monitor[]
}

/** The engine's own computer on a demo car: every self-test done except the fuel vapour test. */
export const DEMO_MONITORS: Monitor[] = [
  { name: 'Misfire', checks: 'Each cylinder fires properly', complete: true },
  { name: 'Fuel system', checks: 'The right amount of fuel is delivered', complete: true },
  { name: 'Components', checks: 'Sensors and wiring respond correctly', complete: true },
  { name: 'Catalytic converter', checks: 'The exhaust is being cleaned', complete: true },
  { name: 'Fuel vapour system', checks: 'No fuel vapour leaks from the tank', complete: false },
  { name: 'Oxygen sensors', checks: 'Exhaust oxygen is measured accurately', complete: true },
  { name: 'Oxygen sensor heaters', checks: 'The oxygen sensors warm up quickly', complete: true },
]
