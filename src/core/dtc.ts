import database from '../data/dtc-database.json'
import { SEVERITY_RANK } from './sensors'
import { SENSOR_IDS, type ActiveFault, type DtcCategory, type DtcEntry, type PerSensor, type SensorId, type Severity } from './types'

export const DTC_DATABASE = database as DtcEntry[]
const byCode = new Map(DTC_DATABASE.map((e) => [e.code, e]))

/** The code a car would raise when each sensor reaches Watch Out or Stop Now. */
const SENSOR_CODE: PerSensor<string | null> = {
  coolant: 'P0217',
  oil: 'P0524',
  rpm: 'P0219',
  speed: null,
  load: 'P0101',
  intake: 'P0111',
  maf: 'P0101',
  battery: 'P0562',
}

export function codeFor(sensor: SensorId, severity: Severity): string | null {
  return severity === 'warn' || severity === 'crit' ? SENSOR_CODE[sensor] : null
}

export const findDtc = (code: string): DtcEntry | undefined => byCode.get(code.trim().toUpperCase())

const PREFIXES: Record<string, { system: string; category: DtcCategory }> = {
  P: { system: 'engine or gearbox', category: 'engine' },
  B: { system: 'body, such as airbags, doors or lights', category: 'electrical' },
  C: { system: 'chassis, such as brakes or steering', category: 'drivetrain' },
  U: { system: 'network that lets the car’s computers talk to each other', category: 'electrical' },
}

/** General guidance for a valid code that is not in the database. */
export function genericDtc(input: string): DtcEntry | null {
  const code = input.trim().toUpperCase()
  const prefix = PREFIXES[code[0] ?? '']
  if (!/^[PBCU][0-3][0-9A-F]{3}$/.test(code) || !prefix) return null
  return {
    code,
    category: prefix.category,
    technical: 'Code not in the local database',
    title: `${code} is not in our list, but we can tell you a little`,
    plain: `The first letter tells us it comes from the car’s ${prefix.system}.`,
    severity: 'WARNING',
    safeToDrive: true,
    urgency: 'THIS_WEEK',
    causes: ['A worn or faulty part', 'A loose or damaged wire', 'A faulty sensor'],
    action: 'Drive gently and ask a mechanic to read this code. Stop if the car feels unsafe.',
    costMin: 1500,
    costMax: 5000,
    part: 'Needs a mechanic to confirm',
    mechanicNote: `Stored code ${code}. Please look up the manufacturer definition and test the related circuit before replacing parts.`,
  }
}

export function searchDtc(query: string): DtcEntry[] {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean)
  if (words.length === 0) return []
  const matches = DTC_DATABASE.filter((e) => {
    const text = [e.code, e.title, e.plain, e.technical, e.part, ...e.causes].join(' ').toLowerCase()
    return words.every((w) => text.includes(w))
  })
  if (matches.length > 0) return matches
  const generic = genericDtc(query)
  return generic ? [generic] : []
}

/** Current faults, worst first, one per code. */
export function activeFaults(values: PerSensor<number>, severities: PerSensor<Severity>): ActiveFault[] {
  const seen = new Set<string>()
  return SENSOR_IDS.flatMap((sensor): ActiveFault[] => {
    const severity = severities[sensor]
    const code = codeFor(sensor, severity)
    const dtc = code ? findDtc(code) : undefined
    return dtc && (severity === 'warn' || severity === 'crit') ? [{ sensor, value: values[sensor], severity, dtc }] : []
  })
    .sort((a, b) => SEVERITY_RANK[b.severity] - SEVERITY_RANK[a.severity])
    .filter((f) => !seen.has(f.dtc.code) && seen.add(f.dtc.code))
}
