import { format } from 'date-fns'
import { useNavigate } from 'react-router-dom'
import { formatUptime } from '../../core/format'
import { HOME } from '../../core/places'
import type { Severity } from '../../core/types'
import { useNow } from '../../hooks/useNow'
import { useLocation } from '../../store/useLocation'
import { useSimulation } from '../../store/useSimulation'
import { signOut } from '../../core/signOut'
import { Badge } from '../ui/Badge'
import { Button } from '../ui/Button'
import { Modal } from '../ui/Modal'
import { Logo } from './Logo'

interface ModalContentProps {
  onClose: () => void
}

function Facts({ rows }: { rows: [label: string, value: string][] }) {
  return (
    <dl className="divide-y divide-border">
      {rows.map(([label, value]) => (
        <div key={label} className="flex justify-between gap-4 py-2.5">
          <dt className="text-text-muted">{label}</dt>
          <dd className="text-right font-semibold tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  )
}

export function ProfileModal({ onClose }: ModalContentProps) {
  const session = useSimulation((s) => s.session)
  const problems = useSimulation((s) => s.events.length)
  const now = useNow()
  const live = useLocation((s) => s.status === 'live')
  return (
    <Modal title="Profile" onClose={onClose}>
      <Facts
        rows={[
          ['Driver', 'Demo driver'],
          ['Car', 'Simulated car, 8 sensors'],
          ['Location', live ? 'Your live location' : `${HOME.name} (demo)`],
          ['Session started', format(session.startedAt, 'h:mm a')],
          ['Session length', formatUptime(now - session.startedAt)],
          ['Problems logged', String(problems)],
        ]}
      />
      <p className="mt-3 text-text-muted">This demo has no accounts. Nothing about you is collected or saved.</p>
    </Modal>
  )
}

const MEANINGS: [Severity, string][] = [
  ['good', 'Normal. Nothing to do.'],
  ['minor', 'Worth knowing. Mention it at your next service.'],
  ['warn', 'Something is outside its safe range. Plan a stop soon.'],
  ['crit', 'Pull over safely and switch off the engine.'],
]

export function HelpModal({ onClose }: ModalContentProps) {
  const navigate = useNavigate()
  return (
    <Modal title="Help" onClose={onClose}>
      <h3 className="mb-2 text-h3">What the labels mean</h3>
      <ul className="flex flex-col gap-2">
        {MEANINGS.map(([severity, text]) => (
          <li key={severity} className="flex items-center gap-3">
            <span className="w-[104px] shrink-0">
              <Badge severity={severity} />
            </span>
            {text}
          </li>
        ))}
      </ul>
      <h3 className="mb-2 mt-5 text-h3">Try it</h3>
      <ol className="flex list-decimal flex-col gap-1.5 pl-5">
        <li>On the Dashboard, pick a problem under Simulation Control.</li>
        <li>Watch the reading change. The label turns to Watch Out, then Stop Now.</li>
        <li>Open Safe Drive Radius to see how far the car can still go.</li>
        <li>Open Fault Explainer to read what is wrong and what to do.</li>
        <li>Open Car Insights for fuel use, driving score and the car’s self-checks.</li>
        <li>Save a PDF from Reports to show a mechanic.</li>
      </ol>
      <div className="mt-5 flex justify-end">
        <Button
          onClick={() => {
            onClose()
            navigate('/')
          }}
        >
          Go to Dashboard
        </Button>
      </div>
    </Modal>
  )
}

export function AboutModal({ onClose }: ModalContentProps) {
  return (
    <Modal title="About" onClose={onClose}>
      <Logo size="md" />
      <p className="mt-4">AutoGuard AI watches a car’s sensors, warns the driver early, and explains problems in plain language.</p>
      <div className="mt-3">
        <Facts
          rows={[
            ['Version', '1.0'],
            ['Project', 'Final Year Project, BSSE'],
            ['University', 'NUML Islamabad'],
            ['Made by', 'Ebad Raja'],
          ]}
        />
      </div>
      <p className="mt-3 text-text-muted">
        Demo readings are simulated and run at 10× driving time. With an ELM327 adapter it can read a real car. This is a demonstration, not a replacement for a mechanic. Map data © OpenStreetMap contributors.
      </p>
    </Modal>
  )
}

export function SignOutModal({ onClose }: ModalContentProps) {
  return (
    <Modal title="Sign out?" onClose={onClose}>
      <p>This ends the session and clears its readings and problems. Download a report first if you want to keep them.</p>
      <div className="mt-5 flex justify-end gap-3 mobile:[&>button]:flex-1">
        <Button variant="secondary" onClick={onClose}>
          Stay
        </Button>
        <Button variant="danger" onClick={signOut}>
          Sign out
        </Button>
      </div>
    </Modal>
  )
}
