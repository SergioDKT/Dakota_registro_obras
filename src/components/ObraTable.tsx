import { Link, useNavigate } from 'react-router-dom'
import { truncate } from '../lib/utils'
import { COLUMNAS_OBRA, type ColumnaObraId, type ObraConRelaciones } from '../lib/obraTableColumns'
import type { ModalOrigin } from './ui/Modal'
import { precargarObra } from '../lib/precarga'

interface ObraTableProps {
  obras: ObraConRelaciones[]
  columnas: ColumnaObraId[]
  /** Si se indica, la fila abre el preview en vez de navegar (cmd/ctrl+clic y clic central sobre el nombre siguen navegando directo). */
  onPreview?: (obra: ObraConRelaciones, origin: ModalOrigin) => void
}

function centroDe(el: Element): ModalOrigin {
  const rect = el.getBoundingClientRect()
  return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
}

export function ObraTable({ obras, columnas, onPreview }: ObraTableProps) {
  const navigate = useNavigate()

  const irA = (obra: ObraConRelaciones, origin: ModalOrigin) => (onPreview ? onPreview(obra, origin) : navigate(`/obras/${obra.id}`))

  return (
    <div className="overflow-x-auto rounded-[var(--radius-lg)] bg-white shadow-[var(--shadow-low)]">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="border-b border-[var(--color-border)] text-[13px] font-normal text-[var(--color-muted)]">
            <th scope="col" className="px-3 h-9 font-normal whitespace-nowrap">Obra</th>
            {columnas.map(id => (
              <th key={id} scope="col" className="px-3 h-9 font-normal whitespace-nowrap">
                {COLUMNAS_OBRA[id].label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--color-border)]">
          {obras.map(obra => (
            <tr
              key={obra.id}
              onClick={e => irA(obra, centroDe(e.currentTarget))}
              onKeyDown={e => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  irA(obra, centroDe(e.currentTarget))
                }
              }}
              tabIndex={0}
              onPointerEnter={() => precargarObra(obra.id)}
              onFocus={() => precargarObra(obra.id)}
              onTouchStart={() => precargarObra(obra.id)}
              role="link"
              aria-label={obra.nombre_obra}
              className="cursor-pointer hover:bg-[var(--color-bg)] active:bg-[var(--color-control-selected)] focus-visible:shadow-[inset_0_0_0_2px_rgba(0,84,150,.35)] transition-colors duration-[150ms]"
            >
              <td className="px-3 py-2 min-w-0 max-w-[280px]">
                <Link
                  to={`/obras/${obra.id}`}
                  tabIndex={-1}
                  className="block"
                  onClick={e => {
                    // Que la fila no vuelva a navegar: si no, la ficha entra dos veces en el historial y "Volver" necesita dos clics
                    e.stopPropagation()
                    if (!onPreview || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
                    e.preventDefault()
                    const fila = e.currentTarget.closest('tr')
                    onPreview(obra, fila ? centroDe(fila) : centroDe(e.currentTarget))
                  }}
                >
                  <p className="text-[13px] font-medium text-[var(--color-text)] truncate leading-[18px]">
                    {obra.nombre_obra}
                  </p>
                  <p className="text-[12px] text-[var(--color-muted)] truncate">
                    {obra.direccion ? truncate(obra.direccion, 60) : '—'}
                  </p>
                </Link>
              </td>
              {columnas.map(id => (
                <td key={id} className={`px-3 py-2 ${COLUMNAS_OBRA[id].cellClassName ?? ''}`}>
                  {COLUMNAS_OBRA[id].render(obra)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/** Hueco de esqueleto en línea: ocupa el mismo alto de línea que el texto que sustituirá. */
function Hueco({ className }: { className: string }) {
  return <span className={`inline-block align-middle rounded-[4px] bg-[#EFEFEF] motion-safe:animate-pulse ${className}`} aria-hidden />
}

/** Forma del dato de cada columna, para que el esqueleto ocupe lo mismo que el contenido real. */
const HUECO_COLUMNA: Record<ColumnaObraId, string> = {
  // Anchos ≈ ancho típico del dato real: la tabla reparte el espacio según su contenido,
  // así las columnas del esqueleto caen donde caerán las de verdad
  provincia: 'h-3 w-[104px]',
  comercial: 'h-5 w-[106px] rounded-full',
  fecha_visita: 'h-3 w-[72px]',
  fecha_registro: 'h-3 w-[72px]',
  estado: 'h-3 w-[85px]',
  estado_registro: 'h-[18px] w-[131px] rounded-[6px]',
  promotora: 'h-3 w-[120px]',
  constructora: 'h-3 w-[120px]',
}

/**
 * Prototipo: esqueleto de la tabla con la configuración del usuario — mismas columnas, mismo orden,
 * mismas cabeceras reales y mismas clases de celda que ObraTable, y tantas filas como su tamaño de página
 * (hasta las que caben en pantalla). Al llegar los datos solo se rellenan los huecos: nada se recoloca.
 */
export function ObraTableSkeleton({ columnas, filas }: { columnas: ColumnaObraId[]; filas: number }) {
  return (
    <div role="status" aria-live="polite" className="overflow-x-auto rounded-[var(--radius-lg)] bg-white shadow-[var(--shadow-low)]">
      <span className="sr-only">Cargando…</span>
      <table className="w-full text-left border-collapse" aria-hidden>
        <thead>
          <tr className="border-b border-[var(--color-border)] text-[13px] font-normal text-[var(--color-muted)]">
            <th scope="col" className="px-3 h-9 font-normal whitespace-nowrap">Obra</th>
            {columnas.map(id => (
              <th key={id} scope="col" className="px-3 h-9 font-normal whitespace-nowrap">{COLUMNAS_OBRA[id].label}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--color-border)]">
          {Array.from({ length: filas }, (_, i) => (
            <tr key={i}>
              <td className="px-3 py-2 min-w-0 max-w-[280px]">
                <p className="text-[13px] font-medium leading-[18px]"><Hueco className={i % 3 === 0 ? 'h-3 w-[360px]' : i % 3 === 1 ? 'h-3 w-[220px]' : 'h-3 w-[290px]'} /></p>
                <p className="text-[12px]"><Hueco className={i % 2 ? 'h-2.5 w-[120px]' : 'h-2.5 w-[180px]'} /></p>
              </td>
              {columnas.map(id => (
                <td key={id} className={`px-3 py-2 ${COLUMNAS_OBRA[id].cellClassName ?? ''}`}>
                  <Hueco className={HUECO_COLUMNA[id]} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
