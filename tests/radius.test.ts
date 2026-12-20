import { describe, expect, it } from 'vitest'
import { computeRadius, distanceToCritical } from '../src/core/radius'
import { createSimulator } from '../src/core/simulator'
import type { Reading, ScenarioId, SensorId } from '../src/core/types'
import { ramp, readings } from './helpers'

describe('distanceToCritical', () => {
  it('is signed in the right direction for each sensor', () => {
    expect(distanceToCritical('coolant', 108)?.distance).toBe(2)
    expect(distanceToCritical('coolant', 112)?.distance).toBe(-2)
    expect(distanceToCritical('oil', 24)?.distance).toBe(4)
    expect(distanceToCritical('oil', 15)?.distance).toBe(-5)
    expect(distanceToCritical('speed', 60)).toBeNull()
  })
})

describe('computeRadius', () => {
  it('matches the SRS worked example (102 to 108 °C in 60 s at 60 km/h is 0.25 km)', () => {
    const result = computeRadius(readings(ramp(102, 108, 4).map((coolant) => ({ coolant }))))
    expect(result.state).toBe('approaching')
    expect(result.km).toBeCloseTo(0.25, 5)
    expect(result.minutes).toBeCloseTo(0.25, 5)
  })

  it.each<[SensorId, number, number]>([
    ['oil', 40, 28],
    ['battery', 13.5, 12.4],
  ])('treats falling %s as getting worse', (sensor, from, to) => {
    const result = computeRadius(readings(ramp(from, to, 8).map((v) => ({ [sensor]: v }))))
    expect(result).toMatchObject({ state: 'approaching', cause: { sensor } })
    expect(result.km).toBeGreaterThan(0)
    expect(result.km).toBeLessThan(10)
  })

  it.each<[SensorId, number, number]>([
    ['coolant', 105, 116],
    ['oil', 26, 14],
    ['battery', 11.8, 10.7],
  ])('says stop once %s is past its limit and still getting worse', (sensor, from, to) => {
    const result = computeRadius(readings(ramp(from, to, 8).map((v) => ({ [sensor]: v }))))
    expect(result).toMatchObject({ state: 'passed', km: 0, cause: { sensor } })
  })

  it('keeps saying stop while a critical sensor recovers', () => {
    expect(computeRadius(readings(ramp(118, 112, 8).map((coolant) => ({ coolant })))).state).toBe('passed')
  })

  it('reports steady warnings separately, capped at 50 km', () => {
    const result = computeRadius(readings(Array.from({ length: 8 }, () => ({ coolant: 107 }))))
    expect(result).toMatchObject({ state: 'steady', km: 50, minutes: null })
  })

  it('is not triggered by a Minor reading', () => {
    expect(computeRadius(readings(Array.from({ length: 8 }, () => ({ battery: 12.3 })))).state).toBe('clear')
  })

  it('gives time instead of distance when parked', () => {
    const result = computeRadius(readings(ramp(100, 107, 8).map((coolant) => ({ coolant, speed: 0 }))))
    expect(result.stationary).toBe(true)
    expect(result.km).toBe(0)
    expect(result.minutes).toBeGreaterThan(0)
  })
})

describe('radius during scenarios', () => {
  function play(id: ScenarioId, ticks = 45) {
    const sim = createSimulator()
    const history: Reading[] = []
    for (let i = 0; i < 15; i++) history.push(sim.next(i))
    sim.setScenario(id)
    return Array.from({ length: ticks }, (_, i) => {
      history.push(sim.next(15 + i))
      return computeRadius(history)
    })
  }

  it('stays clear for four hours of Normal Operation', () => {
    expect(play('normal', 7200).every((r) => r.state === 'clear')).toBe(true)
  })

  it.each<[ScenarioId, SensorId]>([
    ['coolant', 'coolant'],
    ['oil', 'oil'],
    ['battery', 'battery'],
    ['load', 'load'],
  ])('%s shrinks from a useful distance, then says stop', (id, sensor) => {
    const results = play(id)
    const states = results.map((r) => r.state)
    const stop = states.indexOf('passed')
    expect(results.find((r) => r.state === 'approaching')?.km).toBeGreaterThan(1)
    expect(stop).toBeGreaterThan(0)
    expect(states.slice(stop).every((s) => s === 'passed')).toBe(true)
    expect(states.slice(states.indexOf('approaching'), stop).every((s) => s === 'approaching')).toBe(true)
    expect(results.filter((r) => r.state !== 'clear').every((r) => r.cause?.sensor === sensor)).toBe(true)
  })
})
