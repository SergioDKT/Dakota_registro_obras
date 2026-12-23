import { useCallback, useEffect, useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { cn, formatDate } from '../lib/utils'
import { useAuth } from '../hooks/useAuthContext'
import { avisar } from '../lib/avisos'
import { Card } from './ui/Card'
import { colorDeComercial } from '../lib/paleta'
import { Button } from './ui/Button'
import { Input } from './ui/Input'
import { Textarea } from './ui/Textarea'
import { SkeletonVisitas } from './ui/Skeleton'

import { leerCache } from '../lib/cacheDatos'
import { cargarVisitas, claveVisitas, type VisitaConAutor } from '../lib/datosObra'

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
  const [visitas, setVisitas] = useState<VisitaConAutor[]>(() => leerCache<VisitaConAutor[]>(claveVisitas(obraId)) ?? [])
  const [loading, setLoading] = useState(() => !leerCache(claveVisitas(obraId)))
  const [adding, setAdding] = useState(false)
  const [form, setForm] = useState({ fecha: hoy(), con_quien: '', resultado: '' })
  const { comercial } = useAuth()
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null)

  // Prototipo: misma petición que la precarga de la ficha (si ya está en curso, se reutiliza)
  const fetchVisitas = useCallback(async () => {
    try { setVisitas(await cargarVisitas(obraId)) } catch { /* se mantienen las que hubiera */ }
    setLoading(false)
  }, [obraId])

  useEffect(() => {
    function cargar() { fetchVisitas() }
    cargar()
  }, [fetchVisitas])

  // Prototipo: cambios optimistas — la visita aparece (o desaparece) al instante y se deshace si el servidor
  // lo rechaza. Las visitas aún sin confirmar llevan un id "tmp-" y se muestran atenuadas.
  const ordenar = (lista: VisitaConAutor[]) =>
    [...lista].sort((a, b) => b.fecha.localeCompare(a.fecha) || b.creado_en.localeCompare(a.creado_en))

  const guardar = async () => {
    if (!comercial) return
    const temporal: VisitaConAutor = {
      id: `tmp-${Date.now()}`,
      obra_id: obraId,
      comercial_id: comercial.id,
      fecha: form.fecha,
      con_quien: form.con_quien.trim() || null,
      resultado: form.resultado.trim() || null,
      creado_en: new Date().toISOString(),
      comerciales: { nombre: comercial.nombre, rol: comercial.rol, color: comercial.color },
    }
    const escrito = form
    setVisitas(v => ordenar([temporal, ...v]))
    setAdding(false)
    setForm({ fecha: hoy(), con_quien: '', resultado: '' })

    const { error } = await supabase.from('visitas').insert({
      obra_id: obraId,
      fecha: temporal.fecha,
      con_quien: temporal.con_quien,
      resultado: temporal.resultado,
    })
    if (error) {
      setVisitas(v => v.filter(x => x.id !== temporal.id))
      setForm(escrito)
      setAdding(true)
      avisar('error', 'No se pudo guardar la visita', 'Revisa la conexión e inténtalo de nuevo.')
      return
    }
    avisar('ok', 'Visita añadida')
    await fetchVisitas()
    onVisitasChange()
  }

  const borrar = async (id: string) => {
    const anteriores = visitas
    setConfirmDelete(null)
    setVisitas(v => v.filter(x => x.id !== id))
    const { error } = await supabase.from('visitas').delete().eq('id', id)
    if (error) {
      setVisitas(anteriores)
      avisar('error', 'No se pudo borrar la visita', 'Inténtalo de nuevo.')
      return
    }
    avisar('ok', 'Visita borrada')
    await fetchVisitas()
    onVisitasChange()
  }

  // Prototipo Palermo: panel lateral con línea de tiempo (avatar del autor en su color + conector)
  return (
    <Card>
      <div className="flex items-center justify-between gap-2 px-4 pt-3.5 pb-2">
        <h2 className="text-[14px] font-semibold text-[var(--color-text)]">
          Visitas {visitas.length > 0 && <span className="text-[var(--color-muted)] font-normal tabular-nums">{visitas.length}</span>}
        </h2>
        {canEdit && !adding && (
          <Button size="sm" variant="secondary" onClick={() => setAdding(true)}>
            <Plus className="h-3.5 w-3.5" /> Añadir
          </Button>
        )}
      </div>
      <div className="px-4 pb-4 flex flex-col gap-3">
        {adding && (
          <div className="rounded-[var(--radius-lg)] bg-[var(--color-bg)] p-3 flex flex-col gap-3">
            <Input label="Fecha" type="date" value={form.fecha} onChange={e => setForm(f => ({ ...f, fecha: e.target.value }))} />
            <Input label="Con quién" value={form.con_quien} onChange={e => setForm(f => ({ ...f, con_quien: e.target.value }))} placeholder="Con quién se reunió" />
            <Textarea label="Resultado" value={form.resultado} onChange={e => setForm(f => ({ ...f, resultado: e.target.value }))} rows={3} placeholder="Qué se vio, habló o acordó…" />
            <div className="flex justify-end gap-2">
              <Button variant="ghost" size="sm" onClick={() => { setAdding(false); setForm({ fecha: hoy(), con_quien: '', resultado: '' }) }}>Cancelar</Button>
              <Button size="sm" onClick={guardar} disabled={!form.fecha}>Guardar visita</Button>
            </div>
          </div>
        )}

        {loading ? (
          <SkeletonVisitas />
        ) : visitas.length === 0 ? (
          !adding && <p className="text-[13px] text-[var(--color-muted)]">Sin visitas registradas.</p>
        ) : (
          <ol className="flex flex-col">
            {visitas.map((v, i) => {
              const color = colorDeComercial(v.comerciales ? { rol: v.comerciales.rol, color: v.comerciales.color } : null)
              const iniciales = (v.comerciales?.nombre ?? '?').split(/\s+/).filter(Boolean).slice(0, 2).map(p => p[0]?.toUpperCase()).join('')
              return (
                <li key={v.id} className={cn('group relative grid grid-cols-[20px_minmax(0,1fr)] gap-x-2.5 py-2 transition-opacity', v.id.startsWith('tmp-') && 'opacity-60')}>
                  {i < visitas.length - 1 && <span className="absolute left-[9.5px] top-[30px] -bottom-2 w-px bg-[var(--color-border)]" aria-hidden />}
                  <span className="mt-px h-5 w-5 rounded-full grid place-items-center text-[9px] font-semibold text-white" style={{ background: color }} title={v.comerciales?.nombre ?? undefined}>
                    {iniciales}
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-[13px] leading-5 text-[var(--color-text)] truncate">{v.con_quien || 'Visita'}</p>
                      {canEdit && confirmDelete !== v.id && !v.id.startsWith('tmp-') && (
                        <button
                          type="button"
                          onClick={() => setConfirmDelete(v.id)}
                          aria-label="Borrar visita"
                          className="h-5 w-5 grid place-items-center rounded-[var(--radius-sm)] text-[var(--color-muted)] opacity-0 group-hover:opacity-100 focus-visible:opacity-100 hover:text-[var(--color-error)] hover:bg-[var(--color-error-bg)] transition"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                    <p className="text-[12px] leading-4 text-[var(--color-muted)] tabular-nums">
                      {formatDate(v.fecha)}{v.comerciales?.nombre && ` · ${v.comerciales.nombre}`}
                    </p>
                    {v.resultado && <p className="mt-1 text-[12px] leading-[18px] text-[var(--color-text-secondary)] whitespace-pre-wrap break-words">{v.resultado}</p>}
                    {confirmDelete === v.id && (
                      <div className="mt-2 flex items-center gap-1.5">
                        <Button variant="danger" size="sm" onClick={() => borrar(v.id)}>Borrar</Button>
                        <Button variant="ghost" size="sm" onClick={() => setConfirmDelete(null)}>Cancelar</Button>
                      </div>
                    )}
                  </div>
                </li>
              )
            })}
          </ol>
        )}
      </div>
    </Card>
  )
}
