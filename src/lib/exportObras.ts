import type { ObraConRelaciones } from './obraTableColumns'
import type { PeriodoValue } from './periodo'
import { aInputDate } from './periodo'
import { estadoObraIconMap, ESTADO_REGISTRO_LABEL } from './estadoObra'
import { filasACsv } from './csv'
import { formatDate } from './utils'

export type CampoFechaExport = 'creado_en' | 'fecha_visita'

/** Criterios del modal de exportación. Sets vacíos = "todos" (mismo convenio que los filtros del panel analítico). */
export interface ExportFiltros {
  periodo: PeriodoValue
  campoFecha: CampoFechaExport
  comerciales: Set<string>
  provincias: Set<string>
  estados: Set<string>
}

export function filtrarObrasExport(obras: ObraConRelaciones[], filtros: ExportFiltros): ObraConRelaciones[] {
  const { periodo, campoFecha, comerciales, provincias, estados } = filtros
  return obras.filter(obra => {
    if (periodo.modo !== 'todo') {
      const valorFecha = obra[campoFecha]
      // Al filtrar por fecha de visita, las obras sin visita registrada quedan fuera.
      if (!valorFecha) return false
      const t = new Date(valorFecha).getTime()
      if (t < periodo.inicio.getTime() || t > periodo.fin.getTime()) return false
    }
    if (comerciales.size > 0 && !comerciales.has(obra.comercial_id)) return false
    if (provincias.size > 0 && !provincias.has(obra.provincia_codigo)) return false
    if (estados.size > 0 && !estados.has(obra.estado_obra ?? '')) return false
    return true
  })
}

function labelEstadoObra(estado: string | null): string {
  if (!estado) return ''
  return estadoObraIconMap[estado as keyof typeof estadoObraIconMap]?.label ?? estado
}

/** CSV con el set fijo de columnas de obra (escapado y BOM UTF-8 los pone `filasACsv`). */
export function obrasACsv(obras: ObraConRelaciones[]): string {
  const cabeceras = [
    'Nombre de obra',
    'Referencia',
    'Provincia',
    'Dirección',
    'Código postal',
    'Comercial',
    'Estado de obra',
    'Estado del registro',
    'Motivo del estado del registro',
    'Importe ofertado (€)',
    'Importe ganado (€)',
    'Fecha de registro',
    'Fecha de visita',
    'Promotora',
    'Constructora',
    'Jefe de obra',
    'Contacto',
    'Productos prescritos',
    'Plazo de ejecución',
    'Almacén sugerido',
    'Notas',
  ]
  const filas = obras.map(o => [
    o.nombre_obra,
    o.referencia ?? '',
    o.provincias?.nombre ?? o.provincia_codigo,
    o.direccion ?? '',
    o.codigo_postal ?? '',
    o.comerciales?.nombre ?? '',
    labelEstadoObra(o.estado_obra),
    ESTADO_REGISTRO_LABEL[o.estado_registro] ?? o.estado_registro,
    o.motivo_registro ?? '',
    // Coma decimal y sin separador de miles: así Excel en español lo lee como número.
    o.importe_ofertado?.toString().replace('.', ',') ?? '',
    o.importe_ganado?.toString().replace('.', ',') ?? '',
    formatDate(o.creado_en),
    formatDate(o.fecha_visita),
    o.promotora ?? '',
    o.constructora ?? '',
    o.jefe_obra ?? '',
    o.contacto ?? '',
    o.productos_prescritos ?? '',
    o.plazo_ejecucion ?? '',
    o.almacen_sugerido ?? '',
    o.notas ?? '',
  ])
  return filasACsv(cabeceras, filas)
}

export function nombreArchivoExportObras(periodo: PeriodoValue): string {
  const hoy = aInputDate(new Date())
  if (periodo.modo === 'todo') return `obras_todo_${hoy}.csv`
  if (periodo.modo === 'personalizado') return `obras_personalizado_${aInputDate(periodo.inicio)}_${aInputDate(periodo.fin)}.csv`
  return `obras_${periodo.modo}_${hoy}.csv`
}
