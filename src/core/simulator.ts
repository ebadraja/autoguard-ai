import { BASELINE, DEMO_SCALE, RECOVERY_SECONDS, SENSORS, TICK_SECONDS, getScenario } from './sensors'
import { SENSOR_IDS, type PerSensor, type ScenarioId, type SensorSource } from './types'

/** Deterministic pseudo-random number in [0, 1) for a given seed. */
function random(seed: number): number {
  let t = (seed + 0x6d2b79f5) | 0
  t = Math.imul(t ^ (t >>> 15), t | 1)
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

/** Gaussian noise clipped to [-1, 1]. */
function boundedNoise(seed: number): number {
  const u = Math.max(random(seed), 1e-9)
  const g = Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * random(seed + 7919))
  return Math.max(-1, Math.min(1, g * 0.45))
}

/** Slow wander in [-0.5, 0.5], starting near zero. */
function drift(tick: number, channel: number): number {
  return 0.3 * Math.sin(tick / (17 + channel)) + 0.2 * Math.sin(tick / (41 + channel * 3))
}

/**
 * Simulated stand-in for an OBD-II reader. Every scenario replays identically:
 * noise depends only on the scenario, the sensor and the tick within the scenario.
 */
export function createSimulator(): SensorSource {
  let scenario = getScenario('normal')
  let start: PerSensor<number> = { ...BASELINE }
  const base: PerSensor<number> = { ...BASELINE }
  let scenarioTick = 0
  let tick = 0

  return {
    setScenario(id: ScenarioId) {
      scenario = getScenario(id)
      start = { ...base }
      scenarioTick = 0
    },

    next(at) {
      tick += 1
      scenarioTick += 1
      const elapsed = scenarioTick * TICK_SECONDS
      const salt = (scenario.id.charCodeAt(0) * 31 + scenario.id.length) * 100_003
      const values = { ...base }

      SENSOR_IDS.forEach((id, channel) => {
        const target = scenario.targets[id]
        const to = target?.to ?? BASELINE[id]
        const progress = Math.min(1, elapsed / (target?.seconds ?? RECOVERY_SECONDS))
        base[id] = start[id] + (to - start[id]) * progress

        const wobble = boundedNoise(salt + scenarioTick * 131 + channel * 17) + drift(scenarioTick, channel)
        const spike = scenario.spikes.find((s) => s.sensor === id && s.tick === scenarioTick)?.delta ?? 0
        const value = base[id] + wobble * SENSORS[id].noise + spike
        if (!Number.isFinite(value)) throw new Error(`Invalid reading for ${id}`)
        values[id] = Number(Math.max(0, value).toFixed(SENSORS[id].decimals))
      })

      return { tick, at, driveSeconds: tick * TICK_SECONDS * DEMO_SCALE, values }
    },
  }
}
