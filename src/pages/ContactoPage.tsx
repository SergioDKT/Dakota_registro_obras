import { useMemo, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Mail, Merge, MessageCircle, Pencil, Phone, UserPlus } from 'lucide-react'
import { Layout, EmptyState } from '../components/Layout'
import { Button } from '../components/ui/Button'
import { ComercialBadge } from '../components/ui/Badge'
import { Bloque } from '../components/ui/Skeleton'
import { ModalContacto } from '../components/directorio/ModalContacto'
import { ModalUnificarContacto } from '../components/directorio/ModalUnificarContacto'
import { ObrasDirectorio } from '../components/directorio/ObrasDirectorio'
import { useAuth } from '../hooks/useAuthContext'
import { useDirectorio } from '../hooks/useDirectorio'
import { descargarVCard, enlaceLlamada, enlaceWhatsApp, ETIQUETA_TIPO, fechaCorta, resumenObras } from '../lib/directorio'
import type { RolComercial } from '../types/database'

/**
 * Prototipo: ficha de un contacto del directorio (propuesta F2). Llamar, WhatsApp, correo y «Guardar en el móvil»
 * (descarga su tarjeta de contacto). Sus obras y con quién trabaja.
 */
const iniciales = (n: string) => n.split(/\s+/).filter(Boolean).slice(0, 2).map(p => p[0]?.toUpperCase()).join('')
const accion = 'inline-flex items-center justify-center gap-2 h-9 px-3.5 rounded-[var(--radius-md)] text-[13px] font-medium transition-colors'

export function ContactoPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const location = useLocation()
  const { isAdmin, comercial: yo } = useAuth()
  const { datos, recargar } = useDirectorio()
  const [editando, setEditando] = useState(false)
  const [unificando, setUnificando] = useState(false)

  const contacto = datos?.contactos.find(c => c.id === id)
  const empresa = contacto?.empresa_id ? datos?.empresas.find(e => e.id === contacto.empresa_id) : undefined
  const obras = useMemo(() => (datos?.obras ?? []).filter(o => o.jefe_id === id), [datos, id])
  const r = resumenObras(obras)
  const ultimaVisita = obras.reduce<string | null>((m, o) => (o.fecha_visita && (!m || o.fecha_visita > m) ? o.fecha_visita : m), null)
  const nombreEmpresa = new Map((datos?.empresas ?? []).map(e => [e.id, e.nombre]))
  const promotoras = [...new Set(obras.map(o => o.promotora_id).filter(Boolean))].map(pid => ({ id: pid!, nombre: nombreEmpresa.get(pid!) ?? '—' }))
  const comerciales = [...new Map(obras.filter(o => o.comerciales).map(o => [o.comerciales!.nombre, o.comerciales!])).values()]
  const puedeEditar = !!contacto && (isAdmin || contacto.creado_por === yo?.id)
  const volver = () => (location.key !== 'default' ? navigate(-1) : navigate('/directorio?tab=contactos'))

  if (datos && !contacto) {
    return <Layout><EmptyState title="Contacto no encontrado" description="Puede que se haya unificado con otro o borrado." action={<Button onClick={() => navigate('/directorio?tab=contactos')}>Ir al directorio</Button>} /></Layout>
  }

  return (
    <Layout>
      <div className="flex items-center justify-between gap-3">
        <Button variant="ghost" onClick={volver} className="-ml-2.5"><ArrowLeft className="h-3.5 w-3.5" /> Volver</Button>
        <div className="flex gap-2">
          {contacto && isAdmin && <Button variant="ghost" onClick={() => setUnificando(true)}><Merge className="h-3.5 w-3.5" /> Unificar<span className="max-sm:hidden">con otro</span></Button>}
          {puedeEditar && <Button variant="secondary" onClick={() => setEditando(true)}><Pencil className="h-3.5 w-3.5" /> Editar</Button>}
        </div>
      </div>

      {!contacto ? (
        <div role="status" className="mt-6 flex flex-col gap-4"><span className="sr-only">Cargando…</span><Bloque className="h-14 w-80" /><Bloque className="h-40" /></div>
      ) : (
        <>
          <header className="mt-5 mb-7 flex flex-wrap items-center justify-between gap-5">
            <div className="flex items-center gap-4 min-w-0">
              <span className="h-14 w-14 shrink-0 grid place-items-center rounded-full bg-[var(--color-primary-light)] text-[20px] font-semibold text-[var(--color-primary)]" aria-hidden>{iniciales(contacto.nombre)}</span>
              <div className="min-w-0">
                <h1 className="text-[26px] leading-8 font-semibold tracking-[-0.25px] text-[var(--color-text)]">{contacto.nombre}</h1>
                <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-[#4B5563]">
                  {contacto.cargo}
                  {empresa && <>{' '}en <Link to={`/directorio/empresas/${empresa.id}`} className="px-2 rounded-[6px] bg-[var(--color-primary-light)] font-medium text-[var(--color-primary)] hover:underline">{empresa.nombre}</Link></>}
                  {r.provincia && <><span className="text-[var(--color-disabled)]">·</span>{r.provincia}</>}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2 max-sm:w-full max-sm:[&>*]:flex-1">
              {contacto.telefono && (
                <>
                  <a href={enlaceLlamada(contacto.telefono)} className={`${accion} bg-[var(--color-primary)] text-white hover:bg-[var(--color-primary-hover)]`}><Phone className="h-3.5 w-3.5" /> Llamar</a>
                  <a href={enlaceWhatsApp(contacto.telefono)} target="_blank" rel="noreferrer" className={`${accion} bg-white text-[var(--color-text)] shadow-[0_0_0_1px_var(--color-border-strong)] hover:bg-[var(--color-control-hover)]`}><MessageCircle className="h-3.5 w-3.5" /> WhatsApp</a>
                </>
              )}
              {contacto.email && (
                <a href={`mailto:${contacto.email}`} className={`${accion} bg-white text-[var(--color-text)] shadow-[0_0_0_1px_var(--color-border-strong)] hover:bg-[var(--color-control-hover)]`}><Mail className="h-3.5 w-3.5" /> Correo</a>
              )}
              <button type="button" onClick={() => descargarVCard(contacto, empresa)} className={`${accion} bg-white text-[var(--color-text)] shadow-[0_0_0_1px_var(--color-border-strong)] hover:bg-[var(--color-control-hover)]`}>
                <UserPlus className="h-3.5 w-3.5" /> Guardar en el móvil
              </button>
            </div>
          </header>

          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_300px] gap-8 items-start">
            <div className="flex flex-col gap-8 min-w-0">
              <section className="flex flex-col gap-3">
                <h2 className="pb-2 border-b border-[var(--color-border)] text-[14px] leading-5 font-semibold">Datos de contacto</h2>
                <dl className="flex flex-col gap-2.5 text-[13px]">
                  {[
                    ['Nombre completo', contacto.nombre],
                    ['Teléfono', contacto.telefono],
                    ['Correo', contacto.email],
                    ['Cargo', contacto.cargo],
                    ['Empresa', empresa ? `${empresa.nombre} · ${ETIQUETA_TIPO[empresa.tipo].toLowerCase()}` : null],
                  ].map(([k, v]) => (
                    <div key={k} className="grid grid-cols-1 sm:grid-cols-[160px_minmax(0,1fr)] gap-x-4 gap-y-0.5">
                      <dt className="text-[var(--color-muted)]">{k}</dt>
                      <dd className="text-[var(--color-text)] tabular-nums">
                        {v ?? (puedeEditar && (k === 'Correo' || k === 'Teléfono')
                          ? <button type="button" onClick={() => setEditando(true)} className="font-medium text-[var(--color-primary)] hover:underline">+ Añadir {k.toLowerCase()}</button>
                          : <span className="text-[var(--color-disabled)]">—</span>)}
                      </dd>
                    </div>
                  ))}
                </dl>
              </section>

              <section className="flex flex-col gap-3">
                <h2 className="pb-2 border-b border-[var(--color-border)] text-[14px] leading-5 font-semibold">Sus obras <span className="font-normal text-[var(--color-muted)]">· {obras.length}</span></h2>
                <ObrasDirectorio obras={obras} extra={o => (o.promotora_id ? nombreEmpresa.get(o.promotora_id) ?? null : null)} />
              </section>
            </div>

            <aside className="flex flex-col gap-4">
              <section aria-label="Resumen" className="grid grid-cols-3 rounded-[var(--radius-lg)] p-4 text-center shadow-[0_0_0_1px_var(--color-border)]">
                {[[String(r.total), r.total === 1 ? 'obra' : 'obras'], [String(r.ganadas), r.ganadas === 1 ? 'ganada' : 'ganadas'], [fechaCorta(ultimaVisita), 'última visita']].map(([v, l]) => (
                  <span key={l} className="flex flex-col"><span className="text-[20px] leading-7 font-semibold tabular-nums">{v}</span><span className="text-[12px] text-[var(--color-muted)]">{l}</span></span>
                ))}
              </section>
              <section className="flex flex-col gap-2.5 rounded-[var(--radius-lg)] p-4 text-[13px] shadow-[0_0_0_1px_var(--color-border)]">
                <h2 className="text-[14px] font-semibold">Con quién trabaja</h2>
                {promotoras.map(p => (
                  <div key={p.id} className="flex justify-between gap-3"><span className="text-[var(--color-muted)]">Promotora</span><Link to={`/directorio/empresas/${p.id}`} className="font-medium text-[var(--color-primary)] hover:underline truncate">{p.nombre}</Link></div>
                ))}
                {empresa && <div className="flex justify-between gap-3"><span className="text-[var(--color-muted)]">{ETIQUETA_TIPO[empresa.tipo]}</span><Link to={`/directorio/empresas/${empresa.id}`} className="font-medium text-[var(--color-primary)] hover:underline truncate">{empresa.nombre}</Link></div>}
                {comerciales.map(c => (
                  <div key={c.nombre} className="flex justify-between items-center gap-3"><span className="text-[var(--color-muted)]">Comercial Dakota</span><ComercialBadge nombre={c.nombre} rol={c.rol as RolComercial} color={c.color} /></div>
                ))}
                {!promotoras.length && !empresa && !comerciales.length && <p className="text-[var(--color-muted)]">Sin datos todavía.</p>}
              </section>
              <p className="text-[12px] leading-4 text-[var(--color-muted)]">«Guardar en el móvil» descarga su tarjeta de contacto (nombre, teléfono, correo y empresa) para añadirla a la agenda.</p>
            </aside>
          </div>
        </>
      )}

      {unificando && contacto && (
        <ModalUnificarContacto datos={datos} contacto={contacto} onClose={() => setUnificando(false)} onHecho={() => { setUnificando(false); void recargar() }} />
      )}
      {editando && contacto && (
        <ModalContacto datos={datos} onCreado={recargar} contacto={contacto} onClose={() => setEditando(false)} onGuardado={() => { setEditando(false); void recargar() }} />
      )}
    </Layout>
  )
}
