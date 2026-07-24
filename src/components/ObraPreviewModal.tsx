import type { ComponentType } from 'react'
import { useNavigate } from 'react-router-dom'
import { MapPin, User, Phone, Package, Clock, Warehouse, Calendar, FileText, ExternalLink, Edit2, Building2, HardHat } from 'lucide-react'
import { useAuth } from '../hooks/useAuthContext'
import type { EstadoObra } from '../types/database'
import type { ObraConRelaciones } from '../lib/obraTableColumns'
import { formatDate } from '../lib/utils'
import { Modal, type ModalOrigin } from './ui/Modal'
import { Button } from './ui/Button'
import { ComercialBadge, EstadoObraBadge } from './ui/Badge'

interface ObraPreviewModalProps {
  obra: ObraConRelaciones
  onClose: () => void
  origin?: ModalOrigin
}

function Field({ icon: Icon, label, value }: { icon: ComponentType<{ className?: string }>; label: string; value?: string | null }) {
  if (!value) return null
  return (
    <div className="flex gap-3">
      <Icon className="h-4 w-4 text-[var(--color-muted)] mt-0.5 shrink-0" />
      <div className="min-w-0">
        <p className="text-[12px] text-[var(--color-muted)] mb-0.5">{label}</p>
        <p className="text-[13px] text-[var(--color-text)] whitespace-pre-wrap">{value}</p>
      </div>
    </div>
  )
}

/**
 * Vista rápida de solo lectura al pulsar una obra del listado (estilo Notion:
 * clic → preview, sin navegar todavía). Renderiza desde la fila ya cargada en
 * `ObrasListPage` — sin fetch propio, apertura instantánea. Sin mini-mapa
 * (el chunk de Leaflet no se justifica para un vistazo rápido) ni edición
 * (eso vive en la ficha completa).
 */
export function ObraPreviewModal({ obra, onClose, origin }: ObraPreviewModalProps) {
  const navigate = useNavigate()
  const { comercial, isAdmin } = useAuth()
  const canEdit = isAdmin || obra.comercial_id === comercial?.id

  const direccion = [obra.direccion, obra.codigo_postal, obra.provincias?.nombre].filter(Boolean).join(', ')
  const nVisitas = obra.visitas?.[0]?.count ?? 0

  return (
    <Modal
      title={obra.nombre_obra}
      onClose={onClose}
      origin={origin}
      panelClassName="max-w-lg"
      footer={
        <>
          {canEdit && (
            <Button variant="secondary" size="sm" onClick={() => navigate(`/obras/${obra.id}?editar=1`)}>
              <Edit2 className="h-4 w-4" />
              Editar
            </Button>
          )}
          <Button size="sm" onClick={() => navigate(`/obras/${obra.id}`)}>
            <ExternalLink className="h-4 w-4" />
            Abrir ficha completa
          </Button>
        </>
      }
    >
      <div className="flex flex-wrap items-center gap-2 mb-4">
        {obra.comerciales?.nombre && (
          <ComercialBadge nombre={obra.comerciales.nombre} rol={obra.comerciales.rol as 'comercial' | 'admin'} color={obra.comerciales.color} />
        )}
        <EstadoObraBadge estado={obra.estado_obra as EstadoObra} />
      </div>

      <div className="space-y-4">
        <Field icon={MapPin} label="Dirección" value={direccion} />
        <Field icon={User} label="Jefe / encargado" value={obra.jefe_obra} />
        <Field icon={Phone} label="Contacto" value={obra.contacto} />
        <Field icon={Building2} label="Promotora" value={obra.promotora} />
        <Field icon={HardHat} label="Constructora" value={obra.constructora} />
        <Field icon={Package} label="Productos prescritos" value={obra.productos_prescritos} />
        <Field icon={Clock} label="Plazo de ejecución" value={obra.plazo_ejecucion} />
        <Field icon={Warehouse} label="Almacén sugerido" value={obra.almacen_sugerido} />
        <Field icon={Calendar} label="Última visita" value={obra.fecha_visita ? `${formatDate(obra.fecha_visita)}${nVisitas > 1 ? ` · ${nVisitas} visitas` : ''}` : null} />
        <Field icon={FileText} label="Notas" value={obra.notas} />
      </div>

      {obra.foto_url && (
        <img
          src={obra.foto_url}
          alt="Foto de la obra"
          className="mt-4 rounded-[var(--radius-md)] max-h-60 w-auto object-cover border border-[var(--color-border)]"
        />
      )}
    </Modal>
  )
}
