import type { ReactNode } from 'react'
import { Switch } from '../ui/Switch'

interface SettingRowProps {
  label: string
  description?: string
  checked: boolean
  onChange: () => void
}

/** Fila de ajuste: label + descripción opcional a la izquierda, switch a la derecha. */
export function SettingRow({ label, description, checked, onChange }: SettingRowProps) {
  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <div className="min-w-0">
        <p className="text-[13px] font-medium text-[var(--color-text)]">{label}</p>
        {description && (
          <p className="mt-0.5 text-[12px] text-[var(--color-muted)]">{description}</p>
        )}
      </div>
      <Switch checked={checked} onChange={onChange} label={label} />
    </div>
  )
}

/** Agrupa filas de ajuste bajo un título opcional, con divisores discretos entre filas. */
export function SettingGroup({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <div>
      {title && (
        <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-[var(--color-muted)]">
          {title}
        </p>
      )}
      <div className="divide-y divide-[var(--color-border)]">
        {children}
      </div>
    </div>
  )
}
