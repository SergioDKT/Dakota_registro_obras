import { lazy, Suspense, type ComponentProps } from 'react'
import type { SortableChecklist as SortableChecklistTipo } from './SortableChecklist'

/**
 * Prototipo: la lista arrastrable (dnd-kit) solo se descarga al abrir "Columnas" u "Ordenar"
 * (o antes, en segundo plano / al pasar el ratón: ver lib/precarga). Mientras llega se reserva su sitio.
 */
const Perezosa = lazy(() => import('./SortableChecklist').then(m => ({ default: m.SortableChecklist })))

export function SortableChecklist<T extends string>(props: ComponentProps<typeof SortableChecklistTipo<T>>) {
  const Componente = Perezosa as unknown as typeof SortableChecklistTipo<T>
  return (
    <Suspense fallback={<div className="h-40" aria-hidden />}>
      <Componente {...props} />
    </Suspense>
  )
}
