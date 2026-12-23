import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { ArrowRight, X } from 'lucide-react'
import { fechaNovedad, type Novedad } from '../../lib/novedades'
import { cn } from '../../lib/utils'
import { CabeceraNovedad, PastillaNovedad } from './Piezas'

/**
 * Prototipo: ventana de detalle de una novedad. Animación grande arriba, qué es, para qué sirve y los
 * pasos con dónde se pulsa; el botón lleva a la pantalla donde se prueba.
 */
export function DialogoNovedad({ novedad, onClose, onProbar }: { novedad: Novedad; onClose: () => void; onProbar: () => void }) {
  const [cerrando, setCerrando] = useState(false)
  const cerrar = (despues = onClose) => { setCerrando(true); setTimeout(despues, 180) }

  useEffect(() => {
    const f = (e: KeyboardEvent) => { if (e.key === 'Escape') cerrar() }
    document.addEventListener('keydown', f)
    return () => document.removeEventListener('keydown', f)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const { Animacion } = novedad
  return createPortal(
    <>
      <div className="fixed inset-0 z-[80] bg-black/20" onClick={() => cerrar()} />
      <div className={cn('fixed inset-0 z-[80] flex items-center justify-center p-4 pointer-events-none', cerrando ? 'modal-close' : 'modal-open')}>
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="novedad-titulo"
          className="pointer-events-auto w-full max-w-[440px] max-h-[88vh] flex flex-col overflow-hidden rounded-[var(--radius-lg)] bg-white shadow-[var(--shadow-modal)]"
        >
          <CabeceraNovedad className="h-44 shrink-0">
            <div className="absolute inset-0 [&>div]:px-14"><Animacion /></div>
            <PastillaNovedad className="absolute left-4 top-4" />
            <button
              type="button"
              onClick={() => cerrar()}
              aria-label="Cerrar"
              className="absolute right-3 top-3 max-sm:right-2.5 max-sm:top-4 h-7 w-7 grid place-items-center rounded-[var(--radius-md)] text-[var(--color-muted)] hover:bg-white/70 hover:text-[var(--color-text)] transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </CabeceraNovedad>

          <div className="overflow-y-auto px-6 pt-5 pb-2">
            <h2 id="novedad-titulo" className="text-[20px] leading-7 font-semibold tracking-[-0.4px] text-[var(--color-text)] text-balance">{novedad.titulo}</h2>
            <p className="mt-2 text-[13px] leading-5 text-[var(--color-text-secondary)] text-pretty">{novedad.parrafo}</p>
            <ol className="mt-5 space-y-3">
              {novedad.pasos.map((paso, i) => (
                <li key={i} className="flex gap-3 text-[13px] leading-5 text-[var(--color-text)]">
                  <span className="h-5 w-5 shrink-0 rounded-full bg-[var(--color-primary-light)] text-[var(--color-primary)] text-[11px] font-semibold grid place-items-center tabular-nums">{i + 1}</span>
                  <span className="text-pretty">{paso}</span>
                </li>
              ))}
            </ol>
          </div>

          <div className="flex items-center justify-between gap-3 px-6 py-4 mt-3 border-t border-[var(--color-border)] shrink-0">
            <span className="font-mono text-[11px] text-[var(--color-muted)]">{fechaNovedad(novedad.fecha, true)}</span>
            <button
              type="button"
              onClick={() => cerrar(onProbar)}
              className="group inline-flex items-center gap-1.5 h-8 px-3 rounded-[var(--radius-md)] bg-[var(--color-primary)] text-white text-[13px] font-medium hover:bg-[var(--color-primary-hover)] transition-colors"
            >
              {novedad.boton ?? 'Probarlo'}
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
            </button>
          </div>
        </div>
      </div>
    </>,
    document.body
  )
}
