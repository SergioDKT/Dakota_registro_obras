import { useEffect, useRef, useState } from 'react'
import { ArrowUpDown, ArrowUp, ArrowDown } from 'lucide-react'
import { cn } from '../../lib/utils'
import type { CriterioOrden } from '../../types/database'
import { CAMPOS_ORDEN, CAMPOS_ORDEN_LISTA, type CampoOrdenId } from '../../lib/obraOrden'
import { SortableChecklist } from './SortableChecklistLazy'
import { usePopoverPosition } from '../../hooks/usePopoverPosition'
import { CabeceraHoja } from './CabeceraDialogo'

interface SortPickerProps {
  criterios: CriterioOrden[]
  onChange: (next: CriterioOrden[]) => void
  /** Campos ordenables (por defecto, los de obras) y su etiqueta */
  campos?: string[]
  labels?: Record<string, string>
  /** Qué orden se aplica sin criterios */
  textoDefecto?: string
}

const LABELS_OBRAS = Object.fromEntries(
  Object.entries(CAMPOS_ORDEN).map(([id, def]) => [id, def.label])
) as Record<CampoOrdenId, string>

const PANEL_WIDTH = 288 // w-72

/**
 * Selector de criterios de ordenación con prioridad (arrastrable, igual que
 * ColumnPicker) más un toggle ascendente/descendente por criterio activo.
 * El orden de la lista de activos es la prioridad: el primero es el
 * principal, el resto desempata dentro de él.
 */
export function SortPicker({ criterios, onChange, campos = CAMPOS_ORDEN_LISTA, labels = LABELS_OBRAS, textoDefecto = 'más recientes primero' }: SortPickerProps) {
  const LABELS = labels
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

  const activeIds = criterios.map(c => c.campo)
  const direccionPorCampo = new Map(criterios.map(c => [c.campo, c.direccion]))

  const handleChangeIds = (nextIds: string[]) => {
    onChange(nextIds.map(id => ({ campo: id, direccion: direccionPorCampo.get(id) ?? 'asc' })))
  }

  const toggleDireccion = (campo: string) => {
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
          'flex items-center gap-1.5 h-7 rounded-[var(--radius-md)] px-2 text-[13px] font-medium transition-colors',
          open || criterios.length > 0
            ? 'bg-[var(--color-primary-light)] text-[var(--color-primary)] shadow-[0_0_0_1px_rgba(0,84,150,.18)]'
            : 'bg-white text-[var(--color-text)] shadow-[var(--shadow-low)] hover:shadow-[var(--shadow-low-hover)]'
        )}
      >
        <ArrowUpDown className="h-4 w-4" />
        <span>Ordenar{criterios.length > 0 ? ` (${criterios.length})` : ''}</span>
      </button>

      {open && posicion && (
        <div
          style={{ position: 'fixed', top: posicion.top, left: posicion.left, width: PANEL_WIDTH }}
          className="z-20 rounded-[var(--radius-lg)] bg-white shadow-[var(--shadow-md)]"
        >
          <CabeceraHoja titulo="Ordenar" onClose={() => setOpen(false)} />
          <SortableChecklist
            activeIds={activeIds}
            allIds={campos}
            labels={LABELS}
            onChange={handleChangeIds}
            activeTitle="Ordenar por (prioridad)"
            inactiveTitle="Añadir criterio"
            emptyMessage={`Orden por defecto (${textoDefecto}).`}
            renderExtra={(id, index) => (
              <div className="flex items-center gap-1.5 shrink-0 pr-1">
                <span className="text-[10px] font-semibold text-[var(--color-muted)] w-3 text-center">{index + 1}º</span>
                <button
                  type="button"
                  onClick={() => toggleDireccion(id)}
                  aria-label={`${LABELS[id]}: cambiar a ${direccionPorCampo.get(id) === 'asc' ? 'descendente' : 'ascendente'}`}
                  className="flex items-center justify-center h-6 w-6 rounded-[var(--radius-sm)] text-[var(--color-muted)] hover:bg-[var(--color-control-hover)] hover:text-[var(--color-text)] transition-colors"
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
