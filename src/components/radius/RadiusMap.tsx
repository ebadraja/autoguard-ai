import { divIcon, latLng, type LatLngBoundsExpression, type Marker as LeafletMarker } from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { LocateFixed } from 'lucide-react'
import { createElement, useEffect, useMemo, useRef, useState } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { Circle, MapContainer, Marker, Popup, TileLayer, useMap, useMapEvents } from 'react-leaflet'
import { aboutMinutes, formatDistance } from '../../core/format'
import { HOME, PLACE_LABEL, type Place, type PlaceType } from '../../core/places'
import { useLocation } from '../../store/useLocation'
import { DANGER_ZONE_KM } from '../../core/radius'
import type { RadiusResult } from '../../core/types'
import { usePrefs } from '../../store/usePrefs'
import { Button } from '../ui/Button'
import { PLACE_COLOR, PLACE_ICON } from './placeIcons'

const MAP_BOUNDS = HOME.mapBounds as LatLngBoundsExpression
const WIDE_BOUNDS = HOME.wideBounds as LatLngBoundsExpression
const TILE_URL = '/map-tiles/{z}/{x}/{y}.png'
const ATTRIBUTION =
  'Map data &copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors'
const MAX_MARKERS = 24
/** Shown when there is no circle to fit. */
const DEFAULT_VIEW_KM = 1.8

const homeIcon = divIcon({
  className: '',
  iconSize: [36, 44],
  iconAnchor: [18, 42],
  popupAnchor: [0, -38],
  html: '<svg width="36" height="44" viewBox="0 0 36 44"><path d="M18 42S33 27 33 17A15 15 0 0 0 3 17c0 10 15 25 15 25Z" fill="#0D1B2A" stroke="#FFFFFF" stroke-width="2"/><circle cx="18" cy="17" r="6" fill="#FFFFFF"/></svg>',
})

const placeIcon = (type: PlaceType) =>
  divIcon({
    className: '',
    iconSize: [30, 30],
    iconAnchor: [15, 15],
    popupAnchor: [0, -12],
    html: `<span class="flex h-[30px] w-[30px] items-center justify-center rounded-pill border-2 border-white text-white shadow-md ${PLACE_COLOR[type]}">${renderToStaticMarkup(createElement(PLACE_ICON[type], { size: 16, strokeWidth: 2.5 }))}</span>`,
  })
const PLACE_ICONS: Record<PlaceType, ReturnType<typeof divIcon>> = {
  mechanic: placeIcon('mechanic'),
  fuel: placeIcon('fuel'),
  parking: placeIcon('parking'),
}

const dangerIcon = divIcon({
  className: '',
  iconSize: [124, 28],
  iconAnchor: [62, 14],
  html: '<span class="relative flex h-7 items-center justify-center rounded-pill bg-crit-solid text-small font-bold text-white"><span class="crit-ring !rounded-pill"></span>Danger zone</span>',
})

/** Keeps the circle in view as it shrinks, until the driver moves the map themselves. */
function FollowCircle({ center, km, following, onUserMove }: { center: [number, number]; km: number; following: boolean; onUserMove: () => void }) {
  const map = useMap()
  useMapEvents({ dragstart: onUserMove })

  useEffect(() => {
    const observer = new ResizeObserver(() => map.invalidateSize({ pan: false }))
    observer.observe(map.getContainer())
    return () => observer.disconnect()
  }, [map])

  useEffect(() => {
    if (!following) return
    const fit = () => {
      const zoom = Math.max(map.getMinZoom(), Math.min(16, map.getBoundsZoom(latLng(center).toBounds(km * 2200))))
      if (zoom !== map.getZoom() || map.distance(map.getCenter(), center) > 5) map.setView(center, zoom)
    }
    map.whenReady(fit)
  }, [map, center, km, following])

  return null
}

interface RadiusMapProps {
  radius: RadiusResult
  /** Every place, nearest to the current location first. */
  places: Place[]
  suggested: Place[]
  /** Place picked in the list; its popup opens on the map. */
  selected: { id: string; count: number } | null
}

export function RadiusMap({ radius, places, suggested, selected }: RadiusMapProps) {
  const units = usePrefs((s) => s.units)
  const { origin, status } = useLocation()
  const center = useMemo<[number, number]>(() => [origin.lat, origin.lon], [origin])
  const [following, setFollowing] = useState(true)
  const markers = useRef(new Map<string, LeafletMarker>())

  const passed = radius.state === 'passed'
  const circleKm = passed ? DANGER_ZONE_KM : radius.state === 'approaching' && !radius.stationary ? radius.km : null
  const viewKm = passed ? 0.45 : Math.min(circleKm ?? DEFAULT_VIEW_KM, 5.5)
  const color = radius.km >= 20 ? 'var(--color-good-fg)' : radius.km >= 5 ? '#F57F17' : '#C62828'

  const visible = useMemo(() => {
    const limit = passed ? 1 : (circleKm ?? DEFAULT_VIEW_KM)
    const inside = places.filter((p) => p.km <= limit).slice(0, MAX_MARKERS)
    return [...new Map([...suggested, ...inside].map((p) => [p.id, p])).values()]
  }, [passed, circleKm, suggested, places])

  useEffect(() => {
    if (!selected) return
    setFollowing(false)
    markers.current.get(selected.id)?.openPopup()
  }, [selected])

  useEffect(() => setFollowing(true), [radius.state, status])

  return (
    <div className="relative isolate h-full overflow-hidden rounded-md border border-border">
      <MapContainer
        center={center}
        zoom={14}
        minZoom={12}
        maxZoom={17}
        maxBounds={MAP_BOUNDS}
        maxBoundsViscosity={0.8}
        className="h-full w-full !bg-[#F8F9FB] !font-sans"
      >
        {/* The zoomed-out map covers a wider area; streets are only stored around the demo location. */}
        <TileLayer url={TILE_URL} maxZoom={13} bounds={WIDE_BOUNDS} attribution={ATTRIBUTION} />
        <TileLayer url={TILE_URL} minZoom={14} maxZoom={17} maxNativeZoom={16} bounds={MAP_BOUNDS} attribution={ATTRIBUTION} />
        <FollowCircle center={center} km={viewKm} following={following} onUserMove={() => setFollowing(false)} />
        {circleKm !== null && (
          <Circle
            center={center}
            radius={circleKm * 1000}
            pathOptions={{ color, opacity: passed ? 0.9 : 0.6, weight: passed ? 6 : 2, fillColor: color, fillOpacity: passed ? 0.2 : 0.12 }}
            interactive={false}
          />
        )}
        {passed && <Marker position={[origin.lat + DANGER_ZONE_KM / 111, origin.lon]} icon={dangerIcon} interactive={false} keyboard={false} />}
        {visible.map((p) => (
          <Marker
            key={p.id}
            position={[p.lat, p.lon]}
            icon={PLACE_ICONS[p.type]}
            title={p.name}
            alt={`${PLACE_LABEL[p.type]}: ${p.name}`}
            ref={(m) => {
              if (m) markers.current.set(p.id, m)
              else markers.current.delete(p.id)
            }}
          >
            <Popup>
              <p className="text-h3">{p.name}</p>
              <p className="text-text-muted">
                {PLACE_LABEL[p.type]}, {p.address}
              </p>
              <p className="font-semibold">
                {formatDistance(p.km, units)} away, {passed ? `${aboutMinutes(p.walkMinutes)} walk` : `${aboutMinutes(p.driveMinutes)} drive`}
              </p>
            </Popup>
          </Marker>
        ))}
        <Marker position={center} icon={homeIcon} zIndexOffset={1000} title="You are here" alt="You are here">
          <Popup>
            <p className="text-h3">You are here</p>
            <p className="text-text-muted">{status === 'live' ? 'Your live location' : `Demo location: ${HOME.name}`}</p>
          </Popup>
        </Marker>
      </MapContainer>
      {!following && (
        <Button variant="secondary" icon={LocateFixed} className="absolute right-3 top-3 z-[1000] shadow-md" onClick={() => setFollowing(true)}>
          Re-center
        </Button>
      )}
    </div>
  )
}
