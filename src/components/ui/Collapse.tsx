import { type ReactNode } from 'react'
import { cn } from '../../lib/utils'

interface CollapseProps {
  open: boolean
  children: ReactNode
  className?: string
}

/**
 * Envuelve un bloque que aparece/desaparece (p. ej. una fila de un
 * formulario) con una transición suave de altura + fade, en vez del salto
 * brusco de un `{open && <div>...}` normal. El contenido permanece montado
 * siempre (solo cambia `open`) para que la animación de salida también se
 * reproduzca. Ver `.collapse` en `index.css` para el mecanismo (CSS grid).
 */
export function Collapse({ open, children, className }: CollapseProps) {
  return (
    <div className={cn('dk-collapse', open && 'dk-collapse-open', className)}>
      <div className="dk-collapse-inner">
        <div className="dk-collapse-fade">{children}</div>
      </div>
    </div>
  )
}
