import { LocateFixed, LocateOff } from 'lucide-react'
import { useLocation } from '../../store/useLocation'
import { Button } from '../ui/Button'

export function LocationButton() {
  const { status, startLive, showDemo } = useLocation()
  return status === 'demo' ? (
    <Button variant="secondary" icon={LocateFixed} onClick={startLive}>
      Use my location
    </Button>
  ) : (
    <Button variant="secondary" icon={LocateOff} busy={status === 'locating'} onClick={showDemo}>
      {status === 'locating' ? 'Finding you…' : 'Use demo location'}
    </Button>
  )
}

/** Which location the screen is using, and why live location is not in use if it was asked for. */
export function LocationNote() {
  const { status, accuracy, notice } = useLocation()
  if (notice) return <p role="status" className="rounded-md border border-warn-border bg-warn-bg px-4 py-2 font-medium text-warn-text">{notice}</p>
  if (status !== 'live') return null
  return (
    <p role="status" className="text-text-muted">
      Using your live location{accuracy !== null && `, accurate to about ${accuracy < 1000 ? `${Math.round(accuracy / 10) * 10} m` : `${(accuracy / 1000).toFixed(1)} km`}`}. Sensor readings are still simulated.
    </p>
  )
}
