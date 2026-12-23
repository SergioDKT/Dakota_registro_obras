import { useEffect, useRef, useState } from 'react'
import { Filter, Plus, X } from 'lucide-react'
import { cn } from '../../lib/utils'
import type { FiltroCondicion, FiltroObras } from '../../types/database'
import {
  OPERADORES_POR_TIPO,
  OPERADOR_LABEL,
  operadorRequiereValor,
  contarCondicionesActivas,
  condicionParaCampo,
  type CampoFiltroDef,
  type CatalogoFiltro,
} from '../../lib/obraFiltros'
import { bordeContenido, usePopoverPosition } from '../../hooks/usePopoverPosition'
import { CabeceraHoja } from './CabeceraDialogo'
import { Select } from './Select'
import { Input } from './Input'
import { MultiSelectFilter } from './MultiSelectFilter'
import { SearchableSelect } from './SearchableSelect'
import { Button } from './Button'

/** Tipografía y padding compactos para que campo+operador+valor quepan en una sola fila */
const CAMPO_COMPACTO = 'text-[12px] px-2.5 py-1.5'

interface FilterPickerProps<T> {
  filtro: FiltroObras
  onChange: (next: FiltroObras) => void
  /** Filas cargadas (de ahí salen las opciones de los campos de selección) */
  filas: T[]
  campos: CatalogoFiltro<T>
  /** Orden de los campos en el desplegable */
  lista: string[]
  /** Texto sin condiciones, p. ej. «se muestran todas las obras» */
  textoTodas?: string
}

/**
 * Filtro avanzado tipo Airtable (modo simple): lista plana de condiciones
 * campo+operador+valor, unidas por un único conector Y/O. Mismo esqueleto de
 * popover que `SortPicker`/`MultiSelectFilter` (botón + `usePopoverPosition`,
 * click-fuera/Escape). Todo se aplica en vivo, sin botón "Aplicar".
 */
export function FilterPicker<T>({ filtro, onChange, filas, campos, lista, textoTodas = 'se muestran todas las obras' }: FilterPickerProps<T>) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const panelWidth = Math.min(760, window.innerWidth - bordeContenido() - 16)
  const posicion = usePopoverPosition(buttonRef, open, panelWidth)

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

  const activas = contarCondicionesActivas(filtro)

  const actualizarCondicion = (index: number, next: FiltroCondicion) => {
    onChange({ ...filtro, condiciones: filtro.condiciones.map((c, i) => (i === index ? next : c)) })
  }

  const quitarCondicion = (index: number) => {
    onChange({ ...filtro, condiciones: filtro.condiciones.filter((_, i) => i !== index) })
  }

  const anadirCondicion = () => {
    onChange({ ...filtro, condiciones: [...filtro.condiciones, condicionParaCampo(lista[0], campos)] })
  }

  const quitarTodos = () => onChange({ ...filtro, condiciones: [] })

  return (
    <div ref={ref}>
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen(o => !o)}
        aria-haspopup="dialog"
        aria-expanded={open}
        className={cn(
          'flex items-center gap-1.5 h-7 rounded-[var(--radius-md)] px-2 text-[13px] font-medium transition-colors',
          open || activas > 0
            ? 'bg-[var(--color-primary-light)] text-[var(--color-primary)] shadow-[0_0_0_1px_rgba(0,84,150,.18)]'
            : 'bg-white text-[var(--color-text)] shadow-[var(--shadow-low)] hover:shadow-[var(--shadow-low-hover)]'
        )}
      >
        <Filter className="h-4 w-4" />
        <span>Filtrar{activas > 0 ? ` (${activas})` : ''}</span>
      </button>

      {open && posicion && (
        <div
          style={{ position: 'fixed', top: posicion.top, left: posicion.left, width: panelWidth }}
          className="z-20 rounded-[var(--radius-lg)] bg-white shadow-[var(--shadow-md)] max-h-[70vh] overflow-y-auto overflow-x-hidden"
        >
          <CabeceraHoja titulo="Filtrar" onClose={() => setOpen(false)} />
          <div className="p-3 flex flex-col gap-2">
            {filtro.condiciones.length === 0 ? (
              <p className="px-1 py-2 text-[13px] text-[var(--color-muted)]">Sin filtros — {textoTodas}.</p>
            ) : (
              filtro.condiciones.map((condicion, index) => (
                <FilaCondicion
                  key={index}
                  condicion={condicion}
                  index={index}
                  conector={filtro.conector}
                  filas={filas}
                  campos={campos}
                  lista={lista}
                  onChangeConector={next => onChange({ ...filtro, conector: next })}
                  onChange={next => actualizarCondicion(index, next)}
                  onQuitar={() => quitarCondicion(index)}
                />
              ))
            )}

            <div className="flex items-center justify-between gap-2 pt-1">
              <Button variant="ghost" size="sm" onClick={anadirCondicion}>
                <Plus className="h-3.5 w-3.5" />
                Añadir condición
              </Button>
              {filtro.condiciones.length > 0 && (
                <Button variant="ghost" size="sm" onClick={quitarTodos}>
                  Quitar todos
                </Button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

interface FilaCondicionProps<T> {
  condicion: FiltroCondicion
  index: number
  conector: 'y' | 'o'
  filas: T[]
  campos: CatalogoFiltro<T>
  lista: string[]
  onChangeConector: (next: 'y' | 'o') => void
  onChange: (next: FiltroCondicion) => void
  onQuitar: () => void
}

function FilaCondicion<T>({ condicion, index, conector, filas, campos, lista, onChangeConector, onChange, onQuitar }: FilaCondicionProps<T>) {
  const campoId = condicion.campo
  const def = campos[campoId]

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <div className="w-12 shrink-0 text-[12px] text-[var(--color-muted)]">
        {index === 0 ? (
          'Donde'
        ) : index === 1 ? (
          <select
            value={conector}
            onChange={e => onChangeConector(e.target.value as 'y' | 'o')}
            aria-label="Conector entre condiciones"
            className="w-full rounded-[var(--radius-sm)] shadow-[var(--shadow-low)] bg-white px-1 py-1 text-[12px] text-[var(--color-text)]"
          >
            <option value="y">y</option>
            <option value="o">o</option>
          </select>
        ) : (
          conector
        )}
      </div>

      <div className="flex-1 min-w-[150px] sm:flex-none sm:w-[150px]">
        <Select
          aria-label="Campo"
          value={campoId}
          onChange={e => onChange(condicionParaCampo(e.target.value, campos))}
          className={CAMPO_COMPACTO}
        >
          {lista.map(id => (
            <option key={id} value={id}>{campos[id].label}</option>
          ))}
        </Select>
      </div>

      <div className="flex-1 min-w-[135px] max-sm:order-2 sm:flex-none sm:w-[135px]">
        <Select
          aria-label="Operador"
          value={condicion.operador}
          onChange={e => onChange({ ...condicion, operador: e.target.value, valor: null })}
          className={CAMPO_COMPACTO}
        >
          {OPERADORES_POR_TIPO[def.tipo]
            .filter(op => def.nullable || (op !== 'vacio' && op !== 'no_vacio'))
            .map(op => (
              <option key={op} value={op}>{OPERADOR_LABEL[op]}</option>
            ))}
        </Select>
      </div>

      {operadorRequiereValor(condicion.operador) && (
        <div className="flex-1 min-w-[150px] max-sm:order-3">
          <ControlValor def={def} condicion={condicion} filas={filas} onChange={onChange} />
        </div>
      )}

      <button
        type="button"
        onClick={onQuitar}
        aria-label="Quitar condición"
        className="max-sm:order-1 shrink-0 flex items-center justify-center h-8 w-8 rounded-[var(--radius-sm)] text-[var(--color-muted)] hover:bg-[var(--color-control-hover)] hover:text-[var(--color-error)] transition-colors"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  )
}

function ControlValor<T>({
  def,
  condicion,
  filas,
  onChange,
}: {
  def: CampoFiltroDef<T>
  condicion: FiltroCondicion
  filas: T[]
  onChange: (next: FiltroCondicion) => void
}) {
  if (def.tipo === 'texto') {
    return (
      <Input
        aria-label="Valor"
        value={typeof condicion.valor === 'string' ? condicion.valor : ''}
        onChange={e => onChange({ ...condicion, valor: e.target.value })}
        className={CAMPO_COMPACTO}
      />
    )
  }

  if (def.tipo === 'seleccion') {
    const opciones = def.opciones?.(filas) ?? []
    if (condicion.operador === 'es_cualquiera') {
      const seleccionadas = new Set(Array.isArray(condicion.valor) ? condicion.valor : [])
      return (
        <MultiSelectFilter
          options={opciones}
          selected={seleccionadas}
          onChange={next => onChange({ ...condicion, valor: [...next] })}
          titulo={def.label}
          labelTodos="Elegir valores…"
          nounSingular="valor"
          nounPlural="valores"
          searchPlaceholder={`Buscar ${def.label.toLowerCase()}…`}
        />
      )
    }
    if (def.conBuscador) {
      return (
        <SearchableSelect
          options={opciones}
          value={typeof condicion.valor === 'string' ? condicion.valor : ''}
          onChange={next => onChange({ ...condicion, valor: next || null })}
          titulo={def.label}
          placeholder="Elegir…"
          searchPlaceholder={`Buscar ${def.label.toLowerCase()}…`}
        />
      )
    }
    return (
      <Select
        aria-label="Valor"
        value={typeof condicion.valor === 'string' ? condicion.valor : ''}
        onChange={e => onChange({ ...condicion, valor: e.target.value })}
        className={CAMPO_COMPACTO}
      >
        <option value="">Elegir…</option>
        {opciones.map(o => (
          <option key={o.id} value={o.id}>{o.nombre}</option>
        ))}
      </Select>
    )
  }

  // fecha
  if (condicion.operador === 'entre') {
    const [desde, hasta] = Array.isArray(condicion.valor) ? condicion.valor : ['', '']
    return (
      <div className="flex flex-wrap items-center gap-1.5">
        <div className="w-[130px] shrink-0">
          <Input
            type="date"
            aria-label="Desde"
            value={desde ?? ''}
            onChange={e => onChange({ ...condicion, valor: [e.target.value, hasta ?? ''] })}
            className={CAMPO_COMPACTO}
          />
        </div>
        <span className="text-[12px] text-[var(--color-muted)] shrink-0">→</span>
        <div className="w-[130px] shrink-0">
          <Input
            type="date"
            aria-label="Hasta"
            value={hasta ?? ''}
            onChange={e => onChange({ ...condicion, valor: [desde ?? '', e.target.value] })}
            className={CAMPO_COMPACTO}
          />
        </div>
      </div>
    )
  }

  return (
    <Input
      type="date"
      aria-label="Valor"
      value={typeof condicion.valor === 'string' ? condicion.valor : ''}
      onChange={e => onChange({ ...condicion, valor: e.target.value })}
      className={CAMPO_COMPACTO}
    />
  )
}
