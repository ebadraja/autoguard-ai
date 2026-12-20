import { format } from 'date-fns'
import { ArrowDown, ArrowUp, ChevronDown, ChevronLeft, ChevronRight, ChevronsUpDown } from 'lucide-react'
import { Fragment, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { findDtc } from '../../core/dtc'
import { formatRange, formatReading } from '../../core/format'
import { SENSORS, SEVERITY_RANK } from '../../core/sensors'
import { adviceFor, describeEvent } from '../../core/session'
import type { AnomalyEvent } from '../../core/types'
import { usePrefs } from '../../store/usePrefs'
import { Badge } from '../ui/Badge'
import { Button, buttonClass } from '../ui/Button'

const PAGE_SIZE = 10

type SortKey = 'time' | 'what' | 'part' | 'severity' | 'status'
const COMPARE: Record<SortKey, (a: AnomalyEvent, b: AnomalyEvent) => number> = {
  time: (a, b) => a.id - b.id,
  what: (a, b) => describeEvent(a).localeCompare(describeEvent(b)),
  part: (a, b) => SENSORS[a.sensor].part.localeCompare(SENSORS[b.sensor].part),
  severity: (a, b) => SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity],
  status: (a, b) => a.status.localeCompare(b.status),
}

const COLUMNS: { label: string; sort?: SortKey; className?: string }[] = [
  { label: 'Time', sort: 'time' },
  { label: 'What happened', sort: 'what' },
  { label: 'Part of car', sort: 'part', className: 'compact:hidden' },
  { label: 'Reading', className: 'mobile:hidden' },
  { label: 'Safe range', className: 'compact:hidden' },
  { label: 'How serious', sort: 'severity' },
  { label: 'Status', sort: 'status', className: 'mobile:hidden' },
  { label: 'Action', className: 'mobile:hidden' },
]

export function ProblemsTable({ events }: { events: AnomalyEvent[] }) {
  const units = usePrefs((s) => s.units)
  const [sort, setSort] = useState<{ key: SortKey; ascending: boolean }>({ key: 'time', ascending: false })
  const [page, setPage] = useState(0)
  const [openId, setOpenId] = useState<number | null>(null)

  const sorted = useMemo(() => {
    const direction = sort.ascending ? 1 : -1
    return [...events].sort((a, b) => direction * COMPARE[sort.key](a, b) || b.id - a.id)
  }, [events, sort])

  const pages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE))
  const current = Math.min(page, pages - 1)
  const rows = sorted.slice(current * PAGE_SIZE, (current + 1) * PAGE_SIZE)

  return (
    <>
      <table className="w-full border-collapse text-left">
        <thead className="bg-navy text-white">
          <tr>
            {COLUMNS.map(({ label, sort: key, className = '' }) => {
              const active = key && sort.key === key
              const Icon = !active ? ChevronsUpDown : sort.ascending ? ArrowUp : ArrowDown
              return (
                <th key={label} scope="col" className={`px-4 text-small font-semibold mobile:px-2 ${className}`} aria-sort={active ? (sort.ascending ? 'ascending' : 'descending') : undefined}>
                  {key ? (
                    <button
                      type="button"
                      className="flex h-11 items-center gap-1 whitespace-nowrap lcd:h-12 mobile:whitespace-normal mobile:text-left focus-visible:outline-offset-[-2px]"
                      onClick={() => {
                        setSort({ key, ascending: active ? !sort.ascending : false })
                        setPage(0)
                      }}
                    >
                      {label}
                      <Icon size={16} aria-hidden="true" className={active ? '' : 'opacity-60'} />
                    </button>
                  ) : (
                    label
                  )}
                </th>
              )
            })}
          </tr>
        </thead>
        <tbody>
          {rows.map((e, i) => {
            const open = openId === e.id
            const dtc = e.dtc ? findDtc(e.dtc) : undefined
            const toggle = () => setOpenId(open ? null : e.id)
            return (
              <Fragment key={e.id}>
                <tr onClick={toggle} className={`cursor-pointer border-t border-border hover:bg-border ${i % 2 ? 'bg-bg-alt' : ''}`}>
                  <td className="whitespace-nowrap px-4 py-3 font-mono text-mono mobile:px-2">
                    {format(e.at, 'h:mm:ss')}
                    <span className="mobile:block"> {format(e.at, 'a')}</span>
                  </td>
                  <td className="px-4 font-medium mobile:px-2 mobile:py-3">{describeEvent(e)}</td>
                  <td className="px-4 compact:hidden">{SENSORS[e.sensor].part}</td>
                  <td className="whitespace-nowrap px-4 tabular-nums mobile:hidden">{formatReading(e.sensor, e.value, units)}</td>
                  <td className="whitespace-nowrap px-4 text-text-faint compact:hidden">{formatRange(e.sensor, units)}</td>
                  <td className="px-4 mobile:px-2">
                    <Badge severity={e.severity} />
                  </td>
                  <td className="px-4 mobile:hidden">{e.status === 'active' ? <span className="font-semibold">Active</span> : <span className="text-text-faint">Cleared</span>}</td>
                  <td className="px-4 mobile:hidden">
                    <button
                      type="button"
                      aria-expanded={open}
                      aria-label={`Details: ${describeEvent(e)}, ${format(e.at, 'h:mm:ss a')}`}
                      onClick={(click) => {
                        click.stopPropagation()
                        toggle()
                      }}
                      className="flex h-10 items-center gap-1 whitespace-nowrap rounded-md font-semibold text-accent-text lcd:h-12"
                    >
                      Details
                      <ChevronDown size={16} className={`transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
                    </button>
                  </td>
                </tr>
                {open && (
                  <tr className="border-t border-border bg-bg-alt">
                    <td colSpan={COLUMNS.length} className="p-5 mobile:p-4">
                      <div className="flex items-end justify-between gap-6 mobile:flex-col mobile:items-start mobile:gap-3">
                        <div className="max-w-3xl">
                          <p>{dtc?.plain ?? (e.kind === 'spike' ? 'This reading changed much faster than usual, but stayed inside its safe range.' : 'This reading is just outside its normal range.')}</p>
                          <p className="mt-2">
                            <span className="font-semibold">What to do: </span>
                            {adviceFor(e)}
                          </p>
                          <p className="mt-2 text-text-faint">
                            {SENSORS[e.sensor].label}: {formatReading(e.sensor, e.value, units)}. Safe range {formatRange(e.sensor, units)}.{dtc && ` Problem code ${dtc.code}.`}
                          </p>
                        </div>
                        {dtc && (
                          <Link to={`/faults?code=${dtc.code}`} className={buttonClass('secondary')}>
                            Open full details →
                          </Link>
                        )}
                      </div>
                    </td>
                  </tr>
                )}
              </Fragment>
            )
          })}
        </tbody>
      </table>
      <div className="flex items-center justify-between gap-3 border-t border-border px-4 py-3">
        <p className="text-text-muted">
          {current * PAGE_SIZE + 1} to {current * PAGE_SIZE + rows.length} of {sorted.length}
        </p>
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" icon={ChevronLeft} disabled={current === 0} onClick={() => setPage(current - 1)}>
            Previous
          </Button>
          <Button variant="secondary" size="sm" disabled={current >= pages - 1} onClick={() => setPage(current + 1)}>
            Next
            <ChevronRight size={16} strokeWidth={2.5} aria-hidden="true" />
          </Button>
        </div>
      </div>
    </>
  )
}
