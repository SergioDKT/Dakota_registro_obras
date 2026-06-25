import { Link } from 'react-router-dom'
import { MapPin, User, Calendar, ChevronRight } from 'lucide-react'
import type { Obra, EstadoObra } from '../types/database'
import { formatDate, truncate } from '../lib/utils'
import { EstadoObraBadge } from './ui/Badge'
import { cn } from '../lib/utils'

interface ObraCardProps {
  obra: Obra & { comerciales?: { nombre: string } | null; provincias?: { nombre: string } | null }
  className?: string
}

export function ObraCard({ obra, className }: ObraCardProps) {
  return (
    <Link
      to={`/obras/${obra.id}`}
      className={cn(
        'block bg-white rounded-[var(--radius-lg)]',
        'border border-[#E5E5E5]',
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
            {obra.direccion && (
              <p className="text-[12px] text-[var(--color-muted)] mt-0.5 truncate">
                {truncate(obra.direccion, 60)}
              </p>
            )}
          </div>
          <ChevronRight className="h-4 w-4 text-[var(--color-muted)] shrink-0 mt-0.5" strokeWidth={1.5} />
        </div>

        {/* Meta */}
        <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-[12px] text-[var(--color-muted)]">
          {(obra.provincias?.nombre ?? obra.provincia_codigo) && (
            <span className="flex items-center gap-1">
              <MapPin className="h-3 w-3 shrink-0" strokeWidth={1.5} />
              {obra.provincias?.nombre ?? obra.provincia_codigo}
            </span>
          )}
          {obra.comerciales?.nombre && (
            <span className="flex items-center gap-1">
              <User className="h-3 w-3 shrink-0" strokeWidth={1.5} />
              {obra.comerciales.nombre}
            </span>
          )}
          {obra.fecha_visita && (
            <span className="flex items-center gap-1">
              <Calendar className="h-3 w-3 shrink-0" strokeWidth={1.5} />
              {formatDate(obra.fecha_visita)}
            </span>
          )}
        </div>

        {/* Badges */}
        {obra.estado_obra && (
          <div className="flex flex-wrap gap-1.5 mt-3">
            <EstadoObraBadge estado={obra.estado_obra as EstadoObra} />
          </div>
        )}
      </div>
    </Link>
  )
}
