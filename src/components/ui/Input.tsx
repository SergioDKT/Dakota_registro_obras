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
    const esBuscador = props['aria-label']?.startsWith('Buscar')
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
            <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--color-muted)] pointer-events-none">
              {leftIcon}
            </span>
          )}
          <input
            ref={ref}
            id={inputId}
            className={cn(
              // Base
              'w-full rounded-[var(--radius-md)] bg-white',
              'h-8 px-2.5 text-[var(--fs-body)] text-[var(--color-text)]',
              'placeholder:text-[var(--color-muted)]',
              // Palermo: sin borde, la sombra incluye el anillo; foco con halo
              'border-0 shadow-[var(--shadow-low)]',
              'hover:shadow-[var(--shadow-low-hover)]',
              'focus:shadow-[var(--shadow-focus)] focus:outline-none',
              // Error
              error && 'shadow-[0_0_0_1px_var(--color-error)] focus:shadow-[0_0_0_3px_var(--color-error-bg),0_0_0_1px_var(--color-error)]',
              // Icon offset
              leftIcon && 'pl-8',
              className
            )}
            // El teclado del móvil: tecla «Buscar» y sin corregir nombres propios
            {...(esBuscador && { enterKeyHint: 'search', autoComplete: 'off', autoCorrect: 'off', spellCheck: false })}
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
