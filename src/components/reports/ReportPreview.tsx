import { format } from 'date-fns'
import type { ReactNode } from 'react'
import { formatPkr, formatReading, formatUptime, SEVERITY_LABEL } from '../../core/format'
import type { ReportData } from '../../core/reports'
import { describeEvent } from '../../core/session'
import type { Severity } from '../../core/types'
import { Logo } from '../layout/Logo'

const MAX_ROWS = 6
const STATUS_TEXT: Record<Severity, string> = { good: 'text-[#2E7D32]', minor: 'text-[#4B5563]', warn: 'text-[#B45309]', crit: 'text-[#C62828]' }

const Status = ({ severity }: { severity: Severity }) => <span className={`font-semibold ${STATUS_TEXT[severity]}`}>{SEVERITY_LABEL[severity]}</span>

function Table({ head, rows }: { head: string[]; rows: { key: string | number; cells: ReactNode[] }[] }) {
  return (
    <div className="overflow-x-auto" tabIndex={0} role="group" aria-label="Table preview">
      <table className="w-full text-left text-small">
        <thead className="bg-[#0D1B2A] text-white">
          <tr>
            {head.map((h) => (
              <th key={h} scope="col" className="whitespace-nowrap px-3 py-2 font-semibold">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={row.key} className={i % 2 ? 'bg-[#F8F9FB]' : ''}>
              {row.cells.map((c, j) => (
                <td key={j} className="whitespace-nowrap px-3 py-1.5 tabular-nums">
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/** On-screen version of the PDF. It stays light in both themes because paper does. */
export function ReportPreview({ data }: { data: ReportData }) {
  const { counts, units } = data
  const more = (total: number, name: string) => total > MAX_ROWS && <p className="mt-1 text-small text-[#4B5563]">And {total - MAX_ROWS} more {name} in the download.</p>
  const tiles: [string, string][] = [
    ['Session started', format(data.startedAt, 'd MMM yyyy, h:mm a')],
    ['Session length', formatUptime(data.generatedAt - data.startedAt)],
    ['Stop Now', String(counts.crit)],
    ['Watch Out', String(counts.warn)],
    ['Minor', String(counts.minor)],
  ]
  return (
    <article aria-label={`${data.title} preview`} className="mx-auto w-full max-w-[820px] overflow-hidden rounded-sm bg-white text-[#0D1B2A] shadow-lg">
      <header className="flex items-center justify-between bg-[#0D1B2A] px-8 py-4 text-white mobile:px-4">
        <Logo size="sm" onDark />
        <span className="font-semibold">{data.title}</span>
      </header>
      <div className="flex flex-col gap-5 p-8 mobile:p-4">
        <dl className="grid grid-cols-[2fr_2fr_1fr_1fr_1fr] gap-3 mobile:grid-cols-2">
          {tiles.map(([label, value]) => (
            <div key={label} className="rounded-sm border border-[#E5E7EB] px-3 py-2">
              <dt className="text-small text-[#4B5563]">{label}</dt>
              <dd className="whitespace-nowrap font-bold tabular-nums mobile:whitespace-normal">{value}</dd>
            </div>
          ))}
        </dl>

        <section>
          <h3 className="mb-2 text-h3">Sensor summary</h3>
          <Table
            head={['Sensor', 'Average', 'Lowest', 'Highest', 'Safe range', 'Status now']}
            rows={data.sensors.map((s) => ({
              key: s.label,
              cells: [<span className="font-semibold">{s.label}</span>, `${s.average} ${s.unit}`, `${s.min} ${s.unit}`, `${s.max} ${s.unit}`, s.range, <Status severity={s.status} />],
            }))}
          />
        </section>

        {data.type !== 'summary' && (
          <section>
            <h3 className="mb-2 text-h3">Problems found ({data.eventCount})</h3>
            {data.events.length === 0 ? (
              <p className="text-[#4B5563]">No problems were found in this session.</p>
            ) : (
              <>
                <Table
                  head={['Time', 'What happened', 'Reading', 'Code', 'How serious']}
                  rows={data.events.slice(0, MAX_ROWS).map((e) => ({
                    key: e.id,
                    cells: [format(e.at, 'h:mm:ss a'), describeEvent(e), formatReading(e.sensor, e.value, units), e.dtc ?? '-', <Status severity={e.severity} />],
                  }))}
                />
                {more(data.eventCount, 'problems')}
              </>
            )}
          </section>
        )}

        {data.faults.length > 0 && (data.explanations || data.mechanicNotes) && (
          <section>
            <h3 className="mb-2 text-h3">What the problem codes mean</h3>
            <div className="flex flex-col gap-3">
              {data.faults.map((f) => (
                <div key={f.code} className="rounded-sm border border-[#E5E7EB] p-4">
                  <p className="flex justify-between gap-3 font-bold">
                    {f.title}
                    <span className="font-mono text-mono">{f.code}</span>
                  </p>
                  {data.explanations && (
                    <>
                      <p>{f.plain}</p>
                      <p className="mt-1">
                        <span className="font-semibold">What to do: </span>
                        {f.action}
                      </p>
                      <p className="mt-1">
                        <span className="font-semibold">Rough repair cost: </span>
                        {formatPkr(f.costMin, f.costMax)}
                      </p>
                    </>
                  )}
                  {data.mechanicNotes && (
                    <div className="mt-2 rounded-sm bg-[#F8F9FB] p-3">
                      <p className="font-semibold">For the mechanic</p>
                      <p>{f.technical}</p>
                      <p>{f.mechanicNote}</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {data.type === 'full' && (
          <section>
            <h3 className="mb-2 text-h3">Reading log</h3>
            <p className="text-[#4B5563]">
              The PDF adds a table of {data.log.length} evenly spaced readings. The CSV has all {data.readingCount}.
            </p>
          </section>
        )}
        <footer className="border-t border-[#E5E7EB] pt-3 text-small text-[#4B5563]">{data.source === 'car' ? 'Live readings from the car.' : 'Simulated sensor data at 10× driving time.'}</footer>
      </div>
    </article>
  )
}
