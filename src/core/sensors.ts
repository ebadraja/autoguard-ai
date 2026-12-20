import scenarioData from '../data/scenarios.json'
import thresholds from '../data/thresholds.json'
import type { PerSensor, Scenario, ScenarioId, SensorSpec, Severity } from './types'

export const SENSORS = thresholds as unknown as PerSensor<SensorSpec>
export const SCENARIOS = scenarioData.scenarios as unknown as Scenario[]
export const BASELINE: PerSensor<number> = scenarioData.baseline
export const RECOVERY_SECONDS = scenarioData.recoverySeconds

/** Seconds between readings, in demo time. */
export const TICK_SECONDS = 2
/** Each demo second counts as this many seconds of driving. */
export const DEMO_SCALE = 10

export const SEVERITY_RANK: Record<Severity, number> = { good: 0, minor: 1, warn: 2, crit: 3 }

export function getScenario(id: ScenarioId): Scenario {
  const found = SCENARIOS.find((s) => s.id === id)
  if (!found) throw new Error(`Unknown scenario: ${id}`)
  return found
}
