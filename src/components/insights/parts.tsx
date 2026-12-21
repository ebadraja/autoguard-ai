import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import type { Verdict } from '../../core/insights'
import type { Severity } from '../../core/types'
import { Badge } from '../ui/Badge'
import { Card } from '../ui/Card'
import { SEVERITY_STYLE } from '../ui/severity'

export const has = (v: number | undefined): v is number => v !== undefined && Number.isFinite(v)

export const NOT_REPORTED = 'Not reported by this car'

/** A titled card on the insights screen. */
export function Section({ title, icon: Icon, help, children, className = '' }: { title: string; icon: LucideIcon; help?: string; children: ReactNode; className?: string }) {
  return (
    <Card as="section" aria-label={title} className={`flex min-w-0 flex-col gap-4 ${className}`}>
      <div>
        <h2 className="flex items-center gap-2 text-h3">
          <Icon size={20} className="shrink-0 text-teal" aria-hidden="true" />
          {title}
        </h2>
        {help && <p className="mt-1 text-text-muted">{help}</p>}
      </div>
      {children}
    </Card>
  )
}

/** A headline number at the top of the screen. */
export function Tile({ icon: Icon, label, value, detail, badge }: { icon: LucideIcon; label: string; value: string; detail: string; badge?: { severity: Severity; label: string } }) {
  return (
    <Card className="flex min-w-0 flex-col gap-2 lcd:!p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="flex min-w-0 items-center gap-2 text-small text-text-muted">
          <Icon size={16} strokeWidth={2.5} className="shrink-0 text-teal" aria-hidden="true" />
          <span className="truncate">{label}</span>
        </span>
        {badge && <Badge severity={badge.severity} label={badge.label} size="sm" />}
      </div>
      <p className="text-h1 tabular-nums">{value}</p>
      <p className="text-small text-text-muted">{detail}</p>
    </Card>
  )
}

/** Plain-language reading of a group of values. */
export function VerdictBox({ verdict }: { verdict: Verdict }) {
  const { icon: Icon, bg, border, text, accent } = SEVERITY_STYLE[verdict.severity]
  return (
    <div className={`flex gap-3 rounded-md border p-3 ${bg} ${border}`}>
      <Icon size={20} className={`mt-0.5 shrink-0 ${accent}`} aria-hidden="true" />
      <div>
        <p className={`font-semibold ${text}`}>{verdict.title}</p>
        <p>{verdict.text}</p>
      </div>
    </div>
  )
}

/** A labelled value with a bar from min to max. */
export function Meter({ label, value, text, min, max, severity = 'good', note }: { label: string; value: number | undefined; text: string; min: number; max: number; severity?: Severity; note?: string }) {
  const known = has(value)
  const share = known ? Math.max(0, Math.min(1, (value - min) / (max - min))) : 0
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <span className="font-medium">{label}</span>
        <span className={`tabular-nums ${known ? 'font-semibold' : 'text-text-muted'}`}>{known ? text : NOT_REPORTED}</span>
      </div>
      {known && (
        <div className="mt-1.5 h-2 overflow-hidden rounded-pill bg-border" aria-hidden="true">
          <div className={`h-full origin-left rounded-pill ${SEVERITY_STYLE[severity].solid}`} style={{ transform: `scaleX(${share})`, transition: 'transform 400ms' }} />
        </div>
      )}
      {note && known && <p className="mt-1 text-small text-text-muted">{note}</p>}
    </div>
  )
}

/** A fuel trim: zero in the middle, adding fuel to the right, cutting fuel to the left. */
export function TrimBar({ label, value }: { label: string; value: number | undefined }) {
  const known = has(value)
  const clamped = known ? Math.max(-25, Math.min(25, value)) : 0
  const severity: Severity = !known ? 'good' : Math.abs(value) > 20 ? 'crit' : Math.abs(value) > 10 ? 'warn' : 'good'
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <span className="font-medium">{label}</span>
        <span className={`tabular-nums ${known ? 'font-semibold' : 'text-text-muted'}`}>{known ? `${value > 0 ? '+' : ''}${value.toFixed(1)} %` : NOT_REPORTED}</span>
      </div>
      {known && (
        <>
          <div className="relative mt-1.5 h-2 rounded-pill bg-border" aria-hidden="true">
            <span className="absolute inset-y-[-3px] left-1/2 w-0.5 bg-text-faint" />
            <span
              className={`absolute inset-y-0 rounded-pill ${SEVERITY_STYLE[severity].solid}`}
              style={clamped >= 0 ? { left: '50%', width: `${clamped * 2}%` } : { right: '50%', width: `${-clamped * 2}%` }}
            />
          </div>
          <div className="mt-1 flex justify-between text-small text-text-muted">
            <span>Cutting fuel</span>
            <span>Adding fuel</span>
          </div>
        </>
      )}
    </div>
  )
}

/** A list of label and value pairs. */
export function Facts({ rows }: { rows: [label: string, value: ReactNode][] }) {
  return (
    <dl className="divide-y divide-border">
      {rows.map(([label, value]) => (
        <div key={label} className="flex justify-between gap-4 py-2">
          <dt className="text-text-muted">{label}</dt>
          <dd className="text-right font-semibold tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  )
}

/** Driving score as a ring. */
export function ScoreRing({ score }: { score: number }) {
  const severity: Severity = score >= 80 ? 'good' : score >= 60 ? 'warn' : 'crit'
  const r = 42
  const length = 2 * Math.PI * r
  return (
    <svg viewBox="0 0 100 100" className="h-28 w-28 shrink-0" role="img" aria-label={`Driving score ${score} out of 100`}>
      <circle cx="50" cy="50" r={r} fill="none" stroke="var(--color-border)" strokeWidth="9" />
      <circle
        cx="50"
        cy="50"
        r={r}
        fill="none"
        stroke={SEVERITY_STYLE[severity].stroke}
        strokeWidth="9"
        strokeLinecap="round"
        strokeDasharray={`${(score / 100) * length} ${length}`}
        transform="rotate(-90 50 50)"
      />
      <text x="50" y="50" textAnchor="middle" dominantBaseline="central" className="fill-text text-[26px] font-bold">
        {score}
      </text>
    </svg>
  )
}
