import { cn } from '../../lib/utils'

/**
 * Prototipo: esqueletos de carga con la forma de lo que va a aparecer (en lugar del indicador que gira).
 * Hacen la espera más corta a la vista y evitan saltos cuando llegan los datos.
 * El pulso se desactiva si el sistema pide reducir movimiento.
 */
export function Bloque({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return <span className={cn('block rounded-[6px] bg-[#EFEFEF] motion-safe:animate-pulse', className)} style={style} aria-hidden />
}

/** Contenedor accesible: anuncia "Cargando…" una vez y oculta los bloques a los lectores de pantalla. */
function Cargando({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div role="status" aria-live="polite" className={className}>
      <span className="sr-only">Cargando…</span>
      {children}
    </div>
  )
}

/** Tarjetas de obra: misma estructura y alto que ObraCard. */
export function SkeletonTarjetas({ n = 6 }: { n?: number }) {
  return (
    <Cargando className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-4 xl:gap-5">
      {Array.from({ length: n }, (_, i) => (
        <div key={i} className="flex flex-col gap-3 p-4 bg-white rounded-[var(--radius-lg)] shadow-[var(--shadow-low)]">
          <div className="flex items-center justify-between h-5">
            <Bloque className="h-3 w-20" />
            <Bloque className="h-5 w-[102px] rounded-full" />
          </div>
          {/* Mismas alturas de línea que ObraCard (título 20 px, ubicación 18 px): la tarjeta no cambia de alto al cargar */}
          <div className="min-w-0">
            <p className="h-5 flex items-center"><Bloque className="h-3.5 w-3/4" /></p>
            <p className="h-[18px] flex items-center"><Bloque className="h-3 w-1/2" /></p>
          </div>
          <div className="flex items-center justify-between pt-3 border-t border-[var(--color-border)] min-h-[33px]">
            <Bloque className="h-5 w-24 rounded-full" />
            <Bloque className="h-3 w-16" />
          </div>
        </div>
      ))}
    </Cargando>
  )
}

/** Filas de obra en móvil: mismas líneas que ObraFila. */
export function SkeletonFilas({ n = 8 }: { n?: number }) {
  return (
    <Cargando>
      {Array.from({ length: n }, (_, i) => (
        <div key={i} className="flex flex-col gap-1 -mx-4 px-4 py-3.5 border-b border-[var(--color-border)]">
          <div className="h-5 flex items-center justify-between"><Bloque className={cn('h-3.5', i % 2 ? 'w-1/2' : 'w-2/5')} /><Bloque className="h-[22px] w-28 rounded-full" /></div>
          <div className="h-5 flex items-center"><Bloque className="h-3 w-3/5" /></div>
          <div className="h-5 flex items-center justify-between"><Bloque className="h-3 w-44" /><Bloque className="h-3 w-20" /></div>
        </div>
      ))}
    </Cargando>
  )
}

/** Ficha de obra: cabecera, secciones etiqueta/valor y columna lateral de paneles. */
export function SkeletonFicha() {
  const seccion = (filas: number) => (
    <div className="flex flex-col gap-3">
      <div className="pb-2 border-b border-[var(--color-border)]"><Bloque className="h-4 w-36" /></div>
      {Array.from({ length: filas }, (_, i) => (
        <div key={i} className="grid grid-cols-1 sm:grid-cols-[160px_minmax(0,1fr)] gap-x-4 gap-y-1">
          <Bloque className="h-3.5 w-24" />
          <Bloque className={cn('h-3.5', i % 2 ? 'w-1/2' : 'w-3/4')} />
        </div>
      ))}
    </div>
  )
  return (
    <Cargando>
      {/* Misma cabecera que la ficha: Volver a la izquierda y acciones a la derecha; debajo lugar, título y cinco datos */}
      <div className="flex items-center justify-between h-7"><Bloque className="h-5 w-16" /><Bloque className="h-7 w-[72px]" /></div>
      <div className="mt-9 mb-8">
        <Bloque className="h-4 w-56" />
        <Bloque className="mt-3 h-[52px] sm:h-[72px] w-[560px] max-w-full" />
        <div className="mt-7 pt-3 border-t border-[var(--color-border)] grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-x-6 gap-y-3.5">
          {[0, 1, 2, 3, 4].map(i => <div key={i} className="flex flex-col gap-2 max-sm:first:col-span-2"><Bloque className="h-3 w-20" /><Bloque className="h-4 w-28" /></div>)}
        </div>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_300px] gap-8 items-start">
        <div className="flex flex-col gap-8">{seccion(5)}{seccion(4)}{seccion(2)}</div>
        <div className="flex flex-col gap-4">
          <div className="rounded-[var(--radius-lg)] bg-white shadow-[var(--shadow-low)] overflow-hidden">
            <Bloque className="h-[180px] w-full rounded-none" />
            <div className="px-4 py-3"><Bloque className="h-3.5 w-32" /></div>
          </div>
          <div className="rounded-[var(--radius-lg)] bg-white shadow-[var(--shadow-low)] p-4 flex flex-col gap-2">
            <Bloque className="h-3.5 w-28" /><Bloque className="h-7 w-36" />
          </div>
          <div className="rounded-[var(--radius-lg)] bg-white shadow-[var(--shadow-low)] p-4 flex flex-col gap-3">
            <Bloque className="h-4 w-20" />
            {[0, 1].map(i => (
              <div key={i} className="flex gap-2.5"><Bloque className="h-5 w-5 rounded-full shrink-0" /><div className="flex-1 flex flex-col gap-1.5"><Bloque className="h-3.5 w-3/4" /><Bloque className="h-3 w-1/2" /></div></div>
            ))}
          </div>
        </div>
      </div>
    </Cargando>
  )
}

/** Mapa: tarjeta grande del mapa + columna de ranking. */
export function SkeletonMapa() {
  return (
    <Cargando className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      <div className="lg:col-span-2 rounded-[var(--radius-lg)] bg-white shadow-[var(--shadow-low)] p-4 flex flex-col gap-4">
        <div className="flex justify-between"><Bloque className="h-6 w-44" /><Bloque className="h-7 w-40" /></div>
        <Bloque className="h-[380px] w-full" />
        <div className="flex flex-wrap gap-1.5">{[168, 144, 156, 132, 144].map((w, i) => <Bloque key={i} className="h-7 rounded-full" style={{ width: w }} />)}</div>
      </div>
      <div className="rounded-[var(--radius-lg)] bg-white shadow-[var(--shadow-low)] p-4 flex flex-col gap-4">
        <Bloque className="h-4 w-24" />
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="flex flex-col gap-1.5"><div className="flex justify-between"><Bloque className="h-3.5 w-28" /><Bloque className="h-3.5 w-6" /></div><Bloque className="h-1.5 w-full rounded-full" /></div>
        ))}
      </div>
    </Cargando>
  )
}

/** Analíticas: fila de cifras, gráfica y dos rankings. */
export function SkeletonAnaliticas() {
  return (
    <Cargando className="flex flex-col gap-6">
      <div className="cifras grid grid-cols-2 lg:grid-cols-5 gap-x-6 gap-y-5 py-1">
        {Array.from({ length: 5 }, (_, i) => (
          <div key={i} className="flex flex-col gap-2"><Bloque className="h-3.5 w-24" /><Bloque className="h-7 w-20" /><Bloque className="h-3 w-12" /></div>
        ))}
      </div>
      <div className="rounded-[var(--radius-lg)] bg-white shadow-[var(--shadow-low)] p-4 flex flex-col gap-4">
        <Bloque className="h-4 w-24" />
        <div className="h-[220px] flex items-end gap-3">
          {[30, 55, 40, 70, 50, 85, 45, 60, 75, 35, 65, 90].map((h, i) => <Bloque key={i} className="flex-1 rounded-[3px]" style={{ height: `${h}%` }} />)}
        </div>
      </div>
    </Cargando>
  )
}

/** Visitas dentro de la ficha: dos entradas de la línea de tiempo. */
export function SkeletonVisitas() {
  return (
    <Cargando className="flex flex-col gap-3 py-1">
      {[0, 1].map(i => (
        <div key={i} className="flex gap-2.5"><Bloque className="h-5 w-5 rounded-full shrink-0" /><div className="flex-1 flex flex-col gap-1.5"><Bloque className="h-3.5 w-3/4" /><Bloque className="h-3 w-1/2" /></div></div>
      ))}
    </Cargando>
  )
}
