import type { ReactNode } from 'react'
import { ArrowUp, ArrowDown, Minus, type LucideIcon } from 'lucide-react'
import { cn } from '../../lib/utils'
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
  // Prototipo Palermo: estadística sin tarjeta — etiqueta, cifra a 24 px y delta debajo
  return (
    <div className="flex flex-col gap-0.5 min-w-0">
      <span className="flex items-center gap-1.5 text-[13px] text-[var(--color-muted)]">
        {Icon && <Icon className="h-3.5 w-3.5" strokeWidth={1.5} />}
        {label}
      </span>
      <span className="text-[24px] leading-8 tracking-[-0.25px] text-[var(--color-text)] tabular-nums [overflow-wrap:anywhere]">{valor}</span>
      <span className="h-4 flex items-center"><DeltaBadge delta={delta} /></span>
    </div>
  )
}
