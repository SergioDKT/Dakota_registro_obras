import { type HTMLAttributes, useState } from 'react'
import { cn } from '../../lib/utils'
import { estadoObraIconMap } from '../../lib/estadoObra'
import { colorDeComercial } from '../../lib/paleta'
import type { EstadoObra, EstadoRegistro, RolComercial } from '../../types/database'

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

const estadoObraColor: Record<EstadoObra, string> = {
  en_proyecto:  'var(--color-info)',
  en_ejecucion: 'var(--color-success)',
  finalizada:   'var(--color-muted)',
  pausada:      'var(--color-warning)',
}

export function EstadoObraBadge({ estado }: { estado: EstadoObra | null }) {
  if (!estado) return null
  const { label } = estadoObraMap[estado] ?? { label: estado }
  return (
    <span className="text-[11px] font-semibold uppercase tracking-wide" style={{ color: estadoObraColor[estado] }}>
      {label}
    </span>
  )
}

export function EstadoObraIcon({ estado }: { estado: EstadoObra | null }) {
  const [on, setOn] = useState(false)
  if (!estado) return null
  const { label, color, bg, Icon } = estadoObraIconMap[estado]
  return (
    <span
      className="ml-auto inline-flex items-center overflow-hidden select-none rounded-[var(--radius-full)] transition-all duration-200 ease-out"
      style={{
        color,
        backgroundColor: on ? bg : 'transparent',
        paddingInline: on ? '0.5rem' : '0',
        paddingBlock: '0.15rem',
      }}
      onMouseEnter={() => setOn(true)}
      onMouseLeave={() => setOn(false)}
      onTouchStart={() => setOn(true)}
      onTouchEnd={() => setOn(false)}
    >
      <span style={{
        maxWidth:      on ? '7rem' : '0',
        opacity:       on ? 1 : 0,
        overflow:      'hidden',
        whiteSpace:    'nowrap',
        transition:    'all 200ms ease-out',
        fontSize:      '11px',
        fontWeight:    '600',
        textTransform: 'uppercase',
        letterSpacing: '0.05em',
        paddingRight:  on ? '0.375rem' : '0',
      }}>
        {label}
      </span>
      <Icon width={15} height={15} strokeWidth={1.75} className="shrink-0" />
    </span>
  )
}

export function EstadoRegistroBadge({ estado }: { estado: EstadoRegistro | null }) {
  if (!estado) return null
  const { label, variant } = estadoRegistroMap[estado] ?? { label: estado, variant: 'default' as const }
  return <Badge variant={variant}>{label}</Badge>
}

/**
 * Pastilla del comercial: mismo color de identidad que en Mapa y Panel de
 * admin (persistido en `comerciales.color`, admins siempre en azul Dakota),
 * así el mismo comercial se reconoce por color en toda la app — antes cada
 * comercial se coloreaba con un hash de su nombre sobre solo 3 tonos, así
 * que nombres distintos podían coincidir en color.
 */
export function ComercialBadge({ nombre, rol, color }: { nombre: string; rol: RolComercial; color?: string | null }) {
  const c = colorDeComercial({ rol, color: color ?? null })
  return (
    <span
      className="inline-flex items-center rounded-[var(--radius-full)] px-2 py-0.5 text-[11px] font-semibold"
      style={{ background: `${c}1A`, color: c }}
    >
      {nombre}
    </span>
  )
}
