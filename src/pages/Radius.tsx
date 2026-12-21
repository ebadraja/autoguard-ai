import { RefreshCw } from 'lucide-react'
import { useCallback, useMemo, useState } from 'react'
import { LocationButton, LocationNote } from '../components/radius/LocationButton'
import { NearbyList } from '../components/radius/NearbyList'
import { RadiusCard } from '../components/radius/RadiusCard'
import { RadiusMap } from '../components/radius/RadiusMap'
import { WhyCard } from '../components/radius/WhyCard'
import { Button } from '../components/ui/Button'
import { ProblemBanner } from '../components/ui/ProblemBanner'
import { CardSkeleton, Skeleton } from '../components/ui/Skeleton'
import { placesFrom, suggestPlaces } from '../core/places'
import { useLocation } from '../store/useLocation'
import { useNow } from '../hooks/useNow'
import { useSimulation } from '../store/useSimulation'

function LastUpdated({ at }: { at: number }) {
  const seconds = Math.max(0, Math.round((useNow() - at) / 1000))
  return (
    <p className="text-text-muted">
      Last updated {seconds} {seconds === 1 ? 'second' : 'seconds'} ago
    </p>
  )
}

export function Radius() {
  const radius = useSimulation((s) => s.radius)
  const recalculate = useSimulation((s) => s.recalculate)
  const [selected, setSelected] = useState<{ id: string; count: number } | null>(null)
  const select = useCallback((id: string) => setSelected((prev) => ({ id, count: (prev?.count ?? 0) + 1 })), [])

  const origin = useLocation((s) => s.origin)
  const all = useMemo(() => placesFrom(origin), [origin])
  const state = radius?.state
  const sensor = radius?.cause?.sensor
  // Only the state and the faulty sensor affect the suggestions, not every new reading.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const places = useMemo(() => (radius ? suggestPlaces(radius, all) : []), [state, sensor, all])

  return (
    <div className="flex flex-col gap-5 mobile:gap-4">
      <div className="flex flex-wrap items-center justify-between gap-4 mobile:gap-3">
        <div>
          <h1 className="text-h1">Safe Drive Radius</h1>
          {radius ? <LastUpdated at={radius.at} /> : <Skeleton className="mt-1 h-4 w-44" />}
        </div>
        <div className="flex gap-3 mobile:w-full mobile:[&>button]:flex-1">
          <LocationButton />
          <Button variant="secondary" icon={RefreshCw} onClick={recalculate} disabled={!radius}>
            Recalculate
          </Button>
        </div>
      </div>
      <LocationNote />
      <ProblemBanner criticalOnly links={[{ to: '/faults', label: 'What’s wrong?' }]} />

      <div className="grid grid-cols-[minmax(0,1fr)_380px] gap-5 lcd:grid-cols-[minmax(0,1fr)_360px] lcd:gap-4 mobile:grid-cols-1">
        <section aria-label="Map" className="min-h-[560px] lcd:sticky lcd:top-0 lcd:h-[300px] lcd:min-h-0 lcd:self-start mobile:order-2 mobile:h-[380px] mobile:min-h-0">
          {radius ? <RadiusMap radius={radius} places={all} suggested={places} selected={selected} /> : <Skeleton className="h-full !rounded-md" />}
        </section>
        <div className="flex flex-col gap-4 mobile:contents">
          {radius ? (
            <>
              <RadiusCard radius={radius} />
              <div className="flex flex-col gap-4 mobile:order-3">
                <WhyCard radius={radius} />
                <NearbyList radius={radius} places={places} onSelect={select} />
              </div>
            </>
          ) : (
            <>
              <CardSkeleton />
              <CardSkeleton />
              <CardSkeleton />
            </>
          )}
        </div>
      </div>
      <p className="rounded-md border border-border bg-surface px-5 py-3 text-text-muted">
        This is our best guess. If your car feels unsafe to drive, stop right away, even if this number says you can keep going.
      </p>
    </div>
  )
}
