import { Activity, FileText, Gauge, History, MapPinned, Wrench, type LucideIcon } from 'lucide-react'

export interface NavItem {
  to: string
  label: string
  short: string
  icon: LucideIcon
}

export const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Dashboard', short: 'Home', icon: Gauge },
  { to: '/insights', label: 'Car Insights', short: 'Insights', icon: Activity },
  { to: '/radius', label: 'Safe Drive Radius', short: 'Distance', icon: MapPinned },
  { to: '/faults', label: 'Fault Explainer', short: 'Faults', icon: Wrench },
  { to: '/history', label: 'Problems History', short: 'History', icon: History },
  { to: '/reports', label: 'Reports', short: 'Reports', icon: FileText },
]
