import { type HTMLAttributes, useState } from 'react'
import { Compass, Hammer, CheckCircle, Pause } from 'iconoir-react'
import { cn } from '../../lib/utils'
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

type IconComponent = React.ComponentType<{ width?: number; height?: number; strokeWidth?: number; className?: string }>

const estadoObraIconMap: Record<EstadoObra, { label: string; color: string; bg: string; Icon: IconComponent }> = {
  en_proyecto:  { label: 'En proyecto',  color: 'var(--color-info)',    bg: '#E6EEF5', Icon: Compass as IconComponent },
  en_ejecucion: { label: 'En ejecución', color: 'var(--color-success)', bg: '#F0FDF4', Icon: Hammer as IconComponent },
  finalizada:   { label: 'Finalizada',   color: 'var(--color-muted)',   bg: '#F0F0F0', Icon: CheckCircle as IconComponent },
  pausada:      { label: 'Pausada',      color: 'var(--color-warning)', bg: '#FFF8F0', Icon: Pause as IconComponent },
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

// Paleta para comerciales: violeta / teal / rosa — ninguno rojo, verde, amarillo ni azul Dakota
const COMERCIAL_COLORS = [
  { bg: '#EDE9FE', text: '#5B21B6' }, // violeta
  { bg: '#CCFBF1', text: '#0F766E' }, // teal
  { bg: '#FCE7F3', text: '#9D174D' }, // rosa
] as const

function hashNombre(nombre: string): number {
  return nombre.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0)
}

export function ComercialBadge({ nombre, rol }: { nombre: string; rol: RolComercial }) {
  if (rol === 'admin') {
    return (
      <span
        className="inline-flex items-center rounded-[var(--radius-full)] px-2 py-0.5 text-[11px] font-semibold"
        style={{ background: '#E6EEF5', color: '#005496' }}
      >
        {nombre}
      </span>
    )
  }
  const { bg, text } = COMERCIAL_COLORS[hashNombre(nombre) % COMERCIAL_COLORS.length]
  return (
    <span
      className="inline-flex items-center rounded-[var(--radius-full)] px-2 py-0.5 text-[11px] font-semibold"
      style={{ background: bg, color: text }}
    >
      {nombre}
    </span>
  )
}
