import { Download } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { anomalyRate } from '../components/dashboard/SessionStrip'
import { DEMO_SCALE } from '../core/sensors'
import { FilterBar, NO_FILTERS, applyFilters } from '../components/history/FilterBar'
import { ProblemsTable } from '../components/history/ProblemsTable'
import { SummaryTiles } from '../components/history/SummaryTiles'
import { Button, buttonClass } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { EmptyState } from '../components/ui/EmptyState'
import { TableSkeleton } from '../components/ui/Skeleton'
import { eventsCsv, fileName, saveCsv } from '../core/reports'
import { usePrefs } from '../store/usePrefs'
import { useSimulation } from '../store/useSimulation'

export function History() {
  const { events, status, session, latest, mode } = useSimulation()
  const units = usePrefs((s) => s.units)
  const [filters, setFilters] = useState(NO_FILTERS)
  // `latest` re-applies the time range as the session moves on.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const shown = useMemo(() => applyFilters(events, filters), [events, filters, latest])

  return (
    <div className="flex flex-col gap-5 mobile:gap-4">
      <div className="flex items-center justify-between gap-4 mobile:flex-wrap">
        <div>
          <h1 className="text-h1">Problems History</h1>
          <p className="text-text-muted">{anomalyRate(events.length, (latest?.at ?? session.startedAt) - session.startedAt, mode === 'car' ? 1 : DEMO_SCALE)} problems per driving hour</p>
        </div>
        <Button icon={Download} disabled={shown.length === 0} onClick={() => saveCsv(eventsCsv(shown, units), fileName('problems', 'csv'))}>
          Download CSV
        </Button>
      </div>
      <SummaryTiles events={events} />
      <Card as="section" padded={false} className="overflow-hidden" aria-label="Problems">
        {status === 'loading' ? (
          <TableSkeleton />
        ) : events.length === 0 ? (
          <EmptyState
            art="clear"
            title="No problems so far"
            text="Anything we detect during this session will be listed here."
            action={
              <Link to="/" className={buttonClass('secondary')}>
                Go to the dashboard
              </Link>
            }
          />
        ) : (
          <>
            <FilterBar filters={filters} onChange={setFilters} />
            {shown.length > 0 ? (
              <ProblemsTable events={shown} />
            ) : (
              <EmptyState
                compact
                art="search"
                title="Nothing matches these filters"
                text="Try a wider time range or a different sensor."
                action={
                  <Button variant="secondary" onClick={() => setFilters(NO_FILTERS)}>
                    Clear filters
                  </Button>
                }
              />
            )}
          </>
        )}
      </Card>
    </div>
  )
}
