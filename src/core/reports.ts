import { format } from 'date-fns'
import { findDtc } from './dtc'
import { formatRange, formatValue, SEVERITY_LABEL, unitOf, type Units } from './format'
import { SENSORS } from './sensors'
import { describeEvent, type Session } from './session'
import { SENSOR_IDS, type ActiveFault, type AnomalyEvent, type DtcEntry, type PerSensor, type Reading, type Severity } from './types'

export type ReportType = 'summary' | 'problems' | 'full'

export const REPORT_TITLE: Record<ReportType | 'snapshot', string> = {
  summary: 'Quick Summary',
  problems: 'Problems Report',
  full: 'Full Report',
  snapshot: 'Pre-Diagnostic Snapshot',
}

/** Rows printed in a PDF. The CSV always holds everything. */
const MAX_PDF_EVENTS = 300
const MAX_LOG_ROWS = 40

export interface ReportData {
  type: ReportType | 'snapshot'
  source: 'demo' | 'car'
  title: string
  units: Units
  generatedAt: number
  startedAt: number
  readingCount: number
  counts: Record<'crit' | 'warn' | 'minor', number>
  eventCount: number
  sensors: { label: string; unit: string; current: string; average: string; min: string; max: string; range: string; status: Severity }[]
  events: AnomalyEvent[]
  faults: DtcEntry[]
  explanations: boolean
  mechanicNotes: boolean
  log: Reading[]
}

export interface ReportInput {
  type: ReportData['type']
  session: Session
  latest: Reading
  severities: PerSensor<Severity>
  activeFaults: ActiveFault[]
  units: Units
  explanations: boolean
  mechanicNotes: boolean
  source?: 'demo' | 'car'
}

export function countBySeverity(events: AnomalyEvent[]): ReportData['counts'] {
  const counts = { crit: 0, warn: 0, minor: 0 }
  for (const e of events) counts[e.severity] += 1
  return counts
}

function sample<T>(items: T[], max: number): T[] {
  if (items.length <= max) return items
  return Array.from({ length: max }, (_, i) => items[Math.round((i * (items.length - 1)) / (max - 1))]).filter((x) => x !== undefined)
}

export function buildReport({ type, session, latest, severities, activeFaults, units, explanations, mechanicNotes, source = 'demo' }: ReportInput): ReportData {
  const codes = type === 'snapshot' ? activeFaults.map((f) => f.dtc.code) : [...new Set(session.events.flatMap((e) => e.dtc ?? []))]
  return {
    type,
    title: REPORT_TITLE[type],
    source,
    units,
    generatedAt: Date.now(),
    startedAt: session.startedAt,
    readingCount: session.readings.length,
    counts: countBySeverity(session.events),
    eventCount: session.events.length,
    sensors: SENSOR_IDS.map((id) => {
      const s = session.stats[id]
      return {
        label: SENSORS[id].label,
        unit: unitOf(id, units),
        current: formatValue(id, latest.values[id], units),
        average: formatValue(id, s.sum / s.count, units),
        min: formatValue(id, s.min, units),
        max: formatValue(id, s.max, units),
        range: formatRange(id, units),
        status: severities[id],
      }
    }),
    events: type === 'problems' || type === 'full' ? session.events.slice(0, MAX_PDF_EVENTS) : [],
    faults: type === 'summary' ? [] : codes.flatMap((code) => findDtc(code) ?? []),
    explanations,
    mechanicNotes,
    log: type === 'full' ? sample(session.readings, MAX_LOG_ROWS) : [],
  }
}

const cell = (value: string | number) => {
  const text = String(value)
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}
const toCsv = (rows: (string | number)[][]) => rows.map((row) => row.map(cell).join(',')).join('\r\n') + '\r\n'
const plain = (text: string) => text.replace(/,/g, '')
const stamp = (at: number) => format(at, 'yyyy-MM-dd HH:mm:ss')

export function eventsCsv(events: AnomalyEvent[], units: Units): string {
  return toCsv([
    ['Time', 'What happened', 'Part of car', 'Sensor', 'Reading', 'Unit', 'Safe range', 'How serious', 'Problem code', 'Status'],
    ...events.map((e) => [
      stamp(e.at),
      describeEvent(e),
      SENSORS[e.sensor].part,
      SENSORS[e.sensor].label,
      plain(formatValue(e.sensor, e.value, units)),
      unitOf(e.sensor, units),
      formatRange(e.sensor, units),
      SEVERITY_LABEL[e.severity],
      e.dtc ?? '',
      e.status === 'active' ? 'Active' : 'Cleared',
    ]),
  ])
}

export function summaryCsv(data: ReportData): string {
  return toCsv([
    ['Sensor', 'Unit', 'Now', 'Average', 'Lowest', 'Highest', 'Safe range', 'Status'],
    ...data.sensors.map((s) => [s.label, s.unit, plain(s.current), plain(s.average), plain(s.min), plain(s.max), s.range, SEVERITY_LABEL[s.status]]),
  ])
}

/** Every stored reading, with any problem logged at that moment. */
export function readingsCsv(session: Session, units: Units): string {
  const problems = new Map<number, string[]>()
  for (const e of session.events) problems.set(e.at, [...(problems.get(e.at) ?? []), describeEvent(e)])
  return toCsv([
    ['Time', 'Driving time (s)', ...SENSOR_IDS.map((id) => `${SENSORS[id].label} (${unitOf(id, units)})`), 'Problems'],
    ...session.readings.map((r) => [
      stamp(r.at),
      r.driveSeconds,
      ...SENSOR_IDS.map((id) => plain(formatValue(id, r.values[id], units))),
      (problems.get(r.at) ?? []).join('; '),
    ]),
  ])
}

export function reportCsv(type: ReportType, data: ReportData, session: Session): string {
  if (type === 'summary') return summaryCsv(data)
  return type === 'problems' ? eventsCsv(session.events, data.units) : readingsCsv(session, data.units)
}

export const fileName = (kind: string, extension: 'csv' | 'pdf') =>
  `autoguard-${kind.toLowerCase().replace(/\s+/g, '-')}-${format(Date.now(), 'yyyy-MM-dd-HHmm')}.${extension}`

export function saveFile(content: Blob, name: string) {
  const url = URL.createObjectURL(content)
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

/** The byte order mark lets Excel show symbols such as °C correctly. */
export const saveCsv = (csv: string, name: string) => saveFile(new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' }), name)

/** The PDF library is large, so it loads only when first needed. */
export async function savePdf(data: ReportData): Promise<void> {
  const { renderReportPdf } = await import('../components/reports/ReportPdf')
  saveFile(await renderReportPdf(data), fileName(data.title, 'pdf'))
}
