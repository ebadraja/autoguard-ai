import type { HTMLAttributes } from 'react'

interface CardProps extends HTMLAttributes<HTMLElement> {
  as?: 'div' | 'section' | 'article'
  /** Lifts with an accent border on hover. */
  lift?: boolean
  padded?: boolean
}

export const LIFT =
  'transition-[transform,box-shadow] duration-[180ms] ease-out hover:-translate-y-0.5 hover:border-accent-hi hover:shadow-lg'

export function Card({ as: Tag = 'div', lift = false, padded = true, className = '', ...rest }: CardProps) {
  return (
    <Tag
      className={`relative rounded-md border border-border bg-surface shadow-sm ${padded ? 'p-5 lcd:p-6 mobile:p-4' : ''} ${lift ? LIFT : ''} ${className}`}
      {...rest}
    />
  )
}
