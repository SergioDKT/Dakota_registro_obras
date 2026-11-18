import { type ReactNode, useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { cn } from '../../lib/utils'

export interface ModalOrigin {
  x: number
  y: number
}

interface ModalProps {
  title: string
  onClose: () => void
  children: ReactNode
  footer?: ReactNode
  /** Ancho del panel — por defecto `max-w-md` (p. ej. `max-w-lg` para contenido más denso). */
  panelClassName?: string
  /** Clases del cuerpo — por defecto `overflow-y-auto px-5 py-4`. Anular para layouts propios (p. ej. dos columnas con scroll independiente por panel). */
  bodyClassName?: string
  /** Punto de origen en coordenadas de viewport (p. ej. el centro de la tarjeta/fila pulsada) desde el que crece el modal. Sin él, crece desde el centro. */
  origin?: ModalOrigin
}

/**
 * Modal genérico: overlay con clic-fuera, cierre con Escape, scroll-lock del
 * body mientras está abierto, cabecera con título + X, animación de
 * apertura/cierre que crece desde `origin` (o desde el centro si no se
 * indica) — así el modal aparece "desde" lo que se pulsó, no siempre desde
 * abajo. Extraído del modal de "Novedades" para reutilizarlo (preview de obra…).
 *
 * El escalado se aplica a un wrapper invisible `fixed inset-0` (no al propio
 * panel): su caja delimitadora ya es el viewport completo, así que `origin`
 * (en coordenadas de viewport) sirve directamente como `transform-origin` sin
 * necesidad de medir la posición del panel ya renderizado.
 */
export function Modal({ title, onClose, children, footer, panelClassName, bodyClassName, origin }: ModalProps) {
  const [closing, setClosing] = useState(false)

  const close = () => {
    setClosing(true)
    setTimeout(onClose, 180)
  }

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => { if (e.key === 'Escape') close() }
    document.addEventListener('keydown', onKeyDown)

    // Al quitar el scroll del body desaparece su barra de desplazamiento y el
    // contenido se expande para ocupar ese hueco — la página "salta" a la
    // derecha. Se compensa reservando ese mismo ancho como padding.
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth
    const overflowPrevio = document.body.style.overflow
    const paddingPrevio = document.body.style.paddingRight
    document.body.style.overflow = 'hidden'
    if (scrollbarWidth > 0) {
      const paddingActual = parseFloat(getComputedStyle(document.body).paddingRight) || 0
      document.body.style.paddingRight = `${paddingActual + scrollbarWidth}px`
    }

    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = overflowPrevio
      document.body.style.paddingRight = paddingPrevio
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Prototipo: el modal se pinta en <body> (portal). Así ningún contenedor con transformación, filtro o
  // scroll propio puede desplazarlo: siempre queda centrado en la ventana.
  return createPortal(
    <>
      {/* Fondo — solo lo justo para definir el plano superior, sin distraer */}
      <div className="fixed inset-0 z-50 bg-black/10" onClick={close} />

      {/* Wrapper de centrado, transparente y sin eventos propios: el escalado (y su
          transform-origin) vive aquí, no en el panel — así el punto de origen se
          expresa en coordenadas de viewport sin tener que medir el panel ya renderizado. */}
      <div
        className={cn(
          'fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none',
          closing ? 'modal-close' : 'modal-open',
        )}
        style={{ transformOrigin: origin ? `${origin.x}px ${origin.y}px` : '50% 50%' }}
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-label={title}
          className={cn(
            'pointer-events-auto bg-white rounded-[var(--radius-lg)] shadow-[var(--shadow-modal)] w-full max-h-[80vh] flex flex-col',
            panelClassName ?? 'max-w-md',
          )}
        >
          <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--color-border)] shrink-0">
            <h2 className="text-[18px] leading-6 font-semibold tracking-[-0.25px] text-[var(--color-text)]">{title}</h2>
            <button
              onClick={close}
              className="h-7 w-7 -mr-1.5 inline-flex items-center justify-center rounded-[var(--radius-md)] text-[var(--color-muted)] hover:bg-[var(--color-control-hover)] hover:text-[var(--color-text)] transition-colors"
              aria-label="Cerrar"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className={bodyClassName ?? 'overflow-y-auto px-5 py-4'}>
            {children}
          </div>

          {footer && (
            <div className="flex items-center justify-end gap-2 px-5 py-3 border-t border-[var(--color-border)] shrink-0">
              {footer}
            </div>
          )}
        </div>
      </div>
    </>,
    document.body
  )
}
