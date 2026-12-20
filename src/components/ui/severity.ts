import { CircleCheck, Info, OctagonAlert, TriangleAlert, type LucideIcon } from 'lucide-react'
import type { Severity } from '../../core/types'

interface SeverityStyle {
  icon: LucideIcon
  /** Text colour, AA compliant on the matching background. */
  text: string
  /** Icon and accent colour. */
  accent: string
  bg: string
  border: string
  solid: string
  stroke: string
}

export const SEVERITY_STYLE: Record<Severity, SeverityStyle> = {
  good: { icon: CircleCheck, text: 'text-good-fg', accent: 'text-good-fg', bg: 'bg-good-bg', border: 'border-good-border', solid: 'bg-good-fg', stroke: 'var(--color-good-fg)' },
  minor: { icon: Info, text: 'text-text-faint', accent: 'text-text-faint', bg: 'bg-bg-alt', border: 'border-border-strong', solid: 'bg-decor', stroke: 'var(--color-decor-faint)' },
  warn: { icon: TriangleAlert, text: 'text-warn-text', accent: 'text-warn-fg', bg: 'bg-warn-bg', border: 'border-warn-border', solid: 'bg-warn-fg', stroke: 'var(--color-warn-fg)' },
  crit: { icon: OctagonAlert, text: 'text-crit-fg', accent: 'text-crit-fg', bg: 'bg-crit-bg', border: 'border-crit-border', solid: 'bg-crit-fg', stroke: 'var(--color-crit-fg)' },
}
