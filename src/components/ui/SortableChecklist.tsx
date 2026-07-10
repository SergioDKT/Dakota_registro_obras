import type { ReactNode } from 'react'
import { Check, GripVertical, Plus } from 'lucide-react'
import {
  DndContext,
  PointerSensor,
  TouchSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  closestCenter,
  type DragEndEvent,
} from '@dnd-kit/core'
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
  sortableKeyboardCoordinates,
  arrayMove,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { cn } from '../../lib/utils'

interface SortableChecklistProps<T extends string> {
  /** Ids activos, en su orden/prioridad actual */
  activeIds: T[]
  /** Todos los ids posibles, en su orden por defecto (para la sección de inactivos) */
  allIds: T[]
  labels: Record<T, string>
  onChange: (next: T[]) => void
  activeTitle: string
  inactiveTitle: string
  emptyMessage: string
  /** Contenido extra por fila activa (p. ej. un toggle asc/desc), fuera del botón de quitar */
  renderExtra?: (id: T, index: number) => ReactNode
}

/**
 * Lista de checklist reordenable por arrastre (mismo patrón para columnas
 * visibles y para criterios de ordenación): sección de activos —arrastrables,
 * con asa de arrastre y orden = prioridad— y sección de inactivos —para
 * añadir—. Sensores de puntero, táctil y teclado (Espacio inicia/confirma,
 * flechas mueven, Escape cancela).
 */
export function SortableChecklist<T extends string>({
  activeIds,
  allIds,
  labels,
  onChange,
  activeTitle,
  inactiveTitle,
  emptyMessage,
  renderExtra,
}: SortableChecklistProps<T>) {
  const inactivos = allIds.filter(id => !activeIds.includes(id))

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  )

  const quitar = (id: T) => onChange(activeIds.filter(c => c !== id))
  const anadir = (id: T) => onChange([...activeIds, id])

  const handleDragEnd = (e: DragEndEvent) => {
    const { active, over } = e
    if (!over || active.id === over.id) return
    const oldIndex = activeIds.indexOf(active.id as T)
    const newIndex = activeIds.indexOf(over.id as T)
    onChange(arrayMove(activeIds, oldIndex, newIndex))
  }

  return (
    <>
      <p className="px-3 pt-2.5 pb-1.5 text-[11px] font-semibold uppercase tracking-wide text-[var(--color-muted)]">
        {activeTitle}
      </p>
      {activeIds.length === 0 ? (
        <p className="px-3 py-2 text-[13px] text-[var(--color-muted)]">{emptyMessage}</p>
      ) : (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext items={activeIds} strategy={verticalListSortingStrategy}>
            <div className="py-1" role="listbox" aria-multiselectable="true">
              {activeIds.map((id, index) => (
                <SortableRow
                  key={id}
                  id={id}
                  label={labels[id]}
                  onQuitar={() => quitar(id)}
                  extra={renderExtra?.(id, index)}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      )}

      {inactivos.length > 0 && (
        <>
          <p className="px-3 pt-2 pb-1.5 text-[11px] font-semibold uppercase tracking-wide text-[var(--color-muted)] border-t border-[var(--color-border)]">
            {inactiveTitle}
          </p>
          <div className="py-1 pb-2">
            {inactivos.map(id => (
              <button
                key={id}
                type="button"
                role="option"
                aria-selected="false"
                onClick={() => anadir(id)}
                className="w-full flex items-center gap-2.5 px-3 py-2 text-left hover:bg-[var(--color-bg)] transition-colors"
              >
                <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-[3px] border border-[var(--color-border-strong)] text-[var(--color-muted)]">
                  <Plus className="h-3 w-3" strokeWidth={3} />
                </span>
                <span className="text-[13px] text-[var(--color-muted)]">{labels[id]}</span>
              </button>
            ))}
          </div>
        </>
      )}
    </>
  )
}

function SortableRow<T extends string>({
  id,
  label,
  onQuitar,
  extra,
}: {
  id: T
  label: string
  onQuitar: () => void
  extra?: ReactNode
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      role="option"
      aria-selected="true"
      className={cn(
        'w-full flex items-center gap-1 px-2 py-1 text-left transition-colors',
        isDragging ? 'relative z-10 bg-[var(--color-bg)] shadow-[var(--shadow-md)] rounded-[var(--radius-sm)]' : 'hover:bg-[var(--color-bg)]'
      )}
    >
      <button
        type="button"
        {...attributes}
        {...listeners}
        aria-label={`Reordenar ${label}`}
        className="shrink-0 p-1 text-[var(--color-muted)] hover:text-[var(--color-text)] cursor-grab active:cursor-grabbing touch-none"
      >
        <GripVertical className="h-3.5 w-3.5" />
      </button>
      <button
        type="button"
        onClick={onQuitar}
        className="flex-1 flex items-center gap-2.5 px-1.5 py-1.5 text-left rounded-[var(--radius-sm)] hover:bg-[var(--color-bg)] transition-colors min-w-0"
      >
        <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-[3px] border border-[var(--color-primary)] bg-[var(--color-primary)]">
          <Check className="h-3 w-3 text-white" strokeWidth={3} />
        </span>
        <span className="text-[13px] text-[var(--color-text)] truncate">{label}</span>
      </button>
      {extra}
    </div>
  )
}
