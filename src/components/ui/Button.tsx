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
      'transition-colors duration-[150ms]',
      'disabled:opacity-40 disabled:pointer-events-none',
      'select-none whitespace-nowrap',
      // Focus — Dakota: 2px outline #005496, offset 2px
      'focus-visible:outline-2 focus-visible:outline-[#005496] focus-visible:outline-offset-2',
    ].join(' ')

    const variants = {
      primary: [
        'bg-[#005496] text-white',
        'hover:bg-[#003F73]',
        'active:shadow-[inset_0_0_0_1px_#005496]',
      ].join(' '),
      secondary: [
        'bg-white text-[var(--color-text)] border border-[var(--color-border)]',
        'hover:bg-[#F4F4F4]',
        'active:shadow-[inset_0_0_0_1px_var(--color-border)]',
      ].join(' '),
      ghost: [
        'text-[var(--color-muted)]',
        'hover:bg-[var(--color-bg)] hover:text-[var(--color-text)]',
      ].join(' '),
      danger: [
        'bg-[var(--color-error)] text-white',
        'hover:bg-red-800',
      ].join(' '),
    }

    const sizes = {
      sm: 'px-3 py-1.5 text-[13px]',
      md: 'px-4 py-2 text-[13px]',
      lg: 'px-5 py-2.5 text-[14px]',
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
