import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { TrendingUp, CircleSlash, Map as MapIcon, Waypoints, LocateFixed } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../hooks/useAuthContext'
import { cn } from '../lib/utils'
import { geocodeObra } from '../lib/geocode'
import { colorDeComercial, COLOR_SIN_COMERCIAL, SIN_COMERCIAL_ID } from '../lib/paleta'
import type { ObrasPorProvincia } from '../types/database'
import { Layout, PageHeader } from '../components/Layout'
import { MapaObras, type ObraPunto } from '../components/MapaObras'
import { ComercialFilter } from '../components/ComercialFilter'
import { Card, CardBody, CardHeader } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { PageSpinner } from '../components/ui/Spinner'

/** Pausa entre obras al re-geocodificar en lote, por cortesía con Nominatim. */
function esperar(ms: number) {
  return new Promise<void>(resolve => setTimeout(resolve, ms))
}

const LeafletObraMap = lazy(() => import('../components/LeafletObraMap').then(m => ({ default: m.LeafletObraMap })))

const TOP_LIMIT = 8
type VistaMapa = 'provincias' | 'calles'

type ObraPuntoRaw = {
  id: string
  nombre_obra: string
  provincia_codigo: string
  latitud: number | null
  longitud: number | null
  comercial_id: string | null
  comerciales: { nombre: string; rol: string; color: string | null } | null
}

function mapearPuntos(rows: ObraPuntoRaw[]): ObraPunto[] {
  return rows.map(r => ({
    id: r.id,
    nombre_obra: r.nombre_obra,
    provincia_codigo: r.provincia_codigo,
    latitud: r.latitud,
    longitud: r.longitud,
    comercial_id: r.comercial_id,
    comercial_nombre: r.comerciales?.nombre ?? null,
    comercial_rol: r.comerciales?.rol ?? null,
    comercial_color: r.comerciales?.color ?? null,
  }))
}

const PUNTOS_SELECT = 'id, nombre_obra, provincia_codigo, latitud, longitud, comercial_id, comerciales(nombre, rol, color)'

export function MapaPage() {
  const { isAdmin } = useAuth()
  const navigate = useNavigate()

  const [data, setData] = useState<ObrasPorProvincia[]>([])
  const [puntos, setPuntos] = useState<ObraPunto[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [vista, setVista] = useState<VistaMapa>('provincias')
  const [selectedComerciales, setSelectedComerciales] = useState<Set<string>>(new Set())
  const [geocodificando, setGeocodificando] = useState(false)
  const [resultadoGeocod, setResultadoGeocod] = useState<{ actualizadas: number; sinResultado: number } | null>(null)

  useEffect(() => {
    let active = true
    Promise.all([
      supabase.rpc('obras_por_provincia'),
      supabase.from('obras').select(PUNTOS_SELECT),
    ]).then(([rpcRes, obrasRes]) => {
      if (!active) return
      if (rpcRes.error || obrasRes.error) setError('No se pudieron cargar los datos del mapa.')
      else {
        setData(rpcRes.data ?? [])
        setPuntos(mapearPuntos((obrasRes.data ?? []) as unknown as ObraPuntoRaw[]))
      }
      setLoading(false)
    })
    return () => { active = false }
  }, [])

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
    for (const p of puntos) {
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
  }, [puntos])

  const comercialColorMap = useMemo(() => {
    const m = new Map<string, string>()
    for (const c of comercialRanking) m.set(c.id, c.color)
    return m
  }, [comercialRanking])

  const getPointColorPorComercial = (obra: ObraPunto) => comercialColorMap.get(obra.comercial_id ?? SIN_COMERCIAL_ID) ?? COLOR_SIN_COMERCIAL
  const getSubtitle = (obra: ObraPunto) => obra.comercial_nombre ?? 'Sin comercial'

  // Filtro opcional por comercial (desplegable con buscador), aplicado antes del filtro de provincia.
  const puntosVisibles = useMemo(
    () => (selectedComerciales.size > 0
      ? puntos.filter(p => selectedComerciales.has(p.comercial_id ?? SIN_COMERCIAL_ID))
      : puntos),
    [puntos, selectedComerciales],
  )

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
    setGeocodificando(false)
  }

  const totalObras = useMemo(() => data.reduce((acc, d) => acc + d.total, 0), [data])
  const conObras = useMemo(
    () => data.filter(d => d.total > 0).sort((a, b) => b.total - a.total),
    [data],
  )
  const sinObras = useMemo(
    () => data.filter(d => d.total === 0).sort((a, b) => a.provincia_nombre.localeCompare(b.provincia_nombre, 'es')),
    [data],
  )

  return (
    <Layout>
      <PageHeader
        title="Mapa de obras"
        subtitle={`${totalObras} ${totalObras === 1 ? 'obra' : 'obras'} · ${conObras.length} de 52 provincias con actividad`}
      />

      {loading && <PageSpinner />}

      {!loading && error && (
        <div className="rounded-[var(--radius-md)] bg-[var(--color-error-bg)] border border-red-200 px-4 py-3 text-sm text-[var(--color-error)]">
          {error}
        </div>
      )}

      {!loading && !error && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Mapa */}
          <Card className="lg:col-span-2">
            <CardBody>
              {/* Toggle de vista + acción de geocodificación pendiente */}
              <div className="mb-4 flex items-center justify-between gap-3 flex-wrap">
                <div className="inline-flex rounded-[var(--radius-md)] border border-[var(--color-border)] p-0.5" role="group" aria-label="Tipo de mapa">
                  <button
                    type="button"
                    aria-pressed={vista === 'provincias'}
                    onClick={() => setVista('provincias')}
                    className={cn(
                      'flex items-center gap-1.5 px-3 py-1.5 rounded-[3px] text-[13px] font-medium transition-colors duration-150',
                      vista === 'provincias' ? 'bg-[#E6EEF5] text-[#005496]' : 'text-[var(--color-muted)] hover:text-[var(--color-text)]'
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
                      'flex items-center gap-1.5 px-3 py-1.5 rounded-[3px] text-[13px] font-medium transition-colors duration-150',
                      vista === 'calles' ? 'bg-[#E6EEF5] text-[#005496]' : 'text-[var(--color-muted)] hover:text-[var(--color-text)]'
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
                <div className="mb-4 flex items-center justify-end">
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
                  data={data}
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
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {comercialRanking.map(c => (
                    <div
                      key={c.id}
                      className={cn(
                        'flex items-center gap-1.5 rounded-[var(--radius-full)] border px-2.5 py-1 text-[12px]',
                        selectedComerciales.size === 0 || selectedComerciales.has(c.id)
                          ? 'border-[var(--color-border)] text-[var(--color-text-secondary)]'
                          : 'border-[var(--color-border)] text-[var(--color-muted)] opacity-50'
                      )}
                    >
                      <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ background: c.color }} />
                      {c.nombre}
                      <span className="text-[var(--color-muted)]">
                        · {c.total} {c.total === 1 ? 'obra' : 'obras'} · {c.provincias} {c.provincias === 1 ? 'provincia' : 'provincias'}
                      </span>
                    </div>
                  ))}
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
                  <p className="px-5 py-4 text-[13px] text-[var(--color-muted)]">Aún no hay obras registradas.</p>
                ) : (
                  <ul>
                    {conObras.slice(0, TOP_LIMIT).map((d, i) => (
                      <li key={d.provincia_codigo} className="flex items-center gap-3 px-5 py-2.5">
                        <span className="w-4 text-[12px] font-mono text-[var(--color-muted)]">{i + 1}</span>
                        <span className="flex-1 text-[13px] text-[var(--color-text-secondary)] truncate">{d.provincia_nombre}</span>
                        <span className="text-[13px] font-semibold text-[var(--color-text)] tabular-nums">{d.total}</span>
                      </li>
                    ))}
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
