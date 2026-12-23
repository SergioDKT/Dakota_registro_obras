import { Link } from 'react-router-dom'
import { EstadoObraBadge, EstadoRegistroBadge } from '../ui/Badge'
import { fechaCorta, type ObraDirectorio } from '../../lib/directorio'
import type { EstadoObra } from '../../types/database'

/** Prototipo: obras de un contacto o empresa del directorio, con su estado y enlace a la ficha. */
export function ObrasDirectorio({ obras, extra }: { obras: ObraDirectorio[]; extra?: (o: ObraDirectorio) => string | null }) {
  if (obras.length === 0) return <p className="text-[13px] text-[var(--color-muted)]">Todavía no aparece en ninguna obra que puedas ver.</p>
  return (
    <ul className="flex flex-col gap-2">
      {obras.map(o => (
        <li key={o.id}>
          <Link
            to={`/obras/${o.id}`}
            className="grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_auto] items-center gap-2 sm:gap-4 rounded-[10px] px-3.5 py-3 shadow-[0_0_0_1px_var(--color-border)] hover:shadow-[0_0_0_1px_var(--color-border-strong)] hover:bg-[var(--color-bg)] transition-[box-shadow,background-color]"
          >
            <span className="flex flex-col gap-0.5 min-w-0">
              <span className="font-mono text-[11px] text-[var(--color-disabled)]">{o.referencia}</span>
              <span className="text-[13px] font-semibold text-[var(--color-text)] truncate">{o.nombre_obra}</span>
              <span className="text-[12px] leading-4 text-[var(--color-muted)] truncate max-sm:whitespace-normal">
                {[o.provincias?.nombre, extra?.(o), `registrada el ${fechaCorta(o.creado_en)}`].filter(Boolean).join(' · ')}
              </span>
            </span>
            <span className="flex flex-wrap sm:justify-end items-center gap-x-3 gap-y-1.5 sm:gap-1.5">
              <EstadoRegistroBadge estado={o.estado_registro} />
              {o.estado_obra && <EstadoObraBadge estado={o.estado_obra as EstadoObra} />}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  )
}
