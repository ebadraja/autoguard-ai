import { ObdError, type Transport } from './elm327'

/**
 * Bluetooth Low Energy services used by ELM327 adapters. Most expose a serial-like
 * service with one characteristic to write commands and one that notifies answers.
 */
const BLE_SERVICES: BluetoothServiceUUID[] = [
  0xfff0,
  0xffe0,
  0x18f0,
  'e7810a71-73ae-499d-8c15-faa9aef0c3f2',
  '0000beef-0000-1000-8000-00805f9b34fb',
]
const BLE_NAMES = ['OBD', 'Vgate', 'vLink', 'IOS-Vlink', 'Android-Vlink', 'V-LINK', 'VEEPEAK', 'OBDLink', 'ELM', 'KONNWEI', 'Carista']
/** Bluetooth Low Energy packets are small; longer commands are split. */
const BLE_CHUNK = 20

export const bluetoothSupported = () => typeof navigator !== 'undefined' && 'bluetooth' in navigator
export const usbSupported = () => typeof navigator !== 'undefined' && 'serial' in navigator

/** Asks the driver to pick a Bluetooth adapter, then finds its read and write channels. */
export async function connectBluetooth(): Promise<Transport> {
  const device = await navigator.bluetooth.requestDevice({
    filters: [...BLE_SERVICES.map((service) => ({ services: [service] })), ...BLE_NAMES.map((namePrefix) => ({ namePrefix }))],
    optionalServices: BLE_SERVICES,
  })
  const server = await device.gatt?.connect()
  if (!server) throw new ObdError('adapter', 'Could not connect to the adapter.')

  let reader: BluetoothRemoteGATTCharacteristic | undefined
  let writer: BluetoothRemoteGATTCharacteristic | undefined
  for (const service of await server.getPrimaryServices()) {
    const characteristics = await service.getCharacteristics()
    const notify = characteristics.find((c) => c.properties.notify || c.properties.indicate)
    const write = characteristics.find((c) => c.properties.write || c.properties.writeWithoutResponse)
    if (notify && write) {
      reader = notify
      writer = write
      break
    }
  }
  if (!reader || !writer) {
    server.disconnect()
    throw new ObdError('adapter', 'This Bluetooth device does not look like an OBD-II adapter.')
  }

  const decoder = new TextDecoder()
  const encoder = new TextEncoder()
  const textListeners: ((chunk: string) => void)[] = []
  const closeListeners: (() => void)[] = []
  reader.addEventListener('characteristicvaluechanged', (event) => {
    const value = (event.target as BluetoothRemoteGATTCharacteristic).value
    if (value) textListeners.forEach((l) => l(decoder.decode(value)))
  })
  device.addEventListener('gattserverdisconnected', () => closeListeners.forEach((l) => l()))
  await reader.startNotifications()

  const out = writer
  const withoutResponse = out.properties.writeWithoutResponse
  return {
    name: `Bluetooth: ${device.name ?? 'OBD-II adapter'}`,
    async write(text) {
      const data = encoder.encode(text)
      for (let i = 0; i < data.length; i += BLE_CHUNK) {
        const chunk = data.slice(i, i + BLE_CHUNK)
        await (withoutResponse ? out.writeValueWithoutResponse(chunk) : out.writeValueWithResponse(chunk))
      }
    },
    onText: (listener) => textListeners.push(listener),
    onClose: (listener) => closeListeners.push(listener),
    async close() {
      if (device.gatt?.connected) device.gatt.disconnect()
    },
  }
}

/** Asks the driver to pick a USB adapter. */
export const requestUsbPort = () => navigator.serial.requestPort()

/** Opens a USB adapter at one speed. ELM327 chips usually use 38400, some 9600 or 115200. */
export async function openUsb(port: SerialPort, baudRate: number): Promise<Transport> {
  await port.open({ baudRate })
  const decoder = new TextDecoder()
  const encoder = new TextEncoder()
  const textListeners: ((chunk: string) => void)[] = []
  const closeListeners: (() => void)[] = []
  const reader = port.readable?.getReader()
  let open = true

  void (async () => {
    try {
      while (open && reader) {
        const { value, done } = await reader.read()
        if (done) break
        if (value) textListeners.forEach((l) => l(decoder.decode(value)))
      }
    } catch (error) {
      console.warn('USB adapter read stopped:', error)
    } finally {
      if (open) closeListeners.forEach((l) => l())
      open = false
    }
  })()

  return {
    name: 'USB adapter',
    async write(text) {
      const writer = port.writable?.getWriter()
      if (!writer) throw new ObdError('closed', 'The adapter disconnected.')
      try {
        await writer.write(encoder.encode(text))
      } finally {
        writer.releaseLock()
      }
    },
    onText: (listener) => textListeners.push(listener),
    onClose: (listener) => closeListeners.push(listener),
    async close() {
      open = false
      await reader?.cancel().catch(() => undefined)
      reader?.releaseLock()
      await port.close().catch(() => undefined)
    },
  }
}
