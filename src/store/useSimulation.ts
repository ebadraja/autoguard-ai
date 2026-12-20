import { create } from 'zustand'
import { detect } from '../core/anomaly'
import { activeFaults } from '../core/dtc'
import { computeRadius } from '../core/radius'
import { SEVERITY_RANK, TICK_SECONDS } from '../core/sensors'
import { Session } from '../core/session'
import { createSimulator } from '../core/simulator'
import {
  SENSOR_IDS,
  type ActiveFault,
  type AnomalyEvent,
  type PerSensor,
  type RadiusResult,
  type Reading,
  type ScenarioId,
  type SensorSource,
  type Severity,
} from '../core/types'

/** Enough for the 15-minute chart range. */
const CHART_READINGS = 450
const FIRST_READING_MS = 600

interface SimulationState {
  status: 'loading' | 'running' | 'error'
  scenario: ScenarioId
  latest: Reading | null
  history: Reading[]
  severities: PerSensor<Severity>
  overall: Severity
  events: AnomalyEvent[]
  faults: ActiveFault[]
  radius: RadiusResult | null
  session: Session
  /** Newest alert the driver has seen in the notifications panel. */
  seenId: number
  markSeen: () => void
  start: () => void
  stop: () => void
  setScenario: (id: ScenarioId) => void
  recalculate: () => void
  /** Clears the session and begins again in Normal Operation. */
  reset: () => void
}

const allGood = () => Object.fromEntries(SENSOR_IDS.map((id) => [id, 'good'])) as PerSensor<Severity>

const fresh = () => ({
  status: 'loading' as const,
  scenario: 'normal' as ScenarioId,
  latest: null,
  history: [],
  severities: allGood(),
  overall: 'good' as Severity,
  events: [],
  faults: [],
  radius: null,
  session: new Session(Date.now()),
  seenId: 0,
})

export const useSimulation = create<SimulationState>((set, get) => {
  let source: SensorSource = createSimulator()
  let firstTimer: ReturnType<typeof setTimeout> | undefined
  let timer: ReturnType<typeof setInterval> | undefined

  const halt = () => {
    clearTimeout(firstTimer)
    clearInterval(timer)
    firstTimer = undefined
    timer = undefined
  }

  const tick = () => {
    try {
      const { session, history } = get()
      const reading = source.next(Date.now())
      const detections = detect(history, reading)
      session.record(reading, detections)

      const severities = allGood()
      for (const d of detections) severities[d.sensor] = d.severity
      const overall = SENSOR_IDS.reduce<Severity>(
        (worst, id) => (SEVERITY_RANK[severities[id]] > SEVERITY_RANK[worst] ? severities[id] : worst),
        'good',
      )
      const nextHistory = [...history, reading].slice(-CHART_READINGS)
      set({
        status: 'running',
        latest: reading,
        history: nextHistory,
        severities,
        overall,
        events: session.events,
        faults: activeFaults(reading.values, severities),
        radius: computeRadius(nextHistory),
      })
    } catch (error) {
      console.error('Simulation stopped:', error)
      halt()
      set({ status: 'error' })
    }
  }

  return {
    ...fresh(),
    start: () => {
      if (firstTimer || timer) return
      firstTimer = setTimeout(() => {
        tick()
        if (get().status !== 'error') timer = setInterval(tick, TICK_SECONDS * 1000)
      }, FIRST_READING_MS)
    },
    stop: halt,
    markSeen: () => set({ seenId: get().events[0]?.id ?? 0 }),
    setScenario: (id) => {
      if (id === get().scenario) return
      source.setScenario(id)
      set({ scenario: id })
    },
    recalculate: () => {
      const { history } = get()
      if (history.length > 0) set({ radius: { ...computeRadius(history), at: Date.now() } })
    },
    reset: () => {
      halt()
      source = createSimulator()
      set(fresh())
      get().start()
    },
  }
})
