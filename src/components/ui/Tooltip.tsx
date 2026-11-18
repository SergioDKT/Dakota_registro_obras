import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

/**
 * Tooltip lateral (prototipo Palermo), con los tiempos de kevdu.co/reads/tooltip-delay:
 * - El primero espera 400 ms (distingue pasar de detenerse).
 * - Mientras uno está abierto, o hasta 300 ms después de cerrarse, el siguiente abre al instante.
 * - Cierra 100 ms después de salir, y se mantiene si el puntero cruza hasta él (WCAG 1.4.13).
 * - Foco de teclado: abre al instante. Escape cierra sin mover el foco.
 * - Clic: cierra y no vuelve hasta que el puntero sale. Táctil: nunca (no hay hover).
 */
const OPEN_DELAY = 400
const SKIP_WINDOW = 300
const CLOSE_DELAY = 100

// Estado compartido entre todos los tooltips: un temporizador, un abierto a la vez y cuándo se cerró el último
let timer: ReturnType<typeof setTimeout> | undefined
let current: { id: string; hide: () => void } | null = null
let closedAt = -Infinity

interface TooltipProps {
  label: string
  children: ReactNode
  /** Si es false, se renderiza solo el hijo (p. ej. con la barra lateral expandida, donde la etiqueta ya es visible). */
  enabled?: boolean
}

export function Tooltip({ label, children, enabled = true }: TooltipProps) {
  const id = useId()
  const ref = useRef<HTMLDivElement>(null)
  const suppressed = useRef(false)
  const [state, setState] = useState<{ top: number; left: number; animate: boolean } | null>(null)

  const hide = () => {
    setState(null)
    if (current?.id === id) {
      current = null
      closedAt = performance.now()
    }
  }

  const show = (animate: boolean) => {
    const rect = ref.current?.getBoundingClientRect()
    if (!rect) return
    if (current && current.id !== id) current.hide()
    current = { id, hide }
    // Dentro de la barra lateral se separa 8 px de su borde (no del icono), para no quedar pegado al panel de contenido
    const borde = ref.current?.closest('aside')?.getBoundingClientRect().right ?? rect.right
    setState({ top: rect.top + rect.height / 2, left: Math.max(rect.right, borde) + 8, animate })
  }

  const isWarm = () => current !== null || performance.now() - closedAt < SKIP_WINDOW

  // Escape cierra aunque el foco no esté en el disparador
  useEffect(() => {
    if (!state) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { clearTimeout(timer); hide() } }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  })

  // Al desmontar o desactivarse (p. ej. al expandir la barra), no dejar estado colgado
  useEffect(() => () => {
    if (current?.id === id) { clearTimeout(timer); current = null; closedAt = performance.now() }
    setState(null)
  }, [id, enabled])

  // Al activarse o desactivarse (p. ej. al cerrar el menú del perfil) se olvida el "silenciado por clic":
  // mientras estaba desactivado no pudo ver salir al puntero
  useEffect(() => { suppressed.current = false }, [enabled])

  // El envoltorio se renderiza siempre, aunque esté desactivado: si apareciera y desapareciera,
  // React volvería a montar el hijo y se perderían sus transiciones (p. ej. al contraer la barra)

  return (
    <div
      ref={ref}
      onPointerEnter={e => {
        if (!enabled || e.pointerType === 'touch' || suppressed.current) return
        clearTimeout(timer)
        if (isWarm()) show(false)
        else timer = setTimeout(() => show(true), OPEN_DELAY)
      }}
      onPointerLeave={() => {
        suppressed.current = false
        clearTimeout(timer)
        if (current?.id === id) timer = setTimeout(hide, CLOSE_DELAY)
      }}
      onPointerDown={() => {
        clearTimeout(timer)
        suppressed.current = true
        hide()
      }}
      onFocus={e => {
        if (!enabled || !(e.target as HTMLElement).matches(':focus-visible')) return
        clearTimeout(timer)
        show(false)
      }}
      onBlur={() => { clearTimeout(timer); hide() }}
    >
      {children}
      {enabled && state && createPortal(
        <div
          role="tooltip"
          aria-hidden // el disparador ya tiene aria-label con el mismo texto
          onPointerEnter={() => clearTimeout(timer)}
          onPointerLeave={() => { timer = setTimeout(hide, CLOSE_DELAY) }}
          style={{ top: state.top, left: state.left }}
          className={
            'fixed z-[60] -translate-y-1/2 whitespace-nowrap rounded-[6px] bg-[rgba(24,24,26,0.92)] px-2 py-1 ' +
            'text-[12px] leading-4 font-medium text-white shadow-[var(--shadow-md)]' +
            (state.animate ? ' tooltip-in' : '')
          }
        >
          {label}
        </div>,
        document.body
      )}
    </div>
  )
}
