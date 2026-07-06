import type { ReactNode } from 'react'
import { ArrowUp, ArrowDown, Minus, type LucideIcon } from 'lucide-react'
import { cn } from '../../lib/utils'
import { Card, CardBody } from '../ui/Card'
import type { DeltaAbs, DeltaPct } from '../../lib/delta'

export function DeltaBadge({ delta }: { delta: DeltaPct | DeltaAbs | undefined }) {
  if (!delta || delta.tipo === 'no_aplica') return null

  if (delta.tipo === 'sin_datos') {
    return <span className="text-[12px] font-medium text-[var(--color-muted)]">—</span>
  }

  if (delta.tipo === 'nuevo') {
    return <span className="text-[12px] font-medium text-[var(--color-info)]">Nuevo</span>
  }

  const { valor } = delta
  const positivo = valor > 0
  const negativo = valor < 0
  const color = positivo ? 'text-[var(--color-success)]' : negativo ? 'text-[var(--color-error)]' : 'text-[var(--color-muted)]'
  const Icon = positivo ? ArrowUp : negativo ? ArrowDown : Minus
  const cifra = delta.tipo === 'pct' ? Math.round(valor) : valor
  const texto = `${positivo ? '+' : ''}${cifra}${delta.tipo === 'pct' ? '%' : ''}`

  return (
    <span className={cn('inline-flex items-center gap-0.5 text-[12px] font-medium', color)}>
      <Icon className="h-3 w-3" />
      {texto}
    </span>
  )
}

interface KpiCardProps {
  label: string
  valor: ReactNode
  delta?: DeltaPct | DeltaAbs
  icon?: LucideIcon
}

/**
 * Tarjeta de KPI del panel analítico: etiqueta + cifra + delta opcional
 * (▲/▼ con color y % o cifra absoluta, "Nuevo" con base 0, "—" sin datos en
 * ambos periodos, u oculto del todo si no hay periodo anterior con el que
 * comparar — ver `src/lib/delta.ts`).
 */
export function KpiCard({ label, valor, delta, icon: Icon }: KpiCardProps) {
  return (
    <Card>
      <CardBody>
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <span className="text-[12px] font-medium text-[var(--color-muted)] uppercase tracking-wide">{label}</span>
          {Icon && <Icon className="h-4 w-4 text-[var(--color-muted)]" />}
        </div>
        <div className="flex items-baseline gap-2 flex-wrap">
          <span className="text-[var(--fs-h1)] font-semibold text-[var(--color-text)]">{valor}</span>
          <DeltaBadge delta={delta} />
        </div>
      </CardBody>
    </Card>
  )
}
