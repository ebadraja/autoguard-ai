import { formatDistance, formatMinutes } from '../../core/format'
import { PLACE_LABEL, isReachable, type Place } from '../../core/places'
import type { RadiusResult } from '../../core/types'
import { usePrefs } from '../../store/usePrefs'
import { Card } from '../ui/Card'
import { PLACE_COLOR, PLACE_ICON } from './placeIcons'

interface NearbyListProps {
  radius: RadiusResult
  places: Place[]
  onSelect: (id: string) => void
}

export function NearbyList({ radius, places, onSelect }: NearbyListProps) {
  const units = usePrefs((s) => s.units)
  const walking = radius.state === 'passed'
  return (
    <Card as="section" padded={false} className="overflow-hidden">
      <div className="px-5 pb-2 pt-4">
        <h2 className="text-h3">{walking ? 'Nearest help on foot' : 'Places to stop nearby'}</h2>
      </div>
      <ul>
        {places.map((p) => {
          const Icon = PLACE_ICON[p.type]
          const tooFar = radius.state === 'approaching' && !isReachable(p, radius.km)
          return (
            <li key={p.id} className="border-t border-border">
              <button
                type="button"
                onClick={() => onSelect(p.id)}
                className="flex min-h-14 w-full items-center gap-3 px-5 py-2 text-left hover:bg-bg-alt focus-visible:outline-offset-[-2px]"
              >
                <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-pill text-white ${PLACE_COLOR[p.type]}`}>
                  <Icon size={16} strokeWidth={2.5} aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{p.name}</span>
                  <span className={`block truncate text-small ${tooFar ? 'text-crit-fg' : 'text-text-muted'}`}>
                    {tooFar ? 'Too far to reach safely' : `${PLACE_LABEL[p.type]}, ${p.address}`}
                  </span>
                </span>
                <span className="shrink-0 text-right">
                  <span className="block font-semibold tabular-nums">{formatDistance(p.km, units)}</span>
                  <span className="block text-small text-text-muted">
                    {formatMinutes(walking ? p.walkMinutes : p.driveMinutes)} {walking ? 'walk' : 'drive'}
                  </span>
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    </Card>
  )
}
