import type { ReactNode } from 'react'

const ART = {
  /** A car on an open road. */
  road: (
    <>
      <path d="M20 118h120M44 134h12m16 0h16m16 0h12" />
      <path d="M44 104V88q0-5 5-6l8-2 10-17q2-4 7-4h22q5 0 8 4l11 17 7 2q5 1 5 6v16" />
      <path d="M60 80h48M83 59v21" />
      <circle cx="62" cy="106" r="9" />
      <circle cx="106" cy="106" r="9" />
      <path d="M71 106h26" />
    </>
  ),
  /** A clipboard with a tick. */
  clear: (
    <>
      <rect x="44" y="34" width="72" height="92" rx="8" />
      <rect x="64" y="26" width="32" height="16" rx="5" />
      <path d="m64 84 12 12 22-24" />
    </>
  ),
  /** A bell at rest. */
  quiet: (
    <>
      <path d="M50 108h60q-9-10-9-24v-8a21 21 0 0 0-42 0v8q0 14-9 24Z" />
      <path d="M72 116a8 8 0 0 0 16 0M80 55v-7" />
    </>
  ),
  /** A magnifier over a page. */
  search: (
    <>
      <circle cx="72" cy="72" r="28" />
      <path d="m93 93 24 24M62 72h20" />
    </>
  ),
}

interface EmptyStateProps {
  art: keyof typeof ART
  title: string
  text: string
  action?: ReactNode
  compact?: boolean
}

export function EmptyState({ art, title, text, action, compact = false }: EmptyStateProps) {
  const size = compact ? 96 : 160
  return (
    <div className={`flex flex-col items-center justify-center text-center ${compact ? 'gap-1 p-4' : 'gap-2 p-8'}`}>
      <svg
        viewBox="0 0 160 160"
        width={size}
        height={size}
        fill="none"
        stroke="var(--color-decor-faint)"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        {ART[art]}
      </svg>
      <h2 className={compact ? 'text-h3' : 'text-h2'}>{title}</h2>
      <p className="max-w-sm text-text-muted">{text}</p>
      {action && <div className="mt-3">{action}</div>}
    </div>
  )
}
