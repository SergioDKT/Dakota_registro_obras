import { useEffect, useRef, useState } from 'react'
import { Columns3 } from 'lucide-react'
import { cn } from '../../lib/utils'
import { COLUMNAS_OBRA, type ColumnaObraId } from '../../lib/obraTableColumns'
import { SortableChecklist } from './SortableChecklist'
import { usePopoverPosition } from '../../hooks/usePopoverPosition'

interface ColumnPickerProps {
  columnas: ColumnaObraId[]
  onChange: (next: ColumnaObraId[]) => void
  disabled?: boolean
}

const LABELS = Object.fromEntries(
  Object.entries(COLUMNAS_OBRA).map(([id, def]) => [id, def.label])
) as Record<ColumnaObraId, string>

// Todas las columnas definidas, no solo las del orden por defecto — así una columna nueva
// (p. ej. Promotora/Constructora) aparece en "Columnas ocultas" sin tocar este componente.
const TODOS_LOS_IDS = Object.keys(COLUMNAS_OBRA) as ColumnaObraId[]

const PANEL_WIDTH = 256 // w-64

/** Selector y reordenador (por arrastre) de columnas visibles para la tabla de obras. */
export function ColumnPicker({ columnas, onChange, disabled }: ColumnPickerProps) {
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
          'flex items-center gap-1.5 rounded-[var(--radius-md)] border px-3 py-1.5 text-[13px] font-medium transition-colors',
          'disabled:opacity-40 disabled:pointer-events-none',
          open
            ? 'border-[var(--color-primary)] bg-[var(--color-primary-light)] text-[var(--color-primary)]'
            : 'border-[var(--color-border)] text-[var(--color-muted)] hover:text-[var(--color-text)] hover:border-[var(--color-border-strong)]'
        )}
      >
        <Columns3 className="h-4 w-4" />
        <span className="hidden sm:inline">Columnas</span>
      </button>

      {open && posicion && (
        <div
          style={{ position: 'fixed', top: posicion.top, left: posicion.left, width: PANEL_WIDTH }}
          className="z-20 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-white shadow-[var(--shadow-md)]"
        >
          <SortableChecklist
            activeIds={columnas}
            allIds={TODOS_LOS_IDS}
            labels={LABELS}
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
