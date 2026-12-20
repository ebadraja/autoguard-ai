import { CarFront, Monitor, Smartphone, type LucideIcon } from 'lucide-react'
import type { ViewMode } from '../../hooks/useBreakpoint'

/** Square icon button used across the header. */
export const ICON_BUTTON =
  'relative flex h-10 w-10 shrink-0 items-center justify-center rounded-md text-text transition-transform duration-[80ms] hover:bg-border active:scale-[0.97] lcd:h-12 lcd:w-12 mobile:h-11 mobile:w-11'

export const VIEWS = [
  { id: 'desktop', label: 'Desktop', icon: Monitor },
  { id: 'lcd', label: 'In-car', icon: CarFront },
  { id: 'mobile', label: 'Mobile', icon: Smartphone },
] as const satisfies readonly { id: ViewMode; label: string; icon: LucideIcon }[]
