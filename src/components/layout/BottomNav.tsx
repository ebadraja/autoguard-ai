import { motion } from 'framer-motion'
import { NavLink } from 'react-router-dom'
import { NAV_ITEMS } from './nav'

export function BottomNav() {
  return (
    <nav aria-label="Main" className="z-30 flex h-16 shrink-0 bg-navy text-white">
      {NAV_ITEMS.map(({ to, short, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          end={to === '/'}
          className={({ isActive }) =>
            `relative flex flex-1 flex-col items-center justify-center gap-1 text-small font-semibold focus-visible:outline-offset-[-4px] lcd:flex-row lcd:gap-2 lcd:text-h3 ${
              isActive ? 'text-white' : 'text-[#CBD5E1] hover:bg-navy-soft'
            }`
          }
        >
          {({ isActive }) => (
            <>
              {isActive && <motion.span layoutId="nav-bar" className="absolute inset-x-3 top-0 h-[3px] bg-accent-hi" transition={{ duration: 0.3 }} />}
              <Icon size={24} aria-hidden="true" />
              {short}
            </>
          )}
        </NavLink>
      ))}
    </nav>
  )
}
