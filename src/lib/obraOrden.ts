import type { EstadoObra } from '../types/database'
import type { CriterioOrden } from '../types/database'
import type { ObraConRelaciones } from './obraTableColumns'

export type CampoOrdenId = 'nombre' | 'provincia' | 'comercial' | 'fecha_visita' | 'fecha_registro' | 'estado'

export interface CampoOrdenDef<T = ObraConRelaciones> {
  label: string
  /** Valor comparable del campo para esta fila; null se trata como "sin dato" y va siempre al final */
  valor: (fila: T) => string | number | null
}

// Jerarquía de negocio (no alfabética): proyecto -> ejecución -> pausada -> finalizada
const ESTADO_RANGO: Record<EstadoObra, number> = {
  en_proyecto: 0,
  en_ejecucion: 1,
  pausada: 2,
  finalizada: 3,
}

/**
 * `creado_en` es un timestamp con precisión de milisegundo — dos obras casi
 * nunca comparten el mismo valor exacto, así que ordenar por él tal cual
 * ordena siempre por completo por sí solo y un segundo criterio (p. ej.
 * comercial) nunca llega a desempatar nada. En pantalla solo se ve la fecha
 * (sin hora, vía `formatDate`), así que aquí se trunca al día en zona
 * horaria local (misma zona que usa `formatDate`) para que "mismo día
 * visible" empate de verdad y el resto de criterios puedan aplicar.
 */
export function claveDiaLocal(iso: string): string {
  const d = new Date(iso)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export const CAMPOS_ORDEN: Record<CampoOrdenId, CampoOrdenDef> = {
  nombre: {
    label: 'Obra',
    valor: obra => obra.nombre_obra,
  },
  provincia: {
    label: 'Provincia',
    valor: obra => obra.provincias?.nombre ?? obra.provincia_codigo,
  },
  comercial: {
    label: 'Comercial',
    valor: obra => obra.comerciales?.nombre ?? null,
  },
  fecha_visita: {
    label: 'Fecha visita',
    valor: obra => obra.fecha_visita,
  },
  fecha_registro: {
    label: 'Fecha de registro',
    valor: obra => claveDiaLocal(obra.creado_en),
  },
  estado: {
    label: 'Fase de la obra',
    valor: obra => (obra.estado_obra ? ESTADO_RANGO[obra.estado_obra as EstadoObra] ?? null : null),
  },
}

export const CAMPOS_ORDEN_LISTA: CampoOrdenId[] = ['nombre', 'provincia', 'comercial', 'fecha_visita', 'fecha_registro', 'estado']

function compararValores(a: string | number | null, b: string | number | null): number {
  if (a === null && b === null) return 0
  if (a === null) return 1
  if (b === null) return -1
  if (typeof a === 'string' && typeof b === 'string') {
    return a.localeCompare(b, 'es', { sensitivity: 'base', numeric: true })
  }
  return (a as number) - (b as number)
}

/** Comparador multi-clave: aplica los criterios en orden de prioridad, con los nulos siempre al final */
export function compararPor<T>(a: T, b: T, criterios: CriterioOrden[], campos: Record<string, CampoOrdenDef<T>>): number {
  for (const { campo, direccion } of criterios) {
    const def = campos[campo]
    if (!def) continue
    const va = def.valor(a)
    const vb = def.valor(b)
    let cmp = compararValores(va, vb)
    if (va !== null && vb !== null && direccion === 'desc') cmp = -cmp
    if (cmp !== 0) return cmp
  }
  return 0
}
export const compararObras = (a: ObraConRelaciones, b: ObraConRelaciones, criterios: CriterioOrden[]) => compararPor(a, b, criterios, CAMPOS_ORDEN)

/** Descarta criterios con campos desconocidos (p. ej. uno eliminado en el futuro) */
export function sanitizarOrden(criterios: CriterioOrden[] | undefined | null, campos: Record<string, unknown>): CriterioOrden[] {
  return (Array.isArray(criterios) ? criterios : []).filter(c => typeof c?.campo === 'string' && c.campo in campos && (c.direccion === 'asc' || c.direccion === 'desc'))
}
export const sanitizarOrdenObras = (criterios: CriterioOrden[] | undefined | null) => sanitizarOrden(criterios, CAMPOS_ORDEN)
