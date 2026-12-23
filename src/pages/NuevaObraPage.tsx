import { useState, type ChangeEvent, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, Upload, X } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { subirFotoObra } from '../lib/fotos'
import { avisar } from '../lib/avisos'
import { useAuth } from '../hooks/useAuthContext'
import type { ObraInsert, EstadoObra } from '../types/database'
import { provinciaDesdeCP, comprimirFoto, parseImporte } from '../lib/utils'
import { geocodeObra } from '../lib/geocode'
import { Layout, PageHeader } from '../components/Layout'
import { Input } from '../components/ui/Input'
import { Select } from '../components/ui/Select'
import { Textarea } from '../components/ui/Textarea'
import { Button } from '../components/ui/Button'
import { Card, CardBody } from '../components/ui/Card'
import { SelectorDirectorio } from '../components/directorio/SelectorDirectorio'
import { useDirectorio } from '../hooks/useDirectorio'
import { textoContacto } from '../lib/directorio'
import type { Contacto, Empresa } from '../types/database'

const ESTADO_OBRA_OPTS: { value: EstadoObra; label: string }[] = [
  { value: 'en_proyecto',  label: 'En proyecto' },
  { value: 'en_ejecucion', label: 'En ejecución' },
  { value: 'finalizada',   label: 'Finalizada' },
  { value: 'pausada',      label: 'Pausada' },
]

export function NuevaObraPage() {
  const navigate = useNavigate()
  const { comercial, provincias } = useAuth()

  // Prototipo: promotora, constructora y jefe de obra se eligen (o crean) en el directorio
  const { datos: directorio, recargar: recargarDirectorio } = useDirectorio()
  const [promotora, setPromotora] = useState<Empresa | null>(null)
  const [constructora, setConstructora] = useState<Empresa | null>(null)
  const [jefe, setJefe] = useState<Contacto | null>(null)

  const [form, setForm] = useState({
    nombre_obra: '',
    direccion: '',
    codigo_postal: '',
    provincia_codigo: provincias[0]?.codigo ?? '',
    productos_prescritos: '',
    plazo_ejecucion: '',
    almacen_sugerido: '',
    importe_ofertado: '',
    fecha_visita: '',
    notas: '',
    estado_obra: '' as EstadoObra | '',
  })
  const [foto, setFoto] = useState<File | null>(null)
  const [fotoPreview, setFotoPreview] = useState<string | null>(null)
  const [errors, setErrors] = useState<Partial<Record<keyof typeof form, string>>>({})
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

  const handleFoto = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const compressed = await comprimirFoto(file)
    setFoto(compressed)
    setFotoPreview(URL.createObjectURL(compressed))
  }

  const validate = (): boolean => {
    const errs: typeof errors = {}
    if (!form.nombre_obra.trim()) errs.nombre_obra = 'El nombre de la obra es obligatorio.'
    if (!form.provincia_codigo) errs.provincia_codigo = 'Selecciona una provincia.'
    if (Number.isNaN(parseImporte(form.importe_ofertado))) errs.importe_ofertado = 'Escribe un importe válido, p. ej. 12.500,50'
    setErrors(errs)
    return Object.keys(errs).length === 0
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!validate()) return
    await save()
  }

  const save = async () => {
    if (!comercial) return
    setSaving(true)
    setSaveError(null)

    let foto_url: string | null = null

    if (foto) foto_url = await subirFotoObra(foto, comercial.id)

    // Geocodificación aproximada (best-effort): si falla, se guarda sin coords
    // y el mapa situará la obra en el centroide de la provincia.
    const provinciaNombre = provincias.find(p => p.codigo === form.provincia_codigo)?.nombre ?? null
    const coords = await geocodeObra({
      nombre_obra: form.nombre_obra,
      direccion: form.direccion,
      codigo_postal: form.codigo_postal,
      provincia_nombre: provinciaNombre,
    })

    const payload: ObraInsert = {
      nombre_obra: form.nombre_obra.trim(),
      // Enlaces al directorio + su nombre y teléfono en los campos de texto (exportar, filtros, analíticas)
      jefe_id: jefe?.id ?? null,
      jefe_obra: jefe?.nombre ?? null,
      promotora_id: promotora?.id ?? null,
      promotora: promotora?.nombre ?? null,
      constructora_id: constructora?.id ?? null,
      constructora: constructora?.nombre ?? null,
      direccion: form.direccion.trim() || null,
      codigo_postal: form.codigo_postal.trim() || null,
      provincia_codigo: form.provincia_codigo,
      contacto: jefe ? textoContacto(jefe) : null,
      productos_prescritos: form.productos_prescritos.trim() || null,
      plazo_ejecucion: form.plazo_ejecucion.trim() || null,
      almacen_sugerido: form.almacen_sugerido.trim() || null,
      importe_ofertado: parseImporte(form.importe_ofertado),
      notas: form.notas.trim() || null,
      estado_obra: (form.estado_obra as EstadoObra) || null,
      estado_registro: 'activa',
      comercial_id: comercial.id,
      foto_url,
      latitud: coords?.lat ?? null,
      longitud: coords?.lng ?? null,
    }

    const { data, error } = await supabase.from('obras').insert(payload).select().single()

    if (error) {
      setSaveError('Error al guardar la obra: ' + error.message)
      avisar('error', 'No se pudo registrar la obra', 'Tus datos siguen en el formulario.')
      setSaving(false)
      return
    }

    // Primera visita: un trigger sincroniza obras.fecha_visita a partir de ella.
    const { error: errVisita } = form.fecha_visita
      ? await supabase.from('visitas').insert({ obra_id: data.id, fecha: form.fecha_visita })
      : { error: null }

    if (errVisita) avisar('error', 'Obra registrada, pero sin la visita', 'No se pudo guardar la visita. Añádela desde esta ficha.')
    else avisar('ok', 'Obra registrada', data.nombre_obra)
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

      {saveError && (
        <div className="mb-5 rounded-[var(--radius-md)] bg-[var(--color-error-bg)] px-4 py-3 text-[13px] text-[var(--color-error)]">
          {saveError}
        </div>
      )}

      <form id={formId} onSubmit={handleSubmit} noValidate>
        {/* Sección: Datos de la obra */}
        <Card className="mb-5">
          <div className="px-4 py-3 border-b border-[var(--color-border)]">
            <h2 className="text-[14px] font-semibold text-[var(--color-text)]">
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
            <SelectorDirectorio tipo="empresa" tipoEmpresa="promotora" label="Promotora" datos={directorio} onCreado={recargarDirectorio}
              valor={promotora?.id ?? null} onChange={setPromotora} />
            <SelectorDirectorio tipo="empresa" tipoEmpresa="constructora" label="Constructora" datos={directorio} onCreado={recargarDirectorio}
              valor={constructora?.id ?? null} onChange={setConstructora} />
            <div className="sm:col-span-2">
              <SelectorDirectorio tipo="contacto" label="Jefe de obra / encargado" datos={directorio} onCreado={recargarDirectorio}
                empresaPreferida={constructora?.id ?? null} valor={jefe?.id ?? null} onChange={setJefe} />
            </div>
            <Input
              label="Dirección"
              value={form.direccion}
              onChange={set('direccion')}
              placeholder="Calle y número"
              className="sm:col-span-2"
            />
            <Input
              label="Código postal"
              inputMode="numeric"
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
          <div className="px-4 py-3 border-b border-[var(--color-border)]">
            <h2 className="text-[14px] font-semibold text-[var(--color-text)]">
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
              label="Importe ofertado (€)"
              inputMode="decimal"
              value={form.importe_ofertado}
              onChange={set('importe_ofertado')}
              placeholder="Ej: 12.500,00"
              error={errors.importe_ofertado}
            />
            <Input
              label="Fecha de la primera visita"
              type="date"
              value={form.fecha_visita}
              onChange={set('fecha_visita')}
            />
            <Select
              label="Fase de la obra"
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
          <div className="px-4 py-3 border-b border-[var(--color-border)]">
            <h2 className="text-[14px] font-semibold text-[var(--color-text)]">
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
                <span className="sm:hidden text-[13px] font-medium text-[var(--color-primary)]">Haz una foto o elige una</span>
                <span className="max-sm:hidden text-[13px] text-[var(--color-text-secondary)]">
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
        <div className="flex gap-3 justify-end max-sm:[&>*]:flex-1">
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
