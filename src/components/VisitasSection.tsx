import { useCallback, useEffect, useState } from 'react'
import { Plus, Trash2, User, Users, FileText, Calendar } from 'lucide-react'
import { supabase } from '../lib/supabase'
import type { Visita } from '../types/database'
import { formatDate } from '../lib/utils'
import { Card, CardBody } from './ui/Card'
import { Button } from './ui/Button'
import { Input } from './ui/Input'
import { Textarea } from './ui/Textarea'
import { PageSpinner } from './ui/Spinner'

type VisitaConAutor = Visita & { comerciales: { nombre: string } | null }

const hoy = () => new Date().toISOString().slice(0, 10)

/**
 * Bitácora de visitas de una obra. Fetch propio por `obra_id`. Añadir/borrar
 * solo si `canEdit` (autor de la obra o admin, la RLS lo refuerza). Tras cada
 * cambio llama a `onVisitasChange` para que la ficha refresque `fecha_visita`
 * (la sincroniza un trigger en la BD).
 */
export function VisitasSection({ obraId, canEdit, onVisitasChange }: {
  obraId: string
  canEdit: boolean
  onVisitasChange: () => void
}) {
  const [visitas, setVisitas] = useState<VisitaConAutor[]>([])
  const [loading, setLoading] = useState(true)
  const [adding, setAdding] = useState(false)
  const [form, setForm] = useState({ fecha: hoy(), con_quien: '', resultado: '' })
  const [saving, setSaving] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null)
  const [deleting, setDeleting] = useState(false)

  const fetchVisitas = useCallback(async () => {
    const { data } = await supabase
      .from('visitas')
      .select('*, comerciales(nombre)')
      .eq('obra_id', obraId)
      .order('fecha', { ascending: false })
      .order('creado_en', { ascending: false })
    setVisitas((data as unknown as VisitaConAutor[]) ?? [])
    setLoading(false)
  }, [obraId])

  useEffect(() => {
    function cargar() { fetchVisitas() }
    cargar()
  }, [fetchVisitas])

  const guardar = async () => {
    setSaving(true)
    const { error } = await supabase.from('visitas').insert({
      obra_id: obraId,
      fecha: form.fecha,
      con_quien: form.con_quien.trim() || null,
      resultado: form.resultado.trim() || null,
    })
    setSaving(false)
    if (!error) {
      setAdding(false)
      setForm({ fecha: hoy(), con_quien: '', resultado: '' })
      await fetchVisitas()
      onVisitasChange()
    }
  }

  const borrar = async (id: string) => {
    setDeleting(true)
    const { error } = await supabase.from('visitas').delete().eq('id', id)
    setDeleting(false)
    setConfirmDelete(null)
    if (!error) {
      await fetchVisitas()
      onVisitasChange()
    }
  }

  return (
    <Card>
      <div className="flex items-center justify-between px-5 py-3 border-b border-[var(--color-border)]">
        <h2 className="text-sm font-semibold text-[var(--color-text)] uppercase tracking-wide">
          Visitas {visitas.length > 0 && <span className="text-[var(--color-muted)] font-normal normal-case">· {visitas.length}</span>}
        </h2>
        {canEdit && !adding && (
          <Button size="sm" variant="secondary" onClick={() => setAdding(true)}>
            <Plus className="h-4 w-4" /> Añadir visita
          </Button>
        )}
      </div>
      <CardBody className="space-y-4">
        {adding && (
          <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] p-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input label="Fecha" type="date" value={form.fecha} onChange={e => setForm(f => ({ ...f, fecha: e.target.value }))} />
            <Input label="Con quién" value={form.con_quien} onChange={e => setForm(f => ({ ...f, con_quien: e.target.value }))} placeholder="Con quién se reunió" />
            <div className="sm:col-span-2">
              <Textarea label="Resultado" value={form.resultado} onChange={e => setForm(f => ({ ...f, resultado: e.target.value }))} rows={3} placeholder="Qué se vio, habló o acordó…" />
            </div>
            <div className="sm:col-span-2 flex justify-end gap-2">
              <Button variant="secondary" size="sm" onClick={() => { setAdding(false); setForm({ fecha: hoy(), con_quien: '', resultado: '' }) }}>Cancelar</Button>
              <Button size="sm" loading={saving} onClick={guardar} disabled={!form.fecha}>Guardar visita</Button>
            </div>
          </div>
        )}

        {loading ? (
          <PageSpinner />
        ) : visitas.length === 0 ? (
          !adding && <p className="text-[13px] text-[var(--color-muted)]">Sin visitas registradas.</p>
        ) : (
          <ul className="space-y-3">
            {visitas.map(v => (
              <li key={v.id} className="flex gap-3 rounded-[var(--radius-md)] border border-[var(--color-border)] p-3">
                <Calendar className="h-4 w-4 text-[var(--color-muted)] mt-0.5 shrink-0" />
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[13px] font-semibold text-[var(--color-text)]">{formatDate(v.fecha)}</span>
                    {v.comerciales?.nombre && (
                      <span className="flex items-center gap-1 text-[12px] text-[var(--color-muted)]">
                        <User className="h-3 w-3" /> {v.comerciales.nombre}
                      </span>
                    )}
                  </div>
                  {v.con_quien && (
                    <p className="flex items-center gap-1.5 text-[12px] text-[var(--color-text-secondary)]">
                      <Users className="h-3 w-3 text-[var(--color-muted)] shrink-0" /> {v.con_quien}
                    </p>
                  )}
                  {v.resultado && (
                    <p className="flex gap-1.5 text-[13px] text-[var(--color-text)] whitespace-pre-wrap">
                      <FileText className="h-3 w-3 text-[var(--color-muted)] shrink-0 mt-0.5" /> {v.resultado}
                    </p>
                  )}
                </div>
                {canEdit && (
                  confirmDelete === v.id ? (
                    <div className="flex items-center gap-1.5 shrink-0">
                      <Button variant="danger" size="sm" loading={deleting} onClick={() => borrar(v.id)}>Borrar</Button>
                      <Button variant="secondary" size="sm" onClick={() => setConfirmDelete(null)}>No</Button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(v.id)}
                      aria-label="Borrar visita"
                      className="text-[var(--color-muted)] hover:text-[var(--color-error)] transition-colors shrink-0"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )
                )}
              </li>
            ))}
          </ul>
        )}
      </CardBody>
    </Card>
  )
}
