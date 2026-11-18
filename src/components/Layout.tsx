import { type ReactNode, useEffect, useState } from 'react'
import { Link, useNavigate, useLocation, useNavigationType } from 'react-router-dom'
import { Building2, ChartColumn, List, Map, PanelLeftClose, UserCog } from 'lucide-react'
import { useAuth } from '../hooks/useAuthContext'
import { UserMenu } from './UserMenu'
import { DakotaLogo } from './ui/Logo'
import { Tooltip } from './ui/Tooltip'
import type { ModalOrigin } from './ui/Modal'
import { useNovedades } from '../hooks/useNovedades'
import type { Novedad } from '../lib/novedades'
import { AvisoNovedad } from './novedades/AvisoNovedad'
import { DialogoNovedad } from './novedades/DialogoNovedad'
import { PanelNovedades } from './novedades/PanelNovedades'
import { cn, parseChangelog } from '../lib/utils'
import { precargarCodigoEnReposo, precargarRuta } from '../lib/precarga'
import changelogMd from '../../CHANGELOG.md?raw'

const CHANGELOG = parseChangelog(changelogMd)
const APP_VERSION = CHANGELOG[0]?.version ?? 'v0.0.1'

export function Layout({ children }: { children: ReactNode }) {
  const { comercial, isAdmin, signOut, actualizarPreferencias } = useAuth()
  const colapsada = comercial?.preferencias?.sidebar_colapsada ?? false
  // Textos de la barra: nunca se desmontan; se desvanecen (rápido al contraer, con retardo al expandir)
  const fade = cn(
    'whitespace-nowrap transition-opacity motion-reduce:transition-none',
    colapsada ? 'opacity-0 duration-100' : 'opacity-100 duration-200 delay-100'
  )
  const toggleColapsada = () => {
    if (comercial) actualizarPreferencias({ ...comercial.preferencias, sidebar_colapsada: !colapsada })
  }
  const [showChangelog, setShowChangelog] = useState(false)
  const [changelogOrigin, setChangelogOrigin] = useState<ModalOrigin | undefined>()
  const navigate = useNavigate()
  const novedades = useNovedades()
  const [abierta, setAbierta] = useState<Novedad | null>(null)
  const abrirNovedad = (n: Novedad) => {
    novedades.marcarVista(n)
    setShowChangelog(false)
    setAbierta(n)
  }
  const location = useLocation()
  const tipoNavegacion = useNavigationType()

  const handleSignOut = async () => {
    await signOut()
    navigate('/login')
  }

  // Prototipo Palermo: navegación en dos grupos (trabajo diario / administración); el segundo solo para admins
  const navGrupos = [
    { titulo: 'Registro', items: [
      { to: '/obras', icon: List, label: 'Obras' },
      { to: '/mapa', icon: Map, label: 'Mapa' },
    ] },
    ...(isAdmin ? [{ titulo: 'Administración', items: [
      { to: '/admin', icon: ChartColumn, label: 'Analíticas' },
      { to: '/roles', icon: UserCog, label: 'Roles' },
    ] }] : []),
  ]
  const navItems = navGrupos.flatMap(g => g.items)

  // Prototipo: código de todas las pantallas en segundo plano; y código + datos al apuntar a una entrada del menú
  useEffect(() => { precargarCodigoEnReposo() }, [])
  const precargaAlApuntar = (to: string) => ({
    onPointerEnter: () => precargarRuta(to),
    onFocus: () => precargarRuta(to),
    onTouchStart: () => precargarRuta(to),
  })

  const openChangelog = (e: React.MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    setChangelogOrigin({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 })
    setShowChangelog(true)
  }

  // Prototipo Palermo: en escritorio, sidebar + panel elevado; en móvil, cabecera + nav inferior como antes
  return (
    // Prototipo: la página mide justo la pantalla y solo el panel de contenido (#contenido) tiene scroll,
    // así la barra lateral y las cabeceras no rebotan al llegar al final
    <div className="flex h-dvh overflow-hidden bg-[var(--color-sidebar)] sm:bg-[var(--color-marco)]">
      {/* Sidebar escritorio — colapsable a solo iconos; el estado se guarda en la cuenta (preferencias.sidebar_colapsada).
          Transición: solo se anima el ancho. Los iconos no se mueven (mismo padding en los dos estados) y los textos
          nunca se desmontan: se recortan y se desvanecen (salen rápido al contraer, entran con retardo al expandir). */}
      <aside
        className={cn(
          'hidden sm:flex h-full shrink-0 flex-col gap-1 px-2 py-3',
          // Sobre azul Dakota: textos en blanco con opacidad (80 % ≈ 5,6:1, 70 % ≈ 4,6:1) y foco con halo blanco
          'text-white [&_:focus-visible]:shadow-[0_0_0_2px_rgba(255,255,255,0.75)]',
          'transition-[width] duration-200 ease-[cubic-bezier(0.2,0,0,1)] motion-reduce:transition-none',
          colapsada ? 'w-[56px]' : 'w-[232px]'
        )}
        aria-label="Barra lateral"
      >
        <div className="pt-1 pb-4">
          <Tooltip label="Dakota Obras" enabled={colapsada}>
          <Link to="/obras" className="flex items-center gap-2.5 px-[10px] h-8 rounded-[var(--radius-md)] min-w-0 overflow-hidden" aria-label="Dakota Obras — inicio">
            <span className="h-5 w-5 rounded-[6px] bg-white grid place-items-center shrink-0" aria-hidden>
              <DakotaLogo variant="icon" color="#005496" className="h-2.5" />
            </span>
            <span className={cn('text-[16px] font-semibold tracking-[-0.25px] text-white', fade)} aria-hidden={colapsada}>Dakota Obras</span>
          </Link>
          </Tooltip>
        </div>
        <nav className="flex flex-col gap-4" aria-label="Navegación principal">
          {navGrupos.map((grupo, i) => (
          <div key={grupo.titulo} className="flex flex-col gap-0.5" role="group" aria-label={grupo.titulo}>
            {/* Fila de título con alto fijo: expandida muestra el nombre; contraída, una línea divisoria entre
                secciones (fundido cruzado), así los iconos no saltan en vertical */}
            <div className="relative h-6">
              <div className={cn('px-[11px] pt-1 pb-1 h-6 overflow-hidden text-[12px] text-white/70', fade)} aria-hidden={colapsada}>{grupo.titulo}</div>
              {i > 0 && (
                <div
                  className={cn(
                    // Centrada en el hueco visible entre secciones (16 px de separación + esta fila de 24 px + 2 px), no solo en la fila
                    'absolute left-2 w-6 top-[4.5px] border-t border-white/30 transition-opacity motion-reduce:transition-none',
                    colapsada ? 'opacity-100 duration-200 delay-100' : 'opacity-0 duration-100'
                  )}
                  aria-hidden
                />
              )}
            </div>
            {grupo.items.map(({ to, icon: Icon, label }) => (
              <Tooltip key={to} label={label} enabled={colapsada}>
              <Link
                to={to}
                {...precargaAlApuntar(to)}
                aria-current={location.pathname.startsWith(to) ? 'page' : undefined}
                aria-label={colapsada ? label : undefined}
                className={cn(
                  'flex items-center gap-2.5 h-8 px-[11px] overflow-hidden rounded-[var(--radius-md)] text-[14px] font-medium transition-colors duration-[150ms]',
                  location.pathname.startsWith(to)
                    ? 'bg-white/[0.14] text-white'
                    : 'text-white/80 hover:bg-white/[0.08] hover:text-white active:bg-white/[0.12]'
                )}
              >
                <Icon className="h-[18px] w-[18px] shrink-0" strokeWidth={location.pathname.startsWith(to) ? 1.75 : 1.5} />
                <span className={fade}>{label}</span>
              </Link>
              </Tooltip>
            ))}
          </div>
          ))}
        </nav>

        <div className="mt-auto flex flex-col gap-0.5">
          {/* Expandir / contraer, justo encima del perfil: el icono gira en lugar de cambiar, y el botón no se mueve */}
          <Tooltip label="Expandir barra lateral" enabled={colapsada}>
          <button
            type="button"
            onClick={toggleColapsada}
            aria-label={colapsada ? 'Expandir barra lateral' : undefined}
            aria-expanded={!colapsada}
            className="w-full flex items-center gap-2.5 h-8 px-[11px] overflow-hidden rounded-[var(--radius-md)] text-[14px] font-medium text-white/80 hover:bg-white/[0.08] hover:text-white transition-colors"
          >
            <PanelLeftClose
              className={cn('h-[18px] w-[18px] shrink-0 transition-transform duration-200 motion-reduce:transition-none', colapsada && 'rotate-180')}
              strokeWidth={1.5}
            />
            <span className={fade}>Contraer barra</span>
          </button>
          </Tooltip>
          {/* Perfil al final de la barra; la versión y el copyright viven ahora dentro de su menú */}
          {comercial && (
            <UserMenu inSidebar compact={colapsada} onSignOut={handleSignOut} novedades={{ version: APP_VERSION, sinVer: novedades.sinVer, onOpen: openChangelog }} />
          )}
        </div>
      </aside>

      <div className="flex-1 min-w-0 min-h-0 flex flex-col">
        {/* Cabecera móvil */}
        <header className="sm:hidden shrink-0 z-30 bg-[var(--color-sidebar)] border-b border-[var(--color-border)]">
          <div className="px-4 h-14 flex items-center justify-between gap-4">
            <Link to="/obras" className="flex items-center gap-2 rounded-[var(--radius-md)]" aria-label="Dakota Obras — inicio">
              <span className="h-5 w-5 rounded-[6px] bg-[var(--color-primary)] grid place-items-center shrink-0" aria-hidden>
                <DakotaLogo variant="icon" color="#FFFFFF" className="h-2.5" />
              </span>
              <span className="text-[15px] font-semibold tracking-[-0.25px] text-[var(--color-text)]">Dakota Obras</span>
            </Link>
            <div className="flex items-center gap-2">
              {comercial && <UserMenu onSignOut={handleSignOut} novedades={{ version: APP_VERSION, sinVer: novedades.sinVer, onOpen: openChangelog }} />}
            </div>
          </div>
        </header>

        {/* Panel principal — Palermo: superficie blanca elevada sobre el fondo de la sidebar */}
        <main id="contenido" className="flex-1 min-w-0 min-h-0 overflow-y-auto overflow-x-hidden overscroll-contain bg-white sm:my-2 sm:mr-2 sm:rounded-[var(--radius-lg)] sm:shadow-[var(--shadow-panel)]">
          {/* Prototipo: entrada de pantalla (cada página monta su Layout). Avanzar / volver por el historial
              elige la dirección en móvil; en escritorio es un fundido corto. Ver .pantalla-* en index.css */}
          <div className={cn('max-w-[1440px] w-full mx-auto px-4 sm:px-8 xl:px-10 pt-6 sm:pt-8 pb-24 sm:pb-10', tipoNavegacion === 'POP' ? 'pantalla-pop' : 'pantalla-push')}>
            {children}
          </div>
        </main>
      </div>

      {/* Prototipo: novedades — aviso flotante (una por sesión), panel del menú del perfil y ventana de detalle */}
      {novedades.siguiente && !abierta && !showChangelog && (
        <AvisoNovedad
          novedad={novedades.siguiente}
          masSinVer={novedades.sinVer - 1}
          onVer={() => { const n = novedades.siguiente!; novedades.cerrarAviso(n); abrirNovedad(n) }}
          onCerrar={() => novedades.cerrarAviso(novedades.siguiente!)}
          onVerTodas={() => { novedades.cerrarAviso(novedades.siguiente!); setChangelogOrigin(undefined); setShowChangelog(true) }}
        />
      )}
      {showChangelog && (
        <PanelNovedades
          lista={novedades.lista}
          vista={novedades.vista}
          historial={CHANGELOG}
          origin={changelogOrigin}
          onAbrir={abrirNovedad}
          onClose={() => setShowChangelog(false)}
        />
      )}
      {abierta && (
        <DialogoNovedad
          novedad={abierta}
          onClose={() => setAbierta(null)}
          onProbar={() => { setAbierta(null); if (!location.pathname.startsWith(abierta.ruta)) navigate(abierta.ruta) }}
        />
      )}

      {/* Navegación inferior móvil */}
      <nav
        className="sm:hidden fixed bottom-0 left-0 right-0 z-30 bg-[var(--color-sidebar)] border-t border-[var(--color-border)] flex pb-[env(safe-area-inset-bottom)]"
        aria-label="Navegación móvil"
      >
        {navItems.map(({ to, icon: Icon, label }) => (
          <Link
            key={to}
            to={to}
            {...precargaAlApuntar(to)}
            className={cn(
              'flex-1 flex flex-col items-center gap-1 py-2 text-[11px] font-medium transition-[color,opacity] duration-[150ms] active:opacity-60',
              location.pathname.startsWith(to)
                ? 'text-[var(--color-primary)]'
                : 'text-[var(--color-muted)]'
            )}
          >
            <Icon className="h-5 w-5" />
            {label}
          </Link>
        ))}
      </nav>
    </div>
  )
}

export function PageHeader({
  title,
  subtitle,
  action,
}: {
  title: string
  subtitle?: string
  action?: ReactNode
}) {
  return (
    <div className="flex items-start justify-between gap-4 mb-6">
      <div>
        <h1 className="text-[28px] leading-8 font-semibold text-[var(--color-text)] tracking-[-0.25px]">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-1 text-[13px] text-[var(--color-muted)]">{subtitle}</p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  )
}

export function EmptyState({
  icon: Icon = Building2,
  title,
  description,
  action,
}: {
  icon?: React.ComponentType<{ className?: string; strokeWidth?: number }>
  title: string
  description?: string
  action?: ReactNode
}) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center gap-4">
      <div className="h-10 w-10 flex items-center justify-center">
        <Icon className="h-8 w-8 text-[var(--color-muted)]" strokeWidth={1.5} />
      </div>
      <div>
        <p className="text-[14px] font-medium text-[var(--color-text)]">{title}</p>
        {description && (
          <p className="mt-1 text-[13px] text-[var(--color-muted)] max-w-xs">{description}</p>
        )}
      </div>
      {action}
    </div>
  )
}
