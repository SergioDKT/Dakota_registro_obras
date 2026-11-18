import { useState } from 'react'
import { ChevronLeft, ChevronRight, History } from 'lucide-react'
import { Modal, type ModalOrigin } from '../ui/Modal'
import { useAuth } from '../../hooks/useAuthContext'
import { fechaNovedad, type Novedad } from '../../lib/novedades'
import type { ChangelogEntry } from '../../lib/utils'
import { cn } from '../../lib/utils'
import { CabeceraNovedad, PastillaNovedad } from './Piezas'

/**
 * Prototipo: panel «Novedades» del menú del perfil. La más reciente, destacada con su animación; el resto
 * en lista (punto azul = sin ver). Abajo, el historial de versiones de siempre (CHANGELOG.md).
 */
export function PanelNovedades({ lista, vista, historial, origin, onAbrir, onClose }: {
  lista: Novedad[]
  vista: (n: Novedad) => boolean
  historial: ChangelogEntry[]
  origin?: ModalOrigin
  onAbrir: (n: Novedad) => void
  onClose: () => void
}) {
  const { isAdmin } = useAuth()
  const [verHistorial, setVerHistorial] = useState(false)
  // Los cambios marcados «[admin]» en CHANGELOG.md solo los ven los administradores
  const versiones = historial
    .map(v => ({ ...v, changes: v.changes.filter(c => isAdmin || !c.startsWith('[admin]')).map(c => c.replace(/^\[admin\]\s*/, '')) }))
    .filter(v => v.changes.length > 0)
  const [destacada, ...resto] = [...lista].reverse()

  if (verHistorial) {
    return (
      <Modal title="Historial de versiones" onClose={onClose} origin={origin}>
        <button type="button" onClick={() => setVerHistorial(false)} className="-ml-1 mb-4 inline-flex items-center gap-1 h-7 px-1.5 rounded-[var(--radius-md)] text-[13px] text-[var(--color-muted)] hover:bg-[var(--color-control-hover)] hover:text-[var(--color-text)] transition-colors">
          <ChevronLeft className="h-4 w-4" /> Novedades
        </button>
        <div className="space-y-6">
          {versiones.map(({ version, date, changes }) => (
            <div key={version}>
              <div className="flex items-baseline gap-2 mb-2">
                <span className="text-[13px] text-[var(--color-text)] font-mono">{version}</span>
                <span className="text-[11px] text-[var(--color-muted)]">{date}</span>
              </div>
              <ul className="space-y-1">
                {changes.map((c, i) => (
                  <li key={i} className="flex gap-2 text-[13px] text-[var(--color-text-secondary)]">
                    <span className="text-[var(--color-muted)] shrink-0">—</span>
                    {c}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Modal>
    )
  }

  return (
    <Modal
      title="Novedades"
      onClose={onClose}
      origin={origin}
      footer={
        <button type="button" onClick={() => setVerHistorial(true)} className="mr-auto -ml-1.5 inline-flex items-center gap-1.5 h-8 px-2 rounded-[var(--radius-md)] text-[13px] text-[var(--color-muted)] hover:bg-[var(--color-control-hover)] hover:text-[var(--color-text)] transition-colors">
          <History className="h-4 w-4" /> Historial de versiones
        </button>
      }
    >
      {destacada && (
        <button
          type="button"
          onClick={() => onAbrir(destacada)}
          className="group w-full text-left overflow-hidden rounded-[var(--radius-lg)] shadow-[0_0_0_1px_var(--color-border)] hover:shadow-[0_0_0_1px_var(--color-border-strong),0_4px_16px_-6px_rgba(0,0,0,0.12)] transition-shadow"
        >
          <CabeceraNovedad className="h-[148px]">
            <destacada.Animacion />
            {!vista(destacada) && <PastillaNovedad className="absolute left-3 top-3" />}
          </CabeceraNovedad>
          <div className="px-4 py-3 flex items-center gap-3">
            <div className="flex-1 min-w-0">
              <p className="text-[14px] leading-5 font-semibold text-[var(--color-text)]">{destacada.titulo}</p>
              <p className="mt-0.5 text-[13px] leading-[18px] text-[var(--color-muted)]">{destacada.linea}</p>
            </div>
            <ChevronRight className="h-4 w-4 shrink-0 text-[var(--color-disabled)] group-hover:text-[var(--color-text)] transition-colors" />
          </div>
        </button>
      )}

      {resto.length > 0 && (
        <ul className="mt-3 -mx-2">
          {resto.map(n => (
            <li key={n.id}>
              <button
                type="button"
                onClick={() => onAbrir(n)}
                className="group w-full flex items-start gap-3 px-2 py-2.5 rounded-[var(--radius-md)] text-left hover:bg-[var(--color-control-hover)] transition-colors"
              >
                <span className={cn('mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full', vista(n) ? 'bg-transparent' : 'bg-[var(--color-primary)]')} aria-label={vista(n) ? undefined : 'Sin ver'} />
                <span className="flex-1 min-w-0">
                  <span className={cn('block text-[13px] leading-5 text-[var(--color-text)]', !vista(n) && 'font-medium')}>{n.titulo}</span>
                  <span className="block text-[12px] leading-4 text-[var(--color-muted)] truncate">{n.linea}</span>
                </span>
                <span className="mt-0.5 shrink-0 font-mono text-[11px] text-[var(--color-muted)]">{fechaNovedad(n.fecha)}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </Modal>
  )
}
