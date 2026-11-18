import type { ReactNode } from 'react'
import { Sparkles } from 'lucide-react'
import { cn } from '../../lib/utils'

/** Cabecera visual de una novedad: degradado azul Dakota con la animación dentro. */
export function CabeceraNovedad({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div
      className={cn('relative overflow-hidden', className)}
      style={{ background: 'linear-gradient(180deg, rgba(0,84,150,0.13) 0%, rgba(0,84,150,0.035) 100%)' }}
    >
      {children}
    </div>
  )
}

/** Pastilla «Novedad»: azul Dakota, como la de Fichas Técnicas pero con el radio de las Tag de Palermo. */
export function PastillaNovedad({ className }: { className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-1 rounded-[6px] bg-[var(--color-primary)] px-1.5 h-5 text-[11px] font-medium text-white shadow-[0_1px_2px_rgba(0,84,150,0.3)]', className)}>
      <Sparkles className="h-3 w-3" strokeWidth={2} aria-hidden />
      Novedad
    </span>
  )
}
