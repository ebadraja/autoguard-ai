import { create } from 'zustand'
import type { Units } from '../core/format'

interface PrefValues {
  units: Units
  theme: 'light' | 'dark'
  sound: boolean
}

/** Display settings. They reset on refresh by design in v1.0. */
export const usePrefs = create<PrefValues & { set: (change: Partial<PrefValues>) => void }>((set) => ({
  units: 'metric',
  theme: 'light',
  sound: false,
  set: (change) => set(change),
}))
