import { startCar, resetAdapter, type CarLink, type ConnectStep } from './car'
import { Elm327, ObdError, type Transport } from './elm327'
import { connectBluetooth, openUsb, requestUsbPort } from './transports'

export type AdapterKind = 'bluetooth' | 'usb'

/** USB adapters do not say which speed they use, so each common one is tried. */
const USB_SPEEDS = [38400, 9600, 115200]

async function finish(transport: Transport, onStep: (step: ConnectStep) => void): Promise<CarLink | null> {
  const elm = new Elm327(transport)
  onStep('reset')
  if (!(await resetAdapter(elm))) return null
  return startCar(elm, onStep)
}

/** Opens an adapter, sets it up and starts reading the car. Closes the adapter if anything fails. */
export async function connectCar(kind: AdapterKind, onStep: (step: ConnectStep) => void): Promise<CarLink> {
  onStep('adapter')
  if (kind === 'bluetooth') {
    const transport = await connectBluetooth()
    try {
      const link = await finish(transport, onStep)
      if (link) return link
      throw new ObdError('adapter', 'The adapter did not answer. Unplug it, plug it back in and try again.')
    } catch (error) {
      await transport.close()
      throw error
    }
  }

  const port = await requestUsbPort()
  for (const speed of USB_SPEEDS) {
    const transport = await openUsb(port, speed)
    try {
      const link = await finish(transport, onStep)
      if (link) return link
    } catch (error) {
      await transport.close()
      throw error
    }
    await transport.close()
  }
  throw new ObdError('adapter', 'The adapter did not answer. Check that it is an ELM327 adapter and try again.')
}

/** A short, plain message for anything that went wrong while connecting. Null when the driver cancelled. */
export function connectError(error: unknown): string | null {
  if (error instanceof ObdError) return error.message
  if (error instanceof DOMException) {
    if (error.name === 'NotFoundError' || error.name === 'AbortError') return null
    if (error.name === 'InvalidStateError') return 'The adapter is already open in another tab or app. Close it there and try again.'
    if (error.name === 'SecurityError' || error.name === 'NotAllowedError') return 'The browser did not allow access to the adapter.'
    if (error.name === 'NetworkError') return 'Could not open the adapter. Unplug it, plug it back in and try again.'
  }
  console.error('Car connection failed:', error)
  return 'Could not connect to the adapter. Unplug it, plug it back in and try again.'
}
