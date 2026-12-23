import { useEffect, useMemo, useRef, useState } from 'react'
import { ChevronDown, Search, Check, X } from 'lucide-react'
import { cn, normalizeStr } from '../../lib/utils'
import { usePopoverPosition } from '../../hooks/usePopoverPosition'
import { CabeceraHoja } from './CabeceraDialogo'
import { Input } from './Input'
import type { MultiSelectOption } from './MultiSelectFilter'

const PANEL_WIDTH = 288 // w-72

interface SearchableSelectProps {
  options: MultiSelectOption[]
  /** Id de la opción elegida, o '' si no hay ninguna */
  value: string
  onChange: (next: string) => void
  /** Qué se elige: título de la hoja en móvil */
  titulo: string
  placeholder: string
  searchPlaceholder: string
}

/**
 * Desplegable de selección única con buscador — mismo look&feel que
 * `MultiSelectFilter` (buscador, punto de color, `usePopoverPosition`), pero
 * para elegir solo un valor: al pulsar una opción se marca y se cierra el
 * desplegable, en vez de acumular selección. Útil cuando hay muchas opciones
 * (p. ej. comerciales o provincias) y buscar es más rápido que desplazarse
 * por un `<select>` nativo.
 */
export function SearchableSelect({ options, value, onChange, titulo, placeholder, searchPlaceholder }: SearchableSelectProps) {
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

  const seleccionada = options.find(o => o.id === value)

  const elegir = (id: string) => {
    onChange(id)
    close()
  }

  return (
    <div className="relative" ref={ref}>
      <button
        ref={buttonRef}
        type="button"
        onClick={() => (open ? close() : setOpen(true))}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={cn(
          'flex w-full items-center justify-between gap-2 h-8 rounded-[var(--radius-md)] bg-white px-2.5 text-[12px] font-medium transition-colors',
          seleccionada
            ? 'bg-[var(--color-primary-light)] text-[var(--color-primary)] shadow-[0_0_0_1px_rgba(0,84,150,.18)]'
            : 'bg-white text-[var(--color-text)] shadow-[var(--shadow-low)] hover:shadow-[var(--shadow-low-hover)]'
        )}
      >
        <span className="flex items-center gap-1.5 min-w-0">
          {seleccionada?.color && <span className="h-2 w-2 rounded-full shrink-0" style={{ background: seleccionada.color }} />}
          <span className="truncate">{seleccionada?.nombre ?? placeholder}</span>
        </span>
        <ChevronDown className={cn('h-3.5 w-3.5 shrink-0 transition-transform duration-150', open && 'rotate-180')} />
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

          {value && (
            <button
              type="button"
              onClick={() => elegir('')}
              className="w-full flex items-center gap-1.5 px-3 py-2 text-[12px] text-[var(--color-muted)] hover:text-[var(--color-error)] hover:bg-[var(--color-error-bg)] transition-colors border-b border-[var(--color-border)]"
            >
              <X className="h-3.5 w-3.5" />
              Quitar selección
            </button>
          )}

          <div className="max-h-64 overflow-y-auto p-1" role="listbox">
            {filtrados.length === 0 ? (
              <p className="px-3 py-3 text-[13px] text-[var(--color-muted)]">Sin resultados.</p>
            ) : (
              filtrados.map(o => {
                const isSelected = o.id === value
                return (
                  <button
                    key={o.id}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => elegir(o.id)}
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
