import { feature } from 'topojson-client'
import type { Feature, FeatureCollection, Geometry } from 'geojson'
import { supabase } from './supabase'
import { cargar, precargar } from './cacheDatos'
import type { ObrasPorProvincia } from '../types/database'
import type { ObraPunto } from '../components/MapaObras'

/** Prototipo: consultas del mapa en caché compartida (MapaPage, MapaObras y la precarga desde el menú). */

const EXCLUDE_IDS = new Set(['54']) // Gibraltar

export interface ProvinceFeature extends Feature<Geometry> {
  id: string
}

export type ObraPuntoRaw = {
  id: string
  nombre_obra: string
  provincia_codigo: string
  latitud: number | null
  longitud: number | null
  comercial_id: string | null
  comerciales: { nombre: string; rol: string; color: string | null } | null
  creado_en: string
}

export function mapearPuntos(rows: ObraPuntoRaw[]): ObraPunto[] {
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
    creado_en: r.creado_en,
  }))
}

export type DatosMapa = { data: ObrasPorProvincia[]; puntos: ObraPunto[] }
export const CLAVE_MAPA = 'mapa:datos'

export const PUNTOS_SELECT = 'id, nombre_obra, provincia_codigo, latitud, longitud, comercial_id, creado_en, comerciales(nombre, rol, color)'
export const CLAVE_CONTORNO = 'mapa:contorno'

async function pedirContorno(): Promise<ProvinceFeature[]> {
  const r = await fetch('/es-provinces-topo.json')
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const topo: any = await r.json()
  const fc = feature(topo, topo.objects.provinces) as unknown as FeatureCollection<Geometry>
  return fc.features
    .map(f => ({ ...f, id: String(f.id).padStart(2, '0') }) as ProvinceFeature)
    .filter(f => !EXCLUDE_IDS.has(f.id))
}

async function pedirDatosMapa(): Promise<DatosMapa> {
  const [rpcRes, obrasRes] = await Promise.all([
    supabase.rpc('obras_por_provincia'),
    supabase.from('obras').select(PUNTOS_SELECT),
  ])
  if (rpcRes.error || obrasRes.error) throw new Error('No se pudieron cargar los datos del mapa.')
  return { data: rpcRes.data ?? [], puntos: mapearPuntos((obrasRes.data ?? []) as unknown as ObraPuntoRaw[]) }
}

export const cargarContorno = () => cargar(CLAVE_CONTORNO, pedirContorno)
export const cargarDatosMapa = () => cargar(CLAVE_MAPA, pedirDatosMapa)
export function precargarMapa() {
  precargar(CLAVE_CONTORNO, pedirContorno)
  precargar(CLAVE_MAPA, pedirDatosMapa)
}
