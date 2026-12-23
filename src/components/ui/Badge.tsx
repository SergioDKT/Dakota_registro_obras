import { type HTMLAttributes, useState } from 'react'
import { cn } from '../../lib/utils'
import { estadoObraIconMap, ESTADO_REGISTRO_LABEL } from '../../lib/estadoObra'
import { colorDeComercial } from '../../lib/paleta'
import type { EstadoObra, EstadoRegistro, RolComercial } from '../../types/database'

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'primary' | 'success' | 'warning' | 'error' | 'info'
}

export function Badge({ variant = 'default', className, children, ...props }: BadgeProps) {
  const variants = {
    default:  'bg-[#F5F5F5] text-[var(--color-text)]',
    primary:  'bg-[var(--color-primary-light)] text-[#005496]',
    success:  'bg-[var(--color-success-bg)] text-[var(--color-success-em)]',
    warning:  'bg-[var(--color-warning-bg)] text-[var(--color-warning-em)]',
    error:    'bg-[var(--color-error-bg)] text-[var(--color-error-em)]',
    info:     'bg-[var(--color-info-bg)] text-[var(--color-info)]',
  }

  return (
    <span
      className={cn(
        // Palermo: 18 px de alto, radio 6, 12 px medium, sin mayúsculas
        'inline-flex items-center gap-1 rounded-[var(--radius-sm)] whitespace-nowrap',
        'h-[18px] px-1.5 text-[12px] leading-4 font-medium',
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

const estadoRegistroEstilo: Record<EstadoRegistro, string> = {
  activa:  'bg-[var(--acento-azul)] text-[var(--color-text)]',
  ganada:  'bg-[var(--color-success)] text-white',
  perdida: 'text-[var(--color-error)] shadow-[inset_0_0_0_1px_color-mix(in_srgb,currentColor_55%,transparent)]',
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
    <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[var(--color-text)] whitespace-nowrap">
      <span className="h-1.5 w-1.5 rounded-full shrink-0" style={{ background: estadoObraColor[estado] }} />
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
        fontSize:      '12px',
        fontWeight:    '500',
        paddingRight:  on ? '0.375rem' : '0',
      }}>
        {label}
      </span>
      <Icon width={15} height={15} strokeWidth={1.75} className="shrink-0" />
    </span>
  )
}

/**
 * Pastilla de la situación: la misma en toda la app. El peso dice lo que importa: ganada, llena; en negociación,
 * en azul claro (no el azul de lo que se pulsa); perdida, solo contorno.
 */
export function EstadoRegistroBadge({ estado }: { estado: EstadoRegistro | null }) {
  if (!estado) return null
  return (
    <span className={cn('inline-flex items-center align-top h-5 max-sm:h-[22px] px-[9px] rounded-full text-[12px] leading-5 font-semibold whitespace-nowrap', estadoRegistroEstilo[estado])}>
      {ESTADO_REGISTRO_LABEL[estado] ?? estado}
    </span>
  )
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
      // Palermo "Tag": rounded-full, px-2 py-0.5, text-body-mini-regular; fondo suave + texto del color del comercial
      className="inline-flex items-center rounded-full px-2 py-0.5 text-[12px] leading-4 font-normal whitespace-nowrap"
      // texto oscurecido un 30 % (como el "emphasis" de Palermo): contraste ≥ 4,5:1 con toda la paleta
      style={{ background: `color-mix(in srgb, ${c} 12%, transparent)`, color: `color-mix(in srgb, ${c} 70%, black)` }}
    >
      {nombre}
    </span>
  )
}
