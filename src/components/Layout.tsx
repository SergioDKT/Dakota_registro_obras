import { type ReactNode, useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useLocation, useNavigationType } from 'react-router-dom'
import { BookUser, Building2, ChartColumn, List, Map, PanelLeftClose, Plus, UserCog } from 'lucide-react'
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
import { ladoDeEntrada } from '../lib/direccionPantalla'
import { precargarCodigoEnReposo, precargarRuta } from '../lib/precarga'
import changelogMd from '../../CHANGELOG.md?raw'

const CHANGELOG = parseChangelog(changelogMd)
const APP_VERSION = CHANGELOG[0]?.version ?? 'v0.0.1'

let ultimaSeccion: string | undefined

export function Layout({ children }: { children: ReactNode }) {
  const { comercial, isAdmin, signOut, actualizarPreferencias } = useAuth()
  const colapsada = comercial?.preferencias?.sidebar_colapsada ?? false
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

  // Prototipo Palermo: navegación en dos grupos (trabajo diario / administración); el segundo solo para admins
  const navGrupos = [
    { titulo: 'Registro', items: [
      { to: '/obras', icon: List, label: 'Obras' },
      { to: '/mapa', icon: Map, label: 'Mapa' },
      { to: '/directorio', icon: BookUser, label: 'Directorio' },
    ] },
    ...(isAdmin ? [{ titulo: 'Administración', items: [
      { to: '/admin', icon: ChartColumn, label: 'Analíticas' },
      { to: '/roles', icon: UserCog, label: 'Roles' },
    ] }] : []),
  ]
  const navItems = navGrupos.flatMap(g => g.items)
  // Se calcula en cada paso del historial, pero la clase es la de llegada: abrir la vista previa (?obra=) no repite la entrada
  const lado = ladoDeEntrada(navItems.map(n => n.to), { key: location.key, pathname: location.pathname, idx: window.history.state?.idx ?? 0 }, tipoNavegacion)
  const [entrada] = useState(lado)
  // Cada página monta su Layout: el guion de la barra solo se dibuja si la sección ha cambiado, no al abrir una ficha
  const seccion = navItems.find(n => location.pathname.startsWith(n.to))?.to
  const [estrena] = useState(seccion !== ultimaSeccion)
  useEffect(() => { ultimaSeccion = seccion }, [seccion])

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
      {/* Barra de escritorio, contraíble; el estado se guarda en la cuenta (preferencias.sidebar_colapsada). Estilo en estilo-fichas/barra.css */}
      <aside className="barra-lateral hidden sm:flex" data-contraida={colapsada || undefined} data-estrena={estrena || undefined} aria-label="Barra lateral">
        <Tooltip label="Dakota Obras" enabled={colapsada}>
          <Link to="/obras" className="marca" aria-label="Dakota Obras — inicio"><DakotaLogo color="currentColor" /></Link>
        </Tooltip>
        <nav aria-label="Navegación principal">
          {navGrupos.map(grupo => (
            <div key={grupo.titulo} role="group" aria-label={grupo.titulo}>
              <div className="titulo" aria-hidden><span>{grupo.titulo}</span></div>
              {grupo.items.map(({ to, label }) => (
                <Tooltip key={to} label={label} enabled={colapsada}>
                  <Link to={to} {...precargaAlApuntar(to)} aria-current={to === seccion ? 'page' : undefined} aria-label={label} className="seccion">
                    {label.slice(0, 2)}<span className="resto">{label.slice(2)}</span>
                  </Link>
                </Tooltip>
              ))}
            </div>
          ))}
        </nav>
        <div className="pie">
          {/* La versión y el copyright viven dentro del menú del perfil */}
          {comercial && (
            <UserMenu inSidebar compact={colapsada} onSignOut={signOut} novedades={{ version: APP_VERSION, sinVer: novedades.sinVer, onOpen: openChangelog }} />
          )}
          <div className="contraer">
            <Tooltip label={colapsada ? 'Expandir barra lateral' : 'Contraer barra lateral'}>
              <button type="button" onClick={toggleColapsada} aria-label={colapsada ? 'Expandir barra lateral' : 'Contraer barra lateral'} aria-expanded={!colapsada}>
                <PanelLeftClose strokeWidth={1.25} />
              </button>
            </Tooltip>
          </div>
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
              {comercial && <UserMenu onSignOut={signOut} novedades={{ version: APP_VERSION, sinVer: novedades.sinVer, onOpen: openChangelog }} />}
            </div>
          </div>
        </header>

        {/* Panel principal — Palermo: superficie blanca elevada sobre el fondo de la sidebar */}
        <main id="contenido" className="relative flex-1 min-w-0 min-h-0 overflow-y-auto overflow-x-hidden overscroll-y-contain bg-white sm:my-2 sm:mr-2 sm:rounded-[var(--radius-lg)] sm:shadow-[var(--shadow-panel)]">
          {/* Prototipo: entrada de pantalla (cada página monta su Layout). En móvil, por el lado que le toca según la
              barra de navegación; en escritorio es un fundido corto. Ver .pantalla-* en index.css */}
          <div className={cn('max-w-[1440px] w-full mx-auto px-4 sm:px-8 xl:px-10 pt-6 sm:pt-8 pb-24 sm:pb-10', entrada === 'derecha' ? 'pantalla-derecha' : 'pantalla-izquierda')}>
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
  // Escritorio: el título y su acción se quedan arriba al hacer scroll (.cabecera en estilo.css). El testigo avisa de cuándo
  const testigo = useRef<HTMLDivElement>(null)
  const [fija, setFija] = useState(false)
  useEffect(() => {
    const o = new IntersectionObserver(([e]) => setFija(!e.isIntersecting), { root: document.getElementById('contenido') })
    o.observe(testigo.current!)
    return () => o.disconnect()
  }, [])
  const sub = 'text-[13px] text-[var(--color-muted)]'
  return (
    <>
      <div ref={testigo} className="hidden sm:block h-px -mt-4 -mb-px" aria-hidden />
      <div className={cn('cabecera flex items-start justify-between gap-4 mb-6', subtitle && 'sm:mb-0')} data-fija={fija || undefined}>
        <div className="min-w-0">
          <h1 className="text-[28px] leading-8 font-semibold text-[var(--color-text)] tracking-[-0.25px]">
            {title}
          </h1>
          {subtitle && <p className={cn('sm:hidden mt-1', sub)}>{subtitle}</p>}
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>
      {subtitle && <p className={cn('max-sm:hidden mb-6', sub)}>{subtitle}</p>}
    </>
  )
}

/** Móvil: la acción de crear de cada pantalla, al alcance del pulgar (en escritorio va en la cabecera). */
export function BotonFlotante({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="sm:hidden fixed bottom-[calc(76px+env(safe-area-inset-bottom))] right-4 z-20 h-14 w-14 rounded-full bg-[var(--color-primary)] text-white shadow-[var(--shadow-lg)] flex items-center justify-center hover:bg-[var(--color-primary-hover)] active:scale-95 transition-transform"
    >
      <Plus className="h-6 w-6" />
    </button>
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
