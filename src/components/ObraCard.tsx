import { Link } from 'react-router-dom'
import { MapPin, Calendar, ChevronRight } from 'lucide-react'
import type { Obra, EstadoObra } from '../types/database'
import { formatDate, truncate } from '../lib/utils'
import { EstadoObraIcon, ComercialBadge } from './ui/Badge'
import type { ModalOrigin } from './ui/Modal'
import { cn } from '../lib/utils'

interface ObraCardProps {
  obra: Obra & { comerciales?: { nombre: string; rol: string; color: string | null } | null; provincias?: { nombre: string } | null }
  className?: string
  /** Si se indica, el clic izquierdo sin modificadores abre el preview en vez de navegar (cmd/ctrl+clic y clic central siguen navegando directo). */
  onPreview?: (obra: ObraCardProps['obra'], origin: ModalOrigin) => void
}

const estadoBorder: Record<EstadoObra, string> = {
  en_proyecto:  '#93B8D8',
  en_ejecucion: '#6FC49A',
  finalizada:   '#C8D0D6',
  pausada:      '#D4A97A',
}

export function ObraCard({ obra, className, onPreview }: ObraCardProps) {
  const borderColor = obra.estado_obra ? estadoBorder[obra.estado_obra as EstadoObra] : '#E5E5E5'

  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (!onPreview) return
    // Clic izquierdo puro: preview. Con modificadores (nueva pestaña, nueva ventana) o clic central: navegación directa de toda la vida.
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    const rect = e.currentTarget.getBoundingClientRect()
    onPreview(obra, { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 })
  }

  return (
    <Link
      to={`/obras/${obra.id}`}
      onClick={handleClick}
      style={{ borderColor }}
      className={cn(
        'block bg-white rounded-[var(--radius-lg)]',
        'border',
        'shadow-[var(--shadow-card)]',
        'hover:border-[#CFCFCF]',
        'transition-colors duration-[150ms]',
        'focus-visible:outline-2 focus-visible:outline-[#005496] focus-visible:outline-offset-2',
        className
      )}
    >
      <div className="p-4">
        {/* Cabecera */}
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex-1 min-w-0">
            <h3 className="text-[14px] font-semibold text-[var(--color-text)] truncate leading-snug">
              {obra.nombre_obra}
            </h3>
            {/* Se renderiza siempre (espacio reservado si no hay direccion) para que las tarjetas no cambien de alto */}
            <p className="text-[12px] text-[var(--color-muted)] mt-0.5 truncate">
              {obra.direccion ? truncate(obra.direccion, 60) : ' '}
            </p>
          </div>
          <ChevronRight className="h-4 w-4 text-[var(--color-muted)] shrink-0 mt-0.5" strokeWidth={1.5} />
        </div>

        {/* Meta: provincia + comercial. min-h para que la fila mida igual aunque falte el badge de comercial */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[12px] text-[var(--color-muted)] min-h-[22px]">
          {obra.comerciales?.nombre && (
            <ComercialBadge nombre={obra.comerciales.nombre} rol={obra.comerciales.rol as 'comercial' | 'admin'} color={obra.comerciales.color} />
          )}
          {(obra.provincias?.nombre ?? obra.provincia_codigo) && (
            <span className="flex items-center gap-1">
              <MapPin className="h-3 w-3 shrink-0" strokeWidth={1.5} />
              {obra.provincias?.nombre ?? obra.provincia_codigo}
            </span>
          )}
        </div>

        {/* Fecha + estado. Bloque siempre presente (h-6) aunque falten ambos datos */}
        <div className="flex items-center mt-3 h-6">
          {obra.fecha_visita && (
            <span className="flex items-center gap-1 text-[12px] text-[var(--color-muted)]">
              <Calendar className="h-3 w-3 shrink-0" strokeWidth={1.5} />
              {formatDate(obra.fecha_visita)}
            </span>
          )}
          <EstadoObraIcon estado={obra.estado_obra as EstadoObra} />
        </div>
      </div>
    </Link>
  )
}
