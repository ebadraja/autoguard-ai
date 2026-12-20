import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

interface PillProps {
  icon?: LucideIcon
  iconClass?: string
  className?: string
  children: ReactNode
}

export function Pill({ icon: Icon, iconClass = '', className = 'border-border bg-bg-alt text-text', children }: PillProps) {
  return (
    <span className={`inline-flex min-h-8 items-center gap-2 rounded-pill border px-3 py-1 text-small ${className}`}>
      {Icon && <Icon size={16} strokeWidth={2.5} className={`shrink-0 ${iconClass}`} aria-hidden="true" />}
      {children}
    </span>
  )
}
