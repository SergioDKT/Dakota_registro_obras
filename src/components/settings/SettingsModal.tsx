import { useState } from 'react'
import { Modal, type ModalOrigin } from '../ui/Modal'
import { cn } from '../../lib/utils'
import { SETTINGS_SECTIONS } from './sections'

/**
 * Modal de ajustes al estilo macOS/Claude Desktop: barra lateral con
 * secciones (icono + nombre) a la izquierda, cuerpo con la sección activa a
 * la derecha — cada panel gestiona su propio scroll. Hoy una sola sección,
 * pero añadir más es un objeto más en `SETTINGS_SECTIONS`, sin tocar esto.
 */
export function SettingsModal({ onClose, origin }: { onClose: () => void; origin?: ModalOrigin }) {
  const [activeId, setActiveId] = useState(SETTINGS_SECTIONS[0].id)
  const active = SETTINGS_SECTIONS.find(s => s.id === activeId) ?? SETTINGS_SECTIONS[0]

  return (
    <Modal
      title="Ajustes"
      onClose={onClose}
      origin={origin}
      panelClassName="max-w-2xl h-[30rem]"
      bodyClassName="flex-1 min-h-0 flex"
    >
      <nav
        aria-label="Secciones de ajustes"
        className="w-44 shrink-0 border-r border-[var(--color-border)] overflow-y-auto py-2 px-2"
      >
        {SETTINGS_SECTIONS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setActiveId(id)}
            aria-current={id === activeId}
            className={cn(
              'w-full flex items-center gap-2 px-2.5 py-1.5 rounded-[var(--radius-md)] text-[13px] font-medium text-left transition-colors',
              id === activeId
                ? 'bg-[var(--color-control-selected)] text-[var(--color-text)]'
                : 'text-[var(--color-muted)] hover:bg-[var(--color-control-hover)] hover:text-[var(--color-text)]'
            )}
          >
            <Icon className="h-4 w-4 shrink-0" />
            {label}
          </button>
        ))}
      </nav>

      <div className="flex-1 min-w-0 overflow-y-auto px-5 py-4">
        <active.Component />
      </div>
    </Modal>
  )
}
