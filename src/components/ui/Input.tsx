import { type InputHTMLAttributes, forwardRef } from 'react'
import { cn } from '../../lib/utils'

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string
  /** Sobrescribe el estilo por defecto del label (13px, `--color-text`) — p. ej. para igualarlo a un `SeccionLabel` circundante. */
  labelClassName?: string
  error?: string
  hint?: string
  leftIcon?: React.ReactNode
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, labelClassName, error, hint, leftIcon, className, id, ...props }, ref) => {
    const inputId = id ?? label?.toLowerCase().replace(/\s+/g, '-')

    return (
      <div className="flex flex-col gap-1.5">
        {label && (
          <label
            htmlFor={inputId}
            className={labelClassName ?? 'text-[13px] font-medium text-[var(--color-text)]'}
          >
            {label}
            {props.required && (
              <span className="text-[var(--color-error)] ml-0.5" aria-hidden>*</span>
            )}
          </label>
        )}
        <div className="relative">
          {leftIcon && (
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-muted)] pointer-events-none">
              {leftIcon}
            </span>
          )}
          <input
            ref={ref}
            id={inputId}
            className={cn(
              // Base
              'w-full rounded-[var(--radius-md)] bg-white',
              'px-3 py-2 text-[var(--fs-body)] text-[var(--color-text)]',
              'placeholder:text-[var(--color-muted)]',
              // Border — Dakota: 1 px #E5E5E5, active 1 px #005496
              'border border-[var(--color-border)]',
              'hover:border-[var(--color-border-strong)]',
              'focus:border-[#005496] focus:outline-none',
              // Error
              error && 'border-[var(--color-error)] focus:border-[var(--color-error)]',
              // Icon offset
              leftIcon && 'pl-9',
              className
            )}
            {...props}
          />
        </div>
        {error && (
          <p className="text-[12px] text-[var(--color-error)]" role="alert">{error}</p>
        )}
        {hint && !error && (
          <p className="text-[12px] text-[var(--color-muted)]">{hint}</p>
        )}
      </div>
    )
  }
)

Input.displayName = 'Input'
