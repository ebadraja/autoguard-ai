import { FileDown } from 'lucide-react'
import { Link } from 'react-router-dom'
import { DTCSearch } from '../components/fault/DTCSearch'
import { FaultCard } from '../components/fault/FaultCard'
import { Button, buttonClass } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { EmptyState } from '../components/ui/EmptyState'
import { ErrorBanner } from '../components/ui/ErrorBanner'
import { CardSkeleton } from '../components/ui/Skeleton'
import { buildReport } from '../core/reports'
import { usePdfDownload } from '../hooks/usePdfDownload'
import { usePrefs } from '../store/usePrefs'
import { useSimulation } from '../store/useSimulation'

export function Fault() {
  const { faults, latest, severities, session } = useSimulation()
  const units = usePrefs((s) => s.units)
  const pdf = usePdfDownload()
  const saveSnapshot = () => {
    if (!latest) return
    void pdf.download(buildReport({ type: 'snapshot', session, latest, severities, activeFaults: faults, units, explanations: true, mechanicNotes: true }))
  }

  return (
    <div className="flex flex-col gap-6 mobile:gap-5">
      <div className="flex items-center justify-between gap-4 mobile:flex-wrap">
        <h1 className="text-h1">What’s Wrong With My Car?</h1>
        <Button variant="secondary" icon={FileDown} disabled={!latest} busy={pdf.busy} onClick={saveSnapshot}>
          Save PDF for mechanic
        </Button>
      </div>
      {pdf.failed && <ErrorBanner message="The PDF could not be created." onRetry={saveSnapshot} />}
      <section aria-labelledby="active-title" className="flex flex-col gap-4">
        <h2 id="active-title" className="flex items-center gap-3 text-h2">
          Problems found right now
          <span className={`flex h-7 min-w-7 items-center justify-center rounded-pill px-2 text-small font-bold ${faults.length > 0 ? 'bg-crit-solid text-white' : 'bg-border text-text'}`}>
            {faults.length}
          </span>
        </h2>
        {!latest ? (
          <CardSkeleton />
        ) : faults.length > 0 ? (
          faults.map((f) => <FaultCard key={f.dtc.code} dtc={f.dtc} live={f} />)
        ) : (
          <Card>
            <EmptyState
              art="road"
              title="Your car looks healthy"
              text="No problems right now. If something goes wrong, we will explain it here in plain English."
              action={
                <Link to="/" className={buttonClass('secondary')}>
                  View live readings
                </Link>
              }
            />
          </Card>
        )}
      </section>
      <DTCSearch />
    </div>
  )
}
