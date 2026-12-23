import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { TrendingUp, CircleSlash, Map as MapIcon, Waypoints, LocateFixed, X } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../hooks/useAuthContext'
import { cn } from '../lib/utils'
import { geocodeObra } from '../lib/geocode'
import { avisar } from '../lib/avisos'
import { colorDeComercial, COLOR_SIN_COMERCIAL, SIN_COMERCIAL_ID } from '../lib/paleta'
import type { ObrasPorProvincia } from '../types/database'
import { Layout, PageHeader } from '../components/Layout'
import { PeriodoSelector } from '../components/admin/PeriodoSelector'
import { calcularPeriodo, type PeriodoValue } from '../lib/periodo'
import { MapaObras, type ObraPunto } from '../components/MapaObras'
import { leerCache } from '../lib/cacheDatos'
import { CLAVE_MAPA, PUNTOS_SELECT, cargarContorno, cargarDatosMapa, mapearPuntos, type DatosMapa, type ObraPuntoRaw } from '../lib/datosMapa'
import { ComercialFilter } from '../components/ComercialFilter'
import { Card, CardBody, CardHeader } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { PageSpinner } from '../components/ui/Spinner'
import { SkeletonMapa } from '../components/ui/Skeleton'

/** Pausa entre obras al re-geocodificar en lote, por cortesía con Nominatim. */
function esperar(ms: number) {
  return new Promise<void>(resolve => setTimeout(resolve, ms))
}

const LeafletObraMap = lazy(() => import('../components/LeafletObraMap').then(m => ({ default: m.LeafletObraMap })))

const TOP_LIMIT = 8
type VistaMapa = 'provincias' | 'calles'


export function MapaPage() {
  const { isAdmin } = useAuth()
  const navigate = useNavigate()

  // Prototipo: datos del mapa en caché compartida — al volver se pinta al instante y se actualiza por detrás
  const [data, setData] = useState<ObrasPorProvincia[]>(() => leerCache<DatosMapa>(CLAVE_MAPA)?.data ?? [])
  const [puntos, setPuntos] = useState<ObraPunto[]>(() => leerCache<DatosMapa>(CLAVE_MAPA)?.puntos ?? [])
  const [loading, setLoading] = useState(() => !leerCache(CLAVE_MAPA))
  const [error, setError] = useState<string | null>(null)
  const [vista, setVista] = useState<VistaMapa>('provincias')
  const [selectedComerciales, setSelectedComerciales] = useState<Set<string>>(new Set())
  const [periodo, setPeriodo] = useState<PeriodoValue>(() => calcularPeriodo('todo'))
  const [provHover, setProvHover] = useState<string | null>(null)
  const [geocodificando, setGeocodificando] = useState(false)
  const [resultadoGeocod, setResultadoGeocod] = useState<{ actualizadas: number; sinResultado: number } | null>(null)

  useEffect(() => {
    let active = true
    const enCache = leerCache(CLAVE_MAPA)
    cargarContorno().catch(() => {}) // a la vez que los datos (antes se pedía cuando estos llegaban)
    cargarDatosMapa().then(d => {
      if (!active) return
      setData(d.data)
      setPuntos(d.puntos)
      setLoading(false)
    }).catch(() => {
      if (!active) return
      if (!enCache) setError('No se pudieron cargar los datos del mapa.')
      setLoading(false)
    })
    return () => { active = false }
  }, [])

  // Prototipo: obras registradas dentro del periodo elegido (por fecha de registro, como Analíticas)
  const puntosPeriodo = useMemo(() => {
    if (periodo.modo === 'todo') return puntos
    const desde = periodo.inicio.getTime(), hasta = periodo.fin.getTime()
    return puntos.filter(p => {
      const t = p.creado_en ? new Date(p.creado_en).getTime() : NaN
      return t >= desde && t <= hasta
    })
  }, [puntos, periodo])

  const provinciaNombrePorCodigo = useMemo(() => {
    const m = new Map<string, string>()
    for (const d of data) m.set(d.provincia_codigo, d.provincia_nombre)
    return m
  }, [data])

  const pendientes = useMemo(
    () => puntos.filter(p => p.latitud == null || p.longitud == null),
    [puntos],
  )

  // Ranking de comerciales: nº de obras y nº de provincias distintas en las que trabajan.
  const comercialRanking = useMemo(() => {
    const grupos = new Map<string, { nombre: string; rol: string | null; color: string | null; total: number; provincias: Set<string> }>()
    for (const p of puntosPeriodo) {
      const key = p.comercial_id ?? SIN_COMERCIAL_ID
      const g = grupos.get(key) ?? {
        nombre: p.comercial_nombre ?? 'Sin comercial',
        rol: p.comercial_rol ?? null,
        color: p.comercial_color ?? null,
        total: 0,
        provincias: new Set<string>(),
      }
      g.total++
      g.provincias.add(p.provincia_codigo)
      grupos.set(key, g)
    }
    return [...grupos.entries()]
      .map(([id, g]) => ({
        id,
        nombre: g.nombre,
        total: g.total,
        provincias: g.provincias.size,
        color: id === SIN_COMERCIAL_ID ? COLOR_SIN_COMERCIAL : colorDeComercial({ rol: g.rol ?? 'comercial', color: g.color }),
      }))
      .sort((a, b) => b.total - a.total)
  }, [puntosPeriodo])

  const comercialColorMap = useMemo(() => {
    const m = new Map<string, string>()
    for (const c of comercialRanking) m.set(c.id, c.color)
    return m
  }, [comercialRanking])

  const getPointColorPorComercial = (obra: ObraPunto) => comercialColorMap.get(obra.comercial_id ?? SIN_COMERCIAL_ID) ?? COLOR_SIN_COMERCIAL
  const getSubtitle = (obra: ObraPunto) => obra.comercial_nombre ?? 'Sin comercial'
  const toggleComercial = (id: string) => setSelectedComerciales(prev => {
    const next = new Set(prev)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    return next
  })

  // Filtro opcional por comercial (desplegable con buscador), aplicado antes del filtro de provincia.
  const puntosVisibles = useMemo(
    () => (selectedComerciales.size > 0
      ? puntosPeriodo.filter(p => selectedComerciales.has(p.comercial_id ?? SIN_COMERCIAL_ID))
      : puntosPeriodo),
    [puntosPeriodo, selectedComerciales],
  )

  // Totales por provincia del periodo y de los comerciales filtrados (colores, ranking y subtítulo): la RPC no admite fechas, así que se recuentan aquí a partir de
  // las obras visibles (mismas que cuenta la RPC con la misma RLS); la RPC aporta la lista y los nombres.
  const dataPeriodo = useMemo<ObrasPorProvincia[]>(() => {
    const cuenta = new Map<string, number>()
    for (const p of puntosVisibles) cuenta.set(p.provincia_codigo, (cuenta.get(p.provincia_codigo) ?? 0) + 1)
    return data.map(d => ({ ...d, total: cuenta.get(d.provincia_codigo) ?? 0 }))
  }, [data, puntosVisibles])

  const geocodificarPendientes = async () => {
    setGeocodificando(true)
    setResultadoGeocod(null)

    const { data: obrasSinCoords } = await supabase
      .from('obras')
      .select('id, nombre_obra, direccion, codigo_postal, provincia_codigo')
      .is('latitud', null)

    let actualizadas = 0
    let sinResultado = 0

    for (const obra of obrasSinCoords ?? []) {
      const coords = await geocodeObra({
        nombre_obra: obra.nombre_obra,
        direccion: obra.direccion,
        codigo_postal: obra.codigo_postal,
        provincia_nombre: provinciaNombrePorCodigo.get(obra.provincia_codigo) ?? null,
      })
      if (coords) {
        await supabase.from('obras').update({ latitud: coords.lat, longitud: coords.lng }).eq('id', obra.id)
        actualizadas++
      } else {
        sinResultado++
      }
      await esperar(400) // cortesía extra con Nominatim entre obras
    }

    // Refresca los puntos del mapa con las coordenadas recién guardadas.
    const { data: obrasActualizadas } = await supabase.from('obras').select(PUNTOS_SELECT)
    if (obrasActualizadas) setPuntos(mapearPuntos(obrasActualizadas as unknown as ObraPuntoRaw[]))

    setResultadoGeocod({ actualizadas, sinResultado })
    if (actualizadas > 0) avisar('ok', `${actualizadas} ${actualizadas === 1 ? 'obra localizada' : 'obras localizadas'}`, sinResultado > 0 ? `${sinResultado} sin resultado: la dirección no basta` : undefined)
    else avisar('error', 'No se pudo localizar ninguna obra', 'Revisa las direcciones de las obras pendientes.')
    setGeocodificando(false)
  }

  const totalObras = useMemo(() => dataPeriodo.reduce((acc, d) => acc + d.total, 0), [dataPeriodo])
  const conObras = useMemo(
    () => dataPeriodo.filter(d => d.total > 0).sort((a, b) => b.total - a.total),
    [dataPeriodo],
  )
  const sinObras = useMemo(
    () => dataPeriodo.filter(d => d.total === 0).sort((a, b) => a.provincia_nombre.localeCompare(b.provincia_nombre, 'es')),
    [dataPeriodo],
  )
  // Reparto por comercial de cada provincia (obras visibles: periodo + filtro), de mayor a menor
  const repartoPorProvincia = useMemo(() => {
    const m = new Map<string, Map<string, { id: string; nombre: string; color: string; total: number }>>()
    for (const p of puntosVisibles) {
      const id = p.comercial_id ?? SIN_COMERCIAL_ID
      const porCom = m.get(p.provincia_codigo) ?? new Map()
      const e = porCom.get(id) ?? { id, nombre: p.comercial_nombre ?? 'Sin comercial', color: comercialColorMap.get(id) ?? COLOR_SIN_COMERCIAL, total: 0 }
      e.total++
      porCom.set(id, e)
      m.set(p.provincia_codigo, porCom)
    }
    return new Map([...m].map(([prov, porCom]) => [prov, [...porCom.values()].sort((a, b) => b.total - a.total)]))
  }, [puntosVisibles, comercialColorMap])
  const maxProvincia = conObras[0]?.total ?? 1

  const ETIQUETA_PERIODO: Record<PeriodoValue['modo'], string> = {
    '7d': 'en los últimos 7 días', '30d': 'en los últimos 30 días', '90d': 'en los últimos 90 días',
    anio: 'en el último año', todo: '', personalizado: 'en el periodo elegido',
  }

  return (
    <Layout>
      <PageHeader
        title="Mapa de obras"
        subtitle={`${totalObras} ${totalObras === 1 ? 'obra' : 'obras'}${periodo.modo === 'todo' ? '' : ` ${ETIQUETA_PERIODO[periodo.modo]}`} · ${conObras.length} de 52 provincias con actividad`}
      />

      <div className="mb-5">
        <PeriodoSelector value={periodo} onChange={setPeriodo} />
      </div>

      {loading && <SkeletonMapa />}

      {!loading && error && (
        <div className="rounded-[var(--radius-md)] bg-[var(--color-error-bg)] px-4 py-3 text-[13px] text-[var(--color-error)]">
          {error}
        </div>
      )}

      {!loading && !error && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Mapa */}
          <Card className="lg:col-span-2 max-sm:!shadow-none">
            <CardBody className="max-sm:!p-0">
              {/* Toggle de vista + acción de geocodificación pendiente */}
              <div className="mb-4 flex items-center justify-between gap-3 flex-wrap">
                <div className="inline-flex rounded-[10px] bg-[#F5F5F5] p-0.5 gap-0.5" role="group" aria-label="Tipo de mapa">
                  <button
                    type="button"
                    aria-pressed={vista === 'provincias'}
                    onClick={() => setVista('provincias')}
                    className={cn(
                      'flex items-center gap-1.5 h-6 px-2.5 rounded-[var(--radius-md)] text-[12px] font-medium transition-colors duration-150',
                      vista === 'provincias' ? 'bg-white text-[var(--color-text)] shadow-[var(--shadow-low)]' : 'text-[var(--color-muted)] hover:text-[var(--color-text)]'
                    )}
                  >
                    <MapIcon className="h-4 w-4" />
                    Provincias
                  </button>
                  <button
                    type="button"
                    aria-pressed={vista === 'calles'}
                    onClick={() => setVista('calles')}
                    className={cn(
                      'flex items-center gap-1.5 h-6 px-2.5 rounded-[var(--radius-md)] text-[12px] font-medium transition-colors duration-150',
                      vista === 'calles' ? 'bg-white text-[var(--color-text)] shadow-[var(--shadow-low)]' : 'text-[var(--color-muted)] hover:text-[var(--color-text)]'
                    )}
                  >
                    <Waypoints className="h-4 w-4" />
                    Calles
                  </button>
                </div>

                {isAdmin && pendientes.length > 0 && (
                  <Button variant="secondary" size="sm" loading={geocodificando} onClick={geocodificarPendientes}>
                    <LocateFixed className="h-4 w-4" />
                    Buscar {pendientes.length} {pendientes.length === 1 ? 'ubicación pendiente' : 'ubicaciones pendientes'}
                  </Button>
                )}
              </div>

              {/* Filtro por comercial — los puntos se colorean siempre por comercial */}
              {comercialRanking.length > 0 && (
                <div className="max-sm:hidden mb-4 flex items-center justify-end">
                  <ComercialFilter options={comercialRanking} selected={selectedComerciales} onChange={setSelectedComerciales} />
                </div>
              )}

              {resultadoGeocod && (
                <div className="mb-4 rounded-[var(--radius-md)] bg-[var(--color-info-bg)] border border-[var(--color-border)] px-3 py-2 text-[13px] text-[var(--color-text-secondary)]">
                  {resultadoGeocod.actualizadas} {resultadoGeocod.actualizadas === 1 ? 'obra localizada' : 'obras localizadas'}
                  {resultadoGeocod.sinResultado > 0 && ` · ${resultadoGeocod.sinResultado} sin resultado (dirección insuficiente)`}
                </div>
              )}

              {vista === 'provincias' ? (
                <MapaObras
                  data={dataPeriodo}
                  obras={puntosVisibles}
                  onObraClick={id => navigate(`/obras/${id}`)}
                  getPointColor={getPointColorPorComercial}
                  getPointSubtitle={getSubtitle}
                />
              ) : (
                <Suspense fallback={<PageSpinner />}>
                  <LeafletObraMap
                    obras={puntosVisibles}
                    onObraClick={id => navigate(`/obras/${id}`)}
                    getSubtitle={getSubtitle}
                    getMarkerColor={getPointColorPorComercial}
                    emptyMessage="Ninguna obra tiene todavía una dirección geocodificada."
                  />
                </Suspense>
              )}

              {comercialRanking.length > 0 && (
                // Prototipo: pastillas seleccionables — clic para filtrar por ese comercial, otro clic para quitarlo;
                // comparten estado con el desplegable de comerciales
                <div className="tira mt-4 flex flex-wrap items-center gap-1.5" role="group" aria-label="Filtrar por comercial">
                  {comercialRanking.map(c => {
                    const activo = selectedComerciales.has(c.id)
                    const atenuado = selectedComerciales.size > 0 && !activo
                    return (
                      <button
                        key={c.id}
                        type="button"
                        aria-pressed={activo}
                        onClick={() => toggleComercial(c.id)}
                        title={activo ? `Quitar ${c.nombre} del filtro` : `Ver solo las obras de ${c.nombre}`}
                        className={cn(
                          'flex items-center gap-1.5 rounded-full h-7 px-2.5 text-[12px] transition-[background-color,box-shadow,opacity] duration-150',
                          activo
                            ? 'text-[var(--color-text)]'
                            : 'bg-white text-[var(--color-text-secondary)] shadow-[var(--shadow-low)] hover:shadow-[var(--shadow-low-hover)]',
                          atenuado && 'opacity-50 hover:opacity-100'
                        )}
                        style={activo ? { background: `color-mix(in srgb, ${c.color} 12%, white)`, boxShadow: `0 0 0 1px color-mix(in srgb, ${c.color} 45%, transparent)` } : undefined}
                      >
                        {/* Hueco fijo de 12 px: punto de color o ✕ si está marcado — la pastilla no cambia de ancho y no salta de línea */}
                        <span className="h-3 w-3 shrink-0 grid place-items-center" aria-hidden>
                          {activo
                            ? <X className="h-3 w-3" strokeWidth={2.25} style={{ color: `color-mix(in srgb, ${c.color} 70%, black)` }} />
                            : <span className="h-2.5 w-2.5 rounded-full" style={{ background: c.color }} />}
                        </span>
                        <span className="font-medium">{c.nombre}</span>
                        <span className="text-[var(--color-muted)] tabular-nums">
                          · {c.total} {c.total === 1 ? 'obra' : 'obras'} · {c.provincias} {c.provincias === 1 ? 'provincia' : 'provincias'}
                        </span>
                      </button>
                    )
                  })}
                  {/* Siempre ocupa su sitio (invisible sin filtro) para que al aparecer no reordene las líneas */}
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setSelectedComerciales(new Set())}
                    className={cn('h-7 text-[12px]', selectedComerciales.size === 0 && 'invisible')}
                    aria-hidden={selectedComerciales.size === 0}
                    tabIndex={selectedComerciales.size === 0 ? -1 : undefined}
                  >
                    <X className="h-3.5 w-3.5" /> Quitar filtro
                  </Button>
                </div>
              )}
            </CardBody>
          </Card>

          {/* Ranking */}
          <div className="flex flex-col gap-4">
            <Card>
              <CardHeader className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-[var(--color-primary)]" strokeWidth={1.5} />
                <h2 className="text-[14px] font-semibold text-[var(--color-text)]">Más obras</h2>
              </CardHeader>
              <CardBody className="p-0">
                {conObras.length === 0 ? (
                  <p className="px-4 py-4 text-[13px] text-[var(--color-muted)]">Aún no hay obras registradas.</p>
                ) : (
                  // Prototipo: cada fila lleva una barra apilada con el reparto por comercial (mismos colores que los
                  // puntos). Al pasar el ratón o enfocar la fila sale el desglose al instante: aquí señalar es la tarea.
                  <ul className="py-1">
                    {conObras.slice(0, TOP_LIMIT).map((d, i) => {
                      const reparto = repartoPorProvincia.get(d.provincia_codigo) ?? []
                      const abierto = provHover === d.provincia_codigo
                      return (
                        <li
                          key={d.provincia_codigo}
                          tabIndex={0}
                          aria-describedby={abierto ? `reparto-${d.provincia_codigo}` : undefined}
                          onPointerEnter={e => { if (e.pointerType !== 'touch') setProvHover(d.provincia_codigo) }}
                          onPointerLeave={() => setProvHover(null)}
                          onFocus={() => setProvHover(d.provincia_codigo)}
                          onBlur={() => setProvHover(null)}
                          onKeyDown={e => { if (e.key === 'Escape') setProvHover(null) }}
                          className={cn('relative px-4 py-2 outline-none transition-colors', abierto && 'bg-[var(--color-bg)]')}
                        >
                          <div className="flex items-center gap-3">
                            <span className="w-4 text-[12px] font-mono text-[var(--color-muted)]">{i + 1}</span>
                            <span className="flex-1 text-[13px] text-[var(--color-text-secondary)] truncate">{d.provincia_nombre}</span>
                            <span className="text-[13px] font-semibold text-[var(--color-text)] tabular-nums">{d.total}</span>
                          </div>
                          <div className="mt-1.5 ml-7 h-1.5 rounded-full bg-[#F0F0F0] overflow-hidden" aria-hidden>
                            <div className="flex h-full gap-px" style={{ width: `${(d.total / maxProvincia) * 100}%` }}>
                              {reparto.map(c => (
                                <span key={c.id} className="h-full first:rounded-l-full last:rounded-r-full" style={{ flex: c.total, background: c.color }} />
                              ))}
                            </div>
                          </div>

                          {abierto && reparto.length > 0 && (
                            <div
                              id={`reparto-${d.provincia_codigo}`}
                              role="tooltip"
                              className={cn(
                                'absolute z-30 w-60 rounded-[8px] bg-[rgba(24,24,26,0.94)] px-3 py-2.5 text-white shadow-[var(--shadow-md)] pointer-events-none',
                                'left-4 right-4 top-full mt-1 lg:left-auto lg:right-full lg:top-1/2 lg:mt-0 lg:mr-2 lg:-translate-y-1/2'
                              )}
                            >
                              <p className="text-[12px] leading-4 font-medium">
                                {d.provincia_nombre} <span className="font-normal text-[#B4B4B4]">· {d.total} {d.total === 1 ? 'obra' : 'obras'}</span>
                              </p>
                              <ul className="mt-2 flex flex-col gap-1.5">
                                {reparto.map(c => {
                                  const pct = (c.total / d.total) * 100
                                  return (
                                    <li key={c.id} className="grid grid-cols-[8px_minmax(0,1fr)_auto_auto] items-center gap-2 text-[12px] leading-4">
                                      <span className="h-2 w-2 rounded-full" style={{ background: c.color }} />
                                      <span className="truncate">{c.nombre}</span>
                                      <span className="tabular-nums text-[#B4B4B4]">{c.total}</span>
                                      {/* Ancho mínimo para «100 %»: así todos los porcentajes quedan alineados a la derecha */}
                                      <span className="min-w-[42px] whitespace-nowrap tabular-nums text-right font-medium">{pct < 1 ? '<1' : Math.round(pct)} %</span>
                                    </li>
                                  )
                                })}
                              </ul>
                            </div>
                          )}
                        </li>
                      )
                    })}
                  </ul>
                )}
              </CardBody>
            </Card>

            <Card>
              <CardHeader className="flex items-center gap-2">
                <CircleSlash className="h-4 w-4 text-[var(--color-muted)]" strokeWidth={1.5} />
                <h2 className="text-[14px] font-semibold text-[var(--color-text)]">
                  Sin obras <span className="text-[var(--color-muted)] font-normal">({sinObras.length})</span>
                </h2>
              </CardHeader>
              <CardBody>
                {sinObras.length === 0 ? (
                  <p className="text-[13px] text-[var(--color-muted)]">Todas las provincias tienen obras.</p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {sinObras.map(d => (
                      <span
                        key={d.provincia_codigo}
                        className="rounded-[var(--radius-full)] border border-[var(--color-border)] px-2.5 py-1 text-[12px] text-[var(--color-muted)]"
                      >
                        {d.provincia_nombre}
                      </span>
                    ))}
                  </div>
                )}
              </CardBody>
            </Card>
          </div>
        </div>
      )}
    </Layout>
  )
}
