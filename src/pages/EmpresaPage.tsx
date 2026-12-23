import { useMemo, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Pencil, Phone, Plus } from 'lucide-react'
import { Layout, EmptyState } from '../components/Layout'
import { Button } from '../components/ui/Button'
import { ComercialBadge } from '../components/ui/Badge'
import { Bloque } from '../components/ui/Skeleton'
import { ModalContacto } from '../components/directorio/ModalContacto'
import { ModalEmpresa } from '../components/directorio/ModalEmpresa'
import { ObrasDirectorio } from '../components/directorio/ObrasDirectorio'
import { useAuth } from '../hooks/useAuthContext'
import { useDirectorio } from '../hooks/useDirectorio'
import { enlaceLlamada, ETIQUETA_TIPO, fechaCorta, resumenObras } from '../lib/directorio'
import { cn } from '../lib/utils'
import type { RolComercial, TipoEmpresa } from '../types/database'

/** Prototipo: ficha de una empresa del directorio — sus contactos, sus obras y con quién trabaja. */
const iniciales = (n: string) => n.split(/\s+/).filter(Boolean).slice(0, 2).map(p => p[0]?.toUpperCase()).join('')
const COLOR_TIPO: Record<TipoEmpresa, string> = {
  constructora: 'bg-[var(--color-primary-light)] text-[var(--color-primary)]',
  promotora: 'bg-[#F3E8FF] text-[#6B21A8]',
  ambas: 'bg-[#E0F2FE] text-[#075985]',
}

export function EmpresaPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const location = useLocation()
  const { isAdmin, comercial: yo } = useAuth()
  const { datos, recargar } = useDirectorio()
  const [editando, setEditando] = useState(false)
  const [nuevoContacto, setNuevoContacto] = useState(false)

  const empresa = datos?.empresas.find(e => e.id === id)
  const obras = useMemo(() => (datos?.obras ?? []).filter(o => o.constructora_id === id || o.promotora_id === id), [datos, id])
  const contactos = useMemo(() => (datos?.contactos ?? []).filter(c => c.empresa_id === id), [datos, id])
  const r = resumenObras(obras)
  const nombreEmpresa = new Map((datos?.empresas ?? []).map(e => [e.id, e.nombre]))
  const socios = [...new Set(obras.flatMap(o => [o.promotora_id, o.constructora_id]).filter(x => x && x !== id))].map(sid => ({ id: sid!, nombre: nombreEmpresa.get(sid!) ?? '—' }))
  const comerciales = [...new Map(obras.filter(o => o.comerciales).map(o => [o.comerciales!.nombre, o.comerciales!])).values()]
  const obrasDe = (cid: string) => (datos?.obras ?? []).filter(o => o.jefe_id === cid).length
  const puedeEditar = !!empresa && (isAdmin || empresa.creado_por === yo?.id)
  const volver = () => (location.key !== 'default' ? navigate(-1) : navigate('/directorio'))

  if (datos && !empresa) {
    return <Layout><EmptyState title="Empresa no encontrada" description="Puede que se haya unificado con otra o borrado." action={<Button onClick={() => navigate('/directorio')}>Ir al directorio</Button>} /></Layout>
  }

  return (
    <Layout>
      <div className="flex items-center justify-between gap-3">
        <Button variant="ghost" onClick={volver} className="-ml-2.5"><ArrowLeft className="h-3.5 w-3.5" /> Volver</Button>
        {puedeEditar && <Button variant="secondary" onClick={() => setEditando(true)}><Pencil className="h-3.5 w-3.5" /> Editar</Button>}
      </div>

      {!empresa ? (
        <div role="status" className="mt-6 flex flex-col gap-4"><span className="sr-only">Cargando…</span><Bloque className="h-14 w-80" /><Bloque className="h-40" /></div>
      ) : (
        <>
          <header className="mt-5 mb-7 flex items-center gap-4 min-w-0">
            <span className={cn('h-14 w-14 shrink-0 grid place-items-center rounded-[12px] text-[20px] font-semibold', COLOR_TIPO[empresa.tipo])} aria-hidden>{iniciales(empresa.nombre)}</span>
            <div className="min-w-0">
              <h1 className="text-[26px] leading-8 font-semibold tracking-[-0.25px] text-[var(--color-text)]">{empresa.nombre}</h1>
              <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-[#4B5563]">
                <span className={cn('px-2 rounded-[6px] font-medium', COLOR_TIPO[empresa.tipo])}>{ETIQUETA_TIPO[empresa.tipo]}</span>
                {r.provincia && <><span className="text-[var(--color-disabled)]">·</span>{r.provincia}</>}
              </p>
            </div>
          </header>

          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_300px] gap-8 items-start">
            <div className="flex flex-col gap-8 min-w-0">
              <section className="flex flex-col gap-3">
                <div className="flex items-center justify-between gap-3 pb-2 border-b border-[var(--color-border)]">
                  <h2 className="text-[14px] leading-5 font-semibold">Contactos <span className="font-normal text-[var(--color-muted)]">· {contactos.length}</span></h2>
                  <Button size="sm" variant="ghost" onClick={() => setNuevoContacto(true)}><Plus className="h-3.5 w-3.5" /> Añadir</Button>
                </div>
                {contactos.length === 0 ? <p className="text-[13px] text-[var(--color-muted)]">Sin contactos todavía.</p> : (
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {contactos.map(c => (
                      <li key={c.id} className="flex items-center gap-3 rounded-[10px] px-3 py-2.5 shadow-[0_0_0_1px_var(--color-border)]">
                        <Link to={`/directorio/contactos/${c.id}`} className="flex flex-1 min-w-0 items-center gap-3 hover:underline-offset-2">
                          <span className="h-8 w-8 shrink-0 grid place-items-center rounded-full bg-[#F4F4F5] text-[12px] font-semibold text-[#52525B]" aria-hidden>{iniciales(c.nombre)}</span>
                          <span className="min-w-0">
                            <span className="block text-[13px] font-medium text-[var(--color-text)] truncate">{c.nombre}</span>
                            <span className="block text-[12px] leading-4 text-[var(--color-muted)] truncate">{c.cargo} · {obrasDe(c.id)} {obrasDe(c.id) === 1 ? 'obra' : 'obras'}</span>
                          </span>
                        </Link>
                        {c.telefono && (
                          <a href={enlaceLlamada(c.telefono)} aria-label={`Llamar a ${c.nombre}`} className="h-8 w-8 shrink-0 grid place-items-center rounded-[var(--radius-md)] text-[var(--color-primary)] hover:bg-[var(--color-primary-light)]">
                            <Phone className="h-3.5 w-3.5" />
                          </a>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section className="flex flex-col gap-3">
                <h2 className="pb-2 border-b border-[var(--color-border)] text-[14px] leading-5 font-semibold">Obras <span className="font-normal text-[var(--color-muted)]">· {obras.length}</span></h2>
                <ObrasDirectorio obras={obras} extra={o => (o.promotora_id === id ? 'como promotora' : o.constructora_id === id ? 'como constructora' : null)} />
              </section>
            </div>

            <aside className="flex flex-col gap-4">
              <section aria-label="Resumen" className="grid grid-cols-3 rounded-[var(--radius-lg)] p-4 text-center shadow-[0_0_0_1px_var(--color-border)]">
                {[[String(r.total), r.total === 1 ? 'obra' : 'obras'], [String(r.ganadas), r.ganadas === 1 ? 'ganada' : 'ganadas'], [fechaCorta(r.ultima), 'última obra']].map(([v, l]) => (
                  <span key={l} className="flex flex-col"><span className="text-[20px] leading-7 font-semibold tabular-nums">{v}</span><span className="text-[12px] text-[var(--color-muted)]">{l}</span></span>
                ))}
              </section>
              <section className="flex flex-col gap-2.5 rounded-[var(--radius-lg)] p-4 text-[13px] shadow-[0_0_0_1px_var(--color-border)]">
                <h2 className="text-[14px] font-semibold">Con quién trabaja</h2>
                {socios.map(s => (
                  <Link key={s.id} to={`/directorio/empresas/${s.id}`} className="font-medium text-[var(--color-primary)] hover:underline truncate">{s.nombre}</Link>
                ))}
                {comerciales.map(c => (
                  <div key={c.nombre} className="flex justify-between items-center gap-3"><span className="text-[var(--color-muted)]">Comercial Dakota</span><ComercialBadge nombre={c.nombre} rol={c.rol as RolComercial} color={c.color} /></div>
                ))}
                {!socios.length && !comerciales.length && <p className="text-[var(--color-muted)]">Sin datos todavía.</p>}
              </section>
            </aside>
          </div>
        </>
      )}

      {editando && empresa && <ModalEmpresa datos={datos} empresa={empresa} onClose={() => setEditando(false)} onGuardado={() => { setEditando(false); void recargar() }} />}
      {nuevoContacto && empresa && (
        <ModalContacto datos={datos} onCreado={recargar} inicial={{ empresa_id: empresa.id }} onClose={() => setNuevoContacto(false)} onGuardado={() => { setNuevoContacto(false); void recargar() }} />
      )}
    </Layout>
  )
}
