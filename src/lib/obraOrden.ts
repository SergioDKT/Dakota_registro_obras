import type { EstadoObra } from '../types/database'
import type { CriterioOrden } from '../types/database'
import type { ObraConRelaciones } from './obraTableColumns'

export type CampoOrdenId = 'nombre' | 'provincia' | 'comercial' | 'fecha_visita' | 'fecha_registro' | 'estado'

interface CampoOrdenDef {
  label: string
  /** Valor comparable del campo para esta obra; null se trata como "sin dato" y va siempre al final */
  valor: (obra: ObraConRelaciones) => string | number | null
}

// Jerarquía de negocio (no alfabética): proyecto -> ejecución -> pausada -> finalizada
const ESTADO_RANGO: Record<EstadoObra, number> = {
  en_proyecto: 0,
  en_ejecucion: 1,
  pausada: 2,
  finalizada: 3,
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
    valor: obra => obra.creado_en,
  },
  estado: {
    label: 'Estado',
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
export function compararObras(a: ObraConRelaciones, b: ObraConRelaciones, criterios: CriterioOrden[]): number {
  for (const { campo, direccion } of criterios) {
    const def = CAMPOS_ORDEN[campo as CampoOrdenId]
    if (!def) continue
    const va = def.valor(a)
    const vb = def.valor(b)
    let cmp = compararValores(va, vb)
    if (va !== null && vb !== null && direccion === 'desc') cmp = -cmp
    if (cmp !== 0) return cmp
  }
  return 0
}

/** Descarta criterios con campos desconocidos (p. ej. uno eliminado en el futuro) */
export function sanitizarOrdenObras(criterios: CriterioOrden[] | undefined | null): CriterioOrden[] {
  return (criterios ?? []).filter(c => c.campo in CAMPOS_ORDEN && (c.direccion === 'asc' || c.direccion === 'desc'))
}
