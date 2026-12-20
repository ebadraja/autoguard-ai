import { describe, expect, it } from 'vitest'
import { classify, detect, zScore } from '../src/core/anomaly'
import { DTC_DATABASE, activeFaults, findDtc, genericDtc, searchDtc } from '../src/core/dtc'
import { BASELINE, TICK_SECONDS } from '../src/core/sensors'
import { Session } from '../src/core/session'
import { createSimulator } from '../src/core/simulator'
import { SCENARIO_IDS, SENSOR_IDS, type PerSensor, type Reading, type ScenarioId, type SensorId, type Severity } from '../src/core/types'
import { ramp, readings } from './helpers'

function run(scenario: ScenarioId, ticks: number, warmup = 15) {
  const sim = createSimulator()
  const session = new Session(0)
  const history: Reading[] = []
  for (let i = 0; i < warmup + ticks; i++) {
    if (i === warmup) sim.setScenario(scenario)
    const r = sim.next(i * 2000)
    session.record(r, detect(history.slice(-30), r))
    history.push(r)
  }
  const after = history.slice(warmup)
  const firstAt = (sensor: SensorId, level: Severity) =>
    (after.findIndex((r) => classify(sensor, r.values[sensor]) === level) + 1) * TICK_SECONDS
  return { history: after, session, firstAt }
}

describe('classify', () => {
  it.each<[SensorId, number, Severity]>([
    ['coolant', 105, 'good'],
    ['coolant', 105.1, 'warn'],
    ['coolant', 110, 'warn'],
    ['coolant', 110.1, 'crit'],
    ['oil', 25, 'good'],
    ['oil', 24.9, 'warn'],
    ['oil', 19.9, 'crit'],
    ['battery', 12.5, 'good'],
    ['battery', 12.3, 'minor'],
    ['battery', 12, 'minor'],
    ['battery', 11.9, 'warn'],
    ['battery', 10.9, 'crit'],
    ['load', 86, 'warn'],
    ['load', 96, 'crit'],
    ['intake', 52, 'minor'],
    ['intake', 56, 'warn'],
    ['rpm', 6200, 'minor'],
    ['rpm', 6600, 'crit'],
  ])('%s at %d is %s', (sensor, value, expected) => expect(classify(sensor, value)).toBe(expected))
})

describe('spike detection', () => {
  it('needs enough readings before scoring', () => expect(zScore([1, 2, 3], 50)).toBe(0))

  it('flags a sudden jump inside the safe range', () => {
    const rows = readings([...Array.from({ length: 20 }, (_, i) => ({ maf: 13 + (i % 2) * 0.3 })), { maf: 20 }])
    const found = detect(rows.slice(0, -1), rows[20]!).find((d) => d.sensor === 'maf')
    expect(found).toMatchObject({ spike: true, severity: 'good' })
  })

  it('ignores a slow ramp', () => {
    const rows = readings(ramp(90, 118, 27).map((coolant) => ({ coolant })))
    rows.forEach((r, i) => expect(detect(rows.slice(0, i), r).some((d) => d.spike)).toBe(false))
  })
})

describe('scenarios', () => {
  it('Normal Operation raises no events in four hours', () => {
    expect(run('normal', 7200).session.events).toEqual([])
  })

  it('replays identically', () => {
    for (const id of SCENARIO_IDS) {
      expect(run(id, 60).history.map((r) => r.values)).toEqual(run(id, 60).history.map((r) => r.values))
    }
  })

  it.each<[ScenarioId, SensorId, number, number]>([
    ['coolant', 'coolant', 34, 44],
    ['oil', 'oil', 24, 34],
    ['battery', 'battery', 50, 62],
    ['load', 'load', 16, 26],
  ])('%s turns critical on schedule', (scenario, sensor, from, to) => {
    const { firstAt } = run(scenario, 60)
    expect(firstAt(sensor, 'warn')).toBeLessThan(firstAt(sensor, 'crit'))
    expect(firstAt(sensor, 'crit')).toBeGreaterThanOrEqual(from)
    expect(firstAt(sensor, 'crit')).toBeLessThanOrEqual(to)
  })

  it.each(SCENARIO_IDS.filter((id) => id !== 'normal'))('%s logs at least 5 events in 2 minutes, including one spike', (id) => {
    const { events } = run(id, 60).session
    expect(events.length).toBeGreaterThanOrEqual(5)
    expect(events.filter((e) => e.kind === 'spike')).toHaveLength(1)
  })

  it.each(SCENARIO_IDS)('%s recovers quietly when switched back to Normal', (id) => {
    const sim = createSimulator()
    const session = new Session(0)
    const history: Reading[] = []
    let countAtRecovery = 0
    for (let i = 0; i < 110; i++) {
      if (i === 15) sim.setScenario(id)
      if (i === 70) sim.setScenario('normal')
      const r = sim.next(i)
      session.record(r, detect(history, r))
      if (i === 88) countAtRecovery = session.events.length
      history.push(r)
    }
    expect(session.events.length).toBe(countAtRecovery)
    expect(session.events.every((e) => e.status === 'cleared')).toBe(true)
    expect(session.events.filter((e) => e.kind === 'spike').length).toBeLessThanOrEqual(1)
  })
})

describe('fault codes', () => {
  it('has 50+ unique, complete entries across all six categories', () => {
    expect(DTC_DATABASE.length).toBeGreaterThanOrEqual(50)
    expect(new Set(DTC_DATABASE.map((e) => e.code)).size).toBe(DTC_DATABASE.length)
    expect(new Set(DTC_DATABASE.map((e) => e.category)).size).toBe(6)
    for (const e of DTC_DATABASE) {
      expect(e.code).toMatch(/^[PBCU][0-3][0-9A-F]{3}$/)
      expect(e.causes).toHaveLength(3)
    }
  })

  it('uses the correct meanings', () => {
    expect(findDtc('p0217')?.title).toMatch(/too hot/)
    expect(findDtc('P0128')?.title).toMatch(/too cold/)
    expect(findDtc('P0524')?.technical).toMatch(/Pressure Too Low/)
    expect(findDtc('P0520')?.technical).toMatch(/Sensor/)
  })

  it('searches by code and words, with a generic fallback', () => {
    expect(searchDtc('P0217')[0]?.code).toBe('P0217')
    expect(searchDtc('radiator fan').length).toBeGreaterThan(0)
    expect(searchDtc('C1234')[0]?.plain).toMatch(/chassis/)
    expect(genericDtc('hello')).toBeNull()
  })

  it('lists active faults worst first and leaves Minor out', () => {
    const values = { ...BASELINE, coolant: 107, oil: 15, battery: 12.2 }
    const severities = Object.fromEntries(SENSOR_IDS.map((id) => [id, classify(id, values[id])])) as PerSensor<Severity>
    expect(activeFaults(values, severities).map((f) => f.dtc.code)).toEqual(['P0524', 'P0217'])
  })
})
