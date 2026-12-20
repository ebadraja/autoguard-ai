import { Fuel, SquareParking, Wrench, type LucideIcon } from 'lucide-react'
import type { PlaceType } from '../../core/places'

export const PLACE_ICON: Record<PlaceType, LucideIcon> = { mechanic: Wrench, fuel: Fuel, parking: SquareParking }
export const PLACE_COLOR: Record<PlaceType, string> = { mechanic: 'bg-accent', fuel: 'bg-teal', parking: 'bg-navy-soft' }
