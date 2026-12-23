import { useLayoutEffect, useState, type RefObject } from 'react'

const MARGEN = 8

/** Dónde empieza el contenido: los paneles no se meten encima de la barra lateral (en móvil, 0). */
export const bordeContenido = () => document.getElementById('contenido')?.getBoundingClientRect().left ?? 0

/**
 * Posiciona un panel flotante con `position: fixed`, anclado bajo el
 * elemento disparador y con el borde derecho alineado al suyo (o el
 * izquierdo, si hacia ese lado no cabe) — pero recorta el resultado dentro del viewport (útil en móvil, donde el botón
 * puede estar lejos del borde derecho real de la pantalla, a diferencia de
 * anclar con `absolute right-0` respecto al propio botón).
 */
export function usePopoverPosition(triggerRef: RefObject<HTMLElement | null>, open: boolean, panelWidth: number) {
  const [style, setStyle] = useState<{ top: number; left: number } | null>(null)

  useLayoutEffect(() => {
    if (!open) return

    const calcular = () => {
      const trigger = triggerRef.current
      if (!trigger) return
      const rect = trigger.getBoundingClientRect()
      const minimo = bordeContenido() + MARGEN
      const left = Math.min(
        rect.right - panelWidth >= minimo ? rect.right - panelWidth : Math.max(rect.left, minimo),
        window.innerWidth - panelWidth - MARGEN
      )
      setStyle({ top: rect.bottom + 6, left })
    }

    calcular()
    window.addEventListener('resize', calcular)
    window.addEventListener('scroll', calcular, true)
    return () => {
      window.removeEventListener('resize', calcular)
      window.removeEventListener('scroll', calcular, true)
    }
  }, [open, panelWidth, triggerRef])

  // Derivado en vez de reseteado por efecto: cerrado siempre es `null`, sin necesidad de un setState propio para ese caso.
  return open ? style : null
}
