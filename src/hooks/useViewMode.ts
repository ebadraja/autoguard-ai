import { create } from 'zustand'
import { useBreakpoint, type ViewMode } from './useBreakpoint'

interface ViewModeState {
  /** Chosen in the header; null follows the window size. */
  chosen: ViewMode | null
  choose: (mode: ViewMode | null) => void
}

const useChosenMode = create<ViewModeState>((set) => ({ chosen: null, choose: (chosen) => set({ chosen }) }))

/** Device sizes used when previewing another view. */
const DEVICE: Record<ViewMode, { width: number; height: number; label: string }> = {
  desktop: { width: 1440, height: 810, label: 'Desktop' },
  lcd: { width: 1024, height: 600, label: 'In-car screen, 1024 × 600' },
  mobile: { width: 390, height: 844, label: 'Phone' },
}
const TOOLBAR = 56
const GAP = 24

export interface Frame {
  width: number
  height: number
  scale: number
  label: string
}

export function useViewMode() {
  const window = useBreakpoint()
  const { chosen, choose } = useChosenMode()
  const mode = chosen ?? window.mode

  let frame: Frame | null = null
  // Desktop simply fills any laptop-sized window, so it only needs a frame on small screens.
  const fits = mode === window.mode || (mode === 'desktop' && window.width >= 1200)
  if (!fits) {
    const device = DEVICE[mode]
    const roomX = window.width - GAP * 2
    const roomY = window.height - TOOLBAR - GAP
    // A phone can be a little shorter, which keeps its text at full size on a laptop.
    const height = mode === 'mobile' ? Math.max(620, Math.min(device.height, roomY)) : device.height
    frame = { width: device.width, height, scale: Math.min(1, roomX / device.width, roomY / height), label: device.label }
  }
  return { mode, frame, choose }
}
