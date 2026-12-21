import { EXTRAS, EXTRA_IDS, type CarStatus, type ExtraId, type Extras } from '../extras'
import { SENSOR_IDS, type PerSensor, type Reading, type SensorId, type SensorSource } from '../types'
import { Elm327, ObdError, parseDtcs, parseStatus, parseVin, supportedFrom, type Transport } from './elm327'

/** How each core sensor is read. Oil pressure has no standard PID, so most cars cannot report it. */
const CORE: PerSensor<{ pid: string; decode: (a: number, b: number) => number } | null> = {
  coolant: { pid: '05', decode: (a) => a - 40 },
  oil: null,
  rpm: { pid: '0C', decode: (a, b) => (a * 256 + b) / 4 },
  speed: { pid: '0D', decode: (a) => a },
  load: { pid: '04', decode: (a) => (a * 100) / 255 },
  intake: { pid: '0F', decode: (a) => a - 40 },
  maf: { pid: '10', decode: (a, b) => (a * 256 + b) / 100 },
  battery: { pid: '42', decode: (a, b) => (a * 256 + b) / 1000 },
}

/** Extra readings are refreshed every few rounds; self-tests and codes about every 30 seconds. */
const EXTRA_EVERY = 3
const STATUS_EVERY_MS = 30_000
const MAX_FAILURES = 5

export type ConnectStep = 'adapter' | 'reset' | 'protocol' | 'sensors' | 'codes'

export interface CarInfo {
  adapter: string
  protocol: string
  vin: string | null
  /** Core sensors this car reports. */
  sensors: PerSensor<boolean>
  extras: ExtraId[]
}

export interface CarCodes {
  /** Confirmed codes that turn on the warning light. */
  stored: string[]
  /** Problems the car has noticed once but not yet confirmed. */
  pending: string[]
}

export interface CarLink {
  info: CarInfo
  source: SensorSource
  status: () => CarStatus | null
  codes: () => CarCodes
  onChange(listener: () => void): void
  onLost(listener: (message: string) => void): void
  close(): Promise<void>
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

/** Resets the adapter. Returns false if it does not answer, for example at the wrong USB speed. */
export async function resetAdapter(elm: Elm327): Promise<boolean> {
  try {
    await elm.send('ATZ', 2500)
  } catch (error) {
    if (error instanceof ObdError && error.kind === 'timeout') return false
    throw error
  }
  for (const command of ['ATE0', 'ATL0', 'ATS0', 'ATH0', 'ATSP0']) await elm.send(command)
  await elm.send('ATAT1').catch(() => undefined)
  return true
}

/** Sets up a reset adapter, learns what the car reports and reads the first full set of values. */
export async function startCar(elm: Elm327, onStep: (step: ConnectStep) => void): Promise<CarLink> {
  const transport: Transport = elm.transport
  onStep('protocol')
  const first = await elm.query('01', '00', 15000)
  if (!first) throw new ObdError('no-car', 'The car is not responding. Is the ignition on?')
  const masks: (number[] | null)[] = [first]
  if (supportedFrom(masks).has('20')) masks.push(await elm.query('01', '20').catch(() => null))
  if (supportedFrom(masks).has('40')) masks.push(await elm.query('01', '40').catch(() => null))
  const supported = supportedFrom(masks)
  const protocol = (await elm.send('ATDP').catch(() => ''))
    .replace(/[>\r\n]/g, ' ')
    .replace(/^\s*AUTO,\s*/i, '')
    .trim()

  onStep('sensors')
  const sensors = Object.fromEntries(
    SENSOR_IDS.map((id) => [id, id === 'battery' || Boolean(CORE[id] && supported.has(CORE[id].pid))]),
  ) as PerSensor<boolean>
  const extras = EXTRA_IDS.filter((id) => supported.has(EXTRAS[id].pid))
  const vin = parseVin(await elm.send('0902', 5000).catch(() => ''))

  const values = Object.fromEntries(SENSOR_IDS.map((id) => [id, Number.NaN])) as PerSensor<number>
  const extraValues: Extras = {}
  let status: CarStatus | null = null
  let codes: CarCodes = { stored: [], pending: [] }
  const changeListeners: (() => void)[] = []
  const lostListeners: ((message: string) => void)[] = []
  let failures = 0
  let running = true

  /** Reads one value; repeated failures mean the car or adapter has gone. */
  const attempt = async <T>(read: () => Promise<T>): Promise<T | null> => {
    try {
      const result = await read()
      failures = 0
      return result
    } catch (error) {
      if (error instanceof ObdError && error.kind === 'closed') throw error
      failures += 1
      if (failures >= MAX_FAILURES) throw new ObdError('no-car', 'The car stopped responding. The engine may have been switched off.')
      return null
    }
  }

  const readSensor = async (id: SensorId) => {
    const spec = CORE[id]
    if (id === 'battery' && !supported.has('42')) {
      const volts = await attempt(() => elm.send('ATRV'))
      const match = volts?.match(/(\d+(\.\d+)?)\s*V/i)
      if (match?.[1]) values.battery = Number(match[1])
      return
    }
    if (!spec || !sensors[id]) return
    const data = await attempt(() => elm.query('01', spec.pid))
    if (data && data.length > 0) values[id] = spec.decode(data[0] ?? 0, data[1] ?? 0)
  }

  const readExtras = async () => {
    for (const id of extras) {
      const data = await attempt(() => elm.query('01', EXTRAS[id].pid))
      if (data && data.length > 0) extraValues[id] = EXTRAS[id].decode(data[0] ?? 0, data[1] ?? 0)
    }
  }

  const readStatus = async () => {
    if (supported.has('01')) {
      const data = await attempt(() => elm.query('01', '01'))
      if (data && data.length >= 4) status = parseStatus(data)
    }
    const stored = await attempt(() => elm.send('03', 5000))
    const pending = await attempt(() => elm.send('07', 5000))
    codes = { stored: stored === null ? codes.stored : parseDtcs(stored, '03'), pending: pending === null ? codes.pending : parseDtcs(pending, '07') }
    changeListeners.forEach((l) => l())
  }

  // First full read before the dashboard switches over.
  for (const id of SENSOR_IDS) await readSensor(id)
  await readExtras()
  onStep('codes')
  await readStatus()

  const startedAt = Date.now()
  let tick = 0
  void (async () => {
    let round = 0
    let statusAt = Date.now()
    try {
      while (running) {
        const began = Date.now()
        for (const id of SENSOR_IDS) await readSensor(id)
        if (++round % EXTRA_EVERY === 0) await readExtras()
        if (Date.now() - statusAt > STATUS_EVERY_MS) {
          statusAt = Date.now()
          await readStatus()
        }
        await wait(Math.max(100, 500 - (Date.now() - began)))
      }
    } catch (error) {
      if (!running) return
      running = false
      const message = error instanceof ObdError && error.kind !== 'closed' ? error.message : 'The connection to the adapter was lost.'
      lostListeners.forEach((l) => l(message))
    }
  })()

  return {
    info: { adapter: transport.name, protocol: protocol || 'Detected automatically', vin, sensors, extras },
    source: {
      setScenario: () => undefined,
      next(at): Reading {
        tick += 1
        return { tick, at, driveSeconds: (at - startedAt) / 1000, values: { ...values }, extra: { ...extraValues } }
      },
    },
    status: () => status,
    codes: () => codes,
    onChange: (listener) => changeListeners.push(listener),
    onLost: (listener) => lostListeners.push(listener),
    async close() {
      running = false
      await transport.close().catch(() => undefined)
    },
  }
}
