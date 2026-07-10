import { Link, useNavigate } from 'react-router-dom'
import { truncate } from '../lib/utils'
import { COLUMNAS_OBRA, type ColumnaObraId, type ObraConRelaciones } from '../lib/obraTableColumns'
import type { ModalOrigin } from './ui/Modal'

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
    <div className="overflow-x-auto rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-white shadow-[var(--shadow-card)]">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="border-b border-[var(--color-border)] text-[11px] font-semibold uppercase tracking-wide text-[var(--color-muted)]">
            <th scope="col" className="px-4 py-3 whitespace-nowrap">Obra</th>
            {columnas.map(id => (
              <th key={id} scope="col" className="px-4 py-3 whitespace-nowrap">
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
              role="link"
              aria-label={obra.nombre_obra}
              className="cursor-pointer hover:bg-[var(--color-bg)] focus-visible:outline-2 focus-visible:outline-[#005496] focus-visible:-outline-offset-2 transition-colors duration-[150ms]"
            >
              <td className="px-4 py-3 min-w-0 max-w-[280px]">
                <Link
                  to={`/obras/${obra.id}`}
                  tabIndex={-1}
                  className="block"
                  onClick={e => {
                    if (!onPreview || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
                    e.preventDefault()
                    e.stopPropagation()
                    const fila = e.currentTarget.closest('tr')
                    onPreview(obra, fila ? centroDe(fila) : centroDe(e.currentTarget))
                  }}
                >
                  <p className="text-[14px] font-semibold text-[var(--color-text)] truncate leading-snug">
                    {obra.nombre_obra}
                  </p>
                  <p className="text-[12px] text-[var(--color-muted)] truncate">
                    {obra.direccion ? truncate(obra.direccion, 60) : '—'}
                  </p>
                </Link>
              </td>
              {columnas.map(id => (
                <td key={id} className={`px-4 py-3 ${COLUMNAS_OBRA[id].cellClassName ?? ''}`}>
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
