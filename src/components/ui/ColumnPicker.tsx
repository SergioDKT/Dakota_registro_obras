import { useEffect, useRef, useState } from 'react'
import { Columns3 } from 'lucide-react'
import { cn } from '../../lib/utils'
import { COLUMNAS_OBRA, type ColumnaObraId } from '../../lib/obraTableColumns'
import { SortableChecklist } from './SortableChecklistLazy'
import { usePopoverPosition } from '../../hooks/usePopoverPosition'

interface ColumnPickerProps<Id extends string> {
  columnas: Id[]
  onChange: (next: Id[]) => void
  disabled?: boolean
  /** Columnas de otra tabla (por defecto, las de obras) */
  labels?: Record<Id, string>
}

const LABELS_OBRAS = Object.fromEntries(
  Object.entries(COLUMNAS_OBRA).map(([id, def]) => [id, def.label])
) as Record<ColumnaObraId, string>

// Todas las columnas definidas, no solo las del orden por defecto — así una columna nueva
// (p. ej. Promotora/Constructora) aparece en "Columnas ocultas" sin tocar este componente.
const PANEL_WIDTH = 256 // w-64

/** Selector y reordenador (por arrastre) de columnas visibles para la tabla de obras. */
export function ColumnPicker<Id extends string = ColumnaObraId>({ columnas, onChange, disabled, labels = LABELS_OBRAS as Record<Id, string> }: ColumnPickerProps<Id>) {
  const todos = Object.keys(labels) as Id[]
  const [openState, setOpen] = useState(false)
  // Derivado en vez de sincronizado por efecto: si se deshabilita estando abierto, se cierra sin un useEffect de por medio.
  const open = openState && !disabled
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

  return (
    <div ref={ref}>
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen(o => !o)}
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={cn(
          'flex items-center gap-1.5 h-7 rounded-[var(--radius-md)] px-2 text-[13px] font-medium transition-colors',
          'disabled:opacity-40 disabled:pointer-events-none',
          open
            ? 'bg-[var(--color-primary-light)] text-[var(--color-primary)] shadow-[0_0_0_1px_rgba(0,84,150,.18)]'
            : 'bg-white text-[var(--color-text)] shadow-[var(--shadow-low)] hover:shadow-[var(--shadow-low-hover)]'
        )}
      >
        <Columns3 className="h-4 w-4" />
        <span>Columnas</span>
      </button>

      {open && posicion && (
        <div
          style={{ position: 'fixed', top: posicion.top, left: posicion.left, width: PANEL_WIDTH }}
          className="z-20 rounded-[var(--radius-lg)] bg-white shadow-[var(--shadow-md)]"
        >
          <SortableChecklist
            activeIds={columnas}
            allIds={todos}
            labels={labels}
            onChange={onChange}
            activeTitle="Columnas visibles"
            inactiveTitle="Columnas ocultas"
            emptyMessage="Ninguna columna visible."
          />
        </div>
      )}
    </div>
  )
}
