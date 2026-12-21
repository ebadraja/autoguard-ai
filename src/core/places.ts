import location from '../data/location.json'
import placeData from '../data/nearby-places.json'
import type { RadiusResult, SensorId } from './types'

export type PlaceType = 'mechanic' | 'fuel' | 'parking'

export interface Place {
  id: string
  name: string
  type: PlaceType
  lat: number
  lon: number
  address: string
  /** Straight-line distance, to match the circle on the map. */
  km: number
  driveMinutes: number
  walkMinutes: number
}

export const HOME = location

export interface Origin {
  lat: number
  lon: number
}
export const PLACE_LABEL: Record<PlaceType, string> = { mechanic: 'Mechanic', fuel: 'Petrol station', parking: 'Car park' }

/** Roads wind, so a trip is longer than the straight line. */
const ROAD_FACTOR = 1.3
const CITY_KMH = 30
const WALK_KMH = 5

/** Straight-line distance in km. */
export function kmBetween(from: Origin, lat: number, lon: number): number {
  const rad = Math.PI / 180
  const a =
    Math.sin(((lat - from.lat) * rad) / 2) ** 2 +
    Math.cos(from.lat * rad) * Math.cos(lat * rad) * Math.sin(((lon - from.lon) * rad) / 2) ** 2
  return 12742 * Math.asin(Math.sqrt(a))
}

/** Every known place, nearest to the given point first. */
export const placesFrom = (origin: Origin): Place[] =>
  (placeData as Omit<Place, 'km' | 'driveMinutes' | 'walkMinutes'>[])
  .map((p) => {
    const km = kmBetween(origin, p.lat, p.lon)
    const road = km * ROAD_FACTOR
    return { ...p, km, driveMinutes: (road / CITY_KMH) * 60, walkMinutes: (road / WALK_KMH) * 60 }
  })
  .sort((a, b) => a.km - b.km)

export const PLACES = placesFrom(HOME)

/** True when the estimated road trip fits inside the safe distance. */
export const isReachable = (place: Place, safeKm: number) => place.km * ROAD_FACTOR <= safeKm

/** Battery trouble puts petrol stations first; everything else puts mechanics first. */
const preferredType = (sensor: SensorId | undefined): PlaceType => (sensor === 'battery' ? 'fuel' : 'mechanic')

/** Four useful places: the nearest of any kind once stopped, otherwise a mix led by the best match for the fault. */
export function suggestPlaces(radius: RadiusResult, all: Place[] = PLACES): Place[] {
  if (radius.state === 'passed') return all.slice(0, 4)
  const first = preferredType(radius.cause?.sensor)
  const others = (['mechanic', 'fuel', 'parking'] as const).filter((t) => t !== first)
  return [...all.filter((p) => p.type === first).slice(0, 2), ...others.flatMap((t) => all.filter((p) => p.type === t).slice(0, 1))]
}
