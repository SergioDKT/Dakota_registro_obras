import { useEffect, useMemo, useRef, useState } from 'react'
import { geoPath, geoCentroid } from 'd3-geo'
import { geoConicConformalSpain } from 'd3-composite-projections'
import { scaleThreshold } from 'd3-scale'
import { select as d3Select } from 'd3-selection'
import { zoom as d3Zoom, zoomIdentity, type ZoomBehavior, type ZoomTransform } from 'd3-zoom'
import { feature } from 'topojson-client'
import { Plus, Minus, Maximize2 } from 'lucide-react'
import type { Feature, FeatureCollection, Geometry } from 'geojson'
import type { ObrasPorProvincia } from '../types/database'
import { Spinner } from './ui/Spinner'

// ── Paleta secuencial discreta, coherente con el Dakota Design System ──
const RAMP = ['#E6EEF5', '#A9C7E0', '#5E97C4', '#2E6FA8', '#005496']
const NEUTRAL = '#ECEEF1'
const STROKE = '#FFFFFF'
// Punto de obra: relleno azul oscuro + halo blanco para destacar sobre cualquier relleno.
const PUNTO_FILL = '#003F73'
const PUNTO_BASE_R = 3.4

const W = 800
const H = 520

const EXCLUDE_IDS = new Set(['54']) // Gibraltar

interface ProvinceFeature extends Feature<Geometry> {
  id: string
}

interface Bucket {
  lo: number
  hi: number
  color: string
}

export interface ObraPunto {
  id: string
  nombre_obra: string
  provincia_codigo: string
  latitud: number | null
  longitud: number | null
  comercial_id?: string | null
  comercial_nombre?: string | null
  comercial_rol?: string | null
  comercial_color?: string | null
}

function pickRamp(k: number): string[] {
  if (k <= 1) return [RAMP[RAMP.length - 1]]
  if (k >= RAMP.length) return RAMP.slice(0, k)
  return Array.from({ length: k }, (_, i) => RAMP[Math.round((i * (RAMP.length - 1)) / (k - 1))])
}

function buildBuckets(max: number, maxBuckets = 5): Bucket[] {
  if (max <= 0) return []
  const n = Math.min(maxBuckets, max)
  const size = Math.ceil(max / n)
  const colors = pickRamp(n)
  const buckets: Bucket[] = []
  let lo = 1
  let i = 0
  while (lo <= max) {
    const hi = Math.min(max, lo + size - 1)
    buckets.push({ lo, hi, color: colors[Math.min(i, colors.length - 1)] })
    lo = hi + 1
    i++
  }
  return buckets
}

interface MapaObrasProps {
  data: ObrasPorProvincia[]
  obras: ObraPunto[]
  onObraClick: (id: string) => void
  /** Si se indica, sustituye el color fijo de los puntos (p. ej. para colorear por comercial). */
  getPointColor?: (obra: ObraPunto) => string
  /** Si se indica, sustituye el subtítulo por defecto (provincia) del tooltip de un punto. */
  getPointSubtitle?: (obra: ObraPunto) => string
}

interface TooltipState {
  x: number
  y: number
  title: string
  subtitle: string
}

interface PuntoRender {
  obra: ObraPunto
  x: number
  y: number
  aprox: boolean // true = situado en el centroide de la provincia (sin geocodificar)
}

export function MapaObras({ data, obras, onObraClick, getPointColor, getPointSubtitle }: MapaObrasProps) {
  const [features, setFeatures] = useState<ProvinceFeature[] | null>(null)
  const [error, setError] = useState(false)
  const [tooltip, setTooltip] = useState<TooltipState | null>(null)
  const [transform, setTransform] = useState<ZoomTransform>(zoomIdentity)

  const svgRef = useRef<SVGSVGElement | null>(null)
  const zoomRef = useRef<ZoomBehavior<SVGSVGElement, unknown> | null>(null)

  // Carga y conversión del TopoJSON → GeoJSON (una sola vez).
  useEffect(() => {
    let active = true
    fetch('/es-provinces-topo.json')
      .then(r => r.json())
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .then((topo: any) => {
        if (!active) return
        const fc = feature(topo, topo.objects.provinces) as unknown as FeatureCollection<Geometry>
        const provs = fc.features
          .map(f => ({ ...f, id: String(f.id).padStart(2, '0') }) as ProvinceFeature)
          .filter(f => !EXCLUDE_IDS.has(f.id))
        setFeatures(provs)
      })
      .catch(() => { if (active) setError(true) })
    return () => { active = false }
  }, [])

  const byCodigo = useMemo(() => {
    const m = new Map<string, { nombre: string; total: number }>()
    for (const d of data) m.set(d.provincia_codigo, { nombre: d.provincia_nombre, total: d.total })
    return m
  }, [data])

  const max = useMemo(() => data.reduce((acc, d) => Math.max(acc, d.total), 0), [data])
  const buckets = useMemo(() => buildBuckets(max), [max])

  const colorScale = useMemo(() => {
    if (buckets.length === 0) return null
    const thresholds = buckets.slice(1).map(b => b.lo)
    const range = buckets.map(b => b.color)
    return scaleThreshold<number, string>().domain(thresholds).range(range)
  }, [buckets])

  const fillFor = (total: number) => (total > 0 && colorScale ? colorScale(total) : NEUTRAL)

  // Proyección + paths + centroides por provincia (para situar obras sin coords).
  const { paths, compositionBorders, project, centroids } = useMemo(() => {
    if (!features) {
      return { paths: [] as { f: ProvinceFeature; d: string }[], compositionBorders: '', project: null as null | ((lnglat: [number, number]) => [number, number] | null), centroids: new Map<string, [number, number]>() }
    }
    const projection = geoConicConformalSpain().fitSize([W, H], { type: 'FeatureCollection', features } as FeatureCollection)
    const path = geoPath(projection)
    const cents = new Map<string, [number, number]>()
    for (const f of features) cents.set(f.id, geoCentroid(f) as [number, number])
    return {
      paths: features.map(f => ({ f, d: path(f) ?? '' })),
      compositionBorders: projection.getCompositionBorders(),
      project: (lnglat: [number, number]) => {
        const p = projection(lnglat)
        return p ? ([p[0], p[1]] as [number, number]) : null
      },
      centroids: cents,
    }
  }, [features])

  // Puntos de obra proyectados. Sin coords → centroide de la provincia con dispersión determinista.
  const puntos = useMemo<PuntoRender[]>(() => {
    if (!project) return []
    const fallbackIdx = new Map<string, number>()
    const out: PuntoRender[] = []
    for (const obra of obras) {
      let xy: [number, number] | null = null
      let aprox = false
      if (obra.latitud != null && obra.longitud != null) {
        xy = project([obra.longitud, obra.latitud])
      } else {
        const c = centroids.get(obra.provincia_codigo)
        if (c) {
          const base = project(c)
          if (base) {
            const i = fallbackIdx.get(obra.provincia_codigo) ?? 0
            fallbackIdx.set(obra.provincia_codigo, i + 1)
            const ang = i * 2.399963 // ángulo áureo
            const rad = i === 0 ? 0 : 5 + i * 3
            xy = [base[0] + rad * Math.cos(ang), base[1] + rad * Math.sin(ang)]
            aprox = true
          }
        }
      }
      if (xy) out.push({ obra, x: xy[0], y: xy[1], aprox })
    }
    return out
  }, [obras, project, centroids])

  // d3-zoom: pan + zoom + pinch (móvil).
  useEffect(() => {
    if (!svgRef.current) return
    const sel = d3Select<SVGSVGElement, unknown>(svgRef.current)
    const z = d3Zoom<SVGSVGElement, unknown>()
      .scaleExtent([1, 14])
      .translateExtent([[0, 0], [W, H]])
      .on('zoom', e => setTransform(e.transform))
    sel.call(z)
    zoomRef.current = z
    return () => { sel.on('.zoom', null) }
  }, [features])

  const zoomBy = (factor: number) => {
    if (!svgRef.current || !zoomRef.current) return
    d3Select<SVGSVGElement, unknown>(svgRef.current).call(zoomRef.current.scaleBy, factor)
  }
  const zoomReset = () => {
    if (!svgRef.current || !zoomRef.current) return
    d3Select<SVGSVGElement, unknown>(svgRef.current).call(zoomRef.current.transform, zoomIdentity)
  }

  const showTooltip = (e: { clientX: number; clientY: number; currentTarget: SVGElement }, title: string, subtitle: string) => {
    const rect = (e.currentTarget.ownerSVGElement as SVGSVGElement).getBoundingClientRect()
    setTooltip({ x: e.clientX - rect.left, y: e.clientY - rect.top, title, subtitle })
  }

  if (error) {
    return <div className="flex items-center justify-center py-16 text-[13px] text-[var(--color-error)]">No se pudo cargar el mapa de provincias.</div>
  }
  if (!features) {
    return <div className="flex items-center justify-center py-16"><Spinner /></div>
  }

  const k = transform.k
  const pr = PUNTO_BASE_R / k
  const localizadas = puntos.filter(p => !p.aprox).length

  return (
    <div className="relative w-full">
      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} ${H}`}
        className="w-full h-auto select-none"
        style={{ touchAction: 'none', cursor: 'grab' }}
        role="img"
        aria-label="Mapa de España con las obras registradas por provincia"
        onMouseLeave={() => setTooltip(null)}
      >
        <g transform={`translate(${transform.x},${transform.y}) scale(${k})`}>
          {/* Provincias (coropleta) */}
          {paths.map(({ f, d }) => {
            const info = byCodigo.get(f.id)
            const total = info?.total ?? 0
            const nombre = info?.nombre ?? f.id
            return (
              <path
                key={f.id}
                d={d}
                fill={fillFor(total)}
                stroke={STROKE}
                strokeWidth={0.6}
                vectorEffect="non-scaling-stroke"
                aria-label={`${nombre}: ${total} ${total === 1 ? 'obra' : 'obras'}`}
                className="outline-none transition-[fill] duration-150 hover:brightness-95"
                onMouseMove={e => showTooltip(e, nombre, `${total} ${total === 1 ? 'obra' : 'obras'}`)}
              />
            )
          })}

          {compositionBorders && (
            <path d={compositionBorders} fill="none" stroke="var(--color-border-strong)" strokeWidth={0.7} vectorEffect="non-scaling-stroke" />
          )}

          {/* Puntos de obra */}
          {puntos.map(({ obra, x, y, aprox }) => {
            const provNombre = byCodigo.get(obra.provincia_codigo)?.nombre ?? obra.provincia_codigo
            const subtitleBase = getPointSubtitle ? getPointSubtitle(obra) : provNombre
            return (
              <circle
                key={obra.id}
                cx={x}
                cy={y}
                r={pr}
                fill={getPointColor ? getPointColor(obra) : PUNTO_FILL}
                stroke="#fff"
                strokeWidth={1.4}
                vectorEffect="non-scaling-stroke"
                role="button"
                tabIndex={0}
                aria-label={`Obra ${obra.nombre_obra} en ${provNombre}${aprox ? ' (ubicación aproximada)' : ''}`}
                className="cursor-pointer outline-none focus-visible:stroke-[var(--color-primary)]"
                style={{ opacity: aprox ? 0.7 : 1 }}
                onClick={ev => { ev.stopPropagation(); onObraClick(obra.id) }}
                onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onObraClick(obra.id) } }}
                onMouseMove={e => { e.stopPropagation(); showTooltip(e, obra.nombre_obra, aprox ? `${subtitleBase} · ubicación aprox.` : subtitleBase) }}
              />
            )
          })}
        </g>
      </svg>

      {/* Controles de zoom */}
      <div className="absolute top-2 right-2 flex flex-col gap-1">
        <ZoomBtn label="Acercar" onClick={() => zoomBy(1.6)}><Plus className="h-4 w-4" /></ZoomBtn>
        <ZoomBtn label="Alejar" onClick={() => zoomBy(1 / 1.6)}><Minus className="h-4 w-4" /></ZoomBtn>
        <ZoomBtn label="Restablecer zoom" onClick={zoomReset}><Maximize2 className="h-4 w-4" /></ZoomBtn>
      </div>

      {/* Tooltip */}
      {tooltip && (
        <div
          className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full rounded-[var(--radius-md)] bg-[var(--color-text)] px-2.5 py-1.5 text-[12px] leading-tight text-white shadow-[var(--shadow-md)] whitespace-nowrap"
          style={{ left: tooltip.x, top: tooltip.y - 8 }}
        >
          <span className="font-semibold">{tooltip.title}</span>
          <span className="text-white/70"> · {tooltip.subtitle}</span>
        </div>
      )}

      {/* Leyenda */}
      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
        <span className="text-[11px] font-semibold uppercase tracking-wide text-[var(--color-muted)]">Obras / provincia</span>
        <div className="flex items-center gap-1.5">
          <span className="h-3.5 w-3.5 rounded-[2px] border border-[var(--color-border)]" style={{ background: NEUTRAL }} />
          <span className="text-[12px] text-[var(--color-text-secondary)]">0</span>
        </div>
        {buckets.map(b => (
          <div key={b.lo} className="flex items-center gap-1.5">
            <span className="h-3.5 w-3.5 rounded-[2px]" style={{ background: b.color }} />
            <span className="text-[12px] text-[var(--color-text-secondary)]">{b.lo === b.hi ? `${b.lo}` : `${b.lo}–${b.hi}`}</span>
          </div>
        ))}
        <span className="mx-1 h-4 w-px bg-[var(--color-border)]" />
        <div className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-full border-2 border-white" style={{ background: PUNTO_FILL, boxShadow: '0 0 0 1px var(--color-border)' }} />
          <span className="text-[12px] text-[var(--color-text-secondary)]">Obra ({localizadas}/{puntos.length} localizadas)</span>
        </div>
      </div>
    </div>
  )
}

function ZoomBtn({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="h-8 w-8 flex items-center justify-center rounded-[var(--radius-md)] bg-white border border-[var(--color-border)] text-[var(--color-text-secondary)] shadow-[var(--shadow-sm)] hover:border-[var(--color-border-strong)] hover:text-[var(--color-text)] transition-colors"
    >
      {children}
    </button>
  )
}
