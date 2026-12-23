import { supabase } from './supabase'
import { cargar, leerCache, precargar } from './cacheDatos'
import { normalizeStr } from './utils'
import type { Contacto, Empresa, EstadoRegistro, TipoEmpresa } from '../types/database'

/**
 * Prototipo: directorio de empresas (promotoras y constructoras) y contactos (jefes de obra…). Ver neon/0003.
 * Todo el equipo lo consulta y añade; las obras lo enlazan y copian nombre y teléfono en sus campos de texto.
 */

/** Lo justo de cada obra para contar y listar desde el directorio (solo las que el usuario puede ver). */
export interface ObraDirectorio {
  id: string
  nombre_obra: string
  referencia: string
  estado_registro: EstadoRegistro
  estado_obra: string | null
  provincia_codigo: string
  promotora_id: string | null
  constructora_id: string | null
  jefe_id: string | null
  creado_en: string
  fecha_visita: string | null
  comerciales: { nombre: string; rol: string; color: string | null } | null
  provincias: { nombre: string } | null
}

export interface DatosDirectorio {
  empresas: Empresa[]
  contactos: Contacto[]
  obras: ObraDirectorio[]
}

const CLAVE = 'directorio'

async function pedir(): Promise<DatosDirectorio> {
  const [e, c, o] = await Promise.all([
    supabase.from('empresas').select('*').order('nombre'),
    supabase.from('contactos').select('*').order('nombre'),
    supabase
      .from('obras')
      .select('id, nombre_obra, referencia, estado_registro, estado_obra, provincia_codigo, promotora_id, constructora_id, jefe_id, creado_en, fecha_visita, comerciales(nombre, rol, color), provincias(nombre)')
      .order('creado_en', { ascending: false })
      .range(0, 9999),
  ])
  const error = e.error ?? c.error ?? o.error
  if (error) throw error
  return { empresas: (e.data ?? []) as Empresa[], contactos: (c.data ?? []) as Contacto[], obras: (o.data ?? []) as unknown as ObraDirectorio[] }
}

/** Lo último cargado (para pintar al instante) y una carga fresca. */
export const leerDirectorio = () => leerCache<DatosDirectorio>(CLAVE)
export const cargarDirectorio = () => cargar(CLAVE, pedir)
export const precargarDirectorio = () => precargar(CLAVE, pedir)

/** Comparación de nombres sin mayúsculas, acentos ni signos (como clave_nombre en la base). */
export const claveNombre = (t: string) => normalizeStr(t).replace(/[^a-z0-9]/g, '')
/** Solo los 9 últimos dígitos (sin +34), como clave_telefono en la base. */
export const claveTelefono = (t: string | null | undefined) => (t ?? '').replace(/\D/g, '').slice(-9) || null

/** «600000000» → «600 000 000». Si no son 9 dígitos, se deja como se escribió. */
export function formatearTelefono(t: string): string {
  const d = t.replace(/\D/g, '').slice(-9)
  return d.length === 9 ? `${d.slice(0, 3)} ${d.slice(3, 6)} ${d.slice(6)}` : t.trim()
}

export const enlaceLlamada = (tel: string) => `tel:+34${tel.replace(/\D/g, '').slice(-9)}`
export const enlaceWhatsApp = (tel: string) => `https://wa.me/34${tel.replace(/\D/g, '').slice(-9)}`

/** Teléfono y correo sacados del texto «Contacto» de una obra («600 000 000 · a@b.es», «600000000-a@b.es»…). */
export function leerContacto(texto: string | null) {
  const tel = texto?.match(/(?<!\d)(?:(?:\+|00)?34[ .-]?)?[6-9](?:[ .-]?\d){8}(?!\d)/)?.[0] ?? null
  // Sin el teléfono delante: escritos pegados, se tomaría como parte del correo
  const email = texto?.replace(tel ?? '', '').match(/[a-z0-9][\w.%+-]*@[\w-]+(?:\.[\w-]+)+/i)?.[0] ?? null
  return { tel, email }
}

/** Texto para el campo «Contacto» de la obra (compatibilidad con exportar, filtros y analíticas). */
export const textoContacto = (c: Pick<Contacto, 'telefono' | 'email'>) => [c.telefono, c.email].filter(Boolean).join(' · ') || null

export const ETIQUETA_TIPO: Record<TipoEmpresa, string> = { constructora: 'Constructora', promotora: 'Promotora', ambas: 'Promotora y constructora' }

/** Tarjeta de contacto (vCard 3.0) para guardarlo en la agenda del móvil con un toque. */
export function descargarVCard(c: Contacto, empresa: Empresa | undefined) {
  const esc = (t: string) => t.replace(/[\\,;]/g, m => `\\${m}`).replace(/\n/g, '\\n')
  const lineas = [
    'BEGIN:VCARD', 'VERSION:3.0',
    `FN:${esc(c.nombre)}`,
    `N:${esc(c.nombre)};;;;`,
    empresa && `ORG:${esc(empresa.nombre)}`,
    c.cargo && `TITLE:${esc(c.cargo)}`,
    c.telefono && `TEL;TYPE=CELL:+34${c.telefono.replace(/\D/g, '').slice(-9)}`,
    c.email && `EMAIL;TYPE=WORK:${c.email}`,
    'END:VCARD',
  ].filter(Boolean)
  const blob = new Blob([lineas.join('\r\n')], { type: 'text/vcard' })
  const url = URL.createObjectURL(blob)
  const a = Object.assign(document.createElement('a'), { href: url, download: `${c.nombre}.vcf` })
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** Crea una empresa. Si ya existe con ese nombre (sin distinguir mayúsculas ni acentos), devuelve la existente. */
export async function crearEmpresa(nombre: string, tipo: TipoEmpresa): Promise<Empresa> {
  const limpio = nombre.trim().replace(/\s+/g, ' ')
  const { data, error } = await supabase.from('empresas').insert({ nombre: limpio, tipo }).select('*').single()
  if (!error) return data as Empresa
  if (error.code === '23505') {
    const { data: lista } = await supabase.from('empresas').select('*')
    const existente = (lista as Empresa[] | null)?.find(e => claveNombre(e.nombre) === claveNombre(limpio))
    if (existente) return existente
  }
  throw error
}

export async function crearContacto(c: { nombre: string; telefono: string | null; email: string | null; cargo: string; empresa_id: string | null }): Promise<Contacto> {
  const { data, error } = await supabase
    .from('contactos')
    .insert({ ...c, nombre: c.nombre.trim().replace(/\s+/g, ' '), telefono: c.telefono ? formatearTelefono(c.telefono) : null, email: c.email?.trim().toLowerCase() || null })
    .select('*')
    .single()
  if (error) throw error
  return data as Contacto
}

/** Su nombre y teléfono en las obras los actualiza la base de datos (neon/0004), también en las de otros comerciales. */
export async function actualizarContacto(id: string, c: { nombre: string; telefono: string | null; email: string | null; cargo: string; empresa_id: string | null }): Promise<void> {
  const { error } = await supabase
    .from('contactos')
    .update({ ...c, nombre: c.nombre.trim().replace(/\s+/g, ' '), telefono: c.telefono ? formatearTelefono(c.telefono) : null, email: c.email?.trim().toLowerCase() || null })
    .eq('id', id)
  if (error) throw error
}

/** Su nombre en las obras lo actualiza la base de datos (neon/0004), también en las de otros comerciales. */
export async function actualizarEmpresa(id: string, e: { nombre: string; tipo: TipoEmpresa }): Promise<void> {
  const nombre = e.nombre.trim().replace(/\s+/g, ' ')
  const { error } = await supabase.from('empresas').update({ nombre, tipo: e.tipo }).eq('id', id)
  if (error) throw error
}

/** Posibles duplicados pendientes de revisar (solo los ve un admin). */
export interface ParejaDuplicada { tipo: 'empresa' | 'contacto'; a: string; b: string; motivo: string }
export async function cargarDuplicados(): Promise<ParejaDuplicada[]> {
  const { data, error } = await supabase.rpc('duplicados_directorio' as never)
  if (error) throw error
  return (data as ParejaDuplicada[] | null) ?? []
}
export async function unificar(tipo: ParejaDuplicada['tipo'], queda: string, quita: string) {
  const { error } = await supabase.rpc((tipo === 'empresa' ? 'unificar_empresas' : 'unificar_contactos') as never, { p_queda: queda, p_quita: quita } as never)
  if (error) throw error
}
export async function marcarDistintos(p: ParejaDuplicada) {
  const { error } = await supabase.rpc('marcar_distintos' as never, { p_tipo: p.tipo, p_a: p.a, p_b: p.b } as never)
  if (error) throw error
}

/** Resumen de un grupo de obras para el directorio (cuántas, cómo van y la última). */
export function resumenObras(obras: ObraDirectorio[]) {
  const n = (e: EstadoRegistro) => obras.filter(o => o.estado_registro === e).length
  const provincias = new Map<string, number>()
  for (const o of obras) if (o.provincias?.nombre) provincias.set(o.provincias.nombre, (provincias.get(o.provincias.nombre) ?? 0) + 1)
  return {
    total: obras.length,
    negociacion: n('activa'),
    ganadas: n('ganada'),
    perdidas: n('perdida'),
    ultima: obras.reduce<string | null>((m, o) => (!m || o.creado_en > m ? o.creado_en : m), null),
    provincia: [...provincias.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null,
  }
}

/** «16 nov» (o «16 nov 2025» si no es de este año). */
export function fechaCorta(iso: string | null): string {
  if (!iso) return '—'
  const d = new Date(iso)
  return d.toLocaleDateString('es-ES', { day: 'numeric', month: 'short', ...(d.getFullYear() !== new Date().getFullYear() && { year: 'numeric' }) })
}

/** Texto de situación: «3 en negociación · 1 ganada». */
export function textoSituacion(r: ReturnType<typeof resumenObras>): string {
  const partes = [
    r.negociacion && `${r.negociacion} en negociación`,
    r.ganadas && `${r.ganadas} ${r.ganadas === 1 ? 'ganada' : 'ganadas'}`,
    r.perdidas && `${r.perdidas} ${r.perdidas === 1 ? 'perdida' : 'perdidas'}`,
  ].filter(Boolean)
  return partes.length ? partes.join(' · ') : '—'
}
