import { useState, useEffect, useCallback, lazy, Suspense } from 'react'
import { useParams, useNavigate, useLocation, useSearchParams } from 'react-router-dom'
import { ArrowLeft, MapPin, Pencil, Save, X, Trash2, AlertTriangle, Upload, User, Phone, Building2, HardHat, Package, Clock, Warehouse, FileText, CircleDot, BadgeCheck, ClipboardList, CalendarCheck, RefreshCw } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { subirFotoObra } from '../lib/fotos'
import { useAuth } from '../hooks/useAuthContext'
import type { Obra, EstadoObra, EstadoRegistro, ObraUpdate } from '../types/database'
import { formatDate, comprimirFoto, formatEuros, parseImporte } from '../lib/utils'
import { geocodeObra } from '../lib/geocode'
import { avisar } from '../lib/avisos'
import { leerCache } from '../lib/cacheDatos'
import { cargarObra, claveObra, precargarFicha, type ObraCompleta } from '../lib/datosObra'
import { Layout } from '../components/Layout'
import { Select } from '../components/ui/Select'
import { Textarea } from '../components/ui/Textarea'
import { Input } from '../components/ui/Input'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { EstadoRegistroBadge } from '../components/ui/Badge'
import { ESTADO_REGISTRO_LABEL } from '../lib/estadoObra'
import { SkeletonFicha } from '../components/ui/Skeleton'
import { AccionesContacto, Field, FilaEstado, MotivoRegistro, RecorridoObra, RecorridoRegistro, ReferenciaCopiable, Seccion } from '../components/PiezasFicha'
import { VisitasSection } from '../components/VisitasSection'
import { SelectorDirectorio } from '../components/directorio/SelectorDirectorio'
import { useDirectorio } from '../hooks/useDirectorio'
import { textoContacto } from '../lib/directorio'

const LeafletObraMap = lazy(() => import('../components/LeafletObraMap').then(m => ({ default: m.LeafletObraMap })))


/** La confirmación de borrado se pinta en la columna lateral, que en móvil queda al final: se lleva a la vista. */
const aLaVista = (el: HTMLElement | null) => { el?.scrollIntoView({ block: 'nearest' }) }

export function DetalleObraPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams, setSearchParams] = useSearchParams()
  const { comercial, isAdmin, provincias } = useAuth()

  const goBack = () => (location.key !== 'default' ? navigate(-1) : navigate('/obras'))

  // Prototipo: si la obra ya está en caché (visitada o precargada desde la lista) se pinta al instante
  const [obra, setObra] = useState<ObraCompleta | null>(() => (id ? leerCache<ObraCompleta>(claveObra(id)) ?? null : null))
  const [loading, setLoading] = useState(() => !(id && leerCache(claveObra(id))))
  const [error, setError] = useState<string | null>(null)
  const [editing, setEditing] = useState(false)
  const [editForm, setEditForm] = useState<Partial<Obra>>({})
  const { datos: directorio, recargar: recargarDirectorio } = useDirectorio()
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
    const enCache = leerCache<ObraCompleta>(claveObra(id))
    if (!enCache) setLoading(true)
    precargarFicha(id) // obra y visitas a la vez, no en cadena
    try {
      setObra(await cargarObra(id))
      setError(null)
    } catch {
      if (!enCache) setError('No se encontró la obra.')
    }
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
      jefe_id: obra.jefe_id,
      promotora: obra.promotora,
      promotora_id: obra.promotora_id,
      constructora: obra.constructora,
      constructora_id: obra.constructora_id,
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
      avisar('error', 'No se pudo eliminar la obra', err.message)
    } else {
      avisar('ok', 'Obra eliminada', obra?.nombre_obra)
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
    setSaveError(null)

    // Prototipo: guardado optimista. Se cierra la edición y se muestran los cambios al instante;
    // subir la foto, geolocalizar (puede tardar segundos) y guardar ocurren por detrás.
    // Si algo falla, vuelve el formulario con lo escrito y el error.
    const anterior = obra
    const form = { ...editForm }
    const foto = editFoto
    const fotoPreview = editFotoPreview
    const importesEscritos = { ...importes }
    const dirChanged = (form.direccion ?? '') !== (anterior?.direccion ?? '')
    const cpChanged = (form.codigo_postal ?? '') !== (anterior?.codigo_postal ?? '')
    const provChanged = form.provincia_codigo != null && form.provincia_codigo !== anterior?.provincia_codigo
    const nombreProvincia = provChanged ? provincias.find(p => p.codigo === form.provincia_codigo)?.nombre ?? null : anterior?.provincias?.nombre ?? null

    setObra(o => o && ({
      ...o,
      ...form,
      foto_url: fotoPreview ?? form.foto_url ?? o.foto_url,
      importe_ofertado,
      importe_ganado,
      provincias: nombreProvincia ? { nombre: nombreProvincia } : o.provincias,
    } as ObraCompleta))
    setEditing(false)
    setEditForm({})
    setEditFoto(null)
    setEditFotoPreview(null)
    setSaving(true)

    let foto_url = anterior?.foto_url ?? null
    if (foto) foto_url = (await subirFotoObra(foto, comercial.id)) ?? foto_url

    // Si cambió la dirección, el CP o la provincia, re-geocodificar (best-effort).
    const coordsUpdate: Pick<ObraUpdate, 'latitud' | 'longitud'> = {}
    if (dirChanged || cpChanged || provChanged) {
      const coords = await geocodeObra({
        nombre_obra: form.nombre_obra ?? anterior?.nombre_obra ?? null,
        direccion: form.direccion,
        codigo_postal: form.codigo_postal,
        provincia_nombre: nombreProvincia,
      })
      coordsUpdate.latitud = coords?.lat ?? null
      coordsUpdate.longitud = coords?.lng ?? null
    }

    const { error: err } = await supabase.from('obras').update({ ...form, ...coordsUpdate, foto_url, importe_ofertado, importe_ganado } as ObraUpdate).eq('id', id)
    if (err) {
      // Deshacer: volver a la obra anterior y reabrir la edición con lo escrito
      setObra(anterior)
      setEditForm(form)
      setEditFoto(foto)
      setEditFotoPreview(fotoPreview)
      setImportes(importesEscritos)
      setEditing(true)
      setSaveError('No se pudieron guardar los cambios: ' + err.message)
      avisar('error', 'No se pudieron guardar los cambios', 'Tus cambios siguen en el formulario.')
    } else {
      avisar('ok', 'Cambios guardados', form.nombre_obra ?? anterior?.nombre_obra)
      void fetchObra() // relaciones y coordenadas definitivas, por detrás
    }
    setSaving(false)
  }

  if (loading) return <Layout><SkeletonFicha /></Layout>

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

  const comercialAutor = obra.comerciales
  const provinciaNombre = obra.provincias?.nombre ?? obra.provincia_codigo
  const hayCoords = obra.latitud != null && obra.longitud != null
  const formatCoord = (n: number) => n.toFixed(4).replace('-', '−')

  return (
    <Layout>
      {/* Barra de acciones — prototipo Palermo: volver arriba a la izquierda; editar y eliminar a la derecha, a la misma altura */}
      <div className="flex items-center justify-between gap-3">
        <Button variant="ghost" onClick={() => goBack()} className="-ml-2.5">
          <ArrowLeft className="h-3.5 w-3.5" /> Volver
        </Button>
        <div className="flex items-center gap-2">
          {!editing && saving && (
            <span className="inline-flex items-center gap-1.5 text-[12px] text-[var(--color-muted)]" role="status">
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--color-primary)] motion-safe:animate-pulse" aria-hidden /> Guardando…
            </span>
          )}
          {!editing && isAdmin && (
            <Button variant="ghost" onClick={() => setConfirmDelete(true)} className="text-[var(--color-muted)] hover:text-[var(--color-error)] hover:bg-[var(--color-error-bg)]">
              <Trash2 className="h-3.5 w-3.5" /> Eliminar
            </Button>
          )}
          {!editing && canEdit && (
            <Button variant="secondary" onClick={startEdit} disabled={saving}>
              <Pencil className="h-3.5 w-3.5" /> Editar
            </Button>
          )}
          {editing && (
            <>
              <Button variant="secondary" onClick={cancelEdit}><X className="h-3.5 w-3.5" /> Cancelar</Button>
              <Button loading={saving} onClick={saveEdit}><Save className="h-3.5 w-3.5" /> Guardar</Button>
            </>
          )}
        </div>
      </div>

      {/* Cabecera (propuesta A, «Titular»): dónde está, el nombre en grande y cinco datos con su nombre */}
      <div className="titular mb-8 min-w-0">
        <p className="lugar">{[obra.direccion, provinciaNombre].filter(Boolean).join(', ')}</p>
        <Titulo texto={obra.nombre_obra} />
        <dl>
          <div><dt>Referencia</dt><dd><ReferenciaCopiable referencia={obra.referencia} /></dd></div>
          <div><dt>Situación</dt><dd><EstadoRegistroBadge estado={obra.estado_registro} /></dd></div>
          <div><dt>Fase de la obra</dt><dd>{obra.estado_obra ? estadoLabels[obra.estado_obra as EstadoObra] : <span>Sin indicar</span>}</dd></div>
          <div><dt>Comercial</dt><dd>{comercialAutor?.nombre ?? <span>Sin asignar</span>}</dd></div>
          <div><dt>Última visita</dt><dd>{obra.fecha_visita ? formatDate(obra.fecha_visita) : <span>Ninguna todavía</span>}</dd></div>
        </dl>
        {!editing && <AccionesContacto contacto={obra.contacto} className="mt-5 sm:hidden" />}
      </div>

      {saveError && (
        <div className="mb-6 flex items-center gap-2 rounded-[var(--radius-lg)] bg-[var(--color-error-bg)] px-4 py-3 text-[13px] text-[var(--color-error-em)]">
          <AlertTriangle className="h-4 w-4 shrink-0" /> {saveError}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_300px] gap-8 items-start">
        {/* Columna principal: secciones sin tarjeta, como la propuesta */}
        <div className="min-w-0 flex flex-col gap-8">
          <Seccion titulo="Datos de la obra">
            {editing ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <Input label="Nombre de la obra" value={editForm.nombre_obra ?? ''} onChange={e => setEditForm(f => ({ ...f, nombre_obra: e.target.value }))} required />
                </div>
                {/* Prototipo: del directorio; se guardan el enlace y su nombre y teléfono en los campos de texto */}
                <SelectorDirectorio tipo="empresa" tipoEmpresa="promotora" label="Promotora" datos={directorio} onCreado={recargarDirectorio}
                  valor={editForm.promotora_id ?? null} onChange={e => setEditForm(f => ({ ...f, promotora_id: e?.id ?? null, promotora: e?.nombre ?? null }))} />
                <SelectorDirectorio tipo="empresa" tipoEmpresa="constructora" label="Constructora" datos={directorio} onCreado={recargarDirectorio}
                  valor={editForm.constructora_id ?? null} onChange={e => setEditForm(f => ({ ...f, constructora_id: e?.id ?? null, constructora: e?.nombre ?? null }))} />
                <div className="sm:col-span-2">
                  <SelectorDirectorio tipo="contacto" label="Jefe de obra / encargado" datos={directorio} onCreado={recargarDirectorio}
                    empresaPreferida={editForm.constructora_id ?? null} valor={editForm.jefe_id ?? null}
                    onChange={c => setEditForm(f => ({ ...f, jefe_id: c?.id ?? null, jefe_obra: c?.nombre ?? null, contacto: c ? textoContacto(c) : null }))} />
                </div>
                <div className="sm:col-span-2">
                  <Input label="Dirección" value={editForm.direccion ?? ''} onChange={e => setEditForm(f => ({ ...f, direccion: e.target.value }))} />
                </div>
                <Input label="Código postal" inputMode="numeric" value={editForm.codigo_postal ?? ''} onChange={e => setEditForm(f => ({ ...f, codigo_postal: e.target.value }))} maxLength={5} />
                {isAdmin && (
                  <Select label="Provincia" value={editForm.provincia_codigo ?? ''} onChange={e => setEditForm(f => ({ ...f, provincia_codigo: e.target.value }))}>
                    {provincias.map(p => <option key={p.codigo} value={p.codigo}>{p.nombre}</option>)}
                  </Select>
                )}
              </div>
            ) : (
              <dl className="flex flex-col gap-2.5">
                <Field icon={MapPin} label="Dirección" value={[obra.direccion, obra.codigo_postal, obra.provincias?.nombre].filter(Boolean).join(', ')} />
                <Field icon={User} label="Jefe / encargado" value={obra.jefe_obra} enlace={obra.jefe_id && `/directorio/contactos/${obra.jefe_id}`} />
                <Field icon={Phone} label="Contacto" value={obra.contacto} mono />
                <Field icon={Building2} label="Promotora" value={obra.promotora} enlace={obra.promotora_id && `/directorio/empresas/${obra.promotora_id}`} />
                <Field icon={HardHat} label="Constructora" value={obra.constructora} enlace={obra.constructora_id && `/directorio/empresas/${obra.constructora_id}`} />
              </dl>
            )}
          </Seccion>

          <Seccion titulo="Prescripción">
            {editing ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <Textarea label="Productos prescritos" value={editForm.productos_prescritos ?? ''} onChange={e => setEditForm(f => ({ ...f, productos_prescritos: e.target.value }))} rows={4} />
                </div>
                <Input label="Plazo de ejecución" value={editForm.plazo_ejecucion ?? ''} onChange={e => setEditForm(f => ({ ...f, plazo_ejecucion: e.target.value }))} />
                <Input label="Almacén sugerido" value={editForm.almacen_sugerido ?? ''} onChange={e => setEditForm(f => ({ ...f, almacen_sugerido: e.target.value }))} />
                <div className="sm:col-span-2">
                  <Textarea label="Notas" value={editForm.notas ?? ''} onChange={e => setEditForm(f => ({ ...f, notas: e.target.value }))} rows={3} />
                </div>
              </div>
            ) : (
              <dl className="flex flex-col gap-2.5">
                <Field icon={Package} label="Productos prescritos" value={obra.productos_prescritos} />
                <Field icon={Clock} label="Plazo de ejecución" value={obra.plazo_ejecucion} />
                <Field icon={Warehouse} label="Almacén sugerido" value={obra.almacen_sugerido} />
                <Field icon={FileText} label="Notas" value={obra.notas} muted />
                {!obra.productos_prescritos && !obra.plazo_ejecucion && !obra.almacen_sugerido && !obra.notas && (
                  <p className="text-[13px] text-[var(--color-muted)]">Sin datos de prescripción todavía.</p>
                )}
              </dl>
            )}
          </Seccion>

          <Seccion titulo="Estado y seguimiento">
            {editing ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Select label="Fase de la obra" value={editForm.estado_obra ?? ''} onChange={e => setEditForm(f => ({ ...f, estado_obra: e.target.value as EstadoObra }))}>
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
                <Select label="Situación" value={editForm.estado_registro ?? ''} onChange={e => setEditForm(f => ({ ...f, estado_registro: e.target.value as EstadoRegistro }))}>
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
                    : 'Para indicar el importe ganado, cambia la situación a «Ganada».'}
                  className="disabled:bg-[var(--color-bg)] disabled:cursor-not-allowed disabled:opacity-60"
                />
                <div className="sm:col-span-2">
                  <Textarea
                    label="Motivo de la situación"
                    placeholder="Por qué se ha ganado o perdido la obra"
                    value={editForm.motivo_registro ?? ''}
                    onChange={e => setEditForm(f => ({ ...f, motivo_registro: e.target.value }))}
                    rows={3}
                  />
                </div>
              </div>
            ) : (
              <dl className="flex flex-col gap-2.5">
                <FilaEstado icon={CircleDot} label="Fase de la obra">
                  <RecorridoObra estado={obra.estado_obra as EstadoObra | null} />
                </FilaEstado>
                <FilaEstado icon={BadgeCheck} label="Situación">
                  <RecorridoRegistro estado={obra.estado_registro} />
                </FilaEstado>
                {obra.motivo_registro && (
                  <FilaEstado icon={ClipboardList} label="Motivo">
                    <MotivoRegistro estado={obra.estado_registro} motivo={obra.motivo_registro} />
                  </FilaEstado>
                )}
              </dl>
            )}
          </Seccion>

          {(obra.foto_url || editing) && (
            <Seccion titulo="Foto">
              {editing ? (
                <div className="flex flex-col gap-3">
                  {(editFotoPreview ?? obra.foto_url) && (
                    <img src={editFotoPreview ?? obra.foto_url!} alt="Foto de la obra" className="rounded-[var(--radius-lg)] max-h-60 w-auto self-start object-cover shadow-[var(--shadow-low)]" />
                  )}
                  <label className="flex flex-col items-center justify-center gap-2 rounded-[var(--radius-lg)] border border-dashed border-[var(--color-border-strong)] px-4 py-6 text-[13px] text-[var(--color-muted)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] transition-colors">
                    <Upload className="h-5 w-5" strokeWidth={1.5} />
                    <span>{obra.foto_url ? 'Cambiar foto' : 'Subir foto'}</span>
                    <input type="file" accept="image/*" className="hidden" onChange={handleEditFoto} />
                  </label>
                </div>
              ) : (
                <a href={obra.foto_url!} target="_blank" rel="noreferrer" className="self-start">
                  <img src={obra.foto_url!} alt="Foto de la obra" className="rounded-[var(--radius-lg)] max-h-80 w-auto object-cover shadow-[var(--shadow-low)]" />
                </a>
              )}
            </Seccion>
          )}
        </div>

        {/* Columna lateral: paneles, como la propuesta */}
        <div className="flex flex-col gap-4 min-w-0">
          {confirmDelete && (
            <div ref={aLaVista} className="scroll-mb-24 rounded-[var(--radius-lg)] bg-[var(--color-error-bg)] p-4 flex flex-col gap-3">
              <div className="flex gap-2">
                <AlertTriangle className="h-4 w-4 text-[var(--color-error)] shrink-0 mt-0.5" strokeWidth={1.5} />
                <div>
                  <p className="text-[13px] font-medium text-[var(--color-error-em)]">¿Eliminar esta obra?</p>
                  <p className="mt-1 text-[12px] leading-4 text-[var(--color-text-secondary)]">
                    No se puede deshacer. Se eliminará el registro de <strong className="font-medium">{obra.nombre_obra}</strong> y sus visitas.
                  </p>
                </div>
              </div>
              <div className="flex gap-2">
                <Button variant="secondary" size="sm" fullWidth onClick={() => setConfirmDelete(false)} disabled={deleting}>Cancelar</Button>
                <Button variant="danger" size="sm" fullWidth loading={deleting} onClick={handleDelete}>Eliminar</Button>
              </div>
            </div>
          )}

          {/* Ubicación */}
          <Card className="overflow-hidden">
            {hayCoords && !editing ? (
              // En móvil el dedo desplaza la página, no el mapa; los botones de zoom siguen funcionando
              <div className="border-b border-[var(--color-border)] [&_.leaflet-container]:!rounded-none max-sm:pointer-events-none">
                <Suspense fallback={<div className="h-[180px] bg-[var(--color-bg)]" />}>
                  <LeafletObraMap
                    obras={[{ id: obra.id, nombre_obra: obra.nombre_obra, provincia_codigo: obra.provincia_codigo, latitud: obra.latitud!, longitud: obra.longitud! }]}
                    onObraClick={() => {}}
                    height={180}
                  />
                </Suspense>
              </div>
            ) : (
              <div
                className="h-[120px] border-b border-[var(--color-border)] grid place-items-center bg-[var(--color-bg)] [background-image:radial-gradient(#D4D4D8_1px,transparent_1px)] [background-size:12px_12px]"
                aria-hidden
              >
                <MapPin className="h-5 w-5 text-[var(--color-disabled)]" strokeWidth={1.5} />
              </div>
            )}
            <div className="px-4 py-3 flex items-center justify-between gap-2">
              <span className="text-[13px] text-[var(--color-muted)]">{hayCoords ? 'Ubicación aproximada' : 'Sin ubicación todavía'}</span>
              {hayCoords
                ? <span className="font-mono text-[11px] text-[var(--color-muted)]">{formatCoord(obra.latitud!)}, {formatCoord(obra.longitud!)}</span>
                : <span className="text-[12px] text-[var(--color-muted)]">{provinciaNombre}</span>}
            </div>
          </Card>

          {/* Importes */}
          <Card>
            <div className="p-4 flex flex-col gap-3">
              <div className="flex flex-col gap-0.5">
                <span className="text-[13px] text-[var(--color-muted)]">Importe ofertado</span>
                <span className="text-[24px] leading-8 tracking-[-0.25px] tabular-nums text-[var(--color-text)]">
                  {obra.importe_ofertado != null ? formatEuros(obra.importe_ofertado) : <span className="text-[var(--color-disabled)]">—</span>}
                </span>
              </div>
              {obra.estado_registro === 'ganada' && (
                <div className="flex flex-col gap-0.5 pt-3 border-t border-[var(--color-border)]">
                  <span className="text-[13px] text-[var(--color-muted)]">Importe ganado</span>
                  <span className="text-[24px] leading-8 tracking-[-0.25px] tabular-nums text-[var(--color-success-em)]">
                    {obra.importe_ganado != null ? formatEuros(obra.importe_ganado) : <span className="text-[var(--color-disabled)]">—</span>}
                  </span>
                </div>
              )}
            </div>
          </Card>

          {/* Visitas */}
          {!editing && <VisitasSection obraId={obra.id} canEdit={canEdit} onVisitasChange={fetchObra} />}

          {/* Registro */}
          <Card>
            <dl className="p-4 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 text-[13px]">
              <dt className="flex items-center gap-2 text-[var(--color-muted)]"><MapPin className="h-3.5 w-3.5 shrink-0 opacity-80" strokeWidth={1.5} aria-hidden />Provincia</dt>
              <dd className="text-right text-[var(--color-text)] truncate">{provinciaNombre}</dd>
              <dt className="flex items-center gap-2 text-[var(--color-muted)]"><CalendarCheck className="h-3.5 w-3.5 shrink-0 opacity-80" strokeWidth={1.5} aria-hidden />Registrada</dt>
              <dd className="text-right tabular-nums text-[var(--color-text)]">{formatDate(obra.creado_en)}</dd>
              <dt className="flex items-center gap-2 text-[var(--color-muted)]"><RefreshCw className="h-3.5 w-3.5 shrink-0 opacity-80" strokeWidth={1.5} aria-hidden />Actualizada</dt>
              <dd className="text-right tabular-nums text-[var(--color-text)]">{formatDate(obra.actualizado_en)}</dd>
            </dl>
          </Card>
        </div>
      </div>
    </Layout>
  )
}

/**
 * Título de la ficha: nunca se corta. La letra sale de su largo (`.titular` en estilo.css); lo que va entre
 * paréntesis, que suele ser la promotora o la constructora, en fino.
 */
function Titulo({ texto }: { texto: string }) {
  const medidas = {
    '--n': texto.length,
    '--p': Math.max(...texto.split(/\s+/).map(palabra => palabra.length)),
    '--k': texto === texto.toUpperCase() ? 0.62 : 0.44, // ancho medio de una letra, en em
  } as React.CSSProperties
  return (
    <div className="titulo-obra">
      <h1 style={medidas}>{texto.split(/(\([^)]*\))/).map((parte, i) => i % 2 ? <small key={i}>{parte}</small> : parte)}</h1>
    </div>
  )
}
