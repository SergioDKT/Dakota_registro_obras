import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, Check, ChevronRight, Copy, Mail, MessageCircle, Phone, type LucideIcon } from 'lucide-react'
import type { EstadoObra, EstadoRegistro } from '../types/database'
import { avisar } from '../lib/avisos'
import { enlaceLlamada, enlaceWhatsApp, leerContacto } from '../lib/directorio'
import { cn } from '../lib/utils'
import { EstadoRegistroBadge } from './ui/Badge'

/* Prototipo: piezas de la ficha de obra, compartidas por la ficha y la vista previa del listado. */

/** Prototipo: copiar un dato con un clic (✓ durante 1,5 s y aviso). */
function useCopiar() {
  const [copiado, setCopiado] = useState(false)
  const copiar = async (valor: string, etiqueta: string) => {
    if (window.getSelection()?.toString()) return // estaba seleccionando un trozo a mano: no pisarlo
    try {
      await navigator.clipboard.writeText(valor)
      setCopiado(true)
      setTimeout(() => setCopiado(false), 1500)
      avisar('ok', 'Copiado', etiqueta)
    } catch {
      avisar('error', 'No se pudo copiar', 'Selecciónalo y cópialo a mano.')
    }
  }
  return [copiado, copiar] as const
}

export function Field({ icon: Icon, label, value, mono, muted, copiable = true, enlace }: {
  icon?: LucideIcon
  /** Prototipo: ficha del directorio a la que lleva el valor (empresa o contacto) */
  enlace?: string | null
  label: string
  value?: string | null
  mono?: boolean
  muted?: boolean
  /** Prototipo: clic en el valor = copiarlo (apagado en los estados, que no son datos que se peguen en otro sitio) */
  copiable?: boolean
}) {
  const [copiado, copiarValor] = useCopiar()
  if (!value) return null
  const copiar = () => copiarValor(value, label)
  const texto = `text-[13px] leading-5 whitespace-pre-wrap min-w-0 break-words ${muted ? 'text-[var(--color-muted)]' : 'text-[var(--color-text)]'} ${mono ? 'tabular-nums' : ''}`
  // Prototipo Palermo: fila etiqueta / valor
  return (
    <div className="grid grid-cols-1 sm:grid-cols-[160px_minmax(0,1fr)] gap-x-4 gap-y-0.5">
      <dt className="flex items-start gap-2 self-start text-[13px] leading-5 text-[var(--color-muted)]">
        {Icon && <Icon className="mt-[3px] h-3.5 w-3.5 shrink-0 opacity-80" strokeWidth={1.5} aria-hidden />}
        {label}
      </dt>
      <dd className="min-w-0">
        {copiable ? (
          <button
            type="button"
            onClick={copiar}
            title={`Copiar ${label.toLowerCase()}`}
            className={`group -mx-1.5 -my-0.5 px-1.5 py-0.5 max-w-full inline-flex items-start gap-1.5 text-left select-text rounded-[var(--radius-sm)] cursor-copy hover:bg-[var(--color-control-hover)] transition-colors ${texto}`}
          >
            <span className="min-w-0">{value}</span>
            {copiado
              ? <Check className="mt-[3px] h-3.5 w-3.5 shrink-0 text-[var(--color-success)]" aria-hidden />
              : <Copy className="mt-[3px] h-3.5 w-3.5 shrink-0 text-[var(--color-muted)] opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity" aria-hidden />}
          </button>
        ) : (
          <span className={texto}>{value}</span>
        )}
        {enlace && (
          <Link to={enlace} className="ml-1.5 inline-flex items-center gap-0.5 align-top text-[12px] leading-5 font-medium text-[var(--color-primary)] hover:underline">
            Ver ficha <ArrowUpRight className="h-3 w-3" aria-hidden />
          </Link>
        )}
      </dd>
    </div>
  )
}

const accion = 'inline-flex items-center justify-center gap-1.5 h-7 px-2.5 rounded-[var(--radius-md)] bg-white text-[13px] font-medium text-[var(--color-text)] shadow-[0_0_0_1px_var(--color-border-strong)] hover:bg-[var(--color-control-hover)] transition-colors'

/** Botones para hablar con el jefe de obra, sacados del texto de contacto; en móvil, a todo el ancho. */
export function AccionesContacto({ contacto, className }: { contacto: string | null; className?: string }) {
  const { tel, email } = leerContacto(contacto)
  if (!tel && !email) return null
  return (
    <div className={cn('flex flex-wrap gap-2 max-sm:w-full max-sm:[&>*]:flex-1', className)}>
      {tel && <a href={enlaceLlamada(tel)} className={accion}><Phone className="h-3.5 w-3.5" /> Llamar</a>}
      {tel && <a href={enlaceWhatsApp(tel)} target="_blank" rel="noreferrer" className={accion}><MessageCircle className="h-3.5 w-3.5" /> WhatsApp</a>}
      {email && <a href={`mailto:${email}`} className={accion}><Mail className="h-3.5 w-3.5" /> Correo</a>}
    </div>
  )
}

/** Sección de la columna principal: título con línea inferior y contenido sin tarjeta (Palermo). */
export function Seccion({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="pb-2 border-b border-[var(--color-border)] text-[14px] leading-5 font-semibold text-[var(--color-text)]">{titulo}</h2>
      {children}
    </section>
  )
}

export function ReferenciaCopiable({ referencia }: { referencia: string }) {
  const [copiado, copiar] = useCopiar()
  return (
    <button
      type="button"
      onClick={() => copiar(referencia, 'Referencia')}
      title="Copiar referencia"
      className="relative -mx-1.5 -my-0.5 px-1.5 py-0.5 inline-flex items-center gap-1.5 whitespace-nowrap normal-nums rounded-[var(--radius-sm)] select-text cursor-copy hover:bg-[var(--color-control-hover)] transition-colors pointer-coarse:after:absolute pointer-coarse:after:-inset-x-2 pointer-coarse:after:-inset-y-3 pointer-coarse:after:content-['']"
    >
      {referencia}
      {copiado
        ? <Check className="h-3.5 w-3.5 text-[var(--color-success)]" aria-hidden />
        : <Copy className="h-3.5 w-3.5 text-[var(--color-muted)]" aria-hidden />}
    </button>
  )
}

/* ───────────── Estado y seguimiento: recorrido en pastillas (prototipo, propuesta E3) ───────────── */

type Tono = 'azul' | 'verde' | 'rojo' | 'gris' | 'ambar'
const TONOS: Record<Tono, string> = {
  azul: 'text-[var(--color-primary)] bg-[var(--color-primary-light)]',
  verde: 'text-[#15803D] bg-[#DCFCE7]',
  rojo: 'text-[#B91C1C] bg-[#FEE2E2]',
  gris: 'text-[#3F3F46] bg-[#F1F1F1]',
  ambar: 'text-[#B45309] bg-[#FEF3C7]',
}

/** Misma fila etiqueta / valor que `Field`, con el valor libre (el recorrido o el motivo). */
export function FilaEstado({ icon: Icon, label, children }: { icon: LucideIcon; label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-[160px_minmax(0,1fr)] gap-x-4 gap-y-1.5 sm:items-center">
      <dt className="flex items-start gap-2 text-[13px] leading-5 text-[var(--color-muted)]">
        <Icon className="mt-[3px] h-3.5 w-3.5 shrink-0 opacity-80" strokeWidth={1.5} aria-hidden />
        {label}
      </dt>
      <dd className="min-w-0">{children}</dd>
    </div>
  )
}

/**
 * Tres pasos del mismo ancho (rejilla de 3 columnas iguales), así las dos filas quedan alineadas columna a columna:
 * hechos en gris suave con ✓, el actual en su color con ● (o con su `pastilla`) y los siguientes con contorno y ○. La › va centrada en el hueco.
 */
function Recorrido({ label, pasos, actual, tono, pastilla }: { label: string; pasos: string[]; actual: number; tono: Tono; pastilla?: React.ReactNode }) {
  // Sin estado: un solo bloque del mismo ancho y alto que los tres pasos, así la fila no crece ni descuadra a la siguiente
  if (actual < 0) {
    return (
      <p className="flex items-center gap-1.5 w-full max-w-[540px] min-h-7 px-2.5 py-1 rounded-[var(--radius-md)] border border-dashed border-[var(--color-border-strong)] text-[12px] sm:text-[13px] leading-4 text-[var(--color-muted)]">
        <span className="grid place-items-center h-3 w-3 shrink-0" aria-hidden>
          <span className="h-2 w-2 rounded-full shadow-[inset_0_0_0_1.5px_currentColor]" />
        </span>
        Sin especificar
      </p>
    )
  }
  return (
    <ol aria-label={label} className="recorrido grid grid-cols-3 gap-5 sm:gap-6 w-full max-w-[540px]">
      {pasos.map((paso, i) => (
        <li key={paso} aria-current={i === actual ? 'step' : undefined} className="relative min-w-0">
          <span
            className={cn(
              'flex items-center gap-1.5 w-full h-full min-h-7 px-2.5 py-1 rounded-[var(--radius-md)] text-left text-[12px] sm:text-[13px] leading-4',
              i === actual ? cn('font-semibold', TONOS[tono])
                : i < actual ? 'text-[#71717A] bg-[#FAFAFA]'
                : 'text-[var(--color-disabled)] shadow-[inset_0_0_0_1px_var(--color-border)]',
            )}
          >
            {/* Icono siempre en el mismo hueco de 12 px: ✓ hecho, ● actual, ○ pendiente; así el texto arranca igual en todas */}
            {i === actual && pastilla ? pastilla : <><span className="grid place-items-center h-3 w-3 shrink-0" aria-hidden>
              {i < actual ? <Check className="h-3 w-3" strokeWidth={2.75} />
                : i === actual ? <span className="h-1.5 w-1.5 rounded-full bg-current" />
                : <span className="h-2 w-2 rounded-full shadow-[inset_0_0_0_1.5px_currentColor]" />}
            </span>
            {paso}</>}
          </span>
          {i < pasos.length - 1 && (
            <ChevronRight className="absolute top-1/2 -translate-y-1/2 -right-[17px] sm:-right-[19px] h-3.5 w-3.5 text-[var(--color-border-strong)]" aria-hidden />
          )}
        </li>
      ))}
    </ol>
  )
}

export function RecorridoObra({ estado }: { estado: EstadoObra | null }) {
  // «Pausada» ocupa el sitio de «En ejecución»; sin estado, «Sin especificar»
  const pasos = ['En proyecto', estado === 'pausada' ? 'Pausada' : 'En ejecución', 'Finalizada']
  const actual = estado === 'en_proyecto' ? 0 : estado === 'en_ejecucion' || estado === 'pausada' ? 1 : estado === 'finalizada' ? 2 : -1
  const tono: Tono = estado === 'en_proyecto' ? 'azul' : estado === 'en_ejecucion' ? 'verde' : estado === 'pausada' ? 'ambar' : 'gris'
  return <Recorrido label="Fase de la obra" pasos={pasos} actual={actual} tono={tono} />
}

export function RecorridoRegistro({ estado }: { estado: EstadoRegistro }) {
  const cierre = estado === 'ganada' ? 'Ganada' : estado === 'perdida' ? 'Perdida' : 'Ganada o perdida'
  const tono: Tono = estado === 'ganada' ? 'verde' : estado === 'perdida' ? 'rojo' : 'azul'
  return <Recorrido label="Situación" pasos={['Registrada', 'En negociación', cierre]} actual={estado === 'activa' ? 1 : 2} tono={tono}
    pastilla={<EstadoRegistroBadge estado={estado} />} />
}

/** Motivo en una caja del color del desenlace; clic en el texto para copiarlo (como el resto de datos). */
export function MotivoRegistro({ estado, motivo }: { estado: EstadoRegistro; motivo: string }) {
  const [copiado, copiar] = useCopiar()
  const titulo = estado === 'ganada' ? 'Por qué se ganó' : estado === 'perdida' ? 'Por qué se perdió' : 'Motivo'
  return (
    <button
      type="button"
      onClick={() => copiar(motivo, 'Motivo')}
      title="Copiar motivo"
      className={cn(
        'group w-full max-w-[540px] flex flex-col gap-1 px-3.5 py-3 rounded-[var(--radius-md)] text-left text-[13px] leading-5 text-[var(--color-text)] select-text cursor-copy transition-[filter] hover:brightness-[0.98]',
        estado === 'ganada' ? 'bg-[#F0FDF4]' : estado === 'perdida' ? 'bg-[#FEF2F2]' : 'bg-[#F5F5F5]',
      )}
    >
      <span className={cn('flex items-center gap-1.5 text-[12px] leading-4 font-semibold', estado === 'ganada' ? 'text-[#15803D]' : estado === 'perdida' ? 'text-[#B91C1C]' : 'text-[var(--color-muted)]')}>
        {titulo}
        {copiado
          ? <Check className="h-3 w-3 text-[var(--color-success)]" aria-hidden />
          : <Copy className="h-3 w-3 opacity-0 group-hover:opacity-70 group-focus-visible:opacity-70 transition-opacity" aria-hidden />}
      </span>
      <span className="whitespace-pre-line break-words">{motivo}</span>
    </button>
  )
}
