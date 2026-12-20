import { motion } from 'framer-motion'
import { useId } from 'react'

const MARK_HEIGHT = { sm: 32, md: 48, lg: 120 } as const

export const SHIELD = 'M32 3 58 12v22c0 18-12 29-26 35C18 63 6 52 6 34V12Z'
const CAR =
  'M20 41 24 32q1-2 3-2h10q2 0 3 2l4 9q3 1 3 4v7q0 1-1 1h-3q-1 0-1-1v-2H22v2q0 1-1 1h-3q-1 0-1-1v-7q0-3 3-4Zm4.6-1h14.8L37 33.5H27Zm-2.4 7a1.7 1.7 0 1 0 0-3.4 1.7 1.7 0 0 0 0 3.4Zm19.6 0a1.7 1.7 0 1 0 0-3.4 1.7 1.7 0 0 0 0 3.4Z'
const ARCS = [
  { d: 'M20.7 29.6a13 13 0 0 1 22.6 0', opacity: 0.8 },
  { d: 'M16.4 27a18 18 0 0 1 31.2 0', opacity: 0.4 },
  { d: 'M12.1 24.5a23 23 0 0 1 39.8 0', opacity: 0.2 },
]

interface LogoProps {
  size?: 'sm' | 'md' | 'lg'
  variant?: 'full' | 'mark'
  /** Outline in the light accent so the shield stays visible on navy. */
  onDark?: boolean
  /** Sweeps the radar arcs outward once. */
  animated?: boolean
  className?: string
}

export function Logo({ size = 'md', variant = 'full', onDark = false, animated = false, className = '' }: LogoProps) {
  const gradient = useId()
  const height = MARK_HEIGHT[size]
  return (
    <span className={`inline-flex items-center gap-3 ${className}`} role="img" aria-label="AutoGuard AI">
      <svg viewBox="0 0 64 72" height={height} width={(height * 64) / 72} aria-hidden="true" className="shrink-0">
        <defs>
          <linearGradient id={gradient} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#1565C0" />
            <stop offset="1" stopColor="#0D1B2A" />
          </linearGradient>
        </defs>
        <path d={SHIELD} fill={`url(#${gradient})`} stroke={onDark ? '#4FA8E8' : '#0D1B2A'} strokeWidth="2" strokeLinejoin="round" />
        <g fill="none" stroke="#4FA8E8" strokeWidth="2.4" strokeLinecap="round">
          {ARCS.map((arc, i) =>
            animated ? (
              <motion.path
                key={arc.d}
                d={arc.d}
                style={{ transformOrigin: '32px 36px' }}
                initial={{ opacity: 0, scale: 0.4 }}
                animate={{ opacity: arc.opacity, scale: 1 }}
                transition={{ delay: 0.3 + i * 0.18, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
              />
            ) : (
              <path key={arc.d} d={arc.d} opacity={arc.opacity} />
            ),
          )}
        </g>
        <path d={CAR} fill="#FFFFFF" fillRule="evenodd" />
      </svg>
      {variant === 'full' && (
        <span className={`font-bold tracking-[-0.02em] ${size === 'lg' ? 'text-display' : 'text-[18px] leading-none'}`}>
          AutoGuard AI
        </span>
      )}
    </span>
  )
}
