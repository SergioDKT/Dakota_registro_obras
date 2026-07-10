import { Component, type ReactNode } from 'react'
import { PageSpinner } from './ui/Spinner'
import { Button } from './ui/Button'
import { DakotaLogo } from './ui/Logo'

const RELOAD_FLAG = 'chunk-error-reload-attempted'

/** Errores típicos de un `import()` dinámico que apunta a un chunk que ya no existe (build viejo tras un deploy). */
function esErrorDeChunk(error: unknown): boolean {
  const mensaje = error instanceof Error ? error.message : String(error)
  return /dynamically imported module|Importing a module script failed|Failed to fetch dynamically imported module|error loading dynamically imported module/i.test(mensaje)
}

type State =
  | { status: 'ok' }
  | { status: 'chunk-error'; reintentoAgotado: boolean }
  | { status: 'error-generico' }

/**
 * Boundary raíz (no hay ningún otro por encima): además del caso de chunk
 * desactualizado tras un deploy, también debe atrapar CUALQUIER otro error
 * de render sin relanzarlo. Antes esta clase hacía `throw error` para los
 * errores que no fueran de chunk — eso es indefinido en React cuando no hay
 * un boundary padre que lo recoja, y podía forzar a React a reintentar
 * remontando el árbol entero (incluido el proveedor de auth) desde cero: la
 * sesión aparece null durante ese remontaje, `RequireAuth` manda a /login, y
 * como el problema real no era de sesión, parecía "vuelve al login sin
 * motivo" para CUALQUIER bug de render no relacionado con la autenticación.
 *
 * Tras un deploy, una pestaña ya abierta (p. ej. en el login) tiene cargado el
 * bundle principal viejo, cuyas rutas con `React.lazy` referencian nombres de
 * chunk con hash antiguo — que Vercel ya no sirve (solo el último build). Al
 * navegar a una ruta cuyo chunk aún no se había cargado en esa pestaña
 * (típicamente justo después de iniciar sesión), el `import()` dinámico
 * devuelve 404. La sesión en sí ya se guardó bien (por eso al recargar a mano
 * se entra directo) — el problema es solo el bundle desactualizado en memoria,
 * así que ese caso concreto sí se recarga solo, una vez.
 */
export class AppErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { status: 'ok' }
  private limpiarBanderaTimeout?: ReturnType<typeof setTimeout>

  componentDidMount() {
    // Se limpia con retraso, no al montar: si el error volviera a lanzarse de
    // inmediato tras la recarga (fallo real, no solo un chunk desactualizado),
    // la bandera debe seguir puesta para no entrar en bucle de recargas.
    this.limpiarBanderaTimeout = setTimeout(() => sessionStorage.removeItem(RELOAD_FLAG), 5000)
  }

  componentWillUnmount() {
    clearTimeout(this.limpiarBanderaTimeout)
  }

  static getDerivedStateFromError(error: unknown): State {
    if (!esErrorDeChunk(error)) return { status: 'error-generico' }
    // Si la bandera ya estaba puesta, es que ya recargamos una vez hace poco y volvió a fallar: no es un chunk desactualizado, es un fallo real.
    return { status: 'chunk-error', reintentoAgotado: sessionStorage.getItem(RELOAD_FLAG) === '1' }
  }

  componentDidCatch(error: unknown) {
    if (!esErrorDeChunk(error)) return // error genérico: ya se muestra el fallback, no hay nada más que hacer (y nunca relanzar aquí)
    if (sessionStorage.getItem(RELOAD_FLAG)) return // ya se intentó hace poco: evita bucle, se queda en el fallback
    sessionStorage.setItem(RELOAD_FLAG, '1')
    window.location.reload()
  }

  render() {
    if (this.state.status === 'chunk-error') {
      if (!this.state.reintentoAgotado) return <PageSpinner />
      return (
        <div className="min-h-svh bg-[var(--color-bg)] flex flex-col items-center justify-center px-4 gap-6 text-center">
          <DakotaLogo className="h-7 w-auto" />
          <div className="max-w-xs">
            <h1 className="text-[15px] font-semibold text-[var(--color-text)]">No se ha podido cargar la aplicación</h1>
            <p className="mt-1 text-[13px] text-[var(--color-muted)] leading-relaxed">
              Puede deberse a una actualización reciente. Recarga la página para continuar.
            </p>
          </div>
          <Button onClick={() => window.location.reload()}>Recargar</Button>
        </div>
      )
    }

    if (this.state.status === 'error-generico') {
      return (
        <div className="min-h-svh bg-[var(--color-bg)] flex flex-col items-center justify-center px-4 gap-6 text-center">
          <DakotaLogo className="h-7 w-auto" />
          <div className="max-w-xs">
            <h1 className="text-[15px] font-semibold text-[var(--color-text)]">Ha ocurrido un error inesperado</h1>
            <p className="mt-1 text-[13px] text-[var(--color-muted)] leading-relaxed">
              Recarga la página para continuar. Si el problema persiste, contacta con el administrador.
            </p>
          </div>
          <Button onClick={() => window.location.reload()}>Recargar</Button>
        </div>
      )
    }

    return this.props.children
  }
}
