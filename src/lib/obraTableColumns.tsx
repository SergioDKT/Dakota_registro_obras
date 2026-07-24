import type { ReactNode } from 'react'
import type { Obra, EstadoObra } from '../types/database'
import { formatDate } from './utils'
import { EstadoObraBadge, EstadoRegistroBadge, ComercialBadge } from '../components/ui/Badge'

export type ObraConRelaciones = Obra & {
  comerciales?: { nombre: string; rol: string; color: string | null } | null
  provincias?: { nombre: string } | null
  /** Conteo de visitas vía `visitas(count)` en el select (Supabase lo devuelve como array de un objeto). */
  visitas?: { count: number }[]
}

export type ColumnaObraId = 'provincia' | 'comercial' | 'fecha_visita' | 'fecha_registro' | 'estado' | 'estado_registro' | 'promotora' | 'constructora'

interface ColumnaObraDef {
  label: string
  cellClassName?: string
  render: (obra: ObraConRelaciones) => ReactNode
}

export const COLUMNAS_OBRA: Record<ColumnaObraId, ColumnaObraDef> = {
  provincia: {
    label: 'Provincia',
    cellClassName: 'text-[13px] text-[var(--color-text)] whitespace-nowrap',
    render: obra => obra.provincias?.nombre ?? obra.provincia_codigo,
  },
  comercial: {
    label: 'Comercial',
    cellClassName: 'whitespace-nowrap',
    render: obra =>
      obra.comerciales?.nombre
        ? <ComercialBadge nombre={obra.comerciales.nombre} rol={obra.comerciales.rol as 'comercial' | 'admin'} color={obra.comerciales.color} />
        : <span className="text-[13px] text-[var(--color-muted)]">—</span>,
  },
  fecha_visita: {
    label: 'Fecha visita',
    cellClassName: 'text-[13px] text-[var(--color-text)] whitespace-nowrap',
    render: obra => formatDate(obra.fecha_visita),
  },
  fecha_registro: {
    label: 'Fecha de registro',
    cellClassName: 'text-[13px] text-[var(--color-text)] whitespace-nowrap',
    render: obra => formatDate(obra.creado_en),
  },
  estado: {
    label: 'Estado',
    cellClassName: 'whitespace-nowrap',
    render: obra => <EstadoObraBadge estado={obra.estado_obra as EstadoObra} />,
  },
  estado_registro: {
    label: 'Estado del registro',
    cellClassName: 'whitespace-nowrap',
    render: obra => <EstadoRegistroBadge estado={obra.estado_registro} />,
  },
  promotora: {
    label: 'Promotora',
    cellClassName: 'text-[13px] text-[var(--color-text)] whitespace-nowrap',
    render: obra => obra.promotora ?? '—',
  },
  constructora: {
    label: 'Constructora',
    cellClassName: 'text-[13px] text-[var(--color-text)] whitespace-nowrap',
    render: obra => obra.constructora ?? '—',
  },
}

/** Orden por defecto cuando el usuario no ha guardado ninguna preferencia */
export const COLUMNAS_OBRA_ORDEN_DEFECTO: ColumnaObraId[] = ['provincia', 'comercial', 'fecha_visita', 'fecha_registro', 'estado']

/**
 * Valida y normaliza una lista de ids de columnas guardada en preferencias:
 * descarta ids desconocidos (p. ej. una columna eliminada en el futuro) y
 * cae al orden por defecto si el resultado queda vacío.
 */
export function sanitizarColumnasObra(ids: string[] | undefined | null): ColumnaObraId[] {
  const validas = (ids ?? []).filter((id): id is ColumnaObraId => id in COLUMNAS_OBRA)
  return validas.length > 0 ? validas : COLUMNAS_OBRA_ORDEN_DEFECTO
}
