import { BASELINE, DEMO_SCALE, RECOVERY_SECONDS, SENSORS, TICK_SECONDS, getScenario } from './sensors'
import type { Extras } from './extras'
import { SENSOR_IDS, type PerSensor, type Reading, type ScenarioId, type SensorSource } from './types'

const TANK_LITRES = 40
/** Grams of air per litre of petrol burned: 14.7 to 1 mixture, 745 g per litre. */
const AIR_PER_LITRE = 14.7 * 745
const clamp01 = (v: number) => Math.max(0, Math.min(1, v))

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
  let fuelLitres = TANK_LITRES * 0.66
  let distanceKm = 0
  let milKm = 0

  /** Readings a car reports beyond the core eight, kept consistent with the scenario. */
  const extras = (values: PerSensor<number>, noise: (channel: number) => number): Extras => {
    const strain = clamp01((base.load - BASELINE.load) / 56)
    const airShort = clamp01((BASELINE.maf - base.maf) / 7)
    const heat = clamp01((base.coolant - BASELINE.coolant) / 28)
    const oilLow = clamp01((BASELINE.oil - base.oil) / 28)
    const driven = (values.speed * TICK_SECONDS * DEMO_SCALE) / 3600
    distanceKm += driven
    fuelLitres = Math.max(3, fuelLitres - (values.maf * TICK_SECONDS * DEMO_SCALE) / AIR_PER_LITRE)
    const critical = SENSOR_IDS.some((id) => {
      const { critHigh, critLow } = SENSORS[id]
      return (critHigh !== undefined && values[id] > critHigh) || (critLow !== undefined && values[id] < critLow)
    })
    if (critical) milKm += driven
    // A healthy oxygen sensor flips between rich and lean every second or so.
    const swing = (tick % 2 === 0 ? 1 : -1) * (0.85 + 0.15 * noise(8))
    return {
      throttle: 16 + strain * 62 + noise(0) * 1.2,
      map: Math.min(95, 38 + strain * 50 + noise(1) * 1.5),
      timing: 18 - strain * 9 - heat * 7 + noise(2) * 0.8,
      stft: 1.2 + airShort * 16 + noise(3) * 2.2,
      ltft: 2.3 + airShort * 9 + noise(4) * 0.3,
      o2: Math.max(0.05, Math.min(0.95, 0.45 + 0.38 * swing * (1 - airShort * 0.7) - airShort * 0.25)),
      oilTemp: 96 + heat * 30 + oilLow * 22 + strain * 8 + noise(5) * 0.6,
      fuelLevel: (fuelLitres / TANK_LITRES) * 100,
      ambient: 31 + noise(6) * 0.3,
      baro: 95,
      catTemp: 430 + strain * 290 + noise(7) * 6,
      runTime: tick * TICK_SECONDS * DEMO_SCALE,
      distSinceClear: 1240 + distanceKm,
      distWithMil: milKm,
      warmups: 23,
    }
  }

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

      const noise = (channel: number) => boundedNoise(salt + scenarioTick * 131 + (40 + channel) * 17)
      const reading: Reading = { tick, at, driveSeconds: tick * TICK_SECONDS * DEMO_SCALE, values, extra: extras(values, noise) }
      return reading
    },
  }
}
