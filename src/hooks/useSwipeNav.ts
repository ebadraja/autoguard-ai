import { useRef, type PointerEvent } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { NAV_ITEMS } from '../components/layout/nav'

const MIN_SWIPE = 70
/** Things that use sideways movement themselves. */
const IGNORE = '.leaflet-container, input, select, [role="radiogroup"], [aria-label="Table preview"]'

/** Swipe left or right to move between screens on a phone. */
export function useSwipeNav(enabled: boolean) {
  const start = useRef<{ x: number; y: number } | null>(null)
  const navigate = useNavigate()
  const { pathname } = useLocation()
  if (!enabled) return {}

  return {
    onPointerDown: (e: PointerEvent) => {
      const ignored = e.target instanceof Element && e.target.closest(IGNORE)
      start.current = ignored ? null : { x: e.clientX, y: e.clientY }
    },
    onPointerUp: (e: PointerEvent) => {
      if (!start.current) return
      const dx = e.clientX - start.current.x
      const dy = e.clientY - start.current.y
      start.current = null
      if (Math.abs(dx) < MIN_SWIPE || Math.abs(dx) < Math.abs(dy) * 2) return
      const next = NAV_ITEMS[NAV_ITEMS.findIndex((n) => n.to === pathname) + (dx < 0 ? 1 : -1)]
      if (next) navigate(next.to)
    },
    onPointerCancel: () => {
      start.current = null
    },
  }
}
