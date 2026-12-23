import { useLayoutEffect, useRef, useState } from 'react'
import { ArrowRight, X } from 'lucide-react'
import type { Novedad } from '../../lib/novedades'
import { CabeceraNovedad, PastillaNovedad } from './Piezas'

// Cada página monta su Layout: sin esto la entrada se repetiría en cada cambio de pantalla
let yaEntro = false

/**
 * Prototipo: aviso flotante de la siguiente novedad sin ver, abajo a la derecha (en móvil, encima de la
 * barra inferior). Sale una vez por sesión; cerrarlo o abrirlo la da por vista. Publica su alto en
 * --alto-novedad para que los toasts (<Avisos />) se coloquen encima y no se tapen.
 */
export function AvisoNovedad({ novedad, masSinVer, onVer, onCerrar, onVerTodas }: {
  novedad: Novedad
  masSinVer: number
  onVer: () => void
  onCerrar: () => void
  onVerTodas: () => void
}) {
  const ref = useRef<HTMLDivElement>(null)
  const [entrada] = useState(() => !yaEntro)

  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const raiz = document.documentElement.style
    const ro = new ResizeObserver(() => raiz.setProperty('--alto-novedad', `${el.offsetHeight + 12}px`))
    ro.observe(el)
    yaEntro = true
    return () => { ro.disconnect(); raiz.removeProperty('--alto-novedad') }
  }, [])

  const { Animacion } = novedad
  return (
    <aside
      ref={ref}
      aria-label="Novedad"
      className={[
        'fixed z-[65] left-4 right-4 bottom-[calc(76px+env(safe-area-inset-bottom))] sm:left-auto sm:right-8 sm:bottom-8 sm:w-80',
        'overflow-hidden rounded-[var(--radius-lg)] bg-white shadow-[0_4px_5px_0_rgba(0,0,0,0.02),0_12px_40px_-4px_rgba(0,0,0,0.14),0_0_0_1px_rgba(0,0,0,0.05)]',
        entrada ? 'nov-entrada' : '',
      ].join(' ')}
    >
      <CabeceraNovedad className="h-[148px]">
        <Animacion />
        <PastillaNovedad className="absolute left-3 top-3" />
        <button
          type="button"
          onClick={onCerrar}
          aria-label="Cerrar novedad"
          className="absolute right-2 top-2 h-7 w-7 grid place-items-center rounded-[var(--radius-md)] text-[var(--color-muted)] hover:bg-white/70 hover:text-[var(--color-text)] transition-colors"
        >
          <X className="h-4 w-4" />
        </button>
      </CabeceraNovedad>
      <div className="p-4 pt-3.5">
        <p className="text-[15px] leading-5 font-semibold tracking-[-0.2px] text-[var(--color-text)] text-balance">{novedad.titulo}</p>
        <p className="mt-1 text-[13px] leading-[18px] text-[var(--color-muted)] text-pretty">{novedad.linea}</p>
        <div className="mt-3.5 flex items-center gap-2">
          <button
            type="button"
            onClick={onVer}
            className="group inline-flex items-center gap-1.5 h-8 px-3 rounded-[var(--radius-md)] bg-[var(--color-primary)] text-white text-[13px] font-medium hover:bg-[var(--color-primary-hover)] transition-colors"
          >
            Ver qué cambia
            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
          </button>
          <button
            type="button"
            onClick={onCerrar}
            className="h-8 px-3 rounded-[var(--radius-md)] text-[13px] font-medium text-[var(--color-muted)] hover:bg-[var(--color-control-hover)] hover:text-[var(--color-text)] transition-colors"
          >
            Ahora no
          </button>
          {masSinVer > 0 && (
            <button
              type="button"
              onClick={onVerTodas}
              className="ml-auto text-[12px] text-[var(--color-muted)] hover:text-[var(--color-primary)] underline-offset-2 hover:underline"
            >
              +{masSinVer} más
            </button>
          )}
        </div>
      </div>
    </aside>
  )
}
