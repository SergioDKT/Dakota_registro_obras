import { useEffect, useRef, useState } from 'react'
import { ChevronDown, Settings, User } from 'lucide-react'
import type { ModalOrigin } from './ui/Modal'
import { SettingsModal } from './settings/SettingsModal'
import { useAuth } from '../hooks/useAuthContext'
import { cn } from '../lib/utils'

/**
 * Botón con el nombre del usuario (icono siempre visible, nombre oculto en
 * móvil — mismo patrón responsive que el botón "Salir" de al lado) que abre
 * un menú de cuenta. Mismo comportamiento clic-fuera/Escape que
 * `MultiSelectFilter`/`ColumnPicker`. Por ahora un único ítem, "Ajustes", que
 * abre el modal de ajustes (`SettingsModal`); espacio reservado para futuros
 * enlaces (p. ej. "Perfil") como entradas adicionales del mismo array.
 */
export function UserMenu() {
  const { comercial } = useAuth()
  const [open, setOpen] = useState(false)
  const [showSettings, setShowSettings] = useState(false)
  const [settingsOrigin, setSettingsOrigin] = useState<ModalOrigin | undefined>()
  const ref = useRef<HTMLDivElement>(null)

  const close = () => setOpen(false)

  useEffect(() => {
    if (!open) return
    const onDocMouseDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) close()
    }
    const onKeyDown = (e: KeyboardEvent) => { if (e.key === 'Escape') close() }
    document.addEventListener('mousedown', onDocMouseDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onDocMouseDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  if (!comercial) return null

  const menuItems = [
    {
      id: 'ajustes',
      label: 'Ajustes',
      icon: Settings,
      onClick: (e: React.MouseEvent<HTMLButtonElement>) => {
        const rect = e.currentTarget.getBoundingClientRect()
        setSettingsOrigin({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 })
        close()
        setShowSettings(true)
      },
    },
  ]

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        className="flex items-center gap-1.5 rounded-[var(--radius-md)] px-2 py-1.5 text-[13px] font-medium text-[var(--color-muted)] hover:bg-[var(--color-bg)] hover:text-[var(--color-text)] transition-colors"
      >
        <User className="h-4 w-4 shrink-0" />
        <span className="hidden sm:block truncate max-w-[160px]">{comercial.nombre}</span>
        <ChevronDown className={cn('h-4 w-4 shrink-0 transition-transform duration-150', open && 'rotate-180')} />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 z-20 mt-1.5 w-48 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-white shadow-[var(--shadow-md)] py-1"
        >
          {menuItems.map(({ id, label, icon: Icon, onClick }) => (
            <button
              key={id}
              type="button"
              role="menuitem"
              onClick={onClick}
              className="w-full flex items-center gap-2.5 px-3 py-2 text-left hover:bg-[var(--color-bg)] transition-colors"
            >
              <Icon className="h-4 w-4 shrink-0 text-[var(--color-muted)]" />
              <span className="flex-1 min-w-0 text-[13px] text-[var(--color-text)]">{label}</span>
            </button>
          ))}
        </div>
      )}

      {showSettings && (
        <SettingsModal onClose={() => setShowSettings(false)} origin={settingsOrigin} />
      )}
    </div>
  )
}
