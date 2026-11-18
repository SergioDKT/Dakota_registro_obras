import { type ButtonHTMLAttributes, forwardRef } from 'react'
import { cn } from '../../lib/utils'

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger'
  size?: 'sm' | 'md' | 'lg'
  loading?: boolean
  fullWidth?: boolean
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = 'primary', size = 'md', loading, fullWidth, className, children, disabled, ...props }, ref) => {
    const base = [
      'inline-flex items-center justify-center gap-2 font-medium',
      'rounded-[var(--radius-md)]',
      // Prototipo: leve "hundido" al pulsar, como un botón nativo
      'transition-[color,background-color,box-shadow,transform] duration-[150ms] active:scale-[0.97] motion-reduce:active:scale-100',
      'disabled:opacity-40 disabled:pointer-events-none',
      'select-none whitespace-nowrap',
      // Foco — Palermo: halo (definido en :focus-visible global)
      'focus-visible:outline-none',
    ].join(' ')

    const variants = {
      primary: [
        'bg-[#005496] text-white',
        'hover:bg-[#003F73]',
      ].join(' '),
      secondary: [
        'bg-white text-[var(--color-text)] shadow-[var(--shadow-low)]',
        'hover:shadow-[var(--shadow-low-hover)] hover:bg-[var(--color-control-hover)]',
      ].join(' '),
      ghost: [
        'text-[var(--color-muted)]',
        'hover:bg-[var(--color-control-hover)] hover:text-[var(--color-text)]',
      ].join(' '),
      danger: [
        'bg-[var(--color-error)] text-white',
        'hover:brightness-95',
      ].join(' '),
    }

    const sizes = {
      // Palermo: 24 / 28 / 38 px de alto
      sm: 'h-7 px-2 text-[13px] gap-1.5',
      md: 'h-7 px-2.5 text-[13px] gap-1.5',
      lg: 'h-[38px] px-3 text-[13px]',
    }

    return (
      <button
        ref={ref}
        className={cn(base, variants[variant], sizes[size], fullWidth && 'w-full', className)}
        disabled={disabled || loading}
        {...props}
      >
        {loading && (
          <svg className="animate-spin h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
          </svg>
        )}
        {children}
      </button>
    )
  }
)

Button.displayName = 'Button'
