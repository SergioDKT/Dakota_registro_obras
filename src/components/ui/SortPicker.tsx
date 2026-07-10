import { useEffect, useRef, useState } from 'react'
import { ArrowUpDown, ArrowUp, ArrowDown } from 'lucide-react'
import { cn } from '../../lib/utils'
import type { CriterioOrden } from '../../types/database'
import { CAMPOS_ORDEN, CAMPOS_ORDEN_LISTA, type CampoOrdenId } from '../../lib/obraOrden'
import { SortableChecklist } from './SortableChecklist'
import { usePopoverPosition } from '../../hooks/usePopoverPosition'

interface SortPickerProps {
  criterios: CriterioOrden[]
  onChange: (next: CriterioOrden[]) => void
}

const LABELS = Object.fromEntries(
  Object.entries(CAMPOS_ORDEN).map(([id, def]) => [id, def.label])
) as Record<CampoOrdenId, string>

const PANEL_WIDTH = 288 // w-72

/**
 * Selector de criterios de ordenación con prioridad (arrastrable, igual que
 * ColumnPicker) más un toggle ascendente/descendente por criterio activo.
 * El orden de la lista de activos es la prioridad: el primero es el
 * principal, el resto desempata dentro de él.
 */
export function SortPicker({ criterios, onChange }: SortPickerProps) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const posicion = usePopoverPosition(buttonRef, open, PANEL_WIDTH)

  useEffect(() => {
    if (!open) return
    const onDocMouseDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    const onKeyDown = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', onDocMouseDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onDocMouseDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  const activeIds = criterios.map(c => c.campo) as CampoOrdenId[]
  const direccionPorCampo = new Map(criterios.map(c => [c.campo, c.direccion]))

  const handleChangeIds = (nextIds: CampoOrdenId[]) => {
    onChange(nextIds.map(id => ({ campo: id, direccion: direccionPorCampo.get(id) ?? 'asc' })))
  }

  const toggleDireccion = (campo: CampoOrdenId) => {
    onChange(criterios.map(c => (c.campo === campo ? { ...c, direccion: c.direccion === 'asc' ? 'desc' : 'asc' } : c)))
  }

  return (
    <div ref={ref}>
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen(o => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={cn(
          'flex items-center gap-1.5 rounded-[var(--radius-md)] border px-3 py-1.5 text-[13px] font-medium transition-colors',
          open || criterios.length > 0
            ? 'border-[var(--color-primary)] bg-[var(--color-primary-light)] text-[var(--color-primary)]'
            : 'border-[var(--color-border)] text-[var(--color-muted)] hover:text-[var(--color-text)] hover:border-[var(--color-border-strong)]'
        )}
      >
        <ArrowUpDown className="h-4 w-4" />
        <span className="hidden sm:inline">Ordenar{criterios.length > 0 ? ` (${criterios.length})` : ''}</span>
      </button>

      {open && posicion && (
        <div
          style={{ position: 'fixed', top: posicion.top, left: posicion.left, width: PANEL_WIDTH }}
          className="z-20 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-white shadow-[var(--shadow-md)]"
        >
          <SortableChecklist
            activeIds={activeIds}
            allIds={CAMPOS_ORDEN_LISTA}
            labels={LABELS}
            onChange={handleChangeIds}
            activeTitle="Ordenar por (prioridad)"
            inactiveTitle="Añadir criterio"
            emptyMessage="Orden por defecto (más recientes primero)."
            renderExtra={(id, index) => (
              <div className="flex items-center gap-1.5 shrink-0 pr-1">
                <span className="text-[10px] font-semibold text-[var(--color-muted)] w-3 text-center">{index + 1}º</span>
                <button
                  type="button"
                  onClick={() => toggleDireccion(id)}
                  aria-label={`${LABELS[id]}: cambiar a ${direccionPorCampo.get(id) === 'asc' ? 'descendente' : 'ascendente'}`}
                  className="flex items-center justify-center h-6 w-6 rounded-[var(--radius-sm)] text-[var(--color-muted)] hover:bg-[var(--color-bg)] hover:text-[var(--color-text)] transition-colors"
                >
                  {direccionPorCampo.get(id) === 'desc' ? <ArrowDown className="h-3.5 w-3.5" /> : <ArrowUp className="h-3.5 w-3.5" />}
                </button>
              </div>
            )}
          />
        </div>
      )}
    </div>
  )
}
