import { useEffect, useRef, useState } from 'react'
import { ChevronDown, LogOut, Settings, Sparkles, User } from 'lucide-react'
import type { ModalOrigin } from './ui/Modal'
import { SettingsModal } from './settings/SettingsModal'
import { useAuth } from '../hooks/useAuthContext'
import { cn } from '../lib/utils'
import { Tooltip } from './ui/Tooltip'

/**
 * Botón con el nombre del usuario (icono siempre visible, nombre oculto en
 * móvil — mismo patrón responsive que el botón "Salir" de al lado) que abre
 * un menú de cuenta. Mismo comportamiento clic-fuera/Escape que
 * `MultiSelectFilter`/`ColumnPicker`. Por ahora un único ítem, "Ajustes", que
 * abre el modal de ajustes (`SettingsModal`); espacio reservado para futuros
 * enlaces (p. ej. "Perfil") como entradas adicionales del mismo array.
 */
/** `inSidebar`: botón a ancho completo y menú que abre hacia arriba (prototipo Palermo). */
/** `compact`: solo el avatar (barra lateral colapsada). */
/** `onSignOut`: cerrar sesión vive en este menú (prototipo) para no confundirlo con el botón de expandir la barra. */
/** `novedades`: versión + abrir el changelog (antes en el pie de la barra; ahora dentro del menú del perfil). */
export function UserMenu({ inSidebar = false, compact = false, onSignOut, novedades }: {
  inSidebar?: boolean
  compact?: boolean
  onSignOut?: () => void
  novedades?: { version: string; sinVer?: number; onOpen: (e: React.MouseEvent<HTMLButtonElement>) => void }
}) {
  const { comercial, provincias } = useAuth()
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
  const hayNovedades = (novedades?.sinVer ?? 0) > 0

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
      {/* Tooltip solo en el disparador y apagado con el menú abierto: así no se queda encima del menú */}
      <Tooltip label={comercial.nombre} enabled={compact && !open}>
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        className={cn(
          'flex items-center gap-1.5 rounded-[var(--radius-md)] px-2 h-8 text-[13px] font-medium text-[var(--color-muted)] hover:bg-[var(--color-control-hover)] hover:text-[var(--color-text)] transition-colors',
          // En la barra: mismo padding colapsada o no (el avatar no se mueve) y textos que se desvanecen
          inSidebar && 'w-full h-12 gap-2.5 px-1.5 text-[14px] text-white hover:bg-white/[0.08] hover:text-white overflow-hidden'
        )}
        aria-label={compact ? comercial.nombre : undefined}
      >
        {inSidebar ? (
          <>
            <span className="relative h-7 w-7 rounded-full bg-white text-[var(--color-primary)] text-[12px] font-semibold grid place-items-center shrink-0" aria-hidden>
              {comercial.nombre.split(/\s+/).filter(Boolean).slice(0, 2).map(p => p[0]?.toUpperCase()).join('')}
              {hayNovedades && <PuntoNovedad className="ring-[var(--color-marco)]" />}
            </span>
            <span className={cn('flex-1 min-w-0 text-left whitespace-nowrap transition-opacity', compact ? 'opacity-0 duration-100' : 'opacity-100 duration-200 delay-100')} aria-hidden={compact}>
              <span className="block truncate leading-5">{comercial.nombre}</span>
              <span className="block truncate text-[12px] leading-4 font-normal text-white/70">
                {comercial.rol === 'admin' ? 'Administrador' : comercial.rol === 'area_manager' ? 'Area Manager' : 'Comercial'}
                {comercial.rol !== 'admin' && provincias.length > 0 && ` · ${provincias.length === 1 ? provincias[0].nombre : `${provincias.length} provincias`}`}
              </span>
            </span>
          </>
        ) : (
          <>
            <span className="relative shrink-0">
              <User className="h-4 w-4" />
              {hayNovedades && <PuntoNovedad className="ring-[var(--color-sidebar)]" />}
            </span>
            <span className="hidden sm:block truncate max-w-[160px]">{comercial.nombre}</span>
          </>
        )}
        <ChevronDown className={cn('h-4 w-4 shrink-0 transition-[transform,opacity] duration-150', open && 'rotate-180', inSidebar && 'text-white/70', inSidebar && compact && 'opacity-0')} />
      </button>
      </Tooltip>

      {open && (
        <div
          role="menu"
          className={cn(
            'absolute z-20 w-60 rounded-[var(--radius-lg)] bg-white shadow-[var(--shadow-md)] p-1',
            inSidebar ? 'left-0 bottom-full mb-1.5' : 'right-0 mt-1.5'
          )}
        >
          <div className="px-2 pt-1.5 pb-2 mb-1 border-b border-[var(--color-border)]">
            <p className="text-[13px] font-medium text-[var(--color-text)] truncate">{comercial.nombre}</p>
            <p className="text-[12px] text-[var(--color-muted)] truncate">{comercial.email}</p>
          </div>
          {novedades && (
            <button
              type="button"
              role="menuitem"
              onClick={e => { novedades.onOpen(e); close() }}
              className="w-full flex items-center gap-2.5 px-2 h-8 rounded-[var(--radius-md)] text-left hover:bg-[var(--color-control-hover)] transition-colors"
            >
              <Sparkles className="h-4 w-4 shrink-0 text-[var(--color-muted)]" />
              <span className="flex-1 min-w-0 text-[13px] text-[var(--color-text)]">Novedades</span>
              {hayNovedades ? (
                <span className="min-w-5 h-5 px-1.5 rounded-[6px] bg-[var(--color-primary)] text-white text-[11px] font-medium grid place-items-center tabular-nums" aria-label={`${novedades.sinVer} sin ver`}>{novedades.sinVer}</span>
              ) : (
                <span className="font-mono text-[11px] text-[var(--color-muted)]">{novedades.version}</span>
              )}
            </button>
          )}
          {menuItems.map(({ id, label, icon: Icon, onClick }) => (
            <button
              key={id}
              type="button"
              role="menuitem"
              onClick={onClick}
              className="w-full flex items-center gap-2.5 px-2 h-8 rounded-[var(--radius-md)] text-left hover:bg-[var(--color-control-hover)] transition-colors"
            >
              <Icon className="h-4 w-4 shrink-0 text-[var(--color-muted)]" />
              <span className="flex-1 min-w-0 text-[13px] text-[var(--color-text)]">{label}</span>
            </button>
          ))}
          {onSignOut && (
            <>
              <div className="my-1 border-t border-[var(--color-border)]" role="separator" />
              <button
                type="button"
                role="menuitem"
                onClick={() => { close(); onSignOut() }}
                className="group w-full flex items-center gap-2.5 px-2 h-8 rounded-[var(--radius-md)] text-left hover:bg-[var(--color-error-bg)] transition-colors"
              >
                <LogOut className="h-4 w-4 shrink-0 text-[var(--color-muted)] group-hover:text-[var(--color-error)]" />
                <span className="flex-1 min-w-0 text-[13px] text-[var(--color-text)] group-hover:text-[var(--color-error-em)]">Cerrar sesión</span>
              </button>
            </>
          )}
          {novedades && (
            <p className="px-2 pt-2 pb-1 mt-1 border-t border-[var(--color-border)] text-[11px] leading-4 text-[var(--color-disabled)] whitespace-nowrap">
              © {new Date().getFullYear()} Dakota Península Ibérica S.L.U.
            </p>
          )}
        </div>
      )}

      {showSettings && (
        <SettingsModal onClose={() => setShowSettings(false)} origin={settingsOrigin} />
      )}
    </div>
  )
}

/** Punto de «hay novedades sin ver» sobre el avatar o el icono del perfil. */
function PuntoNovedad({ className }: { className?: string }) {
  return <span className={cn('absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-[#38BDF8] ring-2', className)} />
}
