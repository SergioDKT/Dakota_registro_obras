import type { LucideIcon } from 'lucide-react'
import { Card, CardHeader, CardBody } from '../ui/Card'
import { DeltaBadge } from './KpiCard'
import type { RankingEntry } from '../../hooks/useAdminAnalytics'

interface RankingBarListProps {
  titulo: string
  icon?: LucideIcon
  entradas: RankingEntry[]
  vacioTexto?: string
}

/**
 * Ranking informativo (provincias o comerciales): barra proporcional al
 * máximo de la lista + cifra + delta. Sin selección de fila (decisión previa
 * del usuario: el ranking no filtra, solo informa).
 */
export function RankingBarList({ titulo, icon: Icon, entradas, vacioTexto = 'Sin datos en este periodo.' }: RankingBarListProps) {
  const maxTotal = Math.max(1, ...entradas.map(e => e.total))

  return (
    <Card>
      <CardHeader className="flex items-center gap-2">
        {Icon && <Icon className="h-4 w-4 text-[var(--color-muted)]" />}
        <h3 className="text-[14px] font-semibold text-[var(--color-text)]">{titulo}</h3>
      </CardHeader>
      <CardBody>
        {entradas.length === 0 ? (
          <p className="text-[13px] text-[var(--color-muted)]">{vacioTexto}</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {entradas.map(e => (
              <li key={e.id}>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="truncate text-[13px] text-[var(--color-text)]">{e.nombre}</span>
                  <span className="flex items-center gap-1.5 shrink-0">
                    <DeltaBadge delta={e.delta} />
                    <span className="text-[13px] font-semibold tabular-nums text-[var(--color-text)]">{e.total}</span>
                  </span>
                </div>
                <div className="h-1.5 rounded-[var(--radius-full)] bg-[var(--color-bg)] overflow-hidden">
                  <div
                    className="h-full rounded-[var(--radius-full)]"
                    style={{ width: `${(e.total / maxTotal) * 100}%`, background: e.color ?? 'var(--color-primary)' }}
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardBody>
    </Card>
  )
}
