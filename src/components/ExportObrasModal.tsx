import { useMemo, useState } from 'react'
import { Download } from 'lucide-react'
import { useAuth } from '../hooks/useAuthContext'
import { calcularPeriodo, type PeriodoValue } from '../lib/periodo'
import { descargarCsv } from '../lib/csv'
import { avisar } from '../lib/avisos'
import { estadoObraIconMap } from '../lib/estadoObra'
import { colorDeComercial } from '../lib/paleta'
import type { ObraConRelaciones } from '../lib/obraTableColumns'
import {
  filtrarObrasExport,
  obrasACsv,
  nombreArchivoExportObras,
  type CampoFechaExport,
} from '../lib/exportObras'
import { Modal } from './ui/Modal'
import { Button } from './ui/Button'
import { Select } from './ui/Select'
import { MultiSelectFilter, type MultiSelectOption } from './ui/MultiSelectFilter'
import { Collapse } from './ui/Collapse'
import { PeriodoSelector } from './admin/PeriodoSelector'

interface ExportObrasModalProps {
  /** Todas las obras cargadas en el listado (sin los filtros de la página — el modal tiene los suyos). */
  obras: ObraConRelaciones[]
  onClose: () => void
}

const OPCIONES_ESTADO: MultiSelectOption[] = Object.entries(estadoObraIconMap).map(
  ([id, { label }]) => ({ id, nombre: label })
)

function SeccionLabel({ children }: { children: string }) {
  return <p className="text-[12px] font-medium text-[var(--color-muted)] mb-1.5">{children}</p>
}

/**
 * Modal de exportación a CSV del listado de obras: periodo (con campo de fecha
 * a elegir), comerciales (solo admin), provincias y estados. Filtra en memoria
 * sobre las obras ya cargadas (RLS ya limita lo visible por cada comercial) y
 * descarga con las utilidades de `lib/csv.ts`.
 */
export function ExportObrasModal({ obras, onClose }: ExportObrasModalProps) {
  const { isAdmin, provincias } = useAuth()

  const [periodo, setPeriodo] = useState<PeriodoValue>(() => calcularPeriodo('todo'))
  const [campoFecha, setCampoFecha] = useState<CampoFechaExport>('creado_en')
  const [comercialesSel, setComercialesSel] = useState<Set<string>>(new Set())
  const [provinciasSel, setProvinciasSel] = useState<Set<string>>(new Set())
  const [estadosSel, setEstadosSel] = useState<Set<string>>(new Set())

  const opcionesComerciales = useMemo<MultiSelectOption[]>(() => {
    const map = new Map<string, MultiSelectOption>()
    for (const o of obras) {
      if (!map.has(o.comercial_id)) {
        map.set(o.comercial_id, {
          id: o.comercial_id,
          nombre: o.comerciales?.nombre ?? 'Sin nombre',
          color: colorDeComercial(o.comerciales ? { rol: o.comerciales.rol, color: o.comerciales.color } : null),
        })
      }
    }
    return [...map.values()].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
  }, [obras])

  const opcionesProvincias = useMemo<MultiSelectOption[]>(() => {
    const map = new Map<string, MultiSelectOption>()
    for (const o of obras) {
      if (!map.has(o.provincia_codigo)) {
        map.set(o.provincia_codigo, { id: o.provincia_codigo, nombre: o.provincias?.nombre ?? o.provincia_codigo })
      }
    }
    return [...map.values()].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
  }, [obras])

  const showComercialFilter = isAdmin && opcionesComerciales.length > 1
  const showProvinciaFilter = provincias.length > 1 || isAdmin

  const obrasExport = useMemo(
    () =>
      filtrarObrasExport(obras, {
        periodo,
        campoFecha,
        comerciales: comercialesSel,
        provincias: provinciasSel,
        estados: estadosSel,
      }),
    [obras, periodo, campoFecha, comercialesSel, provinciasSel, estadosSel]
  )

  const exportar = () => {
    const archivo = nombreArchivoExportObras(periodo)
    descargarCsv(archivo, obrasACsv(obrasExport))
    avisar('ok', `${obrasExport.length} ${obrasExport.length === 1 ? 'obra exportada' : 'obras exportadas'}`, archivo)
    onClose()
  }

  return (
    <Modal
      title="Exportar CSV"
      onClose={onClose}
      panelClassName="max-w-2xl"
      footer={
        <>
          <p className="mr-auto text-[13px] text-[var(--color-muted)]">
            {obrasExport.length === 0
              ? 'Ninguna obra coincide con los filtros'
              : obrasExport.length === 1
                ? '1 obra se exportará'
                : `${obrasExport.length} obras se exportarán`}
          </p>
          <Button variant="secondary" size="sm" onClick={onClose}>
            Cancelar
          </Button>
          <Button size="sm" onClick={exportar} disabled={obrasExport.length === 0}>
            <Download className="h-4 w-4" />
            Exportar datos
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <div>
          <SeccionLabel>Periodo</SeccionLabel>
          <PeriodoSelector
            value={periodo}
            onChange={setPeriodo}
            contenidoFila={
              <Select
                label="Filtrar fecha por"
                labelClassName="text-[12px] font-medium text-[var(--color-muted)]"
                value={campoFecha}
                onChange={e => setCampoFecha(e.target.value as CampoFechaExport)}
                className="w-auto min-w-[180px]"
              >
                <option value="creado_en">Fecha de registro</option>
                <option value="fecha_visita">Fecha de visita</option>
              </Select>
            }
          />
          <Collapse open={periodo.modo !== 'todo' && campoFecha === 'fecha_visita'}>
            <p className="text-[12px] text-[var(--color-muted)]">
              Las obras sin fecha de visita quedan fuera del export.
            </p>
          </Collapse>
        </div>

        <div>
          <SeccionLabel>Filtros</SeccionLabel>
          <div className="tira flex flex-wrap gap-2">
            {showComercialFilter && (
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
            )}
            {showProvinciaFilter && (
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
            )}
            <MultiSelectFilter
              options={OPCIONES_ESTADO}
              selected={estadosSel}
              onChange={setEstadosSel}
              titulo="Estados"
              labelTodos="Todos los estados"
              nounSingular="estado"
              nounPlural="estados"
              searchPlaceholder="Buscar estado…"
            />
          </div>
        </div>
      </div>
    </Modal>
  )
}
