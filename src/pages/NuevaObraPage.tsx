import { useState, useCallback, type ChangeEvent, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, AlertTriangle, Upload, X } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../hooks/useAuth'
import type { ObraInsert, EstadoObra } from '../types/database'
import { provinciaDesdeCP, similarityScore } from '../lib/utils'
import { Layout, PageHeader } from '../components/Layout'
import { Input } from '../components/ui/Input'
import { Select } from '../components/ui/Select'
import { Textarea } from '../components/ui/Textarea'
import { Button } from '../components/ui/Button'
import { Card, CardBody } from '../components/ui/Card'

interface DuplicateWarning {
  nombre_obra: string
  comercial_nombre: string
  fecha_visita: string | null
}

const ESTADO_OBRA_OPTS: { value: EstadoObra; label: string }[] = [
  { value: 'en_proyecto',  label: 'En proyecto' },
  { value: 'en_ejecucion', label: 'En ejecución' },
  { value: 'finalizada',   label: 'Finalizada' },
  { value: 'pausada',      label: 'Pausada' },
]

export function NuevaObraPage() {
  const navigate = useNavigate()
  const { comercial, provincias } = useAuth()

  const [form, setForm] = useState({
    nombre_obra: '',
    jefe_obra: '',
    direccion: '',
    codigo_postal: '',
    provincia_codigo: provincias[0]?.codigo ?? '',
    contacto: '',
    productos_prescritos: '',
    plazo_ejecucion: '',
    almacen_sugerido: '',
    fecha_visita: '',
    notas: '',
    estado_obra: '' as EstadoObra | '',
  })
  const [foto, setFoto] = useState<File | null>(null)
  const [fotoPreview, setFotoPreview] = useState<string | null>(null)
  const [errors, setErrors] = useState<Partial<Record<keyof typeof form, string>>>({})
  const [duplicate, setDuplicate] = useState<DuplicateWarning | null>(null)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)

  const set = (field: keyof typeof form) => (
    e: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const val = e.target.value
    setForm(f => ({ ...f, [field]: val }))

    // Deducir provincia al cambiar CP
    if (field === 'codigo_postal') {
      const cod = provinciaDesdeCP(val)
      if (cod) {
        const prov = provincias.find(p => p.codigo === cod)
        if (prov) setForm(f => ({ ...f, codigo_postal: val, provincia_codigo: cod }))
      }
    }
  }

  const handleFoto = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setFoto(file)
    setFotoPreview(URL.createObjectURL(file))
  }

  const validate = (): boolean => {
    const errs: typeof errors = {}
    if (!form.nombre_obra.trim()) errs.nombre_obra = 'El nombre de la obra es obligatorio.'
    if (!form.provincia_codigo) errs.provincia_codigo = 'Selecciona una provincia.'
    setErrors(errs)
    return Object.keys(errs).length === 0
  }

  const checkDuplicates = useCallback(async (): Promise<DuplicateWarning | null> => {
    type ObraRow = { nombre_obra: string; direccion: string | null; fecha_visita: string | null; comerciales: { nombre: string } | null }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data } = (await supabase
      .from('obras')
      .select('nombre_obra, direccion, fecha_visita, comerciales(nombre)')
      .eq('provincia_codigo', form.provincia_codigo)) as any as { data: ObraRow[] | null }

    if (!data) return null

    for (const o of data) {
      const nameSim = similarityScore(form.nombre_obra, o.nombre_obra)
      const addrSim = form.direccion
        ? similarityScore(form.direccion, o.direccion ?? '')
        : 0

      if (nameSim >= 0.75 || addrSim >= 0.75) {
        return {
          nombre_obra: o.nombre_obra,
          comercial_nombre: (o.comerciales as any)?.nombre ?? 'Desconocido',
          fecha_visita: o.fecha_visita,
        }
      }
    }
    return null
  }, [form.nombre_obra, form.direccion, form.provincia_codigo])

  const handleSubmit = async (e: FormEvent, force = false) => {
    e.preventDefault()
    if (!validate()) return

    if (!force) {
      const dup = await checkDuplicates()
      if (dup) { setDuplicate(dup); return }
    }

    await save()
  }

  const save = async () => {
    if (!comercial) return
    setSaving(true)
    setSaveError(null)

    let foto_url: string | null = null

    if (foto) {
      const ext = foto.name.split('.').pop()
      const path = `${comercial.id}/${Date.now()}.${ext}`
      const { error: uploadErr } = await supabase.storage
        .from('fotos-obras')
        .upload(path, foto, { upsert: false })

      if (uploadErr) {
        setSaveError('Error al subir la foto. Inténtalo de nuevo.')
        setSaving(false)
        return
      }

      const { data: urlData } = supabase.storage.from('fotos-obras').getPublicUrl(path)
      foto_url = urlData.publicUrl
    }

    const payload: ObraInsert = {
      nombre_obra: form.nombre_obra.trim(),
      jefe_obra: form.jefe_obra.trim() || null,
      direccion: form.direccion.trim() || null,
      codigo_postal: form.codigo_postal.trim() || null,
      provincia_codigo: form.provincia_codigo,
      contacto: form.contacto.trim() || null,
      productos_prescritos: form.productos_prescritos.trim() || null,
      plazo_ejecucion: form.plazo_ejecucion.trim() || null,
      almacen_sugerido: form.almacen_sugerido.trim() || null,
      fecha_visita: form.fecha_visita || null,
      notas: form.notas.trim() || null,
      estado_obra: (form.estado_obra as EstadoObra) || null,
      estado_registro: 'activa',
      comercial_id: comercial.id,
      foto_url,
    }

    const { data, error } = await supabase.from('obras').insert(payload).select().single()

    if (error) {
      setSaveError('Error al guardar la obra: ' + error.message)
      setSaving(false)
      return
    }

    navigate(`/obras/${data.id}`)
  }

  const formId = 'nueva-obra-form'

  return (
    <Layout>
      <PageHeader
        title="Nueva obra"
        subtitle="Registra una nueva prescripción de obra"
        action={
          <Button variant="ghost" size="sm" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-4 w-4" />
            Volver
          </Button>
        }
      />

      {/* Aviso de duplicado */}
      {duplicate && (
        <div className="mb-5 rounded-[var(--radius-md)] border border-amber-200 bg-[var(--color-warning-bg)] p-4">
          <div className="flex gap-3">
            <AlertTriangle className="h-5 w-5 text-[var(--color-warning)] shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="text-sm font-medium text-[var(--color-text)]">Posible duplicado detectado</p>
              <p className="text-sm text-[var(--color-text-secondary)] mt-0.5">
                Esta obra ya fue registrada como <strong>"{duplicate.nombre_obra}"</strong> por{' '}
                <strong>{duplicate.comercial_nombre}</strong>
                {duplicate.fecha_visita && ` el ${new Date(duplicate.fecha_visita).toLocaleDateString('es-ES')}`}.
              </p>
              <div className="flex gap-2 mt-3">
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => setDuplicate(null)}
                >
                  Corregir datos
                </Button>
                <Button
                  size="sm"
                  onClick={async (e) => { setDuplicate(null); await handleSubmit(e as any, true) }}
                >
                  Registrar de todas formas
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {saveError && (
        <div className="mb-5 rounded-[var(--radius-md)] bg-[var(--color-error-bg)] border border-red-200 px-4 py-3 text-sm text-[var(--color-error)]">
          {saveError}
        </div>
      )}

      <form id={formId} onSubmit={handleSubmit} noValidate>
        {/* Sección: Datos de la obra */}
        <Card className="mb-5">
          <div className="px-5 py-3 border-b border-[var(--color-border)]">
            <h2 className="text-sm font-semibold text-[var(--color-text)] uppercase tracking-wide">
              Datos de la obra
            </h2>
          </div>
          <CardBody className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="sm:col-span-2">
              <Input
                label="Nombre de la obra"
                value={form.nombre_obra}
                onChange={set('nombre_obra')}
                required
                placeholder="Ej: Residencial Las Acacias"
                error={errors.nombre_obra}
                autoFocus
              />
            </div>
            <Input
              label="Jefe / encargado de obra"
              value={form.jefe_obra}
              onChange={set('jefe_obra')}
              placeholder="Nombre del responsable"
            />
            <Input
              label="Contacto"
              value={form.contacto}
              onChange={set('contacto')}
              placeholder="Teléfono o email"
            />
            <Input
              label="Dirección"
              value={form.direccion}
              onChange={set('direccion')}
              placeholder="Calle y número"
              className="sm:col-span-2"
            />
            <Input
              label="Código postal"
              value={form.codigo_postal}
              onChange={set('codigo_postal')}
              placeholder="28001"
              maxLength={5}
              hint="Al introducir el CP se deduce la provincia automáticamente."
            />
            <Select
              label="Provincia"
              value={form.provincia_codigo}
              onChange={set('provincia_codigo')}
              required
              error={errors.provincia_codigo}
            >
              <option value="">Selecciona una provincia</option>
              {provincias.map(p => (
                <option key={p.codigo} value={p.codigo}>{p.nombre}</option>
              ))}
            </Select>
          </CardBody>
        </Card>

        {/* Sección: Prescripción */}
        <Card className="mb-5">
          <div className="px-5 py-3 border-b border-[var(--color-border)]">
            <h2 className="text-sm font-semibold text-[var(--color-text)] uppercase tracking-wide">
              Prescripción
            </h2>
          </div>
          <CardBody className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="sm:col-span-2">
              <Textarea
                label="Productos prescritos"
                value={form.productos_prescritos}
                onChange={set('productos_prescritos')}
                placeholder="Describe los productos Dakota prescritos en esta obra…"
                rows={4}
              />
            </div>
            <Input
              label="Plazo de ejecución"
              value={form.plazo_ejecucion}
              onChange={set('plazo_ejecucion')}
              placeholder="Ej: Q2 2025 / 6 meses"
            />
            <Input
              label="Almacén sugerido"
              value={form.almacen_sugerido}
              onChange={set('almacen_sugerido')}
              placeholder="Distribuidor o almacén"
            />
            <Input
              label="Fecha de la visita"
              type="date"
              value={form.fecha_visita}
              onChange={set('fecha_visita')}
            />
            <Select
              label="Estado de la obra"
              value={form.estado_obra}
              onChange={set('estado_obra')}
            >
              <option value="">Sin especificar</option>
              {ESTADO_OBRA_OPTS.map(o => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </Select>
            <div className="sm:col-span-2">
              <Textarea
                label="Notas adicionales"
                value={form.notas}
                onChange={set('notas')}
                placeholder="Cualquier observación relevante…"
                rows={3}
              />
            </div>
          </CardBody>
        </Card>

        {/* Sección: Foto */}
        <Card className="mb-6">
          <div className="px-5 py-3 border-b border-[var(--color-border)]">
            <h2 className="text-sm font-semibold text-[var(--color-text)] uppercase tracking-wide">
              Foto de la obra <span className="font-normal text-[var(--color-muted)] normal-case">(opcional)</span>
            </h2>
          </div>
          <CardBody>
            {fotoPreview ? (
              <div className="relative w-fit">
                <img
                  src={fotoPreview}
                  alt="Vista previa"
                  className="h-40 w-auto rounded-[var(--radius-md)] object-cover border border-[var(--color-border)]"
                />
                <button
                  type="button"
                  onClick={() => { setFoto(null); setFotoPreview(null) }}
                  aria-label="Eliminar foto"
                  className="absolute -top-2 -right-2 h-6 w-6 rounded-full bg-white border border-[var(--color-border)] flex items-center justify-center shadow-[var(--shadow-sm)] hover:bg-[var(--color-error-bg)] hover:border-red-200"
                >
                  <X className="h-3.5 w-3.5 text-[var(--color-muted)]" />
                </button>
              </div>
            ) : (
              <label className="flex flex-col items-center gap-2 border-2 border-dashed border-[var(--color-border)] rounded-[var(--radius-lg)] py-8 px-4 cursor-pointer hover:border-[var(--color-dakota-300)] hover:bg-[var(--color-primary-light)] transition-colors">
                <Upload className="h-6 w-6 text-[var(--color-muted)]" />
                <span className="text-sm text-[var(--color-text-secondary)]">
                  Arrastra una foto o <span className="text-[var(--color-primary)] font-medium">selecciona un archivo</span>
                </span>
                <span className="text-xs text-[var(--color-muted)]">JPG, PNG, WEBP · máx. 5 MB</span>
                <input
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={handleFoto}
                />
              </label>
            )}
          </CardBody>
        </Card>

        {/* Acciones */}
        <div className="flex gap-3 justify-end pb-20 sm:pb-0">
          <Button variant="secondary" type="button" onClick={() => navigate(-1)}>
            Cancelar
          </Button>
          <Button type="submit" loading={saving}>
            Guardar obra
          </Button>
        </div>
      </form>
    </Layout>
  )
}
