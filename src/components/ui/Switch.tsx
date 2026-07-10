import { cn } from '../../lib/utils'

interface SwitchProps {
  checked: boolean
  onChange: () => void
  label?: string
}

/** Interruptor pill accesible (`role="switch"`) — mismo patrón de transición 150ms del resto del DS. */
export function Switch({ checked, onChange, label }: SwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onChange}
      className={cn(
        'relative inline-flex h-5 w-9 shrink-0 items-center rounded-[var(--radius-full)] transition-colors duration-150',
        checked ? 'bg-[var(--color-primary)]' : 'bg-[var(--color-border-strong)]'
      )}
    >
      <span
        className={cn(
          'inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-[var(--shadow-sm)] transition-transform duration-150',
          checked ? 'translate-x-[18px]' : 'translate-x-[3px]'
        )}
      />
    </button>
  )
}
