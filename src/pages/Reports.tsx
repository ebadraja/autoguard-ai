import { format } from 'date-fns'
import { ClipboardList, Download, FileDown, FileStack, Gauge, Timer, type LucideIcon } from 'lucide-react'
import { useState } from 'react'
import { ReportPreview } from '../components/reports/ReportPreview'
import { ReportTypeCard } from '../components/reports/ReportTypeCard'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { ErrorBanner } from '../components/ui/ErrorBanner'
import { Pill } from '../components/ui/Pill'
import { Skeleton } from '../components/ui/Skeleton'
import { buildReport, fileName, reportCsv, REPORT_TITLE, saveCsv, type ReportType } from '../core/reports'
import { usePdfDownload } from '../hooks/usePdfDownload'
import { usePrefs } from '../store/usePrefs'
import { useSimulation } from '../store/useSimulation'

const TYPES: { id: ReportType; icon: LucideIcon; text: string }[] = [
  { id: 'summary', icon: Gauge, text: 'Sensor averages and problem counts on one page.' },
  { id: 'problems', icon: ClipboardList, text: 'Every problem found, with what each code means.' },
  { id: 'full', icon: FileStack, text: 'Everything above, plus the sensor reading log.' },
]

export function Reports() {
  const { session, latest, severities, faults, mode } = useSimulation()
  const units = usePrefs((s) => s.units)
  const [type, setType] = useState<ReportType>('problems')
  const [explanations, setExplanations] = useState(true)
  const [mechanicNotes, setMechanicNotes] = useState(false)
  const { busy, failed, download } = usePdfDownload()

  const build = () => (latest ? buildReport({ type, session, latest, severities, activeFaults: faults, units, explanations, mechanicNotes, source: mode }) : null)
  const data = build()

  const downloadPdf = () => {
    const report = build()
    if (report) void download(report)
  }

  const downloadCsv = () => {
    const report = build()
    if (report) saveCsv(reportCsv(type, report, session), fileName(report.title, 'csv'))
  }

  const options = [
    { label: 'Explain the problem codes', checked: explanations, set: setExplanations },
    { label: 'Add notes for the mechanic', checked: mechanicNotes, set: setMechanicNotes },
  ]

  return (
    <div className="flex flex-col gap-5 mobile:gap-4">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <h1 className="text-h1">Reports</h1>
        <Pill icon={Timer} iconClass="text-teal">
          Session started {format(session.startedAt, 'h:mm a')}, {latest ? session.readings.length : 0} readings
        </Pill>
      </div>
      {failed && <ErrorBanner message="The PDF could not be created." onRetry={downloadPdf} />}
      <div role="radiogroup" aria-label="Report type" className="grid grid-cols-3 gap-4 mobile:grid-cols-1 mobile:gap-3">
        {TYPES.map((t) => (
          <ReportTypeCard key={t.id} icon={t.icon} title={REPORT_TITLE[t.id]} text={t.text} selected={t.id === type} onSelect={() => setType(t.id)} />
        ))}
      </div>

      <Card className="sticky top-0 z-10 flex flex-wrap items-center gap-x-6 gap-y-3 !py-3 mobile:static">
        {options.map((o) => (
          <label key={o.label} className={`flex min-h-10 items-center gap-2 compact:min-h-12 ${type === 'summary' ? 'opacity-40' : 'cursor-pointer'}`}>
            <input type="checkbox" checked={o.checked} disabled={type === 'summary'} onChange={(e) => o.set(e.target.checked)} className="h-5 w-5 accent-[#1565C0]" />
            {o.label}
          </label>
        ))}
        <div className="ml-auto flex gap-3 mobile:ml-0 mobile:w-full mobile:gap-2 mobile:[&>button]:flex-1 mobile:[&>button]:px-2">
          <Button variant="secondary" icon={Download} disabled={!data} onClick={downloadCsv}>
            Download CSV
          </Button>
          <Button icon={FileDown} disabled={!data} busy={busy} onClick={downloadPdf}>
            Download PDF
          </Button>
        </div>
      </Card>

      <section aria-label="Preview" className="rounded-md border border-border bg-border p-6 mobile:p-2">
        {data ? <ReportPreview data={data} /> : <Skeleton className="mx-auto h-[520px] max-w-[820px]" />}
      </section>
    </div>
  )
}
