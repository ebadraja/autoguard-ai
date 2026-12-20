import { motion } from 'framer-motion'
import { CarFront, Monitor, Smartphone } from 'lucide-react'
import type { ViewMode } from '../../hooks/useBreakpoint'
import { useViewMode } from '../../hooks/useViewMode'
import { Dropdown } from '../ui/Dropdown'
import { ICON_BUTTON } from './styles'

const VIEWS = [
  { id: 'desktop', label: 'Desktop', icon: Monitor },
  { id: 'lcd', label: 'In-car', icon: CarFront },
  { id: 'mobile', label: 'Mobile', icon: Smartphone },
] as const satisfies readonly { id: ViewMode; label: string; icon: typeof Monitor }[]

export function ViewSwitcher() {
  const { mode, choose } = useViewMode()

  if (mode === 'mobile') {
    return (
      <Dropdown label="Change view" triggerClass={ICON_BUTTON} trigger={<Smartphone size={20} aria-hidden="true" />}>
        {(close) =>
          VIEWS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              aria-pressed={id === mode}
              onClick={() => {
                choose(id)
                close()
              }}
              className={`flex h-11 w-full items-center gap-3 rounded-md px-3 font-medium ${id === mode ? 'bg-accent text-white' : 'hover:bg-bg-alt'}`}
            >
              <Icon size={20} aria-hidden="true" />
              {label}
            </button>
          ))
        }
      </Dropdown>
    )
  }

  return (
    <div role="group" aria-label="View mode" className="flex rounded-md border border-border bg-bg-alt p-1 lcd:border-0 lcd:bg-transparent lcd:p-0">
      {VIEWS.map(({ id, label, icon: Icon }) => (
        <button
          key={id}
          type="button"
          aria-pressed={id === mode}
          aria-label={`${label} view`}
          title={`${label} view`}
          onClick={() => choose(id)}
          className={`relative flex h-8 items-center gap-2 rounded-sm px-3 text-small font-semibold lcd:h-12 lcd:w-12 lcd:justify-center lcd:rounded-md lcd:px-0 ${id === mode ? 'text-white' : 'text-text-faint hover:bg-border'}`}
        >
          {id === mode && <motion.span layoutId="view-pill" className="absolute inset-0 rounded-[inherit] bg-accent" transition={{ duration: 0.3 }} />}
          <Icon size={16} strokeWidth={2.5} className="relative lcd:h-5 lcd:w-5" aria-hidden="true" />
          <span className="relative lcd:hidden">{label}</span>
        </button>
      ))}
    </div>
  )
}
