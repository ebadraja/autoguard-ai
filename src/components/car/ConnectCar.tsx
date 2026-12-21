import { Bluetooth, Check, Plug, PlugZap, Usb, type LucideIcon } from 'lucide-react'
import { useState } from 'react'
import type { ConnectStep } from '../../core/obd/car'
import { connectCar, connectError, type AdapterKind } from '../../core/obd/connect'
import { bluetoothSupported, usbSupported } from '../../core/obd/transports'
import { useSimulation } from '../../store/useSimulation'
import { Button } from '../ui/Button'
import { Modal } from '../ui/Modal'

const STEPS: { id: ConnectStep; label: string }[] = [
  { id: 'adapter', label: 'Connecting to the adapter' },
  { id: 'reset', label: 'Setting up the adapter' },
  { id: 'protocol', label: 'Finding the language your car speaks' },
  { id: 'sensors', label: 'Checking which readings your car reports' },
  { id: 'codes', label: 'Reading fault codes and self-tests' },
]

const OPTIONS: { kind: AdapterKind; icon: LucideIcon; title: string; text: string; supported: () => boolean }[] = [
  { kind: 'bluetooth', icon: Bluetooth, title: 'Bluetooth adapter', text: 'A Bluetooth Low Energy (BLE) ELM327 adapter', supported: bluetoothSupported },
  { kind: 'usb', icon: Usb, title: 'USB adapter', text: 'An ELM327 adapter with a USB cable', supported: usbSupported },
]

type Phase = { name: 'choose' } | { name: 'working'; step: ConnectStep } | { name: 'failed'; message: string }

function ConnectDialog({ onClose }: { onClose: () => void }) {
  const attachCar = useSimulation((s) => s.attachCar)
  const [phase, setPhase] = useState<Phase>({ name: 'choose' })

  const start = async (kind: AdapterKind) => {
    setPhase({ name: 'working', step: 'adapter' })
    try {
      const link = await connectCar(kind, (step) => setPhase({ name: 'working', step }))
      attachCar(link)
      onClose()
    } catch (error) {
      const message = connectError(error)
      setPhase(message ? { name: 'failed', message } : { name: 'choose' })
    }
  }

  const current = phase.name === 'working' ? STEPS.findIndex((s) => s.id === phase.step) : -1
  return (
    <Modal title="Connect your car" onClose={phase.name === 'working' ? () => undefined : onClose}>
      {phase.name === 'choose' && (
        <>
          <ol className="mb-4 flex list-decimal flex-col gap-1 pl-5">
            <li>Plug an ELM327 OBD-II adapter into the port under the dashboard.</li>
            <li>Turn the ignition on, or start the engine.</li>
            <li>Choose how the adapter connects.</li>
          </ol>
          <div className="flex flex-col gap-3">
            {OPTIONS.map(({ kind, icon: Icon, title, text, supported }) => {
              const ok = supported()
              return (
                <button
                  key={kind}
                  type="button"
                  disabled={!ok}
                  onClick={() => void start(kind)}
                  className="flex min-h-16 items-center gap-4 rounded-md border border-border-strong p-4 text-left hover:border-accent-hi hover:bg-bg-alt disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-pill bg-accent text-white">
                    <Icon size={20} aria-hidden="true" />
                  </span>
                  <span>
                    <span className="block font-semibold">{title}</span>
                    <span className="block text-small text-text-muted">{ok ? text : 'Not available in this browser. Use Chrome or Edge on a computer or Android phone.'}</span>
                  </span>
                </button>
              )
            })}
          </div>
          <p className="mt-4 text-small text-text-muted">
            Browsers cannot use older “classic” Bluetooth or Wi-Fi adapters, and iPhones do not allow Bluetooth in the browser. Readings are only read, never changed.
          </p>
        </>
      )}

      {phase.name === 'working' && (
        <ol aria-live="polite" className="flex flex-col gap-3">
          {STEPS.map((s, i) => (
            <li key={s.id} className={`flex items-center gap-3 ${i > current ? 'text-text-muted' : ''}`}>
              <span className="flex h-6 w-6 shrink-0 items-center justify-center">
                {i < current ? (
                  <Check size={20} className="text-good-fg" aria-label="Done" />
                ) : i === current ? (
                  <span className="h-5 w-5 animate-spin rounded-pill border-2 border-accent border-t-transparent" aria-label="In progress" />
                ) : (
                  <span className="h-2 w-2 rounded-pill bg-decor" aria-hidden="true" />
                )}
              </span>
              {s.label}
            </li>
          ))}
        </ol>
      )}

      {phase.name === 'failed' && (
        <>
          <p role="alert" className="rounded-md border border-crit-border bg-crit-bg p-4 font-medium text-crit-fg">
            {phase.message}
          </p>
          <div className="mt-5 flex justify-end gap-3 mobile:[&>button]:flex-1">
            <Button variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button onClick={() => setPhase({ name: 'choose' })}>Try again</Button>
          </div>
        </>
      )}
    </Modal>
  )
}

/** Opens the connection steps, or disconnects when a car is connected. */
export function ConnectCarButton({ className = '' }: { className?: string }) {
  const mode = useSimulation((s) => s.mode)
  const detachCar = useSimulation((s) => s.detachCar)
  const [open, setOpen] = useState(false)
  return (
    <>
      {mode === 'car' ? (
        <Button variant="secondary" icon={Plug} className={className} onClick={() => detachCar()}>
          Disconnect car
        </Button>
      ) : (
        <Button variant="secondary" icon={PlugZap} className={className} onClick={() => setOpen(true)}>
          Connect car
        </Button>
      )}
      {open && <ConnectDialog onClose={() => setOpen(false)} />}
    </>
  )
}
