import { Circle, Document, Font, Page, Path, StyleSheet, Svg, Text, View, pdf } from '@react-pdf/renderer'
import { format } from 'date-fns'
import { formatPkr, formatReading, formatUptime, formatValue, SEVERITY_LABEL } from '../../core/format'
import type { ReportData } from '../../core/reports'
import { SENSORS } from '../../core/sensors'
import { describeEvent } from '../../core/session'
import { SENSOR_IDS, type Severity } from '../../core/types'

Font.register({
  family: 'Inter',
  fonts: [
    { src: '/fonts/inter-latin-400-normal.woff', fontWeight: 400 },
    { src: '/fonts/inter-latin-600-normal.woff', fontWeight: 600 },
    { src: '/fonts/inter-latin-700-normal.woff', fontWeight: 700 },
  ],
})
Font.register({ family: 'Mono', src: '/fonts/jetbrains-mono-latin-500-normal.woff' })
Font.registerHyphenationCallback((word) => [word])

const NAVY = '#0D1B2A'
const MUTED = '#4B5563'
const STATUS: Record<Severity, string> = { good: '#2E7D32', minor: '#4B5563', warn: '#B45309', crit: '#C62828' }

const s = StyleSheet.create({
  page: { fontFamily: 'Inter', fontSize: 9, color: NAVY, paddingTop: 84, paddingBottom: 48, paddingHorizontal: 36, lineHeight: 1.45 },
  band: { position: 'absolute', top: 0, left: 0, right: 0, height: 60, paddingHorizontal: 36, backgroundColor: NAVY, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  brandText: { color: '#FFFFFF', fontSize: 14, fontWeight: 700 },
  bandTitle: { color: '#FFFFFF', fontSize: 11, fontWeight: 600 },
  footer: { position: 'absolute', top: 806, left: 36, right: 36, flexDirection: 'row', justifyContent: 'space-between', fontSize: 7.5, color: MUTED },
  h2: { fontSize: 12, fontWeight: 700, marginTop: 14, marginBottom: 6 },
  meta: { flexDirection: 'row', gap: 10 },
  tile: { flex: 1, borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 4, padding: 8 },
  tileLabel: { fontSize: 7.5, color: MUTED },
  tileValue: { fontSize: 11, fontWeight: 700 },
  head: { flexDirection: 'row', backgroundColor: NAVY, color: '#FFFFFF', fontWeight: 600, fontSize: 8, paddingVertical: 5, paddingHorizontal: 6 },
  row: { flexDirection: 'row', fontSize: 8, paddingVertical: 4, paddingHorizontal: 6, borderBottomWidth: 0.5, borderBottomColor: '#E5E7EB' },
  fault: { borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 4, padding: 10, marginBottom: 8 },
  faultHead: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 3 },
  faultTitle: { fontSize: 10.5, fontWeight: 700 },
  bold: { fontWeight: 600 },
  mono: { fontFamily: 'Mono', fontSize: 9 },
  note: { marginTop: 5, padding: 7, backgroundColor: '#F8F9FB', borderRadius: 4 },
  muted: { color: MUTED },
})

interface Cell {
  text: string
  color?: string
  bold?: boolean
}

function Table({ columns, rows }: { columns: { label: string; flex: number }[]; rows: Cell[][] }) {
  return (
    <View>
      <View style={s.head} fixed>
        {columns.map((c) => (
          <Text key={c.label} style={{ flex: c.flex, paddingRight: 4 }}>
            {c.label}
          </Text>
        ))}
      </View>
      {rows.map((row, i) => (
        <View key={i} style={[s.row, i % 2 ? { backgroundColor: '#F8F9FB' } : {}]} wrap={false}>
          {row.map((c, j) => (
            <Text key={j} style={{ flex: columns[j]?.flex ?? 1, paddingRight: 4, color: c.color ?? NAVY, fontWeight: c.bold ? 600 : 400 }}>
              {c.text}
            </Text>
          ))}
        </View>
      ))}
    </View>
  )
}

function Mark() {
  return (
    <Svg width={25} height={28} viewBox="0 0 64 72">
      <Path d="M32 3 58 12v22c0 18-12 29-26 35C18 63 6 52 6 34V12Z" fill="#1565C0" stroke="#4FA8E8" strokeWidth={2} />
      <Path d="M20 41l4-9q1-2 3-2h10q2 0 3 2l4 9q3 1 3 4v7q0 1-1 1h-3q-1 0-1-1v-2H22v2q0 1-1 1h-3q-1 0-1-1v-7q0-3 3-4Z" fill="#FFFFFF" />
      <Path d="M27 33.5h10l2.4 6.5H24.6Z" fill="#1565C0" />
      <Circle cx={22.2} cy={45.3} r={1.7} fill="#1565C0" />
      <Circle cx={41.8} cy={45.3} r={1.7} fill="#1565C0" />
    </Svg>
  )
}

function ReportDocument({ data }: { data: ReportData }) {
  const { type, counts, units } = data
  const snapshot = type === 'snapshot'
  const tiles: [string, string][] = [
    ['Session started', format(data.startedAt, 'd MMM yyyy, h:mm a')],
    ['Session length', formatUptime(data.generatedAt - data.startedAt)],
    ['Stop Now', String(counts.crit)],
    ['Watch Out', String(counts.warn)],
    ['Minor', String(counts.minor)],
  ]
  const status = (severity: Severity): Cell => ({ text: SEVERITY_LABEL[severity], color: STATUS[severity], bold: true })

  return (
    <Document title={`AutoGuard AI ${data.title}`} author="AutoGuard AI">
      <Page size="A4" style={s.page}>
        <View style={s.band} fixed>
          <View style={s.brand}>
            <Mark />
            <Text style={s.brandText}>AutoGuard AI</Text>
          </View>
          <Text style={s.bandTitle}>{data.title}</Text>
        </View>

        <View style={s.footer} fixed>
          <Text>{data.source === 'car' ? 'Live readings from the car.' : 'Simulated sensor data at 10x driving time.'} Created {format(data.generatedAt, 'd MMM yyyy, h:mm a')}.</Text>
          <Text render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`} />
        </View>

        <View style={s.meta}>
          {tiles.map(([label, value]) => (
            <View key={label} style={[s.tile, { flexGrow: label === 'Session started' ? 2.6 : 1 }]}>
              <Text style={s.tileLabel}>{label}</Text>
              <Text style={s.tileValue}>{value}</Text>
            </View>
          ))}
        </View>

        <Text style={s.h2}>{snapshot ? 'Sensor readings right now' : 'Sensor summary'}</Text>
        <Table
          columns={
            snapshot
              ? [
                  { label: 'Sensor', flex: 3 },
                  { label: 'Now', flex: 2 },
                  { label: 'Safe range', flex: 3 },
                  { label: 'Status', flex: 2 },
                ]
              : [
                  { label: 'Sensor', flex: 3 },
                  { label: 'Average', flex: 2 },
                  { label: 'Lowest', flex: 2 },
                  { label: 'Highest', flex: 2 },
                  { label: 'Safe range', flex: 3 },
                  { label: 'Status now', flex: 2 },
                ]
          }
          rows={data.sensors.map((x) => {
            const unit = (v: string): Cell => ({ text: `${v} ${x.unit}` })
            return snapshot
              ? [{ text: x.label, bold: true }, unit(x.current), { text: x.range }, status(x.status)]
              : [{ text: x.label, bold: true }, unit(x.average), unit(x.min), unit(x.max), { text: x.range }, status(x.status)]
          })}
        />

        {(type === 'problems' || type === 'full') && (
          <>
            <Text style={s.h2}>Problems found ({data.eventCount})</Text>
            {data.events.length === 0 ? (
              <Text style={s.muted}>No problems were found in this session.</Text>
            ) : (
              <Table
                columns={[
                  { label: 'Time', flex: 2 },
                  { label: 'What happened', flex: 5 },
                  { label: 'Reading', flex: 2 },
                  { label: 'Safe range', flex: 3 },
                  { label: 'Code', flex: 1.4 },
                  { label: 'How serious', flex: 2 },
                ]}
                rows={data.events.map((e) => [
                  { text: format(e.at, 'h:mm:ss a') },
                  { text: describeEvent(e) },
                  { text: formatReading(e.sensor, e.value, units) },
                  { text: data.sensors[SENSOR_IDS.indexOf(e.sensor)]?.range ?? '' },
                  { text: e.dtc ?? '-' },
                  status(e.severity),
                ])}
              />
            )}
            {data.eventCount > data.events.length && <Text style={s.muted}>Showing the latest {data.events.length}. The CSV file has them all.</Text>}
          </>
        )}

        {data.faults.length > 0 && (data.explanations || data.mechanicNotes) && (
          <>
            <Text style={s.h2}>{snapshot ? 'Active problems' : 'What the problem codes mean'}</Text>
            {data.faults.map((f) => (
              <View key={f.code} style={s.fault} wrap={false}>
                <View style={s.faultHead}>
                  <Text style={s.faultTitle}>{f.title}</Text>
                  <Text style={s.mono}>{f.code}</Text>
                </View>
                {data.explanations && (
                  <>
                    <Text>{f.plain}</Text>
                    <Text style={{ marginTop: 3 }}>
                      <Text style={s.bold}>What to do: </Text>
                      {f.action}
                    </Text>
                    <Text style={{ marginTop: 3 }}>
                      <Text style={s.bold}>Rough repair cost: </Text>
                      {formatPkr(f.costMin, f.costMax)}
                    </Text>
                  </>
                )}
                {data.mechanicNotes && (
                  <View style={s.note}>
                    <Text style={s.bold}>For the mechanic</Text>
                    <Text>{f.technical}</Text>
                    <Text>{f.mechanicNote}</Text>
                  </View>
                )}
              </View>
            ))}
          </>
        )}
        {snapshot && data.faults.length === 0 && (
          <>
            <Text style={s.h2}>Active problems</Text>
            <Text>None. No sensor has reached a warning level at this moment.</Text>
          </>
        )}

        {data.log.length > 0 && (
          <>
            <Text style={s.h2} minPresenceAhead={120}>
              Reading log
            </Text>
            <Text style={[s.muted, { marginBottom: 4 }]}>
              {data.log.length} of {data.readingCount} readings, evenly spaced. The CSV file has every reading.
            </Text>
            <Table
              columns={[{ label: 'Time', flex: 2 }, ...SENSOR_IDS.map((id, i) => ({ label: `${SENSORS[id].label.replace('Engine ', '').replace('Vehicle ', '')} (${data.sensors[i]?.unit})`, flex: 2 }))]}
              rows={data.log.map((r) => [{ text: format(r.at, 'h:mm:ss a') }, ...SENSOR_IDS.map((id) => ({ text: formatValue(id, r.values[id], units) }))])}
            />
          </>
        )}

      </Page>
    </Document>
  )
}

export const renderReportPdf = (data: ReportData): Promise<Blob> => pdf(<ReportDocument data={data} />).toBlob()
