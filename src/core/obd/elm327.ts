/**
 * Talks to an ELM327 OBD-II adapter: text commands ending in a carriage return,
 * answers ending in the ">" prompt. The transport (Bluetooth or USB) only moves text.
 */
export interface Transport {
  /** Shown to the driver, such as "Bluetooth: OBDII". */
  name: string
  write(text: string): Promise<void>
  onText(listener: (chunk: string) => void): void
  onClose(listener: () => void): void
  close(): Promise<void>
}

export class ObdError extends Error {
  constructor(
    readonly kind: 'timeout' | 'no-data' | 'no-car' | 'adapter' | 'closed',
    message: string,
  ) {
    super(message)
  }
}

/** Lines the adapter adds that are not part of the answer. */
const NOISE = /^(SEARCHING\.*|BUSINIT:.*OK|OK)$/
/** Answers that mean the car did not respond, as they look once spaces are removed. */
const NO_CAR = /UNABLETOCONNECT|BUSERROR|CANERROR|BUSINIT:\.*ERROR|FBERROR|DATAERROR|STOPPED|BUFFERFULL|LVRESET/

/** Splits an answer into clean lines without spaces, dropping the echoed command and status chatter. */
export function cleanLines(raw: string, command = ''): string[] {
  const echo = command.replace(/\s/g, '').toUpperCase()
  return raw
    .split(/[\r\n]+/)
    .map((line) => line.replace(/\s/g, '').toUpperCase())
    .filter((line) => line && line !== echo && !NOISE.test(line))
}

export class Elm327 {
  private buffer = ''
  private pending: { resolve: (text: string) => void; reject: (error: Error) => void; timer: ReturnType<typeof setTimeout> } | null = null
  private queue: Promise<unknown> = Promise.resolve()
  private closed = false

  constructor(readonly transport: Transport) {
    transport.onText((chunk) => {
      this.buffer += chunk
      const end = this.buffer.indexOf('>')
      if (end < 0 || !this.pending) return
      const answer = this.buffer.slice(0, end)
      this.buffer = this.buffer.slice(end + 1)
      const { resolve, timer } = this.pending
      this.pending = null
      clearTimeout(timer)
      resolve(answer)
    })
    transport.onClose(() => {
      this.closed = true
      this.pending?.reject(new ObdError('closed', 'The adapter disconnected.'))
      this.pending = null
    })
  }

  get isClosed() {
    return this.closed
  }

  /** Sends one command and waits for the prompt. Commands run one at a time. */
  send(command: string, timeoutMs = 3000): Promise<string> {
    const run = () =>
      new Promise<string>((resolve, reject) => {
        if (this.closed) return reject(new ObdError('closed', 'The adapter disconnected.'))
        this.buffer = ''
        const timer = setTimeout(() => {
          this.pending = null
          reject(new ObdError('timeout', `No answer to ${command}.`))
        }, timeoutMs)
        this.pending = { resolve, reject, timer }
        this.transport.write(`${command}\r`).catch((error: unknown) => {
          clearTimeout(timer)
          this.pending = null
          reject(error instanceof Error ? error : new ObdError('adapter', String(error)))
        })
      })
    const result = this.queue.then(run, run)
    this.queue = result.catch(() => undefined)
    return result
  }

  /** Data bytes of a mode 01 (or other mode) answer, or null when the car does not report it. */
  async query(mode: string, pid: string, timeoutMs?: number): Promise<number[] | null> {
    const command = mode + pid
    const raw = await this.send(command, timeoutMs)
    return parsePidAnswer(raw, mode, pid)
  }
}

/** Finds the answer line for a PID and returns its data bytes. Throws when the car is not responding. */
export function parsePidAnswer(raw: string, mode: string, pid: string): number[] | null {
  const lines = cleanLines(raw, mode + pid)
  if (lines.some((line) => NO_CAR.test(line))) throw new ObdError('no-car', 'The car is not responding. Is the ignition on?')
  const header = (parseInt(mode, 16) + 0x40).toString(16).toUpperCase().padStart(2, '0') + pid.toUpperCase()
  const line = lines.map((l) => l.replace(/^[0-9A-F]:/, '')).find((l) => l.startsWith(header))
  if (!line) return null
  return bytes(line.slice(header.length))
}

export const bytes = (hex: string): number[] => (hex.match(/[0-9A-F]{2}/gi) ?? []).map((b) => parseInt(b, 16))

/** Which PIDs from 01 to 60 the car reports, from the answers to 0100, 0120 and 0140. */
export function supportedFrom(masks: (number[] | null)[]): Set<string> {
  const supported = new Set<string>()
  masks.forEach((mask, block) => {
    mask?.slice(0, 4).forEach((byte, i) => {
      for (let bit = 0; bit < 8; bit++) {
        if (byte & (0x80 >> bit)) supported.add((block * 32 + i * 8 + bit + 1).toString(16).toUpperCase().padStart(2, '0'))
      }
    })
  })
  return supported
}

const LETTER = ['P', 'C', 'B', 'U']

/** Fault codes from a mode 03, 07 or 0A answer. Handles CAN (with a count byte) and older protocols. */
export function parseDtcs(raw: string, mode: '03' | '07' | '0A'): string[] {
  const header = (parseInt(mode, 16) + 0x40).toString(16).toUpperCase()
  const lines = cleanLines(raw, mode).filter((l) => !/^[0-9A-F]{3}$/.test(l) && l !== 'NODATA')
  // Long CAN answers come as numbered frames ("0:", "1:"): join them into one message.
  const framed = lines.filter((l) => /^[0-9A-F]:/.test(l)).map((l) => l.slice(2))
  const messages = [
    ...(framed.length > 0 ? [{ text: framed.join(''), can: true }] : []),
    ...lines.filter((l) => !/^[0-9A-F]:/.test(l)).map((text) => ({ text, can: false })),
  ]
  const codes = new Set<string>()
  for (const message of messages) {
    if (!message.text.startsWith(header)) continue
    let data = bytes(message.text.slice(header.length))
    // CAN answers start with a count byte, which makes single-frame answers an odd length.
    if (message.can || data.length % 2 === 1) data = data.slice(1, 1 + 2 * (data[0] ?? 0))
    for (let i = 0; i + 1 < data.length; i += 2) {
      const a = data[i] ?? 0
      const b = data[i + 1] ?? 0
      if (a === 0 && b === 0) continue
      codes.add(`${LETTER[a >> 6]}${(a >> 4) & 3}${(a & 0xf).toString(16)}${b.toString(16).padStart(2, '0')}`.toUpperCase())
    }
  }
  return [...codes]
}

/** The 17-character vehicle identification number from a 0902 answer. */
export function parseVin(raw: string): string | null {
  const chars = cleanLines(raw, '0902')
    .map((l) => l.replace(/^[0-9A-F]:/, ''))
    .flatMap((l) => bytes(l))
    .map((b) => String.fromCharCode(b))
    .filter((c) => /[A-HJ-NPR-Z0-9]/.test(c))
  return chars.length >= 17 ? chars.slice(-17).join('') : null
}

const SPARK = ['Catalytic converter', 'Heated catalytic converter', 'Fuel vapour system', 'Secondary air', null, 'Oxygen sensors', 'Oxygen sensor heaters', 'Exhaust gas recirculation']
const DIESEL = ['Exhaust catalyst', 'NOx treatment', null, 'Turbo boost pressure', null, 'Exhaust gas sensor', 'Particle filter', 'Exhaust gas recirculation']
const CHECKS: Record<string, string> = {
  Misfire: 'Each cylinder fires properly',
  'Fuel system': 'The right amount of fuel is delivered',
  Components: 'Sensors and wiring respond correctly',
  'Catalytic converter': 'The exhaust is being cleaned',
  'Heated catalytic converter': 'The exhaust cleaner warms up quickly',
  'Fuel vapour system': 'No fuel vapour leaks from the tank',
  'Secondary air': 'Extra air helps the exhaust warm up',
  'Oxygen sensors': 'Exhaust oxygen is measured accurately',
  'Oxygen sensor heaters': 'The oxygen sensors warm up quickly',
  'Exhaust gas recirculation': 'Some exhaust is recycled to cut emissions',
  'Exhaust catalyst': 'The exhaust is being cleaned',
  'NOx treatment': 'Nitrogen oxides are removed from the exhaust',
  'Turbo boost pressure': 'The turbo builds the right pressure',
  'Exhaust gas sensor': 'Exhaust readings are accurate',
  'Particle filter': 'Soot is trapped and burned off',
}

/** Warning light, code count and self-test results from the four bytes of PID 01. */
export function parseStatus(data: number[]): { mil: boolean; codeCount: number; monitors: { name: string; checks: string; complete: boolean }[] } {
  const [a = 0, b = 0, c = 0, d = 0] = data
  const monitors: { name: string; checks: string; complete: boolean }[] = []
  const add = (name: string, available: boolean, incomplete: boolean) => {
    if (available) monitors.push({ name, checks: CHECKS[name] ?? '', complete: !incomplete })
  }
  ;['Misfire', 'Fuel system', 'Components'].forEach((name, bit) => add(name, Boolean(b & (1 << bit)), Boolean(b & (1 << (bit + 4)))))
  const names = b & 0x08 ? DIESEL : SPARK
  names.forEach((name, bit) => name && add(name, Boolean(c & (1 << bit)), Boolean(d & (1 << bit))))
  return { mil: Boolean(a & 0x80), codeCount: a & 0x7f, monitors }
}
