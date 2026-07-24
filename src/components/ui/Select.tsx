import { type SelectHTMLAttributes, forwardRef } from 'react'
import { cn } from '../../lib/utils'

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string
  /** Sobrescribe el estilo por defecto del label (13px, `--color-text`) — p. ej. para igualarlo a un `SeccionLabel` circundante. */
  labelClassName?: string
  error?: string
  hint?: string
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ label, labelClassName, error, hint, className, id, children, ...props }, ref) => {
    const selectId = id ?? label?.toLowerCase().replace(/\s+/g, '-')

    return (
      <div className="flex flex-col gap-1.5">
        {label && (
          <label
            htmlFor={selectId}
            className={labelClassName ?? 'text-[13px] font-medium text-[var(--color-text)]'}
          >
            {label}
            {props.required && (
              <span className="text-[var(--color-error)] ml-0.5" aria-hidden>*</span>
            )}
          </label>
        )}
        <select
          ref={ref}
          id={selectId}
          className={cn(
            'w-full rounded-[var(--radius-md)] bg-white appearance-none',
            'px-3 py-2 pr-8 text-[var(--fs-body)] text-[var(--color-text)]',
            'border border-[var(--color-border)]',
            'hover:border-[var(--color-border-strong)]',
            'focus:border-[#005496] focus:outline-none',
            error && 'border-[var(--color-error)] focus:border-[var(--color-error)]',
            // Chevron inline SVG — color #8899A6
            "bg-[image:url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%238899A6' stroke-width='2'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")]",
            'bg-no-repeat bg-[position:right_12px_center]',
            className
          )}
          {...props}
        >
          {children}
        </select>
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

Select.displayName = 'Select'
