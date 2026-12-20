import { format } from 'date-fns'
import { Bell } from 'lucide-react'
import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { formatReading } from '../../core/format'
import { describeEvent } from '../../core/session'
import { usePrefs } from '../../store/usePrefs'
import { useSimulation } from '../../store/useSimulation'
import { buttonClass } from '../ui/Button'
import { Dropdown } from '../ui/Dropdown'
import { SEVERITY_STYLE } from '../ui/severity'
import { ICON_BUTTON } from './styles'

const SHOWN = 3

function Alerts({ close }: { close: () => void }) {
  const events = useSimulation((s) => s.events)
  const markSeen = useSimulation((s) => s.markSeen)
  const units = usePrefs((s) => s.units)

  // Alerts that arrive while the panel is open count as seen too.
  useEffect(markSeen, [events, markSeen])

  return (
    <>
      <h2 className="px-3 py-2 text-h3">Latest alerts</h2>
      {events.length === 0 ? (
        <p className="px-3 pb-3 text-text-muted">No alerts yet. We will tell you here if something needs attention.</p>
      ) : (
        <ul>
          {events.slice(0, SHOWN).map((e) => {
            const { icon: Icon, accent } = SEVERITY_STYLE[e.severity]
            return (
              <li key={e.id}>
                <Link to={e.dtc ? `/faults?code=${e.dtc}` : '/history'} onClick={close} className="flex min-h-12 gap-3 rounded-md px-3 py-2 hover:bg-bg-alt focus-visible:outline-offset-[-2px]">
                  <Icon size={20} className={`mt-0.5 shrink-0 ${accent}`} aria-hidden="true" />
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium">{describeEvent(e)}</span>
                    <span className="flex justify-between gap-2 text-small text-text-muted">
                      {formatReading(e.sensor, e.value, units)}
                      <time>{format(e.at, 'h:mm:ss a')}</time>
                    </span>
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
      <Link to="/history" onClick={close} className={`${buttonClass('ghost')} w-full`}>
        See all problems
      </Link>
    </>
  )
}

export function NotificationsMenu() {
  const unseen = useSimulation((s) => s.events.filter((e) => e.id > s.seenId).length)
  return (
    <Dropdown
      label={unseen > 0 ? `Notifications, ${unseen} new` : 'Notifications'}
      triggerClass={ICON_BUTTON}
      panelClass="w-80"
      trigger={
        <>
          <Bell size={20} aria-hidden="true" />
          {unseen > 0 && (
            <span className="absolute right-0.5 top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-pill bg-crit-solid px-1 text-[11px] font-bold leading-none text-white" aria-hidden="true">
              {unseen > 9 ? '9+' : unseen}
            </span>
          )}
        </>
      }
    >
      {(close) => <Alerts close={close} />}
    </Dropdown>
  )
}
