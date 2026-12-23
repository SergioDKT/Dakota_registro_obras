import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Building2, TrendingUp, Map as MapIcon, Users, Award, AlertTriangle, Download, Footprints } from 'lucide-react'
import { useAuth } from '../hooks/useAuthContext'
import { useAdminAnalytics, type AdminAnalyticsFiltros } from '../hooks/useAdminAnalytics'
import { calcularPeriodo, aInputDate, type PeriodoValue } from '../lib/periodo'
import { filasACsv, descargarCsv } from '../lib/csv'
import { avisar } from '../lib/avisos'
import { cn, formatDate } from '../lib/utils'
import { Layout, PageHeader } from '../components/Layout'
import { Card, CardHeader, CardBody } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { SkeletonAnaliticas } from '../components/ui/Skeleton'
import { MultiSelectFilter } from '../components/ui/MultiSelectFilter'
import { PeriodoSelector } from '../components/admin/PeriodoSelector'
import { KpiCard } from '../components/admin/KpiCard'
import { TrendChart } from '../components/admin/TrendChart'
import { RankingBarList } from '../components/admin/RankingBarList'
import { EstadoDistribution } from '../components/admin/EstadoDistribution'
import { VisionGlobal } from '../components/admin/VisionGlobal'

function nombreArchivoExport(periodo: PeriodoValue): string {
  const hoy = aInputDate(new Date())
  if (periodo.modo === 'todo') return `obras_todo_${hoy}.csv`
  if (periodo.modo === 'personalizado') return `obras_personalizado_${aInputDate(periodo.inicio)}_${aInputDate(periodo.fin)}.csv`
  return `obras_${periodo.modo}_${hoy}.csv`
}

export function AdminPage() {
  const { isAdmin } = useAuth()
  const navigate = useNavigate()
  // Prototipo: dos vistas — «Comerciales» (rendimiento del equipo, por defecto) y «Obras» (la de siempre)
  const [params, setParams] = useSearchParams()
  const vista = params.get('vista') === 'obras' ? 'obras' : 'comerciales'

  useEffect(() => { if (!isAdmin) navigate('/obras', { replace: true }) }, [isAdmin, navigate])

  const [periodo, setPeriodo] = useState<PeriodoValue>(() => calcularPeriodo('30d'))
  const [comercialesSel, setComercialesSel] = useState<Set<string>>(new Set())
  const [provinciasSel, setProvinciasSel] = useState<Set<string>>(new Set())
  const [estadosSel, setEstadosSel] = useState<Set<string>>(new Set())

  const filtros: AdminAnalyticsFiltros = useMemo(
    () => ({ comerciales: comercialesSel, provincias: provinciasSel, estados: estadosSel }),
    [comercialesSel, provinciasSel, estadosSel],
  )

  const {
    loading,
    error,
    kpis,
    rankingProvincias,
    rankingComerciales,
    distribucionEstados,
    serie,
    serieVisitas,
    obrasExportables,
    opcionesComerciales,
    opcionesProvincias,
    opcionesEstados,
  } = useAdminAnalytics(periodo, filtros)

  const [metricaGrafica, setMetricaGrafica] = useState<'obras' | 'visitas'>('obras')

  if (!isAdmin) return null

  const exportarCsv = () => {
    const cabeceras = ['Fecha', 'Obra', 'Provincia', 'Comercial', 'Fase de la obra']
    const filas = obrasExportables.map(o => [
      formatDate(o.fecha.toISOString()),
      o.nombreObra,
      o.provinciaNombre,
      o.comercialNombre,
      o.estadoLabel,
    ])
    const archivo = nombreArchivoExport(periodo)
    descargarCsv(archivo, filasACsv(cabeceras, filas))
    avisar('ok', `${filas.length} ${filas.length === 1 ? 'obra exportada' : 'obras exportadas'}`, archivo)
  }

  return (
    <Layout>
      <PageHeader
        title="Analíticas"
        subtitle={vista === 'comerciales'
          ? 'Cómo trabaja cada comercial: actividad, seguimiento, resultados y calidad de sus fichas'
          : 'Zonas y comerciales que más rinden, tendencia temporal y comparación entre periodos'}
        action={vista === 'obras' ? (
          <Button variant="secondary" size="sm" onClick={exportarCsv} disabled={loading || obrasExportables.length === 0}>
            <Download className="h-4 w-4" />
            Exportar CSV
          </Button>
        ) : undefined}
      />

      <div className="flex gap-1 mb-6 border-b border-[var(--color-border)]" role="tablist" aria-label="Vista de analíticas">
        {([['comerciales', 'Comerciales'], ['obras', 'Obras y provincias']] as const).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={vista === id}
            onClick={() => setParams(id === 'comerciales' ? {} : { vista: id }, { replace: true })}
            className={cn(
              '-mb-px h-9 px-3 border-b-2 text-[13px] font-medium transition-colors',
              vista === id ? 'border-[var(--color-primary)] text-[var(--color-text)]' : 'border-transparent text-[var(--color-muted)] hover:text-[var(--color-text)]',
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {vista === 'comerciales' ? <VisionGlobal /> : (<>

      {/* Periodo + filtros */}
      <div className="flex flex-col gap-3 mb-5">
        <PeriodoSelector value={periodo} onChange={setPeriodo} />
        <div className="tira flex flex-wrap gap-2">
          <MultiSelectFilter
            options={opcionesComerciales}
            selected={comercialesSel}
            onChange={setComercialesSel}
            titulo="Comerciales"
            labelTodos="Todos los comerciales"
            nounSingular="comercial"
            nounPlural="comerciales"
            searchPlaceholder="Buscar comercial…"
          />
          <MultiSelectFilter
            options={opcionesProvincias}
            selected={provinciasSel}
            onChange={setProvinciasSel}
            titulo="Provincias"
            labelTodos="Todas las provincias"
            nounSingular="provincia"
            nounPlural="provincias"
            searchPlaceholder="Buscar provincia…"
          />
          <MultiSelectFilter
            options={opcionesEstados}
            selected={estadosSel}
            onChange={setEstadosSel}
            titulo="Fases de la obra"
            labelTodos="Todas las fases"
            nounSingular="fase"
            nounPlural="fases"
            searchPlaceholder="Buscar fase…"
          />
        </div>
      </div>

      {loading && <SkeletonAnaliticas />}

      {!loading && error && (
        <div className="flex items-center gap-2 rounded-[var(--radius-md)] border border-[var(--color-error)] bg-[var(--color-error-bg)] px-4 py-3 text-[13px] text-[var(--color-error)]">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      {!loading && !error && (
        <>
          {/* KPIs */}
          <div className="cifras grid grid-cols-2 lg:grid-cols-5 gap-x-6 gap-y-5 py-1 mb-6">
            <KpiCard
              label="Total obras"
              valor={kpis.totalObras.valor}
              delta={kpis.totalObras.delta}
              icon={Building2}
            />
            <KpiCard
              label="Visitas"
              valor={kpis.visitas.valor}
              delta={kpis.visitas.delta}
              icon={Footprints}
            />
            <KpiCard
              label="Ritmo"
              valor={`${kpis.ritmo.valor} obras/sem`}
              delta={kpis.ritmo.delta}
              icon={TrendingUp}
            />
            <KpiCard
              label="Provincias con actividad"
              valor={kpis.provinciasConActividad.valor}
              delta={kpis.provinciasConActividad.delta}
              icon={MapIcon}
            />
            <KpiCard
              label="Comercial líder"
              valor={
                kpis.comercialLider
                  ? (
                    <>
                      {kpis.comercialLider.nombre}{' '}
                      <span className="text-[13px] font-normal text-[var(--color-muted)]">
                        · {kpis.comercialLider.total} {kpis.comercialLider.total === 1 ? 'obra' : 'obras'}
                      </span>
                    </>
                  )
                  : '—'
              }
              icon={Award}
            />
          </div>

          {/* Evolución temporal */}
          <Card className="mb-5">
            <CardHeader>
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-[14px] font-semibold text-[var(--color-text)]">Evolución</h3>
                <div className="inline-flex rounded-[10px] bg-[#F5F5F5] p-0.5 gap-0.5" role="group" aria-label="Métrica de la gráfica">
                  {(['obras', 'visitas'] as const).map(m => (
                    <button
                      key={m}
                      type="button"
                      aria-pressed={metricaGrafica === m}
                      onClick={() => setMetricaGrafica(m)}
                      className={cn(
                        'h-6 px-2.5 rounded-[var(--radius-md)] text-[12px] font-medium transition-colors duration-150',
                        metricaGrafica === m ? 'bg-white text-[var(--color-text)] shadow-[var(--shadow-low)]' : 'text-[var(--color-muted)] hover:text-[var(--color-text)]',
                      )}
                    >
                      {m === 'obras' ? 'Obras registradas' : 'Visitas'}
                    </button>
                  ))}
                </div>
              </div>
            </CardHeader>
            <CardBody>
              <TrendChart
                serie={metricaGrafica === 'visitas' ? serieVisitas : serie}
                comercialesSeleccionados={comercialesSel}
                provinciasSeleccionadas={provinciasSel}
                opcionesComerciales={opcionesComerciales}
                opcionesProvincias={opcionesProvincias}
              />
            </CardBody>
          </Card>

          {/* Rankings */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-5">
            <RankingBarList titulo="Provincias" icon={MapIcon} entradas={rankingProvincias} />
            <RankingBarList titulo="Comerciales" icon={Users} entradas={rankingComerciales} />
          </div>

          {/* Distribución por estado */}
          <EstadoDistribution distribucion={distribucionEstados} />
        </>
      )}
      </>)}
    </Layout>
  )
}
