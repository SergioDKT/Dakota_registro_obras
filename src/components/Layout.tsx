import { type ReactNode, useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { Building2, List, LogOut, Map, Shield, X } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { DakotaLogo } from './ui/Logo'
import { Button } from './ui/Button'
import { cn, parseChangelog } from '../lib/utils'
import changelogMd from '../../CHANGELOG.md?raw'

const CHANGELOG = parseChangelog(changelogMd)
const APP_VERSION = CHANGELOG[0]?.version ?? 'v0.0.1'

export function Layout({ children }: { children: ReactNode }) {
  const { comercial, isAdmin, signOut } = useAuth()
  const [showChangelog, setShowChangelog] = useState(false)
  const [closingChangelog, setClosingChangelog] = useState(false)

  const closeChangelog = () => {
    setClosingChangelog(true)
    setTimeout(() => { setShowChangelog(false); setClosingChangelog(false) }, 200)
  }
  const navigate = useNavigate()
  const location = useLocation()

  const handleSignOut = async () => {
    await signOut()
    navigate('/login')
  }

  const navItems = [
    { to: '/obras', icon: List, label: 'Obras' },
    { to: '/mapa', icon: Map, label: 'Mapa' },
    ...(isAdmin ? [{ to: '/admin', icon: Shield, label: 'Admin' }] : []),
  ]

  return (
    <div className="flex flex-col min-h-svh">
      {/* Barra superior — fondo blanco, borde inferior 1 px #E5E5E5 */}
      <header className="sticky top-0 z-30 bg-white border-b border-[#E5E5E5]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <Link
            to="/obras"
            className="focus-visible:outline-2 focus-visible:outline-[#005496] focus-visible:outline-offset-2 rounded-[var(--radius-md)]"
          >
            <DakotaLogo />
          </Link>

          {/* Nav escritorio */}
          <nav className="hidden sm:flex items-center gap-1" aria-label="Navegación principal">
            {navItems.map(({ to, icon: Icon, label }) => (
              <Link
                key={to}
                to={to}
                className={cn(
                  'flex items-center gap-1.5 px-3 py-1.5 rounded-[var(--radius-md)] text-[13px] font-medium transition-colors duration-[150ms]',
                  location.pathname.startsWith(to)
                    ? 'bg-[#E6EEF5] text-[#005496]'
                    : 'text-[var(--color-muted)] hover:bg-[var(--color-bg)] hover:text-[var(--color-text)]'
                )}
              >
                <Icon className="h-4 w-4" />
                {label}
              </Link>
            ))}
          </nav>

          {/* Perfil + salir */}
          <div className="flex items-center gap-2">
            {comercial && (
              <span className="hidden sm:block text-[13px] text-[var(--color-muted)] truncate max-w-[160px]">
                {comercial.nombre}
              </span>
            )}
            <Button
              variant="ghost"
              size="sm"
              onClick={handleSignOut}
              aria-label="Cerrar sesión"
              className="text-[var(--color-muted)] hover:text-[var(--color-error)]"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">Salir</span>
            </Button>
          </div>
        </div>
      </header>

      {/* Contenido principal — pb-20 en móvil para no quedar bajo la nav inferior */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 pt-6 pb-24 sm:pb-6">
        {children}
      </main>

      {/* Footer */}
      <footer className="hidden sm:flex items-center justify-center gap-2 py-4 text-[11px] text-[var(--color-muted)] border-t border-[var(--color-border)]">
        <span>© {new Date().getFullYear()} Dakota Península Ibérica S.L.U.</span>
        <span>·</span>
        <button
          onClick={() => setShowChangelog(true)}
          className="hover:text-[var(--color-primary)] transition-colors underline underline-offset-2"
        >
          {APP_VERSION}
        </button>
      </footer>

      {/* Overlay changelog */}
      {showChangelog && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4"
          onClick={closeChangelog}
        >
          <div
            className={`bg-white rounded-[var(--radius-lg)] shadow-[var(--shadow-modal)] w-full max-w-md max-h-[80vh] flex flex-col ${closingChangelog ? 'changelog-close' : 'changelog-open'}`}
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--color-border)]">
              <h2 className="text-[15px] font-semibold text-[var(--color-text)]">Novedades</h2>
              <button
                onClick={closeChangelog}
                className="text-[var(--color-muted)] hover:text-[var(--color-text)] transition-colors"
                aria-label="Cerrar"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="overflow-y-auto px-5 py-4 space-y-6">
              {CHANGELOG.map(({ version, date, changes }) => (
                <div key={version}>
                  <div className="flex items-baseline gap-2 mb-2">
                    <span className="text-[13px] font-semibold text-[var(--color-text)] font-mono">{version}</span>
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
          </div>
        </div>
      )}

      {/* Navegación inferior móvil */}
      <nav
        className="sm:hidden fixed bottom-0 left-0 right-0 z-30 bg-white border-t border-[#E5E5E5] flex"
        aria-label="Navegación móvil"
      >
        {navItems.map(({ to, icon: Icon, label }) => (
          <Link
            key={to}
            to={to}
            className={cn(
              'flex-1 flex flex-col items-center gap-1 py-2 text-[11px] font-semibold uppercase tracking-wide transition-colors duration-[150ms]',
              location.pathname.startsWith(to)
                ? 'text-[#005496]'
                : 'text-[var(--color-muted)]'
            )}
          >
            <Icon className="h-5 w-5" />
            {label}
          </Link>
        ))}
        <button
          onClick={handleSignOut}
          className="flex-1 flex flex-col items-center gap-1 py-2 text-[11px] font-semibold uppercase tracking-wide text-[var(--color-muted)]"
        >
          <LogOut className="h-5 w-5" />
          Salir
        </button>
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
        <h1 className="text-[var(--fs-h2)] font-semibold text-[var(--color-text)] leading-tight tracking-[-0.01em]">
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
