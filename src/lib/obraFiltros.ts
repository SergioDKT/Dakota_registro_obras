import type { FiltroCondicion, FiltroObras } from '../types/database'
import type { ObraConRelaciones } from './obraTableColumns'
import type { MultiSelectOption } from '../components/ui/MultiSelectFilter'
import { claveDiaLocal } from './obraOrden'
import { estadoObraIconMap } from './estadoObra'
import { ESTADO_REGISTRO_LABEL } from './estadoObra'
import { colorDeComercial } from './paleta'
import { normalizeStr } from './utils'

export type TipoCampoFiltro = 'texto' | 'seleccion' | 'fecha'

export const OPERADORES_POR_TIPO: Record<TipoCampoFiltro, string[]> = {
  texto: ['contiene', 'no_contiene', 'es', 'no_es', 'vacio', 'no_vacio'],
  seleccion: ['es', 'no_es', 'es_cualquiera', 'vacio', 'no_vacio'],
  fecha: ['es', 'antes', 'despues', 'entre', 'vacio', 'no_vacio'],
}

export const OPERADOR_LABEL: Record<string, string> = {
  contiene: 'contiene',
  no_contiene: 'no contiene',
  es: 'es',
  no_es: 'no es',
  es_cualquiera: 'es cualquiera de',
  vacio: 'está vacío',
  no_vacio: 'no está vacío',
  antes: 'antes de',
  despues: 'después de',
  entre: 'entre',
}

/** Operadores que no requieren control de valor en la UI */
const OPERADORES_SIN_VALOR = new Set(['vacio', 'no_vacio'])

export type CampoFiltroId =
  | 'nombre' | 'referencia' | 'direccion' | 'jefe_obra' | 'promotora' | 'constructora' | 'contacto' | 'productos_prescritos' | 'notas'
  | 'provincia' | 'comercial' | 'estado_obra' | 'estado_registro'
  | 'fecha_visita' | 'fecha_registro'

/** Catálogo de campos filtrables de cualquier tabla (obras, empresas, contactos…). */
export type CatalogoFiltro<T> = Record<string, CampoFiltroDef<T>>

export interface CampoFiltroDef<T = ObraConRelaciones> {
  label: string
  tipo: TipoCampoFiltro
  /** Si el campo puede estar sin dato (habilita vacio/no_vacio en tipos que no lo traen por defecto) */
  nullable: boolean
  /** Valor comparable de la fila para este campo; null = sin dato. Una lista (solo en 'seleccion') = varios valores, p. ej. los comerciales de una empresa */
  valor: (fila: T) => string | string[] | null
  /** Solo para tipo 'seleccion': opciones derivadas de las filas cargadas */
  opciones?: (filas: T[]) => MultiSelectOption[]
  /** Valor de selección única con buscador (muchas opciones potenciales) */
  conBuscador?: boolean
}

export function opcionesUnicas<T>(filas: T[], extraer: (o: T) => MultiSelectOption | MultiSelectOption[] | null): MultiSelectOption[] {
  const mapa = new Map<string, MultiSelectOption>()
  for (const fila of filas) {
    for (const opcion of [extraer(fila)].flat()) if (opcion && !mapa.has(opcion.id)) mapa.set(opcion.id, opcion)
  }
  return [...mapa.values()].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
}

const opcionesPorTexto = (obras: ObraConRelaciones[], texto: (o: ObraConRelaciones) => string | null) =>
  opcionesUnicas(obras, o => { const t = texto(o)?.trim(); return t ? { id: t, nombre: t } : null })

export const CAMPOS_FILTRO: Record<CampoFiltroId, CampoFiltroDef> = {
  nombre: { label: 'Nombre de obra', tipo: 'texto', nullable: false, valor: obra => obra.nombre_obra },
  referencia: { label: 'Referencia', tipo: 'texto', nullable: true, valor: obra => obra.referencia },
  direccion: { label: 'Dirección', tipo: 'texto', nullable: true, valor: obra => obra.direccion },
  // Se eligen de una lista con buscador (los nombres que ya hay en las obras), no se escriben
  jefe_obra: { label: 'Jefe de obra', tipo: 'seleccion', nullable: true, conBuscador: true, valor: obra => obra.jefe_obra?.trim() || null, opciones: obras => opcionesPorTexto(obras, o => o.jefe_obra) },
  promotora: { label: 'Promotora', tipo: 'seleccion', nullable: true, conBuscador: true, valor: obra => obra.promotora?.trim() || null, opciones: obras => opcionesPorTexto(obras, o => o.promotora) },
  constructora: { label: 'Constructora', tipo: 'seleccion', nullable: true, conBuscador: true, valor: obra => obra.constructora?.trim() || null, opciones: obras => opcionesPorTexto(obras, o => o.constructora) },
  contacto: { label: 'Contacto', tipo: 'texto', nullable: true, valor: obra => obra.contacto },
  productos_prescritos: { label: 'Productos prescritos', tipo: 'texto', nullable: true, valor: obra => obra.productos_prescritos },
  notas: { label: 'Notas', tipo: 'texto', nullable: true, valor: obra => obra.notas },

  provincia: {
    label: 'Provincia',
    tipo: 'seleccion',
    nullable: false,
    conBuscador: true,
    valor: obra => obra.provincia_codigo,
    opciones: obras => opcionesUnicas(obras, o => ({ id: o.provincia_codigo, nombre: o.provincias?.nombre ?? o.provincia_codigo })),
  },
  comercial: {
    label: 'Comercial',
    tipo: 'seleccion',
    nullable: false,
    conBuscador: true,
    valor: obra => obra.comercial_id,
    opciones: obras =>
      opcionesUnicas(obras, o => ({
        id: o.comercial_id,
        nombre: o.comerciales?.nombre ?? 'Sin nombre',
        color: colorDeComercial(o.comerciales ? { rol: o.comerciales.rol, color: o.comerciales.color } : null),
      })),
  },
  estado_obra: {
    label: 'Fase de la obra',
    tipo: 'seleccion',
    nullable: true,
    valor: obra => obra.estado_obra,
    opciones: () => Object.entries(estadoObraIconMap).map(([id, { label }]) => ({ id, nombre: label })),
  },
  estado_registro: {
    label: 'Situación',
    tipo: 'seleccion',
    nullable: false,
    valor: obra => obra.estado_registro,
    opciones: () => Object.entries(ESTADO_REGISTRO_LABEL).map(([id, nombre]) => ({ id, nombre })),
  },

  fecha_visita: { label: 'Fecha de visita', tipo: 'fecha', nullable: true, valor: obra => (obra.fecha_visita ? obra.fecha_visita.slice(0, 10) : null) },
  fecha_registro: { label: 'Fecha de registro', tipo: 'fecha', nullable: false, valor: obra => claveDiaLocal(obra.creado_en) },
}

export const CAMPOS_FILTRO_LISTA: CampoFiltroId[] = [
  'nombre', 'referencia', 'direccion', 'jefe_obra', 'promotora', 'constructora', 'contacto', 'productos_prescritos', 'notas',
  'provincia', 'comercial', 'estado_obra', 'estado_registro',
  'fecha_visita', 'fecha_registro',
]

function primerOperadorValido(tipo: TipoCampoFiltro): string {
  return OPERADORES_POR_TIPO[tipo][0]
}

export function operadorRequiereValor(operador: string): boolean {
  return !OPERADORES_SIN_VALOR.has(operador)
}

/** Único valor de texto de una condición (Input simple / Select es-no_es) */
function valorTexto(condicion: FiltroCondicion): string | null {
  return typeof condicion.valor === 'string' && condicion.valor.trim() !== '' ? condicion.valor : null
}

/** Lista de valores de una condición 'es_cualquiera' */
function valorLista(condicion: FiltroCondicion): string[] {
  return Array.isArray(condicion.valor) ? condicion.valor.filter(v => v.trim() !== '') : []
}

/**
 * Evalúa una condición para una obra. Regla clave (como Airtable): una
 * condición incompleta (sin el valor que su operador necesita) es neutral —
 * no filtra nada, para no ocultar todo mientras el usuario todavía está
 * configurando el filtro.
 */
export function cumpleCondicion<T>(obra: T, condicion: FiltroCondicion, campos: CatalogoFiltro<T>): boolean {
  const def = campos[condicion.campo]
  if (!def) return true
  const bruto = def.valor(obra)
  const vacio = bruto === null || (Array.isArray(bruto) && bruto.length === 0)

  if (condicion.operador === 'vacio') return vacio
  if (condicion.operador === 'no_vacio') return !vacio

  if (def.tipo === 'texto') {
    const v = valorTexto(condicion)
    if (v === null) return true
    const campoNorm = normalizeStr([bruto ?? ''].flat().join(' '))
    const vNorm = normalizeStr(v)
    switch (condicion.operador) {
      case 'contiene': return campoNorm.includes(vNorm)
      case 'no_contiene': return !campoNorm.includes(vNorm)
      case 'es': return campoNorm === vNorm
      case 'no_es': return campoNorm !== vNorm
      default: return true
    }
  }

  if (def.tipo === 'seleccion') {
    // Con varios valores (p. ej. los comerciales de una empresa) «es» = alguno lo es, «no es» = ninguno lo es
    const valores = bruto === null ? [] : [bruto].flat()
    if (condicion.operador === 'es_cualquiera') {
      const lista = valorLista(condicion)
      if (lista.length === 0) return true
      return valores.some(x => lista.includes(x))
    }
    const v = valorTexto(condicion)
    if (v === null) return true
    switch (condicion.operador) {
      case 'es': return valores.includes(v)
      case 'no_es': return !valores.includes(v)
      default: return true
    }
  }

  // fecha — comparación por string 'YYYY-MM-DD', sin construir Date (evita desfases de zona horaria)
  const campo = Array.isArray(bruto) ? bruto[0] ?? null : bruto
  if (condicion.operador === 'entre') {
    const [desde, hasta] = Array.isArray(condicion.valor) ? condicion.valor : [null, null]
    const dOk = typeof desde === 'string' && desde !== ''
    const hOk = typeof hasta === 'string' && hasta !== ''
    if (!dOk && !hOk) return true
    if (campo === null) return false
    if (dOk && campo < (desde as string)) return false
    if (hOk && campo > (hasta as string)) return false
    return true
  }
  const v = valorTexto(condicion)
  if (v === null) return true
  if (campo === null) return false
  switch (condicion.operador) {
    case 'es': return campo === v
    case 'antes': return campo < v
    case 'despues': return campo > v
    default: return true
  }
}

/** Filtra las obras aplicando todas las condiciones con el conector elegido. Sin condiciones = todas. */
export function aplicarFiltro<T>(filas: T[], filtro: FiltroObras, campos: CatalogoFiltro<T>): T[] {
  if (filtro.condiciones.length === 0) return filas
  const combinar = filtro.conector === 'o'
    ? (fila: T) => filtro.condiciones.some(c => cumpleCondicion(fila, c, campos))
    : (fila: T) => filtro.condiciones.every(c => cumpleCondicion(fila, c, campos))
  return filas.filter(combinar)
}
export const aplicarFiltroObras = (obras: ObraConRelaciones[], filtro: FiltroObras) => aplicarFiltro(obras, filtro, CAMPOS_FILTRO)

/** Cuenta las condiciones "completas" (con el valor que su operador necesita), para el badge del botón */
export function contarCondicionesActivas(filtro: FiltroObras): number {
  return filtro.condiciones.filter(c => {
    if (!operadorRequiereValor(c.operador)) return true
    if (c.operador === 'entre') return Array.isArray(c.valor) && c.valor.some(v => v !== '')
    if (c.operador === 'es_cualquiera') return valorLista(c).length > 0
    return valorTexto(c) !== null
  }).length
}

/** Condición nueva (o al cambiar de campo, que reinicia operador y valor) */
export function condicionParaCampo<T>(campo: string, campos: CatalogoFiltro<T>): FiltroCondicion {
  return { campo, operador: primerOperadorValido(campos[campo].tipo), valor: null }
}

function sanitizarCondicion<T>(raw: unknown, campos: CatalogoFiltro<T>): FiltroCondicion | null {
  if (!raw || typeof raw !== 'object') return null
  const c = raw as Record<string, unknown>
  const campo = c.campo
  if (typeof campo !== 'string' || !(campo in campos)) return null
  const def = campos[campo]
  const operador = c.operador
  if (typeof operador !== 'string' || !OPERADORES_POR_TIPO[def.tipo].includes(operador)) return null
  if ((operador === 'vacio' || operador === 'no_vacio') && !def.nullable) return null

  let valor: string | string[] | null = null
  if (operador === 'entre') {
    if (Array.isArray(c.valor)) valor = c.valor.filter(v => typeof v === 'string').slice(0, 2) as string[]
  } else if (operador === 'es_cualquiera') {
    if (Array.isArray(c.valor)) valor = c.valor.filter(v => typeof v === 'string') as string[]
  } else if (typeof c.valor === 'string') {
    valor = c.valor
  }

  return { campo, operador, valor }
}

/** Sanea un filtro persistido (jsonb) — nunca confiar en su forma tal cual */
export function sanitizarFiltro<T>(raw: unknown, campos: CatalogoFiltro<T>): FiltroObras {
  if (!raw || typeof raw !== 'object') return { conector: 'y', condiciones: [] }
  const f = raw as Record<string, unknown>
  const conector = f.conector === 'o' ? 'o' : 'y'
  const condiciones = Array.isArray(f.condiciones)
    ? f.condiciones.map(c => sanitizarCondicion(c, campos)).filter((c): c is FiltroCondicion => c !== null)
    : []
  return { conector, condiciones }
}
export const sanitizarFiltroObras = (raw: unknown) => sanitizarFiltro(raw, CAMPOS_FILTRO)

export type { FiltroCondicion, FiltroObras }
