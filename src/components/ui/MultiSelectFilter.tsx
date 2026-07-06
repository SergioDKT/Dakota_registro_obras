import { useEffect, useMemo, useRef, useState } from 'react'
import { ChevronDown, Search, Check, X } from 'lucide-react'
import { cn, normalizeStr } from '../../lib/utils'
import { Input } from './Input'

export interface MultiSelectOption {
  id: string
  nombre: string
  color?: string
  meta?: string
}

interface MultiSelectFilterProps {
  options: MultiSelectOption[]
  selected: Set<string>
  onChange: (next: Set<string>) => void
  labelTodos: string
  nounSingular: string
  nounPlural: string
  searchPlaceholder: string
}

/**
 * Desplegable con buscador y selección múltiple. Generalización de lo que
 * antes era `ComercialFilter` (mismo comportamiento: click-fuera/Escape,
 * buscador, pastilla de recuento), reutilizable para cualquier dimensión de
 * filtro (comercial, provincia, estado…).
 */
export function MultiSelectFilter({
  options,
  selected,
  onChange,
  labelTodos,
  nounSingular,
  nounPlural,
  searchPlaceholder,
}: MultiSelectFilterProps) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const ref = useRef<HTMLDivElement>(null)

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
        type="button"
        onClick={() => (open ? close() : setOpen(true))}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={cn(
          'flex items-center gap-2 rounded-[var(--radius-md)] border px-3 py-1.5 text-[13px] font-medium transition-colors',
          selected.size > 0
            ? 'border-[var(--color-primary)] bg-[var(--color-primary-light)] text-[var(--color-primary)]'
            : 'border-[var(--color-border)] text-[var(--color-text-secondary)] hover:border-[var(--color-border-strong)]'
        )}
      >
        <span className="truncate max-w-[180px]">{label}</span>
        <ChevronDown className={cn('h-4 w-4 shrink-0 transition-transform duration-150', open && 'rotate-180')} />
      </button>

      {open && (
        <div className="absolute z-20 mt-1.5 w-72 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-white shadow-[var(--shadow-md)]">
          <div className="p-2 border-b border-[var(--color-border)]">
            <Input
              autoFocus
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder={searchPlaceholder}
              leftIcon={<Search className="h-3.5 w-3.5" />}
              aria-label={searchPlaceholder}
            />
          </div>

          {selected.size > 0 && (
            <button
              type="button"
              onClick={() => onChange(new Set())}
              className="w-full flex items-center gap-1.5 px-3 py-2 text-[12px] text-[var(--color-muted)] hover:text-[var(--color-error)] hover:bg-[var(--color-error-bg)] transition-colors border-b border-[var(--color-border)]"
            >
              <X className="h-3.5 w-3.5" />
              Quitar filtro ({selected.size})
            </button>
          )}

          <div className="max-h-64 overflow-y-auto py-1" role="listbox" aria-multiselectable="true">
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
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-left hover:bg-[var(--color-bg)] transition-colors"
                  >
                    <span
                      className={cn(
                        'flex h-4 w-4 shrink-0 items-center justify-center rounded-[3px] border',
                        isSelected ? 'border-[var(--color-primary)] bg-[var(--color-primary)]' : 'border-[var(--color-border-strong)]'
                      )}
                    >
                      {isSelected && <Check className="h-3 w-3 text-white" strokeWidth={3} />}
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
