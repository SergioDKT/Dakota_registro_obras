import { Card, CardHeader, CardBody } from '../ui/Card'
import { estadoObraIconMap } from '../../lib/estadoObra'
import { SIN_ESTADO_ID, type DistribucionEstado } from '../../hooks/useAdminAnalytics'
import type { EstadoObra } from '../../types/database'

interface EstadoDistributionProps {
  distribucion: DistribucionEstado[]
}

function colorDe(id: string): string {
  return id === SIN_ESTADO_ID ? 'var(--color-muted)' : estadoObraIconMap[id as EstadoObra].color
}

/**
 * Barra apilada horizontal con la distribución de obras por `estado_obra`
 * (4 categorías + "Sin especificar" para nulo/texto libre no reconocido),
 * reutilizando los colores de `estadoObraIconMap` (mismos que las fichas
 * de obra) y gris muted para "Sin especificar".
 */
export function EstadoDistribution({ distribucion }: EstadoDistributionProps) {
  const total = distribucion.reduce((acc, e) => acc + e.total, 0)

  return (
    <Card>
      <CardHeader>
        <h3 className="text-[14px] font-semibold text-[var(--color-text)]">Distribución por fase de la obra</h3>
      </CardHeader>
      <CardBody>
        {total === 0 ? (
          <p className="text-[13px] text-[var(--color-muted)]">Sin datos en este periodo.</p>
        ) : (
          <>
            <div className="flex h-3 w-full overflow-hidden rounded-[var(--radius-full)] bg-[var(--color-bg)]">
              {distribucion.map(e => (
                <div
                  key={e.id}
                  style={{ width: `${(e.total / total) * 100}%`, background: colorDe(e.id) }}
                  title={`${e.nombre}: ${e.total}`}
                />
              ))}
            </div>
            <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5">
              {distribucion.map(e => (
                <li key={e.id} className="flex items-center gap-1.5 text-[12px] text-[var(--color-text-secondary)]">
                  <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ background: colorDe(e.id) }} />
                  {e.nombre}
                  <span className="text-[var(--color-muted)]">· {e.total}</span>
                </li>
              ))}
            </ul>
          </>
        )}
      </CardBody>
    </Card>
  )
}
