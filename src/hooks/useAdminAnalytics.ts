import { useEffect, useMemo, useState } from 'react'
import { supabase } from '../lib/supabase'
import { colorDeComercial, COLOR_SIN_COMERCIAL } from '../lib/paleta'
import { calcularDeltaAbs, calcularDeltaPct, type DeltaAbs, type DeltaPct } from '../lib/delta'
import { estadoObraIconMap } from '../lib/estadoObra'
import type { PeriodoValue } from '../lib/periodo'
import type { EstadoObra } from '../types/database'

export const SIN_ESTADO_ID = '__sin_estado__'

const ESTADOS_OBRA: EstadoObra[] = ['en_proyecto', 'en_ejecucion', 'finalizada', 'pausada']

const DIA_MS = 24 * 60 * 60 * 1000

type ObraAnalyticsRaw = {
  id: string
  nombre_obra: string
  provincia_codigo: string
  comercial_id: string
  estado_obra: string | null
  creado_en: string
  comerciales: { nombre: string; rol: string; color: string | null } | null
  provincias: { nombre: string } | null
}

interface ObraAnalytics {
  id: string
  nombreObra: string
  provinciaCodigo: string
  provinciaNombre: string
  comercialId: string
  comercialNombre: string
  comercialColor: string
  estado: string
  creadoEn: Date
}

export interface AdminAnalyticsFiltros {
  comerciales: Set<string>
  provincias: Set<string>
  estados: Set<string>
}

export interface RankingEntry {
  id: string
  nombre: string
  color?: string
  total: number
  delta: DeltaPct
}

export interface KpisAnalytics {
  totalObras: { valor: number; delta: DeltaPct }
  ritmo: { valor: number; delta: DeltaPct }
  provinciasConActividad: { valor: number; delta: DeltaAbs }
  comercialLider: { nombre: string; total: number } | null
}

export type UnidadBucket = 'dia' | 'semana' | 'mes'

export interface SerieTemporal {
  unidad: UnidadBucket
  etiquetas: string[]
  total: number[]
  porComercial: Record<string, number[]>
  porProvincia: Record<string, number[]>
}

export interface DistribucionEstado {
  id: string
  nombre: string
  total: number
}

export interface FiltroOpcion {
  id: string
  nombre: string
  color?: string
}

export interface ObraExportable {
  fecha: Date
  nombreObra: string
  provinciaNombre: string
  comercialNombre: string
  estadoLabel: string
}

const OBRAS_ANALYTICS_SELECT = 'id, nombre_obra, provincia_codigo, comercial_id, estado_obra, creado_en, comerciales(nombre, rol, color), provincias(nombre)'

function mapearObras(rows: ObraAnalyticsRaw[]): ObraAnalytics[] {
  return rows.map(r => ({
    id: r.id,
    nombreObra: r.nombre_obra,
    provinciaCodigo: r.provincia_codigo,
    provinciaNombre: r.provincias?.nombre ?? r.provincia_codigo,
    comercialId: r.comercial_id,
    comercialNombre: r.comerciales?.nombre ?? 'Sin comercial',
    comercialColor: colorDeComercial(r.comerciales),
    estado: r.estado_obra ?? SIN_ESTADO_ID,
    creadoEn: new Date(r.creado_en),
  }))
}

function estadoLabelDe(estado: string): string {
  return estado === SIN_ESTADO_ID ? 'Sin especificar' : estadoObraIconMap[estado as EstadoObra].label
}

function inicioDelDia(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0)
}

function sumarDias(d: Date, n: number): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)
}

function unidadParaRango(rangoDias: number): UnidadBucket {
  if (rangoDias <= 31) return 'dia'
  if (rangoDias <= 180) return 'semana'
  return 'mes'
}

function inicioBucket(d: Date, unidad: UnidadBucket): Date {
  if (unidad === 'mes') return new Date(d.getFullYear(), d.getMonth(), 1)
  if (unidad === 'semana') {
    const diasDesdeLunes = (d.getDay() + 6) % 7
    return inicioDelDia(sumarDias(d, -diasDesdeLunes))
  }
  return inicioDelDia(d)
}

function siguienteBucket(d: Date, unidad: UnidadBucket): Date {
  if (unidad === 'mes') return new Date(d.getFullYear(), d.getMonth() + 1, 1)
  if (unidad === 'semana') return sumarDias(d, 7)
  return sumarDias(d, 1)
}

function etiquetaBucket(d: Date, unidad: UnidadBucket): string {
  if (unidad === 'mes') return d.toLocaleDateString('es-ES', { month: 'short', year: '2-digit' })
  return d.toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit' })
}

function construirRanking(
  actual: ObraAnalytics[],
  anterior: ObraAnalytics[],
  clave: (o: ObraAnalytics) => string,
  nombreDe: (o: ObraAnalytics) => string,
  deltaFn: (actual: number, anterior: number) => DeltaPct,
  /** `ids` = todos los ids del ranking (para hashes deterministas tipo `colorPorId`); `o` = un registro de ejemplo del grupo (para colores ya persistidos, p. ej. `comercialColor`). */
  colorDe?: (id: string, o: ObraAnalytics | undefined, ids: string[]) => string,
): RankingEntry[] {
  const nombres = new Map<string, string>()
  const muestraPorId = new Map<string, ObraAnalytics>()
  const totalesActual = new Map<string, number>()
  const totalesAnterior = new Map<string, number>()

  for (const o of actual) {
    const k = clave(o)
    nombres.set(k, nombreDe(o))
    if (!muestraPorId.has(k)) muestraPorId.set(k, o)
    totalesActual.set(k, (totalesActual.get(k) ?? 0) + 1)
  }
  for (const o of anterior) {
    const k = clave(o)
    if (!nombres.has(k)) nombres.set(k, nombreDe(o))
    if (!muestraPorId.has(k)) muestraPorId.set(k, o)
    totalesAnterior.set(k, (totalesAnterior.get(k) ?? 0) + 1)
  }

  const ids = [...nombres.keys()]
  return ids
    .map(id => {
      const total = totalesActual.get(id) ?? 0
      const ant = totalesAnterior.get(id) ?? 0
      return {
        id,
        nombre: nombres.get(id) ?? id,
        color: colorDe?.(id, muestraPorId.get(id), ids),
        total,
        delta: deltaFn(total, ant),
      }
    })
    .sort((a, b) => b.total - a.total)
}

/**
 * Capa de datos del panel analítico de admin: una sola query a `obras`
 * (acotada al periodo cuando aplica) + agregaciones en cliente con `useMemo`
 * (mismo patrón que `MapaPage.tsx`, sin RPC nuevo).
 */
export function useAdminAnalytics(periodo: PeriodoValue, filtros: AdminAnalyticsFiltros) {
  const [obras, setObras] = useState<ObraAnalytics[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const sinPeriodoAnterior = periodo.modo === 'todo'
  const periodoKey = periodo.modo === 'todo' ? 'todo' : `${periodo.inicioAnterior.getTime()}-${periodo.fin.getTime()}`
  // Fijado al montar para no llamar a `Date.now()` dentro de los `useMemo` de abajo (deben ser puros).
  const [hoy] = useState(() => new Date())

  useEffect(() => {
    let active = true

    async function fetchObras() {
      setLoading(true)
      setError(null)

      let query = supabase.from('obras').select(OBRAS_ANALYTICS_SELECT)
      if (periodo.modo !== 'todo') {
        query = query.gte('creado_en', periodo.inicioAnterior.toISOString()).lte('creado_en', periodo.fin.toISOString())
      }
      const { data, error: err } = await query

      if (!active) return
      if (err) {
        setError('No se pudieron cargar los datos del panel.')
        setObras([])
      } else {
        setObras(mapearObras((data ?? []) as unknown as ObraAnalyticsRaw[]))
      }
      setLoading(false)
    }

    fetchObras()
    return () => { active = false }
    // periodoKey resume las cotas reales de la query; periodo cambia de referencia en cada
    // selección pero solo debe disparar un nuevo fetch cuando esas cotas cambian de verdad.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [periodoKey])

  const obrasFiltradas = useMemo(
    () => obras.filter(o => (
      (filtros.comerciales.size === 0 || filtros.comerciales.has(o.comercialId)) &&
      (filtros.provincias.size === 0 || filtros.provincias.has(o.provinciaCodigo)) &&
      (filtros.estados.size === 0 || filtros.estados.has(o.estado))
    )),
    [obras, filtros.comerciales, filtros.provincias, filtros.estados],
  )

  const { actual, anterior } = useMemo(() => {
    if (periodo.modo === 'todo') return { actual: obrasFiltradas, anterior: [] as ObraAnalytics[] }
    const actual: ObraAnalytics[] = []
    const anterior: ObraAnalytics[] = []
    for (const o of obrasFiltradas) {
      const t = o.creadoEn.getTime()
      if (t >= periodo.inicio.getTime() && t <= periodo.fin.getTime()) actual.push(o)
      else if (t >= periodo.inicioAnterior.getTime() && t <= periodo.finAnterior.getTime()) anterior.push(o)
    }
    return { actual, anterior }
  }, [obrasFiltradas, periodo])

  const kpis: KpisAnalytics = useMemo(() => {
    const deltaPctSeguro = (a: number, b: number): DeltaPct => (sinPeriodoAnterior ? { tipo: 'no_aplica' } : calcularDeltaPct(a, b))
    const deltaAbsSeguro = (a: number, b: number): DeltaAbs => (sinPeriodoAnterior ? { tipo: 'no_aplica' } : calcularDeltaAbs(a, b))

    const totalActual = actual.length
    const totalAnterior = anterior.length
    const totalObras = { valor: totalActual, delta: deltaPctSeguro(totalActual, totalAnterior) }

    const spanDias = periodo.modo === 'todo'
      ? Math.max(1, Math.round((hoy.getTime() - Math.min(...actual.map(o => o.creadoEn.getTime()), hoy.getTime())) / DIA_MS) + 1)
      : Math.round((periodo.fin.getTime() - periodo.inicio.getTime() + 1) / DIA_MS)
    const spanSemanas = spanDias / 7
    const ritmoActual = totalActual / spanSemanas
    const ritmoAnterior = sinPeriodoAnterior ? 0 : totalAnterior / spanSemanas
    const ritmo = { valor: Math.round(ritmoActual * 10) / 10, delta: deltaPctSeguro(ritmoActual, ritmoAnterior) }

    const provinciasActual = new Set(actual.map(o => o.provinciaCodigo)).size
    const provinciasAnterior = new Set(anterior.map(o => o.provinciaCodigo)).size
    const provinciasConActividad = { valor: provinciasActual, delta: deltaAbsSeguro(provinciasActual, provinciasAnterior) }

    let comercialLider: { nombre: string; total: number } | null = null
    const conteoComercial = new Map<string, { nombre: string; total: number }>()
    for (const o of actual) {
      const g = conteoComercial.get(o.comercialId) ?? { nombre: o.comercialNombre, total: 0 }
      g.total++
      conteoComercial.set(o.comercialId, g)
    }
    for (const g of conteoComercial.values()) {
      if (!comercialLider || g.total > comercialLider.total) comercialLider = g
    }

    return { totalObras, ritmo, provinciasConActividad, comercialLider }
  }, [actual, anterior, periodo, sinPeriodoAnterior, hoy])

  const rankingProvincias = useMemo(() => {
    const deltaPctSeguro = (a: number, b: number): DeltaPct => (sinPeriodoAnterior ? { tipo: 'no_aplica' } : calcularDeltaPct(a, b))
    return construirRanking(actual, anterior, o => o.provinciaCodigo, o => o.provinciaNombre, deltaPctSeguro)
  }, [actual, anterior, sinPeriodoAnterior])

  const rankingComerciales = useMemo(() => {
    const deltaPctSeguro = (a: number, b: number): DeltaPct => (sinPeriodoAnterior ? { tipo: 'no_aplica' } : calcularDeltaPct(a, b))
    return construirRanking(actual, anterior, o => o.comercialId, o => o.comercialNombre, deltaPctSeguro, (_id, o) => o?.comercialColor ?? COLOR_SIN_COMERCIAL)
  }, [actual, anterior, sinPeriodoAnterior])

  const distribucionEstados: DistribucionEstado[] = useMemo(() => {
    const conteos = new Map<string, number>()
    for (const o of actual) conteos.set(o.estado, (conteos.get(o.estado) ?? 0) + 1)
    const orden = [...ESTADOS_OBRA, SIN_ESTADO_ID]
    return orden
      .filter(id => conteos.has(id))
      .map(id => ({
        id,
        nombre: estadoLabelDe(id),
        total: conteos.get(id) ?? 0,
      }))
  }, [actual])

  const obrasExportables: ObraExportable[] = useMemo(
    () => actual
      .slice()
      .sort((a, b) => a.creadoEn.getTime() - b.creadoEn.getTime())
      .map(o => ({
        fecha: o.creadoEn,
        nombreObra: o.nombreObra,
        provinciaNombre: o.provinciaNombre,
        comercialNombre: o.comercialNombre,
        estadoLabel: estadoLabelDe(o.estado),
      })),
    [actual],
  )

  const serie: SerieTemporal = useMemo(() => {
    let rangoInicio: Date
    let rangoFin: Date
    if (periodo.modo === 'todo') {
      rangoFin = hoy
      rangoInicio = actual.length > 0 ? new Date(Math.min(...actual.map(o => o.creadoEn.getTime()))) : rangoFin
    } else {
      rangoInicio = periodo.inicio
      rangoFin = periodo.fin
    }

    const rangoDias = Math.max(1, Math.round((rangoFin.getTime() - rangoInicio.getTime()) / DIA_MS) + 1)
    const unidad = unidadParaRango(rangoDias)

    const etiquetas: string[] = []
    const clavesBucket: number[] = []
    let cursor = inicioBucket(rangoInicio, unidad)
    const limite = inicioBucket(rangoFin, unidad)
    while (cursor.getTime() <= limite.getTime()) {
      etiquetas.push(etiquetaBucket(cursor, unidad))
      clavesBucket.push(cursor.getTime())
      cursor = siguienteBucket(cursor, unidad)
    }

    const indexPorClave = new Map(clavesBucket.map((c, i) => [c, i]))
    const total = new Array(etiquetas.length).fill(0)
    const porComercial: Record<string, number[]> = {}
    const porProvincia: Record<string, number[]> = {}

    for (const o of actual) {
      const idx = indexPorClave.get(inicioBucket(o.creadoEn, unidad).getTime())
      if (idx === undefined) continue
      total[idx]++
      ;(porComercial[o.comercialId] ??= new Array(etiquetas.length).fill(0))[idx]++
      ;(porProvincia[o.provinciaCodigo] ??= new Array(etiquetas.length).fill(0))[idx]++
    }

    return { unidad, etiquetas, total, porComercial, porProvincia }
  }, [actual, periodo, hoy])

  const opcionesComerciales: FiltroOpcion[] = useMemo(() => {
    const ids = [...new Set(obras.map(o => o.comercialId))]
    const nombres = new Map(obras.map(o => [o.comercialId, o.comercialNombre]))
    const colores = new Map(obras.map(o => [o.comercialId, o.comercialColor]))
    return ids
      .map(id => ({ id, nombre: nombres.get(id) ?? id, color: colores.get(id) ?? COLOR_SIN_COMERCIAL }))
      .sort((a, b) => a.nombre.localeCompare(b.nombre))
  }, [obras])

  const opcionesProvincias: FiltroOpcion[] = useMemo(() => {
    const ids = [...new Set(obras.map(o => o.provinciaCodigo))]
    const nombres = new Map(obras.map(o => [o.provinciaCodigo, o.provinciaNombre]))
    return ids
      .map(id => ({ id, nombre: nombres.get(id) ?? id }))
      .sort((a, b) => a.nombre.localeCompare(b.nombre))
  }, [obras])

  const opcionesEstados: FiltroOpcion[] = useMemo(() => {
    const ids = [...new Set(obras.map(o => o.estado))]
    const orden = [...ESTADOS_OBRA, SIN_ESTADO_ID]
    return orden
      .filter(id => ids.includes(id))
      .map(id => ({ id, nombre: estadoLabelDe(id) }))
  }, [obras])

  return {
    loading,
    error,
    kpis,
    rankingProvincias,
    rankingComerciales,
    distribucionEstados,
    serie,
    obrasExportables,
    opcionesComerciales,
    opcionesProvincias,
    opcionesEstados,
  }
}
