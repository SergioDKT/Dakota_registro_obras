import { useMemo, useState } from 'react'
import { scaleBand, scaleLinear } from 'd3-scale'
import { colorPorId } from '../../lib/paleta'
import type { SerieTemporal, FiltroOpcion } from '../../hooks/useAdminAnalytics'

const W = 700
const H = 260
const MARGIN = { top: 12, right: 8, bottom: 24, left: 8 }
const INNER_W = W - MARGIN.left - MARGIN.right
const INNER_H = H - MARGIN.top - MARGIN.bottom
const MAX_ETIQUETAS_VISIBLES = 6

interface SerieResuelta {
  id: string
  nombre: string
  color: string
  valores: number[]
}

interface TrendChartProps {
  serie: SerieTemporal
  comercialesSeleccionados: Set<string>
  provinciasSeleccionadas: Set<string>
  opcionesComerciales: FiltroOpcion[]
  opcionesProvincias: FiltroOpcion[]
}

interface TooltipState {
  x: number
  y: number
  titulo: string
  subtitulo: string
}

/** Escasea las etiquetas del eje X (primera/última + algunas intermedias) para no saturar en móvil. */
function indicesEtiquetasVisibles(n: number): Set<number> {
  if (n <= MAX_ETIQUETAS_VISIBLES) return new Set(Array.from({ length: n }, (_, i) => i))
  const paso = Math.ceil(n / MAX_ETIQUETAS_VISIBLES)
  const idxs = new Set<number>()
  for (let i = 0; i < n; i += paso) idxs.add(i)
  idxs.add(n - 1)
  return idxs
}

/**
 * Gráfica de evolución en barras SVG (sin `d3-shape`: solo `scaleBand` +
 * `scaleLinear` de `d3-scale`, ya instalado). Con historial corto una línea
 * con 1-2 puntos parece rota; para conteos discretos por bucket las barras
 * comunican mejor. Prioridad de series (ver plan): comerciales seleccionados
 * → una serie por comercial; si no y hay provincias seleccionadas → una por
 * provincia; si no → serie única "Total".
 */
export function TrendChart({
  serie,
  comercialesSeleccionados,
  provinciasSeleccionadas,
  opcionesComerciales,
  opcionesProvincias,
}: TrendChartProps) {
  const [tooltip, setTooltip] = useState<TooltipState | null>(null)

  const series: SerieResuelta[] = useMemo(() => {
    if (comercialesSeleccionados.size > 0) {
      return [...comercialesSeleccionados].map(id => {
        const opt = opcionesComerciales.find(o => o.id === id)
        return {
          id,
          nombre: opt?.nombre ?? id,
          color: opt?.color ?? 'var(--color-primary)',
          valores: serie.porComercial[id] ?? serie.etiquetas.map(() => 0),
        }
      })
    }
    if (provinciasSeleccionadas.size > 0) {
      const ids = [...provinciasSeleccionadas]
      return ids.map(id => ({
        id,
        nombre: opcionesProvincias.find(o => o.id === id)?.nombre ?? id,
        color: colorPorId(id, ids),
        valores: serie.porProvincia[id] ?? serie.etiquetas.map(() => 0),
      }))
    }
    return [{ id: 'total', nombre: 'Total', color: 'var(--color-primary)', valores: serie.total }]
  }, [serie, comercialesSeleccionados, provinciasSeleccionadas, opcionesComerciales, opcionesProvincias])

  const multiSerie = series.length > 1
  const mostrarLeyenda = multiSerie || series[0]?.id !== 'total'
  const maxValor = Math.max(1, ...series.flatMap(s => s.valores))

  const x0 = useMemo(
    () => scaleBand<string>().domain(serie.etiquetas.map((_, i) => String(i))).range([0, INNER_W]).padding(0.25),
    [serie.etiquetas],
  )
  const x1 = useMemo(
    () => scaleBand<string>().domain(series.map(s => s.id)).range([0, x0.bandwidth()]).padding(0.15),
    [series, x0],
  )
  const y = useMemo(() => scaleLinear().domain([0, maxValor]).nice().range([INNER_H, 0]), [maxValor])

  const visibles = useMemo(() => indicesEtiquetasVisibles(serie.etiquetas.length), [serie.etiquetas.length])

  const showTooltip = (e: { clientX: number; clientY: number; currentTarget: SVGElement }, titulo: string, subtitulo: string) => {
    const rect = (e.currentTarget.ownerSVGElement as SVGSVGElement).getBoundingClientRect()
    setTooltip({ x: e.clientX - rect.left, y: e.clientY - rect.top, titulo, subtitulo })
  }

  return (
    <div className="relative w-full">
      {mostrarLeyenda && (
        <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-1.5">
          {series.map(s => (
            <div key={s.id} className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ background: s.color }} />
              <span className="text-[12px] text-[var(--color-text-secondary)] truncate max-w-[140px]">{s.nombre}</span>
            </div>
          ))}
        </div>
      )}

      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full h-auto select-none overflow-visible"
        role="img"
        aria-label="Evolución de obras en el periodo"
        onMouseLeave={() => setTooltip(null)}
      >
        <g transform={`translate(${MARGIN.left},${MARGIN.top})`}>
          <line x1={0} y1={INNER_H} x2={INNER_W} y2={INNER_H} stroke="var(--color-border)" strokeWidth={1} />

          {serie.etiquetas.map((etiqueta, i) => {
            const x0pos = x0(String(i)) ?? 0
            return (
              <g key={i}>
                {series.map(s => {
                  const valor = s.valores[i] ?? 0
                  const bw = multiSerie ? x1.bandwidth() : x0.bandwidth()
                  const bx = x0pos + (multiSerie ? (x1(s.id) ?? 0) : 0)
                  const by = y(valor)
                  const bh = INNER_H - by
                  return (
                    <rect
                      key={s.id}
                      x={bx}
                      y={by}
                      width={Math.max(0, bw)}
                      height={Math.max(0, bh)}
                      rx={2}
                      fill={s.color}
                      className="transition-opacity duration-150 hover:opacity-80"
                      onMouseMove={e => showTooltip(e, `${etiqueta}${multiSerie ? ` · ${s.nombre}` : ''}`, `${valor} ${valor === 1 ? 'obra' : 'obras'}`)}
                    />
                  )
                })}
                {visibles.has(i) && (
                  <text
                    x={x0pos + x0.bandwidth() / 2}
                    y={INNER_H + 16}
                    textAnchor="middle"
                    // En móvil la gráfica se encoge a la mitad: la letra crece para seguir leyéndose
                    className="fill-[var(--color-muted)] [font-size:10px] max-sm:[font-size:23px] max-sm:translate-y-[10px]"
                  >
                    {etiqueta}
                  </text>
                )}
              </g>
            )
          })}
        </g>
      </svg>

      {tooltip && (
        <div
          className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full rounded-[var(--radius-md)] bg-[var(--color-text)] px-2.5 py-1.5 text-[12px] leading-tight text-white shadow-[var(--shadow-md)] whitespace-nowrap"
          style={{ left: tooltip.x, top: tooltip.y - 8 }}
        >
          <span className="font-semibold">{tooltip.titulo}</span>
          <span className="text-white/70"> · {tooltip.subtitulo}</span>
        </div>
      )}
    </div>
  )
}
