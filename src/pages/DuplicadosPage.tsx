import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, CheckCircle2 } from 'lucide-react'
import { Layout, PageHeader, EmptyState } from '../components/Layout'
import { Button } from '../components/ui/Button'
import { Bloque } from '../components/ui/Skeleton'
import { useAuth } from '../hooks/useAuthContext'
import { useDirectorio } from '../hooks/useDirectorio'
import { avisar } from '../lib/avisos'
import { cargarDuplicados, claveNombre, marcarDistintos, unificar, type ParejaDuplicada } from '../lib/directorio'
import { cn } from '../lib/utils'

/**
 * Prototipo: revisar posibles duplicados del directorio (propuesta F4). Se elige qué registro se queda;
 * al unificar, sus obras y contactos pasan a él. «Son distintos» no se vuelve a proponer. Solo admins.
 */
export function DuplicadosPage() {
  const { isAdmin } = useAuth()
  const navigate = useNavigate()
  useEffect(() => { if (!isAdmin) navigate('/directorio', { replace: true }) }, [isAdmin, navigate])
  const { datos, recargar } = useDirectorio()
  const [parejas, setParejas] = useState<ParejaDuplicada[] | null>(null)
  const [revisadas, setRevisadas] = useState(0)
  const [queda, setQueda] = useState<Record<string, string>>({})
  const [ocupada, setOcupada] = useState<string | null>(null)

  useEffect(() => {
    let vivo = true
    cargarDuplicados().then(p => { if (vivo) setParejas(p) }).catch(e => avisar('error', 'No se pudieron cargar los duplicados', e?.message))
    return () => { vivo = false }
  }, [])

  const tarjetas = useMemo(() => {
    if (!datos || !parejas) return []
    const empresas = new Map(datos.empresas.map(e => [e.id, e]))
    const contactos = new Map(datos.contactos.map(c => [c.id, c]))
    const nObras = (id: string, tipo: ParejaDuplicada['tipo']) => datos.obras.filter(o => (tipo === 'empresa' ? o.constructora_id === id || o.promotora_id === id : o.jefe_id === id)).length
    return parejas.map(p => {
      const opciones = [p.a, p.b].map(id => {
        const n = nObras(id, p.tipo)
        if (p.tipo === 'empresa') {
          const e = empresas.get(id)
          return { id, nombre: e?.nombre ?? '—', detalle: `${n} ${n === 1 ? 'obra' : 'obras'}`, peso: n * 100 + (e?.nombre.length ?? 0) }
        }
        const c = contactos.get(id)
        const emp = c?.empresa_id ? empresas.get(c.empresa_id)?.nombre : null
        return { id, nombre: c?.nombre ?? '—', detalle: [emp, `${n} ${n === 1 ? 'obra' : 'obras'}`, c?.telefono].filter(Boolean).join(' · '), peso: n * 100 + (c?.nombre.length ?? 0) }
      }).sort((x, y) => y.peso - x.peso)
      const clave = `${p.tipo}:${p.a}:${p.b}`
      // Dudoso: mismo teléfono pero ninguno de los nombres contiene al otro («Juan Pérez» / «Juan García»).
      // «Ana María» / «Ana María Ruiz» es el mismo con el apellido añadido.
      const [k0, k1] = opciones.map(o => claveNombre(o.nombre))
      const apellidosDistintos = p.tipo === 'contacto' && !k0.startsWith(k1) && !k1.startsWith(k0)
      const nota = p.tipo === 'empresa'
        ? `Sus ${opciones.reduce((s, o) => s + parseInt(o.detalle), 0)} obras y sus contactos pasarán a la que se quede.`
        : apellidosDistintos
          ? 'Mismo teléfono pero nombres completos distintos: puede ser el teléfono de una oficina. Revísalo antes de unificar.'
          : 'Mismo teléfono: casi seguro que es la misma persona. Sus obras pasarán al que se quede.'
      return { p, clave, opciones, dudoso: apellidosDistintos, nota }
    })
  }, [datos, parejas])

  const resolver = async (t: (typeof tarjetas)[number], accion: 'unificar' | 'distintos') => {
    setOcupada(t.clave)
    try {
      if (accion === 'unificar') {
        const elegido = queda[t.clave] ?? t.opciones[0].id
        const quita = t.opciones.find(o => o.id !== elegido)!.id
        await unificar(t.p.tipo, elegido, quita)
        avisar('ok', 'Unificados', t.opciones.find(o => o.id === elegido)?.nombre)
      } else {
        await marcarDistintos(t.p)
        avisar('ok', 'Marcados como distintos', 'No se volverán a proponer.')
      }
      setParejas(ps => (ps ?? []).filter(x => x !== t.p))
      setRevisadas(n => n + 1)
      void recargar()
    } catch (e) {
      avisar('error', 'No se pudo completar', (e as { message?: string })?.message)
    } finally {
      setOcupada(null)
    }
  }

  const total = (parejas?.length ?? 0) + revisadas

  const progreso = total > 0 && (
    <span className="flex items-center gap-2.5 text-[13px] text-[#4B5563]">
      {revisadas} de {total} revisados
      <span className="block h-1.5 w-28 rounded-full bg-[var(--color-border)] overflow-hidden" aria-hidden>
        <span className="block h-full rounded-full bg-[var(--color-primary)] transition-[width]" style={{ width: `${(revisadas / total) * 100}%` }} />
      </span>
    </span>
  )

  return (
    <Layout>
      <Button variant="ghost" onClick={() => navigate('/directorio')} className="-ml-2.5 mb-4"><ArrowLeft className="h-3.5 w-3.5" /> Directorio</Button>
      <PageHeader
        title="Revisar duplicados"
        subtitle="Parecen ser la misma empresa o persona. Elige cuál se queda: al unificar, sus obras pasan a ese."
        action={<div className="max-sm:hidden">{progreso}</div>}
      />
      <div className="sm:hidden -mt-3 mb-5">{progreso}</div>

      {!parejas || !datos ? (
        <div role="status" className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3"><span className="sr-only">Cargando…</span>{Array.from({ length: 3 }, (_, i) => <Bloque key={i} className="h-60" />)}</div>
      ) : tarjetas.length === 0 ? (
        <EmptyState icon={CheckCircle2} title="Todo revisado" description="No quedan posibles duplicados en el directorio." action={<Button onClick={() => navigate('/directorio')}>Volver al directorio</Button>} />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {tarjetas.map(t => {
            const elegido = queda[t.clave] ?? t.opciones[0].id
            return (
              <article key={t.clave} className="flex flex-col gap-3 rounded-[var(--radius-lg)] p-4 shadow-[0_0_0_1px_var(--color-border)]">
                <div className="flex items-center justify-between gap-2">
                  <span className={cn('px-1.5 rounded-[6px] text-[11px] leading-[18px] font-medium', t.p.tipo === 'empresa' ? 'bg-[var(--color-primary-light)] text-[var(--color-primary)]' : 'bg-[#F4F4F5] text-[#3F3F46]')}>
                    {t.p.tipo === 'empresa' ? 'Empresa' : 'Contacto'}
                  </span>
                  <span className={cn('text-[12px]', t.dudoso ? 'text-[var(--color-warning-em)]' : 'text-[var(--color-muted)]')}>{t.dudoso ? `${t.p.motivo}, nombres distintos` : t.p.motivo}</span>
                </div>
                <fieldset className="flex flex-col gap-1.5">
                  <legend className="mb-1.5 text-[12px] text-[var(--color-muted)]">Se queda</legend>
                  {t.opciones.map(o => (
                    <label key={o.id} className={cn('flex items-center gap-2.5 rounded-[8px] px-2.5 py-2 cursor-pointer', elegido === o.id ? 'bg-[#F3F7FB] shadow-[inset_0_0_0_1px_#B3CDE3]' : 'shadow-[inset_0_0_0_1px_var(--color-border)]')}>
                      <input type="radio" name={t.clave} checked={elegido === o.id} onChange={() => setQueda(q => ({ ...q, [t.clave]: o.id }))} className="accent-[var(--color-primary)]" />
                      <span className="flex-1 min-w-0">
                        <span className="block text-[13px] font-medium truncate">{o.nombre}</span>
                        <span className="block text-[12px] leading-4 text-[var(--color-muted)] truncate">{o.detalle}</span>
                      </span>
                    </label>
                  ))}
                </fieldset>
                <p className="flex-1 text-[12px] leading-4 text-[#4B5563]">{t.nota}</p>
                <div className="flex gap-2">
                  <Button size="sm" variant={t.dudoso ? 'secondary' : 'primary'} loading={ocupada === t.clave} onClick={() => resolver(t, 'unificar')}>Unificar</Button>
                  <Button size="sm" variant="ghost" disabled={ocupada === t.clave} onClick={() => resolver(t, 'distintos')}>Son distintos</Button>
                </div>
              </article>
            )
          })}
        </div>
      )}
    </Layout>
  )
}
