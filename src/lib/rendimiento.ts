/**
 * Prototipo: métricas de rendimiento por comercial y por zona para «Analíticas › Comerciales».
 * Funciones puras (sin imports) para poder comprobarlas fuera de la app.
 *
 * Zona de un comercial: el equipo de su responsable (un Area Manager, o un admin con comerciales a su cargo)
 * si lo tiene; si no, la comunidad autónoma
 * de la mayoría de sus provincias; sin provincias, «Sin zona».
 */

/** Rango del periodo en milisegundos (inicio y fin incluidos). */
export interface Rango { inicio: number; fin: number }

const DIA = 24 * 60 * 60 * 1000
export const BARRAS = 12
/** Una obra está «atendida» si su última visita es de hace 60 días o menos. */
const DIAS_ATENDIDA = 60

export interface ComercialRend { id: string; nombre: string; rol: string; color: string; activo: boolean; area_manager_id: string | null }
export interface ObraRend {
  comercial_id: string; creado_en: string; estado_registro: string; fecha_visita: string | null
  contacto: string | null; promotora: string | null; foto_url: string | null; notas: string | null; estado_obra: string | null
}
export interface VisitaRend { comercial_id: string; fecha: string; resultado: string | null }
export interface DatosRendimiento {
  comerciales: ComercialRend[]
  provincias: { comercial_id: string; provincia_codigo: string }[]
  obras: ObraRend[]
  visitas: VisitaRend[]
}

/** Contadores que se pueden sumar (persona → zona → red) y de los que salen todos los porcentajes. */
export interface Contadores {
  obrasPeriodo: number
  visitasPeriodo: number
  visitasDoc: number
  viva: number
  vivaAtendida: number
  ganadas: number
  perdidas: number
  obrasTotal: number
  camposLlenos: number
  activos: number
  personas: number
}

export interface Persona extends Contadores {
  id: string
  nombre: string
  color: string
  zonaId: string
  semanas: number[]
  diasSinObra: number | null
  alerta: string | null
}

export interface Zona {
  id: string
  nombre: string
  areaManager: string | null
  color: string
  personas: Persona[]
  total: Contadores
  conAlerta: number
}

export interface Rendimiento {
  zonas: Zona[]
  red: Contadores
  personas: Persona[]
}

const CCAA: [string, string[]][] = [
  ['Andalucía', ['04', '11', '14', '18', '21', '23', '29', '41']],
  ['Aragón', ['22', '44', '50']],
  ['Asturias', ['33']],
  ['Baleares', ['07']],
  ['Canarias', ['35', '38']],
  ['Cantabria', ['39']],
  ['Castilla-La Mancha', ['02', '13', '16', '19', '45']],
  ['Castilla y León', ['05', '09', '24', '34', '37', '40', '42', '47', '49']],
  ['Cataluña', ['08', '17', '25', '43']],
  ['Comunidad Valenciana', ['03', '12', '46']],
  ['Extremadura', ['06', '10']],
  ['Galicia', ['15', '27', '32', '36']],
  ['La Rioja', ['26']],
  ['Madrid', ['28']],
  ['Murcia', ['30']],
  ['Navarra', ['31']],
  ['País Vasco', ['01', '20', '48']],
  ['Ceuta', ['51']],
  ['Melilla', ['52']],
]
const CCAA_DE = new Map(CCAA.flatMap(([nombre, codigos]) => codigos.map(c => [c, nombre] as const)))

const COLORES_ZONA = ['#005496', '#F59E0B', '#7C3AED', '#0891B2', '#DB2777', '#65A30D', '#DC2626', '#059669']

const lleno = (v: string | null) => !!v && v.trim() !== ''
const CERO: Contadores = { obrasPeriodo: 0, visitasPeriodo: 0, visitasDoc: 0, viva: 0, vivaAtendida: 0, ganadas: 0, perdidas: 0, obrasTotal: 0, camposLlenos: 0, activos: 0, personas: 0 }

export function sumar(lista: Contadores[]): Contadores {
  const t = { ...CERO }
  for (const c of lista) for (const k of Object.keys(t) as (keyof Contadores)[]) t[k] += c[k]
  return t
}

/** Porcentajes a partir de los contadores; null cuando no hay base para calcularlo. */
export const pct = (parte: number, base: number) => (base > 0 ? Math.round(parte / base * 100) : null)
export const atendida = (c: Contadores) => pct(c.vivaAtendida, c.viva)
export const cierre = (c: Contadores) => pct(c.ganadas, c.ganadas + c.perdidas)
/** Calidad de ficha 0–100: contacto, promotora, foto, notas y estado de obra rellenos. */
export const calidad = (c: Contadores) => pct(c.camposLlenos, c.obrasTotal * 5)
export const visitasDocumentadas = (c: Contadores) => pct(c.visitasDoc, c.visitasPeriodo)

/** Alertas: solo inactividad y cierres perdidos. La cartera poco atendida no cuenta (hoy saldría en casi todos). */
function alertaDe(p: Persona): string | null {
  if (p.diasSinObra === null) return 'Nunca ha registrado obras'
  if (p.diasSinObra > 30) return `${p.diasSinObra} días sin registrar`
  const ci = cierre(p)
  if (ci !== null && ci < 40 && p.ganadas + p.perdidas >= 5) return 'Pierde la mayoría de sus cierres'
  return null
}

/**
 * Obras, visitas y barras se cuentan dentro del rango. Lo que describe el estado de hoy (cartera viva,
 * atendida, cierre, calidad, días sin registrar, activos) no depende del rango.
 */
export function calcularRendimiento(d: DatosRendimiento, { inicio, fin }: Rango, ahora = Date.now()): Rendimiento {
  const span = Math.max(1, fin - inicio)
  const gente = d.comerciales.filter(c => c.activo && c.rol !== 'admin')
  // Responsables de equipo: Area Managers activos y admins activos con algún comercial a su cargo.
  // Los admins no salen como fila (no cuentan como comerciales), pero su equipo sí es una zona.
  const conEquipo = new Set(d.comerciales.map(c => c.area_manager_id).filter(Boolean))
  const ams = new Map(d.comerciales.filter(c => c.activo && (c.rol === 'area_manager' || (c.rol === 'admin' && conEquipo.has(c.id)))).map(c => [c.id, c]))

  const provDe = new Map<string, string[]>()
  for (const r of d.provincias) provDe.set(r.comercial_id, [...(provDe.get(r.comercial_id) ?? []), r.provincia_codigo])

  const zonaDe = (c: ComercialRend): { id: string; nombre: string; am: string | null } => {
    const amId = c.rol === 'area_manager' ? c.id : c.area_manager_id && ams.has(c.area_manager_id) ? c.area_manager_id : null
    if (amId) return { id: `am:${amId}`, nombre: `Equipo de ${ams.get(amId)!.nombre}`, am: ams.get(amId)!.nombre }
    const votos = new Map<string, number>()
    for (const p of provDe.get(c.id) ?? []) { const z = CCAA_DE.get(p); if (z) votos.set(z, (votos.get(z) ?? 0) + 1) }
    const [ganadora] = [...votos.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    return ganadora ? { id: `cc:${ganadora[0]}`, nombre: ganadora[0], am: null } : { id: 'sin-zona', nombre: 'Sin zona', am: null }
  }

  const obrasDe = new Map<string, ObraRend[]>()
  for (const o of d.obras) obrasDe.set(o.comercial_id, [...(obrasDe.get(o.comercial_id) ?? []), o])
  const visitasDe = new Map<string, VisitaRend[]>()
  for (const v of d.visitas) visitasDe.set(v.comercial_id, [...(visitasDe.get(v.comercial_id) ?? []), v])

  const zonasInfo = new Map<string, { nombre: string; am: string | null }>()
  const personas: Persona[] = gente.map(c => {
    const z = zonaDe(c)
    zonasInfo.set(z.id, { nombre: z.nombre, am: z.am })
    const obras = obrasDe.get(c.id) ?? []
    const visitas = visitasDe.get(c.id) ?? []
    const semanas = Array<number>(BARRAS).fill(0)
    let obrasPeriodo = 0, ultima = -Infinity, viva = 0, vivaAtendida = 0, ganadas = 0, perdidas = 0, camposLlenos = 0
    for (const o of obras) {
      const t = new Date(o.creado_en).getTime()
      ultima = Math.max(ultima, t)
      if (t >= inicio && t <= fin) { obrasPeriodo++; semanas[Math.min(BARRAS - 1, Math.floor((t - inicio) / span * BARRAS))]++ }
      if (o.estado_registro === 'activa') {
        viva++
        if (o.fecha_visita && ahora - new Date(`${o.fecha_visita}T00:00:00`).getTime() <= DIAS_ATENDIDA * DIA) vivaAtendida++
      }
      if (o.estado_registro === 'ganada') ganadas++
      if (o.estado_registro === 'perdida') perdidas++
      camposLlenos += [o.contacto, o.promotora, o.foto_url, o.notas, o.estado_obra].filter(lleno).length
    }
    const enPeriodo = visitas.filter(v => { const t = new Date(`${v.fecha}T00:00:00`).getTime(); return t >= inicio && t <= fin })
    const diasSinObra = obras.length ? Math.floor((ahora - ultima) / DIA) : null
    const p: Persona = {
      id: c.id, nombre: c.nombre, color: c.color, zonaId: z.id, semanas, diasSinObra, alerta: null,
      obrasPeriodo, visitasPeriodo: enPeriodo.length, visitasDoc: enPeriodo.filter(v => lleno(v.resultado)).length,
      viva, vivaAtendida, ganadas, perdidas, obrasTotal: obras.length, camposLlenos,
      activos: diasSinObra !== null && diasSinObra <= 30 ? 1 : 0, personas: 1,
    }
    p.alerta = alertaDe(p)
    return p
  })

  const zonas: Zona[] = [...zonasInfo.entries()].map(([id, info]) => {
    const suyas = personas
      .filter(p => p.zonaId === id)
      .sort((a, b) => Number(!!b.alerta) - Number(!!a.alerta) || b.obrasPeriodo - a.obrasPeriodo || a.nombre.localeCompare(b.nombre))
    return { id, nombre: info.nombre, areaManager: info.am, color: '', personas: suyas, total: sumar(suyas), conAlerta: suyas.filter(p => p.alerta).length }
  })
  // Primero los equipos con Area Manager, luego por tamaño; «Sin zona» al final
  zonas.sort((a, b) =>
    Number(a.id === 'sin-zona') - Number(b.id === 'sin-zona') ||
    Number(b.id.startsWith('am:')) - Number(a.id.startsWith('am:')) ||
    b.personas.length - a.personas.length || a.nombre.localeCompare(b.nombre))
  zonas.forEach((z, i) => { z.color = COLORES_ZONA[i % COLORES_ZONA.length] })

  return { zonas, red: sumar(personas), personas }
}
