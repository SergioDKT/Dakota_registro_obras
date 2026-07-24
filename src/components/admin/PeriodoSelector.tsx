import { useMemo, useState, type ReactNode } from 'react'
import { cn } from '../../lib/utils'
import { calcularPeriodo, type PeriodoModo, type PeriodoValue } from '../../lib/periodo'
import { Input } from '../ui/Input'
import { Collapse } from '../ui/Collapse'

interface PeriodoSelectorProps {
  value: PeriodoValue
  onChange: (next: PeriodoValue) => void
  /**
   * Contenido extra (p. ej. el selector "Filtrar fecha por" del modal de
   * exportación) en su propia fila, justo debajo de "Desde"/"Hasta", visible
   * siempre que el modo no sea "todo".
   */
  contenidoFila?: ReactNode
}

const OPCIONES: { modo: PeriodoModo; etiqueta: string }[] = [
  { modo: '7d', etiqueta: '7d' },
  { modo: '30d', etiqueta: '30d' },
  { modo: '90d', etiqueta: '90d' },
  { modo: 'anio', etiqueta: 'Año' },
  { modo: 'todo', etiqueta: 'Todo' },
  { modo: 'personalizado', etiqueta: 'Personalizado' },
]

/**
 * Segmentado de periodo (7d/30d/90d/Año/Todo/Personalizado) para el panel
 * analítico. "Personalizado" despliega dos inputs de fecha. El cálculo del
 * periodo anterior (misma duración, inmediatamente anterior) vive en
 * `calcularPeriodo` (`src/lib/periodo.ts`), reutilizable fuera del componente.
 */
export function PeriodoSelector({ value, onChange, contenidoFila }: PeriodoSelectorProps) {
  const [modoActivo, setModoActivo] = useState<PeriodoModo>(value.modo)
  const [inicioInput, setInicioInput] = useState('')
  const [finInput, setFinInput] = useState('')

  const seleccionar = (modo: PeriodoModo) => {
    setModoActivo(modo)
    if (modo === 'personalizado') {
      onChange(calcularPeriodo('personalizado', { inicio: inicioInput, fin: finInput }))
      return
    }
    onChange(calcularPeriodo(modo))
  }

  const actualizarPersonalizado = (inicio: string, fin: string) => {
    setInicioInput(inicio)
    setFinInput(fin)
    onChange(calcularPeriodo('personalizado', { inicio, fin }))
  }

  const fechasPersonalizadoValidas = useMemo(
    () => Boolean(inicioInput && finInput && inicioInput <= finInput),
    [inicioInput, finInput],
  )

  return (
    <div className="flex flex-col items-start">
      <div className="inline-flex flex-wrap rounded-[var(--radius-md)] border border-[var(--color-border)] p-0.5" role="group" aria-label="Periodo">
        {OPCIONES.map(o => (
          <button
            key={o.modo}
            type="button"
            aria-pressed={modoActivo === o.modo}
            onClick={() => seleccionar(o.modo)}
            className={cn(
              'px-3 py-1.5 rounded-[3px] text-[13px] font-medium transition-colors duration-150',
              modoActivo === o.modo ? 'bg-[#E6EEF5] text-[#005496]' : 'text-[var(--color-muted)] hover:text-[var(--color-text)]'
            )}
          >
            {o.etiqueta}
          </button>
        ))}
      </div>

      <Collapse open={modoActivo === 'personalizado'}>
        <div className="flex items-end gap-2">
          <Input
            type="date"
            label="Desde"
            labelClassName="text-[12px] font-medium text-[var(--color-muted)]"
            value={inicioInput}
            max={finInput || undefined}
            onChange={e => actualizarPersonalizado(e.target.value, finInput)}
          />
          <span className="pb-2.5 text-[13px] text-[var(--color-muted)]">→</span>
          <Input
            type="date"
            label="Hasta"
            labelClassName="text-[12px] font-medium text-[var(--color-muted)]"
            value={finInput}
            min={inicioInput || undefined}
            onChange={e => actualizarPersonalizado(inicioInput, e.target.value)}
          />
          {!fechasPersonalizadoValidas && (inicioInput || finInput) && (
            <span className="pb-2.5 text-[12px] text-[var(--color-error)]">Rango incompleto</span>
          )}
        </div>
      </Collapse>

      {contenidoFila && (
        <Collapse open={modoActivo !== 'todo'}>
          <div>{contenidoFila}</div>
        </Collapse>
      )}
    </div>
  )
}
