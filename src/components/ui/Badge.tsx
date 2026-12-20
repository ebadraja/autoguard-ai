import { SEVERITY_LABEL } from '../../core/format'
import type { Severity } from '../../core/types'
import { SEVERITY_STYLE } from './severity'

interface BadgeProps {
  severity: Severity
  label?: string
  size?: 'sm' | 'md'
}

export function Badge({ severity, label = SEVERITY_LABEL[severity], size = 'md' }: BadgeProps) {
  const style = SEVERITY_STYLE[severity]
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-pill border px-2 text-[11px] font-bold uppercase leading-none tracking-[0.05em] ${
        size === 'sm' ? 'h-[18px]' : 'h-[22px]'
      } ${style.bg} ${style.text} ${style.border}`}
    >
      <span className={`h-1.5 w-1.5 rounded-pill ${style.solid} ${severity === 'crit' ? 'crit-dot' : ''}`} aria-hidden="true" />
      {label}
    </span>
  )
}
