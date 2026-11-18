import { Link } from 'react-router-dom'
import { Calendar } from 'lucide-react'
import type { Obra, EstadoObra } from '../types/database'
import { formatDate, truncate } from '../lib/utils'
import { EstadoObraBadge, EstadoRegistroBadge, ComercialBadge } from './ui/Badge'
import type { ModalOrigin } from './ui/Modal'
import { cn } from '../lib/utils'
import { precargarObra } from '../lib/precarga'

interface ObraCardProps {
  obra: Obra & { comerciales?: { nombre: string; rol: string; color: string | null } | null; provincias?: { nombre: string } | null }
  className?: string
  /** Si se indica, el clic izquierdo sin modificadores abre el preview en vez de navegar (cmd/ctrl+clic y clic central siguen navegando directo). */
  onPreview?: (obra: ObraCardProps['obra'], origin: ModalOrigin) => void
}

export function ObraCard({ obra, className, onPreview }: ObraCardProps) {
  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (!onPreview) return
    // Clic izquierdo puro: preview. Con modificadores (nueva pestaña, nueva ventana) o clic central: navegación directa de toda la vida.
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    const rect = e.currentTarget.getBoundingClientRect()
    onPreview(obra, { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 })
  }

  const provincia = obra.provincias?.nombre ?? obra.provincia_codigo
  const ubicacion = [obra.direccion ? truncate(obra.direccion, 60) : null, provincia].filter(Boolean).join(' · ')

  // Prototipo Palermo: todas las filas se renderizan siempre (con relleno) para que las tarjetas midan igual
  return (
    <Link
      to={`/obras/${obra.id}`}
      onClick={handleClick}
      // Prototipo: al apuntar (ratón, foco o primer toque) se adelantan la ficha y sus visitas
      onPointerEnter={() => precargarObra(obra.id)}
      onFocus={() => precargarObra(obra.id)}
      onTouchStart={() => precargarObra(obra.id)}
      className={cn(
        'flex flex-col gap-3 p-4 bg-white rounded-[var(--radius-lg)]',
        'shadow-[var(--shadow-low)] hover:shadow-[var(--shadow-low-hover)]',
        'transition-[box-shadow,transform] duration-[150ms] focus-visible:outline-none active:scale-[0.985] motion-reduce:active:scale-100',
        className
      )}
    >
      <div className="flex items-center justify-between gap-2 h-[18px]">
        <span className="flex items-center gap-2 min-w-0 text-[12px] text-[var(--color-muted)]">
          <span className="font-mono whitespace-nowrap shrink-0">{obra.referencia}</span>
          {obra.fecha_visita && (
            <span className="flex items-center gap-1 min-w-0 whitespace-nowrap overflow-hidden">
              <Calendar className="h-3 w-3 shrink-0" strokeWidth={1.5} />
              <span className="truncate">{formatDate(obra.fecha_visita)}</span>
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
