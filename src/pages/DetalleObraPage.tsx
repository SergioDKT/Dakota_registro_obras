import { useState, useEffect, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, Edit2, MapPin, User, Calendar, Phone, Package, Clock, Warehouse, FileText, CheckCircle, Save, X, Trash2, AlertTriangle } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../hooks/useAuth'
import type { Obra, EstadoObra, EstadoRegistro, ObraUpdate } from '../types/database'
import { formatDate } from '../lib/utils'
import { Layout, PageHeader } from '../components/Layout'
import { Select } from '../components/ui/Select'
import { Textarea } from '../components/ui/Textarea'
import { Input } from '../components/ui/Input'
import { Button } from '../components/ui/Button'
import { Card, CardBody } from '../components/ui/Card'
import { EstadoObraBadge, EstadoRegistroBadge } from '../components/ui/Badge'
import { PageSpinner } from '../components/ui/Spinner'

type ObraCompleta = Obra & {
  comerciales: { nombre: string; email: string } | null
  provincias: { nombre: string } | null
}

function Field({ icon: Icon, label, value }: {
  icon?: React.ComponentType<{ className?: string }>
  label: string
  value?: string | null
}) {
  if (!value) return null
  return (
    <div className="flex gap-3">
      {Icon && (
        <div className="mt-0.5 shrink-0">
          <Icon className="h-4 w-4 text-[var(--color-muted)]" />
        </div>
      )}
      <div>
        <p className="text-xs text-[var(--color-muted)] mb-0.5">{label}</p>
        <p className="text-sm text-[var(--color-text)] whitespace-pre-wrap">{value}</p>
      </div>
    </div>
  )
}

export function DetalleObraPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { comercial, isAdmin } = useAuth()

  const [obra, setObra] = useState<ObraCompleta | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [editing, setEditing] = useState(false)
  const [editForm, setEditForm] = useState<Partial<Obra>>({})
  const [saving, setSaving] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const fetchObra = useCallback(async () => {
    if (!id) return
    setLoading(true)
    const { data, error: err } = await supabase
      .from('obras')
      .select('*, comerciales(nombre, email), provincias(nombre)')
      .eq('id', id)
      .single()

    if (err) setError('No se encontró la obra.')
    else setObra(data as unknown as ObraCompleta)
    setLoading(false)
  }, [id])

  useEffect(() => { fetchObra() }, [fetchObra])

  const canEdit = obra ? (isAdmin || obra.comercial_id === comercial?.id) : false

  const startEdit = () => {
    if (!obra) return
    setEditForm({
      nombre_obra: obra.nombre_obra,
      jefe_obra: obra.jefe_obra,
      direccion: obra.direccion,
      codigo_postal: obra.codigo_postal,
      contacto: obra.contacto,
      productos_prescritos: obra.productos_prescritos,
      plazo_ejecucion: obra.plazo_ejecucion,
      almacen_sugerido: obra.almacen_sugerido,
      fecha_visita: obra.fecha_visita,
      notas: obra.notas,
      estado_obra: obra.estado_obra,
      estado_registro: obra.estado_registro,
    })
    setEditing(true)
  }

  const cancelEdit = () => { setEditing(false); setEditForm({}) }

  const handleDelete = async () => {
    if (!id) return
    setDeleting(true)
    const { error: err } = await supabase.from('obras').delete().eq('id', id)
    if (err) {
      setDeleting(false)
      setConfirmDelete(false)
      setError('No se pudo eliminar la obra: ' + err.message)
    } else {
      navigate('/obras', { replace: true })
    }
  }

  const saveEdit = async () => {
    if (!id) return
    setSaving(true)
    const { error: err } = await supabase.from('obras').update(editForm as ObraUpdate).eq('id', id)
    if (!err) {
      await fetchObra()
      setEditing(false)
      setEditForm({})
    }
    setSaving(false)
  }

  if (loading) return <Layout><PageSpinner /></Layout>

  if (error || !obra) {
    return (
      <Layout>
        <div className="text-center py-16">
          <p className="text-[var(--color-text-secondary)]">{error ?? 'Obra no encontrada.'}</p>
          <Button variant="ghost" onClick={() => navigate(-1)} className="mt-4">
            <ArrowLeft className="h-4 w-4" /> Volver
          </Button>
        </div>
      </Layout>
    )
  }

  const ESTADO_OBRA_OPTS: EstadoObra[] = ['en_proyecto', 'en_ejecucion', 'finalizada', 'pausada']
  const ESTADO_REGISTRO_OPTS: EstadoRegistro[] = ['activa', 'ganada', 'perdida']
  const estadoLabels: Record<EstadoObra, string> = {
    en_proyecto: 'En proyecto', en_ejecucion: 'En ejecución', finalizada: 'Finalizada', pausada: 'Pausada'
  }
  const registroLabels: Record<EstadoRegistro, string> = {
    activa: 'Activa', ganada: 'Ganada', perdida: 'Perdida'
  }

  return (
    <Layout>
      <PageHeader
        title={obra.nombre_obra}
        subtitle={obra.provincias?.nombre}
        action={
          <div className="flex gap-2">
            <Button variant="ghost" size="sm" onClick={() => navigate(-1)}>
              <ArrowLeft className="h-4 w-4" />
              <span className="hidden sm:inline">Volver</span>
            </Button>
            {isAdmin && !editing && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setConfirmDelete(true)}
                className="text-[var(--color-muted)] hover:text-[var(--color-error)] hover:bg-[var(--color-error-bg)]"
                aria-label="Eliminar obra"
              >
                <Trash2 className="h-4 w-4" />
                <span className="hidden sm:inline">Eliminar</span>
              </Button>
            )}
            {canEdit && !editing && (
              <Button size="sm" onClick={startEdit}>
                <Edit2 className="h-4 w-4" />
                <span className="hidden sm:inline">Editar</span>
              </Button>
            )}
            {editing && (
              <>
                <Button variant="secondary" size="sm" onClick={cancelEdit}>
                  <X className="h-4 w-4" /> Cancelar
                </Button>
                <Button size="sm" loading={saving} onClick={saveEdit}>
                  <Save className="h-4 w-4" /> Guardar
                </Button>
              </>
            )}
          </div>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Columna principal */}
        <div className="lg:col-span-2 space-y-5">
          {/* Datos principales */}
          <Card>
            <CardBody className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {editing ? (
                <>
                  <div className="sm:col-span-2">
                    <Input label="Nombre de la obra" value={editForm.nombre_obra ?? ''} onChange={e => setEditForm(f => ({ ...f, nombre_obra: e.target.value }))} required />
                  </div>
                  <Input label="Jefe / encargado" value={editForm.jefe_obra ?? ''} onChange={e => setEditForm(f => ({ ...f, jefe_obra: e.target.value }))} />
                  <Input label="Contacto" value={editForm.contacto ?? ''} onChange={e => setEditForm(f => ({ ...f, contacto: e.target.value }))} />
                  <Input label="Dirección" value={editForm.direccion ?? ''} onChange={e => setEditForm(f => ({ ...f, direccion: e.target.value }))} className="sm:col-span-2" />
                  <Input label="Código postal" value={editForm.codigo_postal ?? ''} onChange={e => setEditForm(f => ({ ...f, codigo_postal: e.target.value }))} maxLength={5} />
                </>
              ) : (
                <>
                  <Field icon={MapPin} label="Dirección" value={[obra.direccion, obra.codigo_postal, obra.provincias?.nombre].filter(Boolean).join(', ')} />
                  <Field icon={User} label="Jefe / encargado" value={obra.jefe_obra} />
                  <Field icon={Phone} label="Contacto" value={obra.contacto} />
                </>
              )}
            </CardBody>
          </Card>

          {/* Prescripción */}
          <Card>
            <div className="px-5 py-3 border-b border-[var(--color-border)]">
              <h2 className="text-sm font-semibold text-[var(--color-text)] uppercase tracking-wide">Prescripción</h2>
            </div>
            <CardBody className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {editing ? (
                <>
                  <div className="sm:col-span-2">
                    <Textarea label="Productos prescritos" value={editForm.productos_prescritos ?? ''} onChange={e => setEditForm(f => ({ ...f, productos_prescritos: e.target.value }))} rows={4} />
                  </div>
                  <Input label="Plazo de ejecución" value={editForm.plazo_ejecucion ?? ''} onChange={e => setEditForm(f => ({ ...f, plazo_ejecucion: e.target.value }))} />
                  <Input label="Almacén sugerido" value={editForm.almacen_sugerido ?? ''} onChange={e => setEditForm(f => ({ ...f, almacen_sugerido: e.target.value }))} />
                  <Input label="Fecha de visita" type="date" value={editForm.fecha_visita ?? ''} onChange={e => setEditForm(f => ({ ...f, fecha_visita: e.target.value }))} />
                  <Select label="Estado de la obra" value={editForm.estado_obra ?? ''} onChange={e => setEditForm(f => ({ ...f, estado_obra: e.target.value as EstadoObra }))}>
                    <option value="">Sin especificar</option>
                    {ESTADO_OBRA_OPTS.map(v => <option key={v} value={v}>{estadoLabels[v]}</option>)}
                  </Select>
                  <div className="sm:col-span-2">
                    <Textarea label="Notas" value={editForm.notas ?? ''} onChange={e => setEditForm(f => ({ ...f, notas: e.target.value }))} rows={3} />
                  </div>
                  {isAdmin && (
                    <Select label="Estado del registro" value={editForm.estado_registro ?? ''} onChange={e => setEditForm(f => ({ ...f, estado_registro: e.target.value as EstadoRegistro }))}>
                      {ESTADO_REGISTRO_OPTS.map(v => <option key={v} value={v}>{registroLabels[v]}</option>)}
                    </Select>
                  )}
                </>
              ) : (
                <>
                  <Field icon={Package} label="Productos prescritos" value={obra.productos_prescritos} />
                  <Field icon={Clock} label="Plazo de ejecución" value={obra.plazo_ejecucion} />
                  <Field icon={Warehouse} label="Almacén sugerido" value={obra.almacen_sugerido} />
                  <Field icon={Calendar} label="Fecha de visita" value={formatDate(obra.fecha_visita)} />
                  <Field icon={FileText} label="Notas" value={obra.notas} />
                </>
              )}
            </CardBody>
          </Card>

          {/* Foto */}
          {obra.foto_url && (
            <Card>
              <div className="px-5 py-3 border-b border-[var(--color-border)]">
                <h2 className="text-sm font-semibold text-[var(--color-text)] uppercase tracking-wide">Foto</h2>
              </div>
              <CardBody>
                <a href={obra.foto_url} target="_blank" rel="noreferrer">
                  <img
                    src={obra.foto_url}
                    alt="Foto de la obra"
                    className="rounded-[var(--radius-md)] max-h-80 w-auto object-cover border border-[var(--color-border)]"
                  />
                </a>
              </CardBody>
            </Card>
          )}
        </div>

        {/* Columna lateral */}
        <div className="space-y-5">
          {/* Panel de confirmación de borrado */}
          {confirmDelete && (
            <div className="rounded-[var(--radius-md)] border border-red-200 bg-[var(--color-error-bg)] p-4">
              <div className="flex gap-2 mb-3">
                <AlertTriangle className="h-4 w-4 text-[var(--color-error)] shrink-0 mt-0.5" strokeWidth={1.5} />
                <p className="text-[13px] font-medium text-[var(--color-error)]">
                  ¿Eliminar esta obra?
                </p>
              </div>
              <p className="text-[12px] text-[var(--color-text-secondary)] mb-4">
                Esta acción no se puede deshacer. Se eliminará permanentemente el registro de <strong>{obra?.nombre_obra}</strong>.
              </p>
              <div className="flex gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  fullWidth
                  onClick={() => setConfirmDelete(false)}
                  disabled={deleting}
                >
                  Cancelar
                </Button>
                <Button
                  variant="danger"
                  size="sm"
                  fullWidth
                  loading={deleting}
                  onClick={handleDelete}
                >
                  Eliminar
                </Button>
              </div>
            </div>
          )}
          {/* Metadatos */}
          <Card>
            <div className="px-5 py-3 border-b border-[var(--color-border)]">
              <h2 className="text-sm font-semibold text-[var(--color-text)] uppercase tracking-wide">Información</h2>
            </div>
            <CardBody className="space-y-4">
              <div>
                <p className="text-xs text-[var(--color-muted)] mb-1">Registrado por</p>
                <div className="flex items-center gap-2">
                  <div className="h-7 w-7 rounded-full bg-[var(--color-primary-muted)] flex items-center justify-center text-xs font-semibold text-[var(--color-primary)]">
                    {obra.comerciales?.nombre?.[0]?.toUpperCase() ?? '?'}
                  </div>
                  <span className="text-sm text-[var(--color-text)]">{obra.comerciales?.nombre ?? '—'}</span>
                </div>
              </div>
              <Field icon={Calendar} label="Fecha de registro" value={formatDate(obra.creado_en)} />
              {obra.actualizado_en !== obra.creado_en && (
                <Field icon={CheckCircle} label="Última actualización" value={formatDate(obra.actualizado_en)} />
              )}
              <div className="space-y-2">
                <p className="text-xs text-[var(--color-muted)]">Estado</p>
                <div className="flex flex-wrap gap-1.5">
                  <EstadoObraBadge estado={obra.estado_obra as EstadoObra | null} />
                  <EstadoRegistroBadge estado={obra.estado_registro} />
                </div>
              </div>
            </CardBody>
          </Card>
        </div>
      </div>
    </Layout>
  )
}
