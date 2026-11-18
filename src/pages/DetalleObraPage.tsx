import { useState, useEffect, useCallback, lazy, Suspense } from 'react'
import { useParams, useNavigate, useLocation, useSearchParams } from 'react-router-dom'
import { ArrowLeft, Edit2, MapPin, User, Calendar, Phone, Package, Clock, Warehouse, FileText, ClipboardList, CheckCircle, Save, X, Trash2, AlertTriangle, Upload, Building2, HardHat, Euro } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../hooks/useAuthContext'
import type { Obra, EstadoObra, EstadoRegistro, ObraUpdate } from '../types/database'
import { formatDate, comprimirFoto, formatEuros, parseImporte } from '../lib/utils'
import { geocodeObra } from '../lib/geocode'
import { Layout, PageHeader } from '../components/Layout'
import { Select } from '../components/ui/Select'
import { Textarea } from '../components/ui/Textarea'
import { Input } from '../components/ui/Input'
import { Button } from '../components/ui/Button'
import { Card, CardBody } from '../components/ui/Card'
import { EstadoObraBadge, EstadoRegistroBadge, ComercialBadge } from '../components/ui/Badge'
import { ESTADO_REGISTRO_LABEL } from '../lib/estadoObra'
import { PageSpinner } from '../components/ui/Spinner'
import { VisitasSection } from '../components/VisitasSection'

const LeafletObraMap = lazy(() => import('../components/LeafletObraMap').then(m => ({ default: m.LeafletObraMap })))

type ObraCompleta = Obra & {
  comerciales: { nombre: string; email: string; rol: string; color: string | null } | null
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
  const location = useLocation()
  const [searchParams, setSearchParams] = useSearchParams()
  const { comercial, isAdmin, provincias } = useAuth()

  const goBack = () => (location.key !== 'default' ? navigate(-1) : navigate('/obras'))

  const [obra, setObra] = useState<ObraCompleta | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [editing, setEditing] = useState(false)
  const [editForm, setEditForm] = useState<Partial<Obra>>({})
  const [editFoto, setEditFoto] = useState<File | null>(null)
  const [editFotoPreview, setEditFotoPreview] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  // Los importes se editan como texto ("12.500,50") y se convierten a número al guardar.
  const [importes, setImportes] = useState({ ofertado: '', ganado: '' })
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const fetchObra = useCallback(async () => {
    if (!id) return
    setLoading(true)
    const { data, error: err } = await supabase
      .from('obras')
      .select('*, comerciales(nombre, email, rol, color), provincias(nombre)')
      .eq('id', id)
      .single()

    if (err) setError('No se encontró la obra.')
    else setObra(data as unknown as ObraCompleta)
    setLoading(false)
  }, [id])

  useEffect(() => {
    function cargarObra() { fetchObra() }
    cargarObra()
  }, [fetchObra])

  const canEdit = obra ? (isAdmin || obra.comercial_id === comercial?.id) : false

  const startEdit = () => {
    if (!obra) return
    setEditForm({
      nombre_obra: obra.nombre_obra,
      jefe_obra: obra.jefe_obra,
      promotora: obra.promotora,
      constructora: obra.constructora,
      direccion: obra.direccion,
      codigo_postal: obra.codigo_postal,
      contacto: obra.contacto,
      productos_prescritos: obra.productos_prescritos,
      plazo_ejecucion: obra.plazo_ejecucion,
      almacen_sugerido: obra.almacen_sugerido,
      notas: obra.notas,
      estado_obra: obra.estado_obra,
      estado_registro: obra.estado_registro,
      motivo_registro: obra.motivo_registro,
      // Solo un admin puede corregir la provincia (p. ej. una obra dada de alta en la provincia equivocada).
      ...(isAdmin && { provincia_codigo: obra.provincia_codigo }),
    })
    setImportes({
      ofertado: obra.importe_ofertado?.toString().replace('.', ',') ?? '',
      ganado: obra.importe_ganado?.toString().replace('.', ',') ?? '',
    })
    setEditing(true)
  }

  const cancelEdit = () => { setEditing(false); setSaveError(null); setEditForm({});setEditFoto(null); setEditFotoPreview(null) }

  // Entrada directa en modo edición desde el preview del listado (?editar=1).
  // Envuelto en una función nombrada (mismo patrón que el fetch de arriba) para
  // que el lint de efectos no confunda esto con un setState síncrono suelto.
  useEffect(() => {
    function aplicarEditarDesdeUrl() {
      if (!obra || !canEdit || editing || searchParams.get('editar') !== '1') return
      startEdit()
      setSearchParams(prev => {
        const next = new URLSearchParams(prev)
        next.delete('editar')
        return next
      }, { replace: true })
    }
    aplicarEditarDesdeUrl()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [obra, canEdit])

  const handleEditFoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const compressed = await comprimirFoto(file)
    setEditFoto(compressed)
    setEditFotoPreview(URL.createObjectURL(compressed))
  }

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
    if (!id || !comercial) return
    const esGanada = editForm.estado_registro === 'ganada'
    const importe_ofertado = parseImporte(importes.ofertado)
    // El importe ganado solo tiene sentido en obras ganadas: en otro estado se borra.
    const importe_ganado = esGanada ? parseImporte(importes.ganado) : null
    if (Number.isNaN(importe_ofertado) || Number.isNaN(importe_ganado)) {
      setSaveError('Revisa los importes: escribe un número válido, p. ej. 12.500,50')
      return
    }
    setSaving(true)
    setSaveError(null)

    let foto_url = editForm.foto_url ?? null
    if (editFoto) {
      const path = `${comercial.id}/${Date.now()}.jpg`
      const { error: uploadErr } = await supabase.storage
        .from('fotos-obras')
        .upload(path, editFoto, { upsert: false })
      if (!uploadErr) {
        const { data: urlData } = supabase.storage.from('fotos-obras').getPublicUrl(path)
        foto_url = urlData.publicUrl
      }
    }

    // Si cambió la dirección, el CP o la provincia, re-geocodificar (best-effort).
    const coordsUpdate: Pick<ObraUpdate, 'latitud' | 'longitud'> = {}
    const dirChanged = (editForm.direccion ?? '') !== (obra?.direccion ?? '')
    const cpChanged = (editForm.codigo_postal ?? '') !== (obra?.codigo_postal ?? '')
    const provChanged = editForm.provincia_codigo != null && editForm.provincia_codigo !== obra?.provincia_codigo
    if (dirChanged || cpChanged || provChanged) {
      const coords = await geocodeObra({
        nombre_obra: editForm.nombre_obra ?? obra?.nombre_obra ?? null,
        direccion: editForm.direccion,
        codigo_postal: editForm.codigo_postal,
        provincia_nombre: provChanged
          ? provincias.find(p => p.codigo === editForm.provincia_codigo)?.nombre ?? null
          : obra?.provincias?.nombre ?? null,
      })
      coordsUpdate.latitud = coords?.lat ?? null
      coordsUpdate.longitud = coords?.lng ?? null
    }

    const { error: err } = await supabase.from('obras').update({ ...editForm, ...coordsUpdate, foto_url, importe_ofertado, importe_ganado } as ObraUpdate).eq('id', id)
    if (err) {
      setSaveError('No se pudieron guardar los cambios: ' + err.message)
    } else {
      await fetchObra()
      setEditing(false)
      setEditForm({})
      setEditFoto(null)
      setEditFotoPreview(null)
    }
    setSaving(false)
  }

  if (loading) return <Layout><PageSpinner /></Layout>

  if (error || !obra) {
    return (
      <Layout>
        <div className="text-center py-16">
          <p className="text-[var(--color-text-secondary)]">{error ?? 'Obra no encontrada.'}</p>
          <Button variant="ghost" onClick={() => goBack()} className="mt-4">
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

  return (
    <Layout>
      <PageHeader
        title={obra.nombre_obra}
        subtitle={obra.provincias?.nombre}
        action={
          <div className="flex gap-2">
            <Button variant="ghost" size="sm" onClick={() => goBack()}>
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

      {saveError && (
        <div className="mb-5 rounded-[var(--radius-md)] bg-[var(--color-error-bg)] border border-red-200 px-4 py-3 text-sm text-[var(--color-error)]">
          {saveError}
        </div>
      )}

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
                  <Input label="Promotora" value={editForm.promotora ?? ''} onChange={e => setEditForm(f => ({ ...f, promotora: e.target.value }))} />
                  <Input label="Constructora" value={editForm.constructora ?? ''} onChange={e => setEditForm(f => ({ ...f, constructora: e.target.value }))} />
                  <Input label="Dirección" value={editForm.direccion ?? ''} onChange={e => setEditForm(f => ({ ...f, direccion: e.target.value }))} className="sm:col-span-2" />
                  <Input label="Código postal" value={editForm.codigo_postal ?? ''} onChange={e => setEditForm(f => ({ ...f, codigo_postal: e.target.value }))} maxLength={5} />
                  {isAdmin && (
                    <Select label="Provincia" value={editForm.provincia_codigo ?? ''} onChange={e => setEditForm(f => ({ ...f, provincia_codigo: e.target.value }))}>
                      {provincias.map(p => <option key={p.codigo} value={p.codigo}>{p.nombre}</option>)}
                    </Select>
                  )}
                </>
              ) : (
                <>
                  <Field icon={MapPin} label="Dirección" value={[obra.direccion, obra.codigo_postal, obra.provincias?.nombre].filter(Boolean).join(', ')} />
                  <Field icon={User} label="Jefe / encargado" value={obra.jefe_obra} />
                  <Field icon={Phone} label="Contacto" value={obra.contacto} />
                  <Field icon={Building2} label="Promotora" value={obra.promotora} />
                  <Field icon={HardHat} label="Constructora" value={obra.constructora} />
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
                  <Select label="Estado de la obra" value={editForm.estado_obra ?? ''} onChange={e => setEditForm(f => ({ ...f, estado_obra: e.target.value as EstadoObra }))}>
                    <option value="">Sin especificar</option>
                    {ESTADO_OBRA_OPTS.map(v => <option key={v} value={v}>{estadoLabels[v]}</option>)}
                  </Select>
                  <Input
                    label="Importe ofertado (€)"
                    inputMode="decimal"
                    placeholder="Ej: 12.500,00"
                    value={importes.ofertado}
                    onChange={e => setImportes(i => ({ ...i, ofertado: e.target.value }))}
                  />
                  <div className="sm:col-span-2">
                    <Textarea label="Notas" value={editForm.notas ?? ''} onChange={e => setEditForm(f => ({ ...f, notas: e.target.value }))} rows={3} />
                  </div>
                  <Select label="Estado del registro" value={editForm.estado_registro ?? ''} onChange={e => setEditForm(f => ({ ...f, estado_registro: e.target.value as EstadoRegistro }))}>
                    {ESTADO_REGISTRO_OPTS.map(v => <option key={v} value={v}>{ESTADO_REGISTRO_LABEL[v]}</option>)}
                  </Select>
                  <Input
                    label="Importe ganado (€)"
                    inputMode="decimal"
                    placeholder="Importe final de la obra"
                    disabled={editForm.estado_registro !== 'ganada'}
                    value={editForm.estado_registro === 'ganada' ? importes.ganado : ''}
                    onChange={e => setImportes(i => ({ ...i, ganado: e.target.value }))}
                    hint={editForm.estado_registro === 'ganada'
                      ? 'Puede ser mayor o menor que el importe ofertado.'
                      : 'Para indicar el importe ganado, cambia el estado del registro a «Obra ganada».'}
                    className="disabled:bg-[var(--color-bg)] disabled:cursor-not-allowed disabled:opacity-60"
                  />
                  <div className="sm:col-span-2">
                    <Textarea
                      label="Motivo del estado del registro"
                      placeholder="Por qué se ha ganado o perdido la obra"
                      value={editForm.motivo_registro ?? ''}
                      onChange={e => setEditForm(f => ({ ...f, motivo_registro: e.target.value }))}
                      rows={3}
                    />
                  </div>
                </>
              ) : (
                <>
                  <Field icon={Package} label="Productos prescritos" value={obra.productos_prescritos} />
                  <Field icon={Clock} label="Plazo de ejecución" value={obra.plazo_ejecucion} />
                  <Field icon={Warehouse} label="Almacén sugerido" value={obra.almacen_sugerido} />
                  <Field icon={FileText} label="Notas" value={obra.notas} />
                  <Field icon={Euro} label="Importe ofertado" value={formatEuros(obra.importe_ofertado)} />
                  {obra.estado_registro === 'ganada' && (
                    <Field icon={Euro} label="Importe ganado" value={formatEuros(obra.importe_ganado)} />
                  )}
                  <Field icon={ClipboardList} label="Motivo del estado del registro" value={obra.motivo_registro} />
                </>
              )}
            </CardBody>
          </Card>

          {/* Visitas */}
          {!editing && <VisitasSection obraId={obra.id} canEdit={canEdit} onVisitasChange={fetchObra} />}

          {/* Ubicación en calles reales (solo si la dirección se pudo geocodificar) */}
          {!editing && obra.latitud != null && obra.longitud != null && (
            <Card>
              <div className="px-5 py-3 border-b border-[var(--color-border)]">
                <h2 className="text-sm font-semibold text-[var(--color-text)] uppercase tracking-wide">Ubicación</h2>
              </div>
              <CardBody>
                <Suspense fallback={<PageSpinner />}>
                  <LeafletObraMap
                    obras={[{ id: obra.id, nombre_obra: obra.nombre_obra, provincia_codigo: obra.provincia_codigo, latitud: obra.latitud, longitud: obra.longitud }]}
                    onObraClick={() => {}}
                    height={300}
                  />
                </Suspense>
              </CardBody>
            </Card>
          )}

          {/* Foto */}
          {(obra.foto_url || editing) && (
            <Card>
              <div className="px-5 py-3 border-b border-[var(--color-border)]">
                <h2 className="text-sm font-semibold text-[var(--color-text)] uppercase tracking-wide">Foto</h2>
              </div>
              <CardBody>
                {editing ? (
                  <div className="space-y-3">
                    {(editFotoPreview ?? obra.foto_url) && (
                      <img
                        src={editFotoPreview ?? obra.foto_url!}
                        alt="Foto de la obra"
                        className="rounded-[var(--radius-md)] max-h-60 w-auto object-cover border border-[var(--color-border)]"
                      />
                    )}
                    <label className="flex flex-col items-center justify-center gap-2 rounded-[var(--radius-md)] border-2 border-dashed border-[var(--color-border)] px-4 py-5 text-sm text-[var(--color-muted)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] transition-colors">
                      <Upload className="h-5 w-5" strokeWidth={1.5} />
                      <span>{obra.foto_url ? 'Cambiar foto' : 'Subir foto'}</span>
                      <input type="file" accept="image/*" className="hidden" onChange={handleEditFoto} />
                    </label>
                  </div>
                ) : (
                  <a href={obra.foto_url!} target="_blank" rel="noreferrer">
                    <img
                      src={obra.foto_url!}
                      alt="Foto de la obra"
                      className="rounded-[var(--radius-md)] max-h-80 w-auto object-cover border border-[var(--color-border)]"
                    />
                  </a>
                )}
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
              {obra.referencia && (
                <div>
                  <p className="text-xs text-[var(--color-muted)] mb-1">Referencia</p>
                  <span className="font-mono text-sm font-semibold text-[var(--color-text)]">{obra.referencia}</span>
                </div>
              )}
              <div>
                <p className="text-xs text-[var(--color-muted)] mb-1">Registrado por</p>
                {obra.comerciales
                  ? <ComercialBadge nombre={obra.comerciales.nombre} rol={obra.comerciales.rol as 'comercial' | 'admin'} color={obra.comerciales.color} />
                  : <span className="text-sm text-[var(--color-muted)]">—</span>
                }
              </div>
              <Field icon={Calendar} label="Fecha de registro" value={formatDate(obra.creado_en)} />
              {obra.actualizado_en !== obra.creado_en && (
                <Field icon={CheckCircle} label="Última actualización" value={formatDate(obra.actualizado_en)} />
              )}
              <div className="space-y-2">
                <p className="text-xs text-[var(--color-muted)]">Estado de la obra</p>
                <EstadoObraBadge estado={obra.estado_obra as EstadoObra | null} />
              </div>
              <div className="space-y-2">
                <p className="text-xs text-[var(--color-muted)]">Estado del registro</p>
                <EstadoRegistroBadge estado={obra.estado_registro} />
              </div>
            </CardBody>
          </Card>
        </div>
      </div>
    </Layout>
  )
}
