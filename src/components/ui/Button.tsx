import type { LucideIcon } from 'lucide-react'
import type { ButtonHTMLAttributes } from 'react'

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger'
  size?: 'sm' | 'md' | 'lg'
  icon?: LucideIcon
  busy?: boolean
}

const VARIANT = {
  primary: 'bg-accent text-white hover:bg-navy',
  secondary: 'border border-text bg-surface text-text hover:bg-bg-alt',
  ghost: 'text-accent-text hover:bg-border',
  danger: 'bg-crit-solid text-white hover:bg-navy',
}
const SIZE = { sm: 'h-8 px-3 text-small', md: 'h-10 px-4', lg: 'h-12 px-5' }

export const buttonClass = (variant: keyof typeof VARIANT = 'primary', size: keyof typeof SIZE = 'md') =>
  `inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-md font-semibold transition-transform duration-[80ms] active:scale-[0.97] disabled:pointer-events-none disabled:opacity-40 lcd:h-12 mobile:h-11 ${VARIANT[variant]} ${SIZE[size]}`

export function Button({ variant, size, icon: Icon, busy = false, disabled, className = '', children, ...rest }: ButtonProps) {
  return (
    <button type="button" className={`${buttonClass(variant, size)} ${className}`} disabled={disabled || busy} aria-busy={busy} {...rest}>
      {busy ? (
        <span className="h-4 w-4 animate-spin rounded-pill border-2 border-current border-t-transparent" aria-hidden="true" />
      ) : (
        Icon && <Icon size={16} strokeWidth={2.5} aria-hidden="true" />
      )}
      {children}
    </button>
  )
}
