import { FlaskConical, PlugZap } from 'lucide-react'
import { useSimulation } from '../../store/useSimulation'
import { NavLink } from 'react-router-dom'
import { Logo } from './Logo'
import { NAV_ITEMS } from './nav'

export function Sidebar() {
  const car = useSimulation((s) => s.mode === 'car')
  const Icon = car ? PlugZap : FlaskConical
  return (
    <aside className="flex w-60 shrink-0 flex-col bg-navy text-white">
      <div className="flex h-16 items-center px-5">
        <Logo size="sm" onDark />
      </div>
      <nav aria-label="Main" className="flex flex-1 flex-col gap-1 px-3 py-4">
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              `group relative flex h-11 items-center gap-3 overflow-hidden rounded-md px-4 font-medium transition-colors focus-visible:outline-offset-[-2px] ${
                isActive ? 'bg-accent text-white' : 'text-[#CBD5E1] hover:bg-navy-soft hover:text-white'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <span
                  className={`absolute inset-y-0 left-0 w-[3px] origin-left bg-accent-hi transition-transform duration-[140ms] ease-out ${
                    isActive ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100'
                  }`}
                />
                <Icon size={20} aria-hidden="true" />
                {label}
              </>
            )}
          </NavLink>
        ))}
      </nav>
      <p className="flex items-start gap-2 px-5 py-5 text-small text-[#CBD5E1]">
        <Icon size={16} strokeWidth={2.5} className="mt-px shrink-0" aria-hidden="true" />
        {car ? 'Live data from your car through an OBD-II adapter.' : 'Simulated sensor data. Not connected to a real vehicle.'}
      </p>
    </aside>
  )
}
