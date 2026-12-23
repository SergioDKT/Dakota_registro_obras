import { useEffect, useMemo, useRef, useState } from 'react'
import { ChevronDown, Search, Check, X } from 'lucide-react'
import { cn, normalizeStr } from '../../lib/utils'
import { usePopoverPosition } from '../../hooks/usePopoverPosition'
import { CabeceraHoja } from './CabeceraDialogo'
import { Input } from './Input'

export interface MultiSelectOption {
  id: string
  nombre: string
  color?: string
  meta?: string
}

const PANEL_WIDTH = 288 // w-72

interface MultiSelectFilterProps {
  options: MultiSelectOption[]
  selected: Set<string>
  onChange: (next: Set<string>) => void
  /** Título de la dimensión, en la fila bajo el buscador (p. ej. "Comerciales"). */
  titulo: string
  labelTodos: string
  nounSingular: string
  nounPlural: string
  searchPlaceholder: string
}

/**
 * Desplegable con buscador y selección múltiple. Generalización de lo que
 * antes era `ComercialFilter` (mismo comportamiento: click-fuera/Escape,
 * buscador, pastilla de recuento), reutilizable para cualquier dimensión de
 * filtro (comercial, provincia, estado…). El panel se posiciona con
 * `position: fixed` (vía `usePopoverPosition`, igual que ColumnPicker/
 * SortPicker) en vez de `absolute`, para no quedar recortado por contenedores
 * con scroll propio (p. ej. el cuerpo de un `Modal`).
 */
export function MultiSelectFilter({
  options,
  selected,
  onChange,
  titulo,
  labelTodos,
  nounSingular,
  nounPlural,
  searchPlaceholder,
}: MultiSelectFilterProps) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const ref = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const posicion = usePopoverPosition(buttonRef, open, PANEL_WIDTH)

  const close = () => { setOpen(false); setQuery('') }

  useEffect(() => {
    if (!open) return
    const onDocMouseDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) close()
    }
    const onKeyDown = (e: KeyboardEvent) => { if (e.key === 'Escape') close() }
    document.addEventListener('mousedown', onDocMouseDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onDocMouseDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  const filtrados = useMemo(() => {
    const q = normalizeStr(query.trim())
    if (!q) return options
    return options.filter(o => normalizeStr(o.nombre).includes(q))
  }, [options, query])

  const toggle = (id: string) => {
    const next = new Set(selected)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    onChange(next)
  }

  const label =
    selected.size === 0
      ? labelTodos
      : selected.size === 1
        ? (options.find(o => selected.has(o.id))?.nombre ?? `1 ${nounSingular}`)
        : `${selected.size} ${nounPlural}`

  return (
    <div className="relative" ref={ref}>
      <button
        ref={buttonRef}
        type="button"
        onClick={() => (open ? close() : setOpen(true))}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={cn(
          'flex items-center gap-2 h-7 rounded-[var(--radius-md)] px-2 text-[13px] font-medium transition-colors',
          selected.size > 0
            ? 'bg-[var(--color-primary-light)] text-[var(--color-primary)] shadow-[0_0_0_1px_rgba(0,84,150,.18)]'
            : 'bg-white text-[var(--color-text)] shadow-[var(--shadow-low)] hover:shadow-[var(--shadow-low-hover)]'
        )}
      >
        <span className="truncate max-w-[180px]">{label}</span>
        <ChevronDown className={cn('h-4 w-4 shrink-0 transition-transform duration-150', open && 'rotate-180')} />
      </button>

      {open && posicion && (
        <div
          style={{ position: 'fixed', top: posicion.top, left: posicion.left, width: PANEL_WIDTH }}
          className="z-20 rounded-[var(--radius-lg)] bg-white shadow-[var(--shadow-md)]"
        >
          <CabeceraHoja titulo={titulo} onClose={close} />
          <div className="p-2 border-b border-[var(--color-border)]">
            <Input
              autoFocus={!window.matchMedia('(pointer: coarse)').matches} // en táctil taparía la lista con el teclado
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder={searchPlaceholder}
              leftIcon={<Search className="h-3.5 w-3.5" />}
              aria-label={searchPlaceholder}
            />
          </div>

          {/* Altura y bordes siempre reservados (visibility en el botón, no en el
              contenedor) para que aparecer/desaparecer no desplace la lista de
              opciones ni mueva las líneas divisorias que la rodean. */}
          <div className="flex items-center justify-between gap-2 px-3 py-2 border-b border-[var(--color-border)]">
            <span className="text-[12px] font-medium text-[var(--color-muted)]"><span className="max-sm:hidden">{titulo}</span><span className="sm:hidden">{selected.size} de {options.length}</span></span>
            <button
              type="button"
              onClick={() => onChange(new Set())}
              disabled={selected.size === 0}
              className={cn(
                'flex items-center gap-1.5 text-[12px] text-[var(--color-muted)] transition-colors',
                selected.size > 0 ? 'hover:text-[var(--color-error)]' : 'invisible'
              )}
            >
              <X className="h-3.5 w-3.5" />
              Quitar filtro ({selected.size})
            </button>
          </div>

          <div className="max-h-64 overflow-y-auto p-1" role="listbox" aria-multiselectable="true">
            {filtrados.length === 0 ? (
              <p className="px-3 py-3 text-[13px] text-[var(--color-muted)]">Sin resultados.</p>
            ) : (
              filtrados.map(o => {
                const isSelected = selected.has(o.id)
                return (
                  <button
                    key={o.id}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => toggle(o.id)}
                    className="w-full flex items-center gap-2.5 px-2 min-h-8 py-1.5 rounded-[var(--radius-md)] text-left hover:bg-[var(--color-control-hover)] transition-colors"
                  >
                    <span
                      className={cn(
                        'flex h-4 w-4 shrink-0 items-center justify-center rounded-[3px] border',
                        isSelected ? 'border-[var(--color-primary)] bg-[var(--color-primary)]' : 'border-[var(--color-border-strong)]'
                      )}
                    >
                      <Check className={cn('h-3 w-3 text-white', !isSelected && 'opacity-0')} strokeWidth={3} />
                    </span>
                    {o.color && <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ background: o.color }} />}
                    <span className="flex-1 min-w-0">
                      <span className="block text-[13px] text-[var(--color-text)] truncate">{o.nombre}</span>
                      {o.meta && <span className="block text-[11px] text-[var(--color-muted)]">{o.meta}</span>}
                    </span>
                  </button>
                )
              })
            )}
          </div>
        </div>
      )}
    </div>
  )
}
