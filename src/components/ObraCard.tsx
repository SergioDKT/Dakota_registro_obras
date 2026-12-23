import { Link } from 'react-router-dom'
import { Calendar } from 'lucide-react'
import type { Obra, EstadoObra } from '../types/database'
import { formatDate, truncate } from '../lib/utils'
import { EstadoObraBadge, EstadoRegistroBadge, ComercialBadge } from './ui/Badge'
import type { ModalOrigin } from './ui/Modal'
import { cn } from '../lib/utils'
import { precargarObra } from '../lib/precarga'
import { fechaCorta } from '../lib/directorio'

interface ObraCardProps {
  obra: Obra & { comerciales?: { nombre: string; rol: string; color: string | null } | null; provincias?: { nombre: string } | null }
  className?: string
  /** Si se indica, el clic izquierdo sin modificadores abre el preview en vez de navegar (cmd/ctrl+clic y clic central siguen navegando directo). */
  onPreview?: (obra: ObraCardProps['obra'], origin: ModalOrigin) => void
}

/** Enlace a la ficha (o a la vista previa), común a la tarjeta y a la fila de móvil. */
function enlaceObra({ obra, onPreview }: ObraCardProps) {
  const onClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (!onPreview) return
    // Clic izquierdo puro: preview. Con modificadores (nueva pestaña, nueva ventana) o clic central: navegación directa de toda la vida.
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    const rect = e.currentTarget.getBoundingClientRect()
    onPreview(obra, { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 })
  }
  return {
    to: `/obras/${obra.id}`,
    onClick,
    // Prototipo: al apuntar (ratón, foco o primer toque) se adelantan la ficha y sus visitas
    onPointerEnter: () => precargarObra(obra.id),
    onFocus: () => precargarObra(obra.id),
    onTouchStart: () => precargarObra(obra.id),
  }
}

export function ObraCard({ obra, className, onPreview }: ObraCardProps) {
  const provincia = obra.provincias?.nombre ?? obra.provincia_codigo
  const ubicacion = [obra.direccion ? truncate(obra.direccion, 60) : null, provincia].filter(Boolean).join(' · ')

  // Prototipo Palermo: todas las filas se renderizan siempre (con relleno) para que las tarjetas midan igual
  return (
    <Link
      {...enlaceObra({ obra, onPreview })}
      className={cn(
        '@container flex flex-col gap-3 p-4 bg-white rounded-[var(--radius-lg)]',
        'shadow-[var(--shadow-low)] hover:shadow-[var(--shadow-low-hover)]',
        'transition-[box-shadow,transform] duration-[150ms] focus-visible:outline-none active:scale-[0.985] motion-reduce:active:scale-100',
        className
      )}
    >
      <div className="flex items-center justify-between gap-2 h-5">
        <span className="flex items-center gap-2 min-w-0 text-[12px] text-[var(--color-muted)]">
          <span className="font-mono whitespace-nowrap shrink-0">{obra.referencia}</span>
          {obra.fecha_visita && (
            // Tarjeta estrecha: la fecha corta y, si tampoco cabe, ninguna; nunca a medias
            <span className="flex items-center gap-1 min-w-0 whitespace-nowrap overflow-hidden @max-[270px]:hidden">
              <Calendar className="h-3 w-3 shrink-0" strokeWidth={1.5} />
              <span className="@max-[310px]:hidden">{formatDate(obra.fecha_visita)}</span>
              <span className="@min-[310px]:hidden">{fechaCorta(obra.fecha_visita)}</span>
            </span>
          )}
        </span>
        <span className="shrink-0"><EstadoRegistroBadge estado={obra.estado_registro} /></span>
      </div>

      <div className="min-w-0">
        <h3 className="text-[14px] leading-5 font-medium text-[var(--color-text)] truncate">{obra.nombre_obra}</h3>
        <p className="text-[13px] leading-[18px] text-[var(--color-muted)] truncate">{ubicacion || '\u00a0'}</p>
      </div>

      <div className="flex items-center justify-between gap-2 pt-3 border-t border-[var(--color-border)] min-h-[33px]">
        {obra.comerciales?.nombre
          ? <ComercialBadge nombre={obra.comerciales.nombre} rol={obra.comerciales.rol as 'comercial' | 'admin'} color={obra.comerciales.color} />
          : <span className="text-[12px] text-[var(--color-muted)]">Sin comercial</span>}
        <EstadoObraBadge estado={obra.estado_obra as EstadoObra} />
      </div>
    </Link>
  )
}

/**
 * Móvil: la única vista del listado. A la izquierda, qué obra es y de quién; en el borde derecho, siempre los estados,
 * para recorrer la lista con la vista. La provincia nunca se recorta: cede la dirección.
 */
export function ObraFila({ obra, onPreview }: ObraCardProps) {
  const provincia = obra.provincias?.nombre ?? obra.provincia_codigo
  return (
    <Link
      {...enlaceObra({ obra, onPreview })}
      className="flex flex-col gap-1 -mx-4 px-4 py-3.5 border-b border-[var(--color-border)] active:bg-[var(--color-control-selected)] transition-colors duration-150"
    >
      <span className="flex items-start justify-between gap-3">
        <span className="min-w-0 line-clamp-2 [overflow-wrap:anywhere] text-[14px] leading-5 font-semibold text-[var(--color-text)]">{obra.nombre_obra}</span>
        <span className="shrink-0"><EstadoRegistroBadge estado={obra.estado_registro} /></span>
      </span>
      <span className="flex min-w-0 text-[13px] leading-5 text-[var(--color-text-secondary)]">
        {obra.direccion && <><span className="truncate">{obra.direccion}</span><span className="whitespace-pre"> · </span></>}
        <span className="shrink-0">{provincia}</span>
      </span>
      <span className="fila-pie flex items-center justify-between gap-3 min-h-5 text-[12px] text-[var(--color-muted)]">
        <span className="flex items-center min-w-0">
          <span className="truncate">
            {obra.comerciales
              ? <ComercialBadge nombre={obra.comerciales.nombre} rol={obra.comerciales.rol as 'comercial' | 'admin'} color={obra.comerciales.color} />
              : 'Sin comercial'}
          </span>
          <span className="shrink-0 whitespace-pre"> · {obra.fecha_visita ? `Visita ${fechaCorta(obra.fecha_visita)}` : `Registro ${fechaCorta(obra.creado_en)}`}</span>
        </span>
        <span className="shrink-0"><EstadoObraBadge estado={obra.estado_obra as EstadoObra} /></span>
      </span>
    </Link>
  )
}
