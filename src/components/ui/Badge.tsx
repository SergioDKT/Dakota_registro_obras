import { type HTMLAttributes } from 'react'
import { cn } from '../../lib/utils'
import type { EstadoObra, EstadoRegistro } from '../../types/database'

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'primary' | 'success' | 'warning' | 'error' | 'info'
}

export function Badge({ variant = 'default', className, children, ...props }: BadgeProps) {
  const variants = {
    default:  'bg-[var(--color-bg)] text-[var(--color-muted)] border border-[var(--color-border)]',
    primary:  'bg-[var(--color-primary-light)] text-[#005496]',
    success:  'bg-[var(--color-success-bg)] text-[var(--color-success)]',
    warning:  'bg-[var(--color-warning-bg)] text-[var(--color-warning)]',
    error:    'bg-[var(--color-error-bg)] text-[var(--color-error)]',
    info:     'bg-[var(--color-info-bg)] text-[var(--color-info)]',
  }

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-[var(--radius-full)]',
        'px-2 py-0.5 text-[11px] font-semibold tracking-wide uppercase',
        variants[variant],
        className
      )}
      {...props}
    >
      {children}
    </span>
  )
}

const estadoObraMap: Record<EstadoObra, { label: string; variant: BadgeProps['variant'] }> = {
  en_proyecto:  { label: 'En proyecto',  variant: 'info' },
  en_ejecucion: { label: 'En ejecución', variant: 'success' },
  finalizada:   { label: 'Finalizada',   variant: 'default' },
  pausada:      { label: 'Pausada',      variant: 'warning' },
}

const estadoRegistroMap: Record<EstadoRegistro, { label: string; variant: BadgeProps['variant'] }> = {
  activa:  { label: 'Activa',  variant: 'primary' },
  ganada:  { label: 'Ganada',  variant: 'success' },
  perdida: { label: 'Perdida', variant: 'error' },
}

export function EstadoObraBadge({ estado }: { estado: EstadoObra | null }) {
  if (!estado) return null
  const { label, variant } = estadoObraMap[estado] ?? { label: estado, variant: 'default' as const }
  return <Badge variant={variant}>{label}</Badge>
}

export function EstadoRegistroBadge({ estado }: { estado: EstadoRegistro | null }) {
  if (!estado) return null
  const { label, variant } = estadoRegistroMap[estado] ?? { label: estado, variant: 'default' as const }
  return <Badge variant={variant}>{label}</Badge>
}
