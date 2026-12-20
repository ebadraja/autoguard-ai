import { Clock } from 'lucide-react'
import { StatusPill } from './StatusPill'

export function DemoClockLabel() {
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-small text-text-muted">
      <Clock size={16} strokeWidth={2.5} aria-hidden="true" />
      Demo time: 10× real-time
    </span>
  )
}

export function Header() {
  return (
    <header className="relative z-30 flex h-16 shrink-0 items-center gap-5 border-b border-border bg-surface px-6">
      <StatusPill />
      <DemoClockLabel />
    </header>
  )
}
