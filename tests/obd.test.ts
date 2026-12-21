import { describe, expect, it } from 'vitest'
import { EXTRA_IDS } from '../src/core/extras'
import { resetAdapter, startCar } from '../src/core/obd/car'
import { Elm327, ObdError, parseDtcs, parsePidAnswer, parseStatus, parseVin, supportedFrom } from '../src/core/obd/elm327'
import { createSimulator } from '../src/core/simulator'
import { fakeAdapter, type FakeCar } from './fakeElm'

const CAR: FakeCar = {
  pids: {
    '01': '82 07 65 04',
    '04': '66', // 40 % load
    '05': '82', // 90 °C
    '06': '84', // +3.1 % trim
    '0C': '1A F8', // 1726 rpm
    '0D': '3C', // 60 km/h
    '0F': '44', // 28 °C
    '10': '05 14', // 13 g/s
    '11': '33', // 20 %
    '2F': 'A0', // 62.7 %
    '42': '35 B4', // 13.748 V
  },
  stored: '43 02 01 33 01 71',
  pending: '47 01 04 20',
  vin: '014\r0: 49 02 01 4A 54 44\r1: 42 52 33 32 45 37 32\r2: 30 31 32 33 34 35 36',
}

describe('ELM327 answers', () => {
  it('reads data bytes, ignoring spaces, echo and SEARCHING', () => {
    expect(parsePidAnswer('010C\r41 0C 1A F8\r\r', '01', '0C')).toEqual([0x1a, 0xf8])
    expect(parsePidAnswer('SEARCHING...\r410C1AF8', '01', '0C')).toEqual([0x1a, 0xf8])
    expect(parsePidAnswer('NO DATA', '01', '0C')).toBeNull()
  })

  it('takes the first matching answer when several computers reply', () => {
    expect(parsePidAnswer('41 05 82\r41 05 7F', '01', '05')).toEqual([0x82])
  })

  it('reports a car that is not responding', () => {
    expect(() => parsePidAnswer('SEARCHING...\rUNABLE TO CONNECT', '01', '00')).toThrow(ObdError)
  })

  it('decodes which PIDs are supported', () => {
    const set = supportedFrom([[0xbe, 0x1f, 0xa8, 0x13], [0x80, 0x00, 0x00, 0x01]])
    expect([...set].slice(0, 6)).toEqual(['01', '03', '04', '05', '06', '07'])
    expect(set.has('0C')).toBe(true)
    expect(set.has('20')).toBe(true)
    expect(set.has('21')).toBe(true)
    expect(set.has('40')).toBe(true)
    expect(set.has('02')).toBe(false)
  })

  it('decodes fault codes on CAN, older protocols and long answers', () => {
    expect(parseDtcs('43 02 01 33 01 71', '03')).toEqual(['P0133', 'P0171'])
    expect(parseDtcs('43 01 33 00 00 00 00', '03')).toEqual(['P0133'])
    expect(parseDtcs('43 00', '03')).toEqual([])
    expect(parseDtcs('NO DATA', '03')).toEqual([])
    expect(parseDtcs('00A\r0: 43 04 01 33 01 71\r1: C1 23 90 16 00 00', '03')).toEqual(['P0133', 'P0171', 'U0123', 'B1016'])
    expect(parseDtcs('43 01 04 20\r43 01 07 00', '03')).toEqual(['P0420', 'P0700'])
  })

  it('decodes a VIN from CAN and older multi-line answers', () => {
    expect(parseVin(CAR.vin!)).toBe('JTDBR32E7201234' + '56'.slice(0, 2))
    const old = ['49 02 01 00 00 00 4A', '49 02 02 54 44 42 52', '49 02 03 33 32 45 37', '49 02 04 32 30 31 32', '49 02 05 33 34 35 36'].join('\r')
    expect(parseVin(old)).toBe('JTDBR32E720123456')
    expect(parseVin('NO DATA')).toBeNull()
  })

  it('decodes the warning light and self-tests', () => {
    const status = parseStatus([0x82, 0x07, 0x65, 0x04])
    expect(status.mil).toBe(true)
    expect(status.codeCount).toBe(2)
    expect(status.monitors.map((m) => m.name)).toEqual(['Misfire', 'Fuel system', 'Components', 'Catalytic converter', 'Fuel vapour system', 'Oxygen sensors', 'Oxygen sensor heaters'])
    expect(status.monitors.find((m) => m.name === 'Fuel vapour system')?.complete).toBe(false)
  })
})

describe('connecting to a car', () => {
  it('learns what the car reports and reads live values', async () => {
    const adapter = fakeAdapter(CAR)
    const elm = new Elm327(adapter)
    const steps: string[] = []
    expect(await resetAdapter(elm)).toBe(true)
    const link = await startCar(elm, (s) => steps.push(s))
    expect(steps).toEqual(['protocol', 'sensors', 'codes'])
    expect(link.info.protocol).toBe('ISO 15765-4 (CAN 11/500)')
    expect(link.info.vin).toBe('JTDBR32E720123456')
    expect(link.info.sensors).toMatchObject({ coolant: true, rpm: true, oil: false, battery: true })
    expect(link.info.extras).toEqual(['throttle', 'stft', 'fuelLevel'])
    expect(link.codes()).toEqual({ stored: ['P0133', 'P0171'], pending: ['P0420'] })
    expect(link.status()?.mil).toBe(true)

    const r = link.source.next(Date.now())
    expect(r.values.coolant).toBe(90)
    expect(r.values.rpm).toBe(1726)
    expect(r.values.speed).toBe(60)
    expect(r.values.load).toBeCloseTo(40, 0)
    expect(r.values.maf).toBe(13)
    expect(r.values.battery).toBeCloseTo(13.748, 3)
    expect(Number.isNaN(r.values.oil)).toBe(true)
    expect(r.extra?.stft).toBeCloseTo(3.1, 1)
    expect(r.extra?.fuelLevel).toBeCloseTo(62.7, 1)
    await link.close()
  })

  it('reads battery voltage from the adapter when the car does not report it', async () => {
    const { '42': _, ...pids } = CAR.pids
    const elm = new Elm327(fakeAdapter({ ...CAR, pids, spaces: false }))
    await resetAdapter(elm)
    const link = await startCar(elm, () => undefined)
    expect(link.source.next(Date.now()).values.battery).toBe(12.6)
    await link.close()
  })

  it('explains when the ignition is off', async () => {
    const elm = new Elm327(fakeAdapter({ ...CAR, off: true }))
    await resetAdapter(elm)
    await expect(startCar(elm, () => undefined)).rejects.toThrow(/ignition/)
  })
})

describe('simulated extra readings', () => {
  it('are always present and follow the scenario', () => {
    const sim = createSimulator()
    const normal = Array.from({ length: 30 }, (_, i) => sim.next(i * 2000))
    sim.setScenario('load')
    const load = Array.from({ length: 30 }, (_, i) => sim.next(60_000 + i * 2000))
    for (const r of [...normal, ...load]) for (const id of EXTRA_IDS) expect(Number.isFinite(r.extra?.[id])).toBe(true)
    const last = (list: typeof normal) => list[list.length - 1]!.extra!
    expect(Math.abs(last(normal).stft!)).toBeLessThan(6)
    expect(last(load).stft! + last(load).ltft!).toBeGreaterThan(15)
    expect(last(load).throttle!).toBeGreaterThan(60)
    expect(last(load).fuelLevel!).toBeLessThan(normal[0]!.extra!.fuelLevel!)
  })
})
