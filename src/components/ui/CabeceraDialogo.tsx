import { X } from 'lucide-react'
import { cn } from '../../lib/utils'

/** Cabecera con título y ×: la misma en las ventanas (Modal) y en los desplegables, que en móvil son hojas. */
export function CabeceraDialogo({ titulo, onClose, className }: { titulo: string; onClose: () => void; className?: string }) {
  return (
    <div className={cn('flex items-center justify-between px-5 py-4 border-b border-[var(--color-border)] shrink-0', className)}>
      <h2 className="text-[18px] leading-6 font-semibold tracking-[-0.25px] text-[var(--color-text)]">{titulo}</h2>
      <button
        type="button"
        onClick={onClose}
        className="h-7 w-7 -mr-1.5 inline-flex items-center justify-center rounded-[var(--radius-md)] text-[var(--color-muted)] hover:bg-[var(--color-control-hover)] hover:text-[var(--color-text)] transition-colors"
        aria-label="Cerrar"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  )
}

/** La de un desplegable: solo en móvil, y fija arriba al desplazar su contenido. */
export const CabeceraHoja = (props: { titulo: string; onClose: () => void }) =>
  <CabeceraDialogo {...props} className="sm:hidden sticky top-0 z-10 bg-white" />
