import { Clock, PlugZap } from 'lucide-react'
import { useSimulation } from '../../store/useSimulation'
import { useViewMode } from '../../hooks/useViewMode'
import { usePrefs } from '../../store/usePrefs'
import { Logo } from './Logo'
import { NotificationsMenu } from './NotificationsMenu'
import { SettingsMenu } from './SettingsMenu'
import { StatusPill } from './StatusPill'
import { UserMenu } from './UserMenu'
import { ViewSwitcher } from './ViewSwitcher'

function DemoClockLabel() {
  const car = useSimulation((s) => s.mode === 'car')
  const Icon = car ? PlugZap : Clock
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-small text-text-muted">
      <Icon size={16} strokeWidth={2.5} className={car ? 'text-good-fg' : ''} aria-hidden="true" />
      {car ? 'Live from your car' : 'Demo time: 10× real-time'}
    </span>
  )
}

export function Header() {
  const { mode } = useViewMode()
  const dark = usePrefs((s) => s.theme === 'dark')
  return (
    <header className="relative z-30 shrink-0 border-b border-border bg-surface">
      <div className="flex h-16 items-center gap-5 px-6 lcd:gap-4 lcd:px-5 mobile:gap-2 mobile:px-3">
        {mode !== 'desktop' && <Logo size="sm" variant="mark" onDark={dark} />}
        <StatusPill />
        {mode !== 'mobile' && <DemoClockLabel />}
        <div className="ml-auto flex items-center gap-2 lcd:gap-1 mobile:gap-0">
          {mode !== 'mobile' && <ViewSwitcher />}
          <NotificationsMenu />
          <SettingsMenu />
          <UserMenu />
        </div>
      </div>
      {mode === 'mobile' && (
        <div className="flex h-7 items-center justify-center border-t border-border">
          <DemoClockLabel />
        </div>
      )}
    </header>
  )
}
