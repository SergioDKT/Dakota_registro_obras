import { useEffect, useRef, useState } from 'react'
import { Filter, Plus, X } from 'lucide-react'
import { cn } from '../../lib/utils'
import type { FiltroCondicion, FiltroObras } from '../../types/database'
import type { ObraConRelaciones } from '../../lib/obraTableColumns'
import {
  CAMPOS_FILTRO,
  CAMPOS_FILTRO_LISTA,
  OPERADORES_POR_TIPO,
  OPERADOR_LABEL,
  operadorRequiereValor,
  contarCondicionesActivas,
  nuevaCondicion,
  condicionParaCampo,
  type CampoFiltroId,
} from '../../lib/obraFiltros'
import { usePopoverPosition } from '../../hooks/usePopoverPosition'
import { Select } from './Select'
import { Input } from './Input'
import { MultiSelectFilter } from './MultiSelectFilter'
import { SearchableSelect } from './SearchableSelect'
import { Button } from './Button'

/** Campos con buscador en su valor de selección única (muchas opciones potenciales) */
const CAMPOS_CON_BUSCADOR = new Set<CampoFiltroId>(['comercial', 'provincia'])

/** Tipografía y padding compactos para que campo+operador+valor quepan en una sola fila */
const CAMPO_COMPACTO = 'text-[12px] px-2.5 py-1.5'

interface FilterPickerProps {
  filtro: FiltroObras
  onChange: (next: FiltroObras) => void
  obras: ObraConRelaciones[]
}

/**
 * Filtro avanzado tipo Airtable (modo simple): lista plana de condiciones
 * campo+operador+valor, unidas por un único conector Y/O. Mismo esqueleto de
 * popover que `SortPicker`/`MultiSelectFilter` (botón + `usePopoverPosition`,
 * click-fuera/Escape). Todo se aplica en vivo, sin botón "Aplicar".
 */
export function FilterPicker({ filtro, onChange, obras }: FilterPickerProps) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const panelWidth = Math.min(760, window.innerWidth - 16)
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
    onChange({ ...filtro, condiciones: [...filtro.condiciones, nuevaCondicion()] })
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
          'flex items-center gap-1.5 rounded-[var(--radius-md)] border px-3 py-1.5 text-[13px] font-medium transition-colors',
          open || activas > 0
            ? 'border-[var(--color-primary)] bg-[var(--color-primary-light)] text-[var(--color-primary)]'
            : 'border-[var(--color-border)] text-[var(--color-muted)] hover:text-[var(--color-text)] hover:border-[var(--color-border-strong)]'
        )}
      >
        <Filter className="h-4 w-4" />
        <span className="hidden sm:inline">Filtrar{activas > 0 ? ` (${activas})` : ''}</span>
      </button>

      {open && posicion && (
        <div
          style={{ position: 'fixed', top: posicion.top, left: posicion.left, width: panelWidth }}
          className="z-20 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-white shadow-[var(--shadow-md)] max-h-[70vh] overflow-y-auto overflow-x-hidden"
        >
          <div className="p-3 flex flex-col gap-2">
            {filtro.condiciones.length === 0 ? (
              <p className="px-1 py-2 text-[13px] text-[var(--color-muted)]">Sin filtros — se muestran todas las obras.</p>
            ) : (
              filtro.condiciones.map((condicion, index) => (
                <FilaCondicion
                  key={index}
                  condicion={condicion}
                  index={index}
                  conector={filtro.conector}
                  obras={obras}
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

interface FilaCondicionProps {
  condicion: FiltroCondicion
  index: number
  conector: 'y' | 'o'
  obras: ObraConRelaciones[]
  onChangeConector: (next: 'y' | 'o') => void
  onChange: (next: FiltroCondicion) => void
  onQuitar: () => void
}

function FilaCondicion({ condicion, index, conector, obras, onChangeConector, onChange, onQuitar }: FilaCondicionProps) {
  const campoId = condicion.campo as CampoFiltroId
  const def = CAMPOS_FILTRO[campoId]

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
            className="w-full rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-white px-1 py-1 text-[12px] text-[var(--color-text)]"
          >
            <option value="y">y</option>
            <option value="o">o</option>
          </select>
        ) : (
          conector
        )}
      </div>

      <div className="w-[150px] shrink-0">
        <Select
          aria-label="Campo"
          value={campoId}
          onChange={e => onChange(condicionParaCampo(e.target.value as CampoFiltroId))}
          className={CAMPO_COMPACTO}
        >
          {CAMPOS_FILTRO_LISTA.map(id => (
            <option key={id} value={id}>{CAMPOS_FILTRO[id].label}</option>
          ))}
        </Select>
      </div>

      <div className="w-[135px] shrink-0">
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
        <div className="flex-1 min-w-[150px]">
          <ControlValor def={def} condicion={condicion} obras={obras} onChange={onChange} />
        </div>
      )}

      <button
        type="button"
        onClick={onQuitar}
        aria-label="Quitar condición"
        className="shrink-0 flex items-center justify-center h-8 w-8 rounded-[var(--radius-sm)] text-[var(--color-muted)] hover:bg-[var(--color-bg)] hover:text-[var(--color-error)] transition-colors"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  )
}

function ControlValor({
  def,
  condicion,
  obras,
  onChange,
}: {
  def: (typeof CAMPOS_FILTRO)[CampoFiltroId]
  condicion: FiltroCondicion
  obras: ObraConRelaciones[]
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
    const opciones = def.opciones?.(obras) ?? []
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
    if (CAMPOS_CON_BUSCADOR.has(condicion.campo as CampoFiltroId)) {
      return (
        <SearchableSelect
          options={opciones}
          value={typeof condicion.valor === 'string' ? condicion.valor : ''}
          onChange={next => onChange({ ...condicion, valor: next || null })}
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
