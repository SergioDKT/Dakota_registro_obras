import type { ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import type { ColumnaDef } from '../../lib/directorioTabla'
import type { ObraDirectorio } from '../../lib/directorio'
import { colorDeComercial } from '../../lib/paleta'

/** Comercial Dakota de una fila: el primero con su color y «+N» si hay más (todos en el título). */
export function ComercialesDirectorio({ lista }: { lista: NonNullable<ObraDirectorio['comerciales']>[] }) {
  if (!lista.length) return <span className="text-[13px] text-[var(--color-muted)]">—</span>
  return (
    <span className="flex items-center gap-1.5 text-[13px] text-[var(--color-text)]" title={lista.map(c => c.nombre).join(', ')}>
      <span className="h-2 w-2 rounded-full shrink-0" style={{ background: colorDeComercial(lista[0]) }} aria-hidden />
      {lista[0].nombre}
      {lista.length > 1 && <span className="text-[var(--color-muted)]">+{lista.length - 1}</span>}
    </span>
  )
}

/**
 * Prototipo: tabla del directorio con el mismo aspecto que la de obras (ObraTable): tarjeta blanca, cabecera
 * de 36px, filas separadas por una línea, primera columna con nombre y subtítulo. La fila entera abre la ficha.
 */
export function TablaDirectorio<T>({ filas, columnas, defs, titulo, clave, enlace }: {
  filas: T[]
  columnas: string[]
  defs: Record<string, ColumnaDef<T>>
  /** Primera columna, siempre visible */
  titulo: { label: string; nombre: (f: T) => string; subtitulo: (f: T) => ReactNode }
  clave: (f: T) => string
  enlace: (f: T) => string
}) {
  const navigate = useNavigate()
  return (
    <div className="overflow-x-auto rounded-[var(--radius-lg)] bg-white shadow-[var(--shadow-low)]">
      <table className="w-full text-left border-collapse">
        <Cabecera titulo={titulo.label} columnas={columnas} defs={defs} />
        <tbody className="divide-y divide-[var(--color-border)]">
          {filas.map(f => (
            <tr
              key={clave(f)}
              onClick={() => navigate(enlace(f))}
              onKeyDown={e => {
                if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); navigate(enlace(f)) }
              }}
              tabIndex={0}
              role="link"
              aria-label={titulo.nombre(f)}
              className="cursor-pointer hover:bg-[var(--color-bg)] active:bg-[var(--color-control-selected)] focus-visible:shadow-[inset_0_0_0_2px_rgba(0,84,150,.35)] transition-colors duration-[150ms]"
            >
              <td className="px-3 py-2 min-w-0 max-w-[280px]">
                {/* Que la fila no vuelva a navegar: la ficha entraría dos veces en el historial */}
                <Link to={enlace(f)} tabIndex={-1} className="block" onClick={e => e.stopPropagation()}>
                  <p className="text-[13px] font-medium text-[var(--color-text)] truncate leading-[18px]">{titulo.nombre(f)}</p>
                  <p className="text-[12px] text-[var(--color-muted)] truncate">{titulo.subtitulo(f)}</p>
                </Link>
              </td>
              {columnas.map(id => {
                const { cellClassName = '', rotulo, render } = defs[id]
                const valor = render(f)
                return <td key={id} data-rotulo={rotulo} data-vacio={valor === '—' || undefined} className={`px-3 py-2 ${cellClassName}`}>{valor}</td>
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function Cabecera<T>({ titulo, columnas, defs }: { titulo: string; columnas: string[]; defs: Record<string, ColumnaDef<T>> }) {
  return (
    <thead>
      <tr className="border-b border-[var(--color-border)] text-[13px] font-normal text-[var(--color-muted)]">
        <th scope="col" className="px-3 h-9 font-normal whitespace-nowrap">{titulo}</th>
        {columnas.map(id => <th key={id} scope="col" className="px-3 h-9 font-normal whitespace-nowrap">{defs[id].label}</th>)}
      </tr>
    </thead>
  )
}

const Hueco = ({ className }: { className: string }) => <span className={`inline-block align-middle rounded-[4px] bg-[#EFEFEF] motion-safe:animate-pulse ${className}`} aria-hidden />

/** Esqueleto con las columnas del usuario, como ObraTableSkeleton: al llegar los datos nada se recoloca. */
export function TablaDirectorioSkeleton<T>({ titulo, columnas, defs, filas }: { titulo: string; columnas: string[]; defs: Record<string, ColumnaDef<T>>; filas: number }) {
  return (
    <div role="status" aria-live="polite" className="overflow-x-auto rounded-[var(--radius-lg)] bg-white shadow-[var(--shadow-low)]">
      <span className="sr-only">Cargando…</span>
      <table className="w-full text-left border-collapse" aria-hidden>
        <Cabecera titulo={titulo} columnas={columnas} defs={defs} />
        <tbody className="divide-y divide-[var(--color-border)]">
          {Array.from({ length: filas }, (_, i) => (
            <tr key={i}>
              <td className="px-3 py-2 min-w-0 max-w-[280px]">
                <p className="text-[13px] leading-[18px]"><Hueco className={i % 3 === 0 ? 'h-3 w-[200px]' : i % 3 === 1 ? 'h-3 w-[140px]' : 'h-3 w-[170px]'} /></p>
                <p className="text-[12px]"><Hueco className={i % 2 ? 'h-2.5 w-[70px]' : 'h-2.5 w-[100px]'} /></p>
              </td>
              {columnas.map(id => <td key={id} className={`px-3 py-2 ${defs[id].cellClassName ?? ''}`}><Hueco className={defs[id].hueco} /></td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
