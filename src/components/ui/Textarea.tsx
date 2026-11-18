import { type TextareaHTMLAttributes, forwardRef } from 'react'
import { cn } from '../../lib/utils'

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string
  error?: string
  hint?: string
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ label, error, hint, className, id, ...props }, ref) => {
    const inputId = id ?? label?.toLowerCase().replace(/\s+/g, '-')

    return (
      <div className="flex flex-col gap-1.5">
        {label && (
          <label
            htmlFor={inputId}
            className="text-[13px] font-medium text-[var(--color-text)]"
          >
            {label}
            {props.required && (
              <span className="text-[var(--color-error)] ml-0.5" aria-hidden>*</span>
            )}
          </label>
        )}
        <textarea
          ref={ref}
          id={inputId}
          className={cn(
            'w-full rounded-[var(--radius-md)] bg-white resize-y min-h-[96px]',
            'px-2.5 py-2 text-[var(--fs-body)] text-[var(--color-text)]',
            'placeholder:text-[var(--color-muted)]',
            'border-0 shadow-[var(--shadow-low)]',
            'hover:shadow-[var(--shadow-low-hover)]',
            'focus:shadow-[var(--shadow-focus)] focus:outline-none',
            error && 'shadow-[0_0_0_1px_var(--color-error)]',
            className
          )}
          {...props}
        />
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

Textarea.displayName = 'Textarea'
