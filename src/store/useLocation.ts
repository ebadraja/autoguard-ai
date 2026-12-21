import { create } from 'zustand'
import { HOME, kmBetween, type Origin } from '../core/places'

/** Readings less precise than this are not used: a laptop's Wi-Fi guess can be kilometres off. */
const MAX_ACCURACY_M = 2000
/** Smaller moves are ignored, so the map does not jitter. */
const MIN_MOVE_KM = 0.03

const [[SOUTH, WEST], [NORTH, EAST]] = HOME.mapBounds as [[number, number], [number, number]]
const insideMap = ({ lat, lon }: Origin) => lat > SOUTH && lat < NORTH && lon > WEST && lon < EAST

interface LocationState {
  status: 'demo' | 'locating' | 'live'
  origin: Origin
  /** Metres, for a live position. */
  accuracy: number | null
  /** Why live location is not being used, if it was asked for. */
  notice: string | null
  startLive: () => void
  showDemo: () => void
}

const DEMO = { status: 'demo' as const, origin: { lat: HOME.lat, lon: HOME.lon }, accuracy: null }
let watchId: number | null = null

export const useLocation = create<LocationState>((set, get) => {
  const stopWatching = () => {
    if (watchId !== null) navigator.geolocation.clearWatch(watchId)
    watchId = null
  }
  const fallBack = (notice: string) => {
    stopWatching()
    set({ ...DEMO, notice })
  }

  return {
    ...DEMO,
    notice: null,
    startLive: () => {
      if (!('geolocation' in navigator)) return fallBack('This browser cannot share your location, so the demo location is shown.')
      stopWatching()
      set({ status: 'locating', notice: null })
      watchId = navigator.geolocation.watchPosition(
        ({ coords }) => {
          const here = { lat: coords.latitude, lon: coords.longitude }
          if (!insideMap(here)) return fallBack(`You are outside the area this map covers (around ${HOME.name}), so the demo location is shown.`)
          if (coords.accuracy > MAX_ACCURACY_M && get().status !== 'live')
            return set({ notice: `Your location is only known to within ${(coords.accuracy / 1000).toFixed(1)} km. Still trying for a better fix.` })
          const { status, origin } = get()
          if (status === 'live' && kmBetween(origin, here.lat, here.lon) < MIN_MOVE_KM) return set({ accuracy: coords.accuracy })
          set({ status: 'live', origin: here, accuracy: coords.accuracy, notice: null })
        },
        (error) => {
          // Once we have a position, a slow or missed update just keeps the last one.
          if (get().status === 'live' && error.code !== error.PERMISSION_DENIED) return
          console.warn('Location unavailable:', error.message)
          fallBack(
            error.code === error.PERMISSION_DENIED
              ? 'Location access was blocked. You can allow it from the address bar. Showing the demo location.'
              : 'Your location could not be found, so the demo location is shown.',
          )
        },
        { enableHighAccuracy: true, timeout: 15000, maximumAge: 10000 },
      )
    },
    showDemo: () => {
      stopWatching()
      set({ ...DEMO, notice: null })
    },
  }
})
