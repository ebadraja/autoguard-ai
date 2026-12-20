import { useEffect } from 'react'
import { playAlert } from '../core/sound'
import { usePrefs } from '../store/usePrefs'
import { useSimulation } from '../store/useSimulation'

/** Beeps once when a reading first becomes critical, if alert sound is on. */
export function useAlertSound() {
  useEffect(
    () =>
      useSimulation.subscribe(({ events }, previous) => {
        if (events === previous.events || !usePrefs.getState().sound) return
        const lastId = previous.events[0]?.id ?? 0
        if (events.some((e) => e.id > lastId && e.severity === 'crit' && e.kind === 'limit')) playAlert()
      }),
    [],
  )
}
