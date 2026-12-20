import type { Severity } from '../../core/types'
import { SEVERITY_STYLE } from './severity'

const WIDTH = 100
const HEIGHT = 32

/** Catmull-Rom spline through the points, as cubic Béziers. */
function smoothPath(points: [number, number][]): string {
  const at = (i: number) => points[Math.max(0, Math.min(points.length - 1, i))] ?? [0, 0]
  const f = (n: number) => n.toFixed(2)
  let d = `M${f(at(0)[0])} ${f(at(0)[1])}`
  for (let i = 0; i < points.length - 1; i++) {
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)]
    d += `C${f(p1[0] + (p2[0] - p0[0]) / 6)} ${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)} ${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])} ${f(p2[1])}`
  }
  return d
}

interface SparklineProps {
  values: number[]
  severity: Severity
  /** Smallest visible span, so ordinary noise does not look dramatic. */
  minSpan: number
  className?: string
}

export function Sparkline({ values, severity, minSpan, className = 'h-9 w-full' }: SparklineProps) {
  if (values.length < 2) return <div className={className} />
  const min = Math.min(...values)
  const max = Math.max(...values)
  const span = Math.max(max - min, minSpan)
  const bottom = (min + max - span) / 2
  const points = values.map((v, i): [number, number] => [
    (i / (values.length - 1)) * WIDTH,
    HEIGHT - 3 - ((v - bottom) / span) * (HEIGHT - 6),
  ])
  return (
    <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} preserveAspectRatio="none" className={className} aria-hidden="true">
      <path d={smoothPath(points)} fill="none" stroke={SEVERITY_STYLE[severity].stroke} strokeWidth="2" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  )
}
