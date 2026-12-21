import type { Transport } from '../src/core/obd/elm327'

export interface FakeCar {
  /** Mode 01 PIDs the car reports, and their data bytes. */
  pids: Record<string, string>
  stored?: string
  pending?: string
  vin?: string
  /** Answer to 0100 when the car is off. */
  off?: boolean
  spaces?: boolean
}

const mask = (pids: string[], block: number) => {
  const bits = [0, 0, 0, 0]
  for (const pid of pids) {
    const n = parseInt(pid, 16) - block * 32 - 1
    if (n >= 0 && n < 32) bits[n >> 3]! |= 0x80 >> (n & 7)
  }
  return bits.map((b) => b.toString(16).toUpperCase().padStart(2, '0')).join(' ')
}

/** An ELM327 that answers like a real adapter, for tests without a car. */
export function fakeAdapter(car: FakeCar): Transport & { sent: string[] } {
  const listeners: ((chunk: string) => void)[] = []
  const sent: string[] = []
  const reply = (text: string) => {
    setTimeout(() => listeners.forEach((l) => l(`${text}\r\r>`)), 1)
  }
  const supported = [...Object.keys(car.pids), '01', '20', '40'].filter((p, i, all) => all.indexOf(p) === i)
  const fmt = (hex: string) => (car.spaces === false ? hex.replace(/ /g, '') : hex)
  return {
    name: 'Fake adapter',
    sent,
    async write(text) {
      const command = text.trim().toUpperCase()
      sent.push(command)
      if (command === 'ATZ') return reply('\r\rELM327 v1.5')
      if (command === 'ATDP') return reply('AUTO, ISO 15765-4 (CAN 11/500)')
      if (command === 'ATRV') return reply('12.6V')
      if (command.startsWith('AT')) return reply('OK')
      if (command === '0100' && car.off) return reply('SEARCHING...\rUNABLE TO CONNECT')
      if (command === '03') return reply(car.stored ?? '43 00')
      if (command === '07') return reply(car.pending ?? '47 00')
      if (command === '0902') return reply(car.vin ?? 'NO DATA')
      const pid = command.slice(2)
      if (command.startsWith('01') && ['00', '20', '40'].includes(pid)) {
        const block = parseInt(pid, 16) / 32
        return reply(`${command === '0100' ? 'SEARCHING...\r' : ''}${fmt(`41 ${pid} ${mask(supported, block)}`)}`)
      }
      const data = car.pids[pid]
      return reply(data ? fmt(`41 ${pid} ${data}`) : 'NO DATA')
    },
    onText: (l) => listeners.push(l),
    onClose: () => undefined,
    close: async () => undefined,
  }
}
