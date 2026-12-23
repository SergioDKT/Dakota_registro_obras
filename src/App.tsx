import { lazy, Suspense } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './hooks/useAuth'
import { useAuth } from './hooks/useAuthContext'
import { PageSpinner } from './components/ui/Spinner'
import { DakotaLogo } from './components/ui/Logo'
import { ShieldOff } from 'lucide-react'
import { Avisos } from './components/Avisos'

// Carga diferida de las páginas → cada ruta es un chunk independiente
const LoginPage = lazy(() => import('./pages/LoginPage').then(m => ({ default: m.LoginPage })))
const ObrasListPage = lazy(() => import('./pages/ObrasListPage').then(m => ({ default: m.ObrasListPage })))
const NuevaObraPage = lazy(() => import('./pages/NuevaObraPage').then(m => ({ default: m.NuevaObraPage })))
const DetalleObraPage = lazy(() => import('./pages/DetalleObraPage').then(m => ({ default: m.DetalleObraPage })))
const AdminPage = lazy(() => import('./pages/AdminPage').then(m => ({ default: m.AdminPage })))
const RolesPage = lazy(() => import('./pages/RolesPage').then(m => ({ default: m.RolesPage })))
const MapaPage = lazy(() => import('./pages/MapaPage').then(m => ({ default: m.MapaPage })))
const DirectorioPage = lazy(() => import('./pages/DirectorioPage').then(m => ({ default: m.DirectorioPage })))
const ContactoPage = lazy(() => import('./pages/ContactoPage').then(m => ({ default: m.ContactoPage })))
const EmpresaPage = lazy(() => import('./pages/EmpresaPage').then(m => ({ default: m.EmpresaPage })))
const DuplicadosPage = lazy(() => import('./pages/DuplicadosPage').then(m => ({ default: m.DuplicadosPage })))

function UnauthorizedPage() {
  return (
    <div className="min-h-svh bg-[var(--color-bg)] flex flex-col items-center justify-center px-4 gap-8">
      <DakotaLogo className="h-7 w-auto" />
      <div className="flex flex-col items-center gap-3 text-center max-w-xs">
        <div className="h-12 w-12 rounded-full bg-[var(--color-error-bg)] flex items-center justify-center">
          <ShieldOff className="h-6 w-6 text-[var(--color-error)]" strokeWidth={1.5} />
        </div>
        <h1 className="text-[15px] font-semibold text-[var(--color-text)]">Sin autorización</h1>
        <p className="text-[13px] text-[var(--color-muted)] leading-relaxed">
          Tu cuenta no está dada de alta en el sistema. Contacta con el administrador para solicitar acceso.
        </p>
      </div>
    </div>
  )
}

function RequireAuth({ children }: { children: React.ReactNode }) {
  const { session, loading, unauthorized } = useAuth()
  if (loading) return <PageSpinner />
  if (unauthorized) return <UnauthorizedPage />
  if (!session) return <Navigate to="/login" replace />
  return <>{children}</>
}

function AppRoutes() {
  return (
    <Suspense fallback={<PageSpinner />}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/obras" element={<RequireAuth><ObrasListPage /></RequireAuth>} />
        <Route path="/obras/nueva" element={<RequireAuth><NuevaObraPage /></RequireAuth>} />
        <Route path="/obras/:id" element={<RequireAuth><DetalleObraPage /></RequireAuth>} />
        <Route path="/mapa" element={<RequireAuth><MapaPage /></RequireAuth>} />
        <Route path="/directorio" element={<RequireAuth><DirectorioPage /></RequireAuth>} />
        <Route path="/directorio/duplicados" element={<RequireAuth><DuplicadosPage /></RequireAuth>} />
        <Route path="/directorio/contactos/:id" element={<RequireAuth><ContactoPage /></RequireAuth>} />
        <Route path="/directorio/empresas/:id" element={<RequireAuth><EmpresaPage /></RequireAuth>} />
        <Route path="/admin" element={<RequireAuth><AdminPage /></RequireAuth>} />
        <Route path="/roles" element={<RequireAuth><RolesPage /></RequireAuth>} />
        <Route path="*" element={<Navigate to="/obras" replace />} />
      </Routes>
    </Suspense>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
        {/* Prototipo: avisos de guardado/error, fuera de las rutas para que sobrevivan al cambiar de página */}
        <Avisos />
      </AuthProvider>
    </BrowserRouter>
  )
}
