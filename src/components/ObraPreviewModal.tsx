import { lazy, Suspense } from 'react'
import { useNavigate } from 'react-router-dom'
import { MapPin, User, Phone, Package, Clock, Warehouse, FileText, ArrowRight, Pencil, Building2, HardHat, CircleDot, BadgeCheck, ClipboardList } from 'lucide-react'
import { useAuth } from '../hooks/useAuthContext'
import type { EstadoObra } from '../types/database'
import type { ObraConRelaciones } from '../lib/obraTableColumns'
import { formatDate, formatEuros } from '../lib/utils'
import { Modal, type ModalOrigin } from './ui/Modal'
import { Button } from './ui/Button'
import { Card } from './ui/Card'
import { ComercialBadge } from './ui/Badge'
import { AccionesContacto, Field, FilaEstado, MotivoRegistro, RecorridoObra, RecorridoRegistro, Seccion } from './PiezasFicha'
import { VisitasSection } from './VisitasSection'

const LeafletObraMap = lazy(() => import('./LeafletObraMap').then(m => ({ default: m.LeafletObraMap })))

interface ObraPreviewModalProps {
  obra: ObraConRelaciones
  onClose: () => void
  origin?: ModalOrigin
}

/**
 * Vista rápida de solo lectura al pulsar una obra del listado (clic → vista previa, sin salir de la lista).
 * Se pinta desde la fila ya cargada, así que abre al instante; el mapa y las visitas llegan por detrás
 * (las visitas ya se precargan al apuntar a la fila). Editar y añadir visitas, en la ficha completa.
 */
export function ObraPreviewModal({ obra, onClose, origin }: ObraPreviewModalProps) {
  const navigate = useNavigate()
  const { comercial, isAdmin } = useAuth()
  const canEdit = isAdmin || obra.comercial_id === comercial?.id

  const direccion = [obra.direccion, obra.codigo_postal, obra.provincias?.nombre].filter(Boolean).join(', ')
  const hayPrescripcion = obra.productos_prescritos || obra.plazo_ejecucion || obra.almacen_sugerido || obra.notas

  return (
    <Modal
      title={obra.nombre_obra}
      onClose={onClose}
      origin={origin}
      panelClassName="max-w-4xl"
      footer={
        <>
          {canEdit && (
            <Button variant="secondary" size="sm" onClick={() => navigate(`/obras/${obra.id}?editar=1`)}>
              <Pencil className="h-3.5 w-3.5" /> Editar
            </Button>
          )}
          <Button size="sm" onClick={() => navigate(`/obras/${obra.id}`)}>
            Abrir ficha completa <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </>
      }
    >
      <div className="mb-6 flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 text-[13px] text-[var(--color-muted)]">
          <span className="font-mono text-[12px]">{obra.referencia}</span>
          <span className="inline-flex flex-wrap items-center gap-1.5">
            Registrada por
            {obra.comerciales ? <ComercialBadge nombre={obra.comerciales.nombre} rol={obra.comerciales.rol as 'comercial' | 'admin'} color={obra.comerciales.color} /> : <span>—</span>}
            el {formatDate(obra.creado_en)}
          </span>
        </div>
        <AccionesContacto contacto={obra.contacto} />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_260px] gap-6 items-start">
        <div className="min-w-0 flex flex-col gap-6">
          <Seccion titulo="Estado y seguimiento">
            <dl className="flex flex-col gap-2.5">
              <FilaEstado icon={CircleDot} label="Fase de la obra"><RecorridoObra estado={obra.estado_obra as EstadoObra | null} /></FilaEstado>
              <FilaEstado icon={BadgeCheck} label="Situación"><RecorridoRegistro estado={obra.estado_registro} /></FilaEstado>
              {obra.motivo_registro && (
                <FilaEstado icon={ClipboardList} label="Motivo"><MotivoRegistro estado={obra.estado_registro} motivo={obra.motivo_registro} /></FilaEstado>
              )}
            </dl>
          </Seccion>

          <Seccion titulo="Datos de la obra">
            <dl className="flex flex-col gap-2.5">
              <Field icon={MapPin} label="Dirección" value={direccion} />
              <Field icon={User} label="Jefe / encargado" value={obra.jefe_obra} enlace={obra.jefe_id && `/directorio/contactos/${obra.jefe_id}`} />
              <Field icon={Phone} label="Contacto" value={obra.contacto} mono />
              <Field icon={Building2} label="Promotora" value={obra.promotora} enlace={obra.promotora_id && `/directorio/empresas/${obra.promotora_id}`} />
              <Field icon={HardHat} label="Constructora" value={obra.constructora} enlace={obra.constructora_id && `/directorio/empresas/${obra.constructora_id}`} />
            </dl>
          </Seccion>

          {hayPrescripcion && (
            <Seccion titulo="Prescripción">
              <dl className="flex flex-col gap-2.5">
                <Field icon={Package} label="Productos prescritos" value={obra.productos_prescritos} />
                <Field icon={Clock} label="Plazo de ejecución" value={obra.plazo_ejecucion} />
                <Field icon={Warehouse} label="Almacén sugerido" value={obra.almacen_sugerido} />
                <Field icon={FileText} label="Notas" value={obra.notas} muted />
              </dl>
            </Seccion>
          )}
        </div>

        <div className="min-w-0 flex flex-col gap-4">
          {obra.foto_url && (
            <a href={obra.foto_url} target="_blank" rel="noreferrer">
              <img src={obra.foto_url} alt="Foto de la obra" className="w-full h-40 object-cover rounded-[var(--radius-lg)] shadow-[var(--shadow-low)]" />
            </a>
          )}
          {obra.latitud != null && obra.longitud != null && (
            // Solo para situarla: sin gestos, para que la rueda y el dedo muevan la ventana y no el mapa
            <Card inert className="overflow-hidden [&_.leaflet-container]:!rounded-none [&_.leaflet-control-zoom]:hidden">
              <Suspense fallback={<div className="h-40 bg-[var(--color-bg)]" />}>
                <LeafletObraMap
                  obras={[{ id: obra.id, nombre_obra: obra.nombre_obra, provincia_codigo: obra.provincia_codigo, latitud: obra.latitud, longitud: obra.longitud }]}
                  onObraClick={() => {}}
                  height={160}
                />
              </Suspense>
            </Card>
          )}
          {(obra.importe_ofertado != null || obra.importe_ganado != null) && (
            <Card>
              <dl className="p-4 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 text-[13px] tabular-nums">
                {obra.importe_ofertado != null && <><dt className="text-[var(--color-muted)]">Importe ofertado</dt><dd className="text-right font-medium">{formatEuros(obra.importe_ofertado)}</dd></>}
                {obra.importe_ganado != null && <><dt className="text-[var(--color-muted)]">Importe ganado</dt><dd className="text-right font-medium text-[var(--color-success-em)]">{formatEuros(obra.importe_ganado)}</dd></>}
              </dl>
            </Card>
          )}
          <VisitasSection key={obra.id} obraId={obra.id} canEdit={false} onVisitasChange={() => {}} />
        </div>
      </div>
    </Modal>
  )
}
