import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import { CircleCheck, CircleX, X } from 'lucide-react'
import { leerAvisos, quitarAviso, suscribirAvisos, type Aviso } from '../lib/avisos'
import { cn } from '../lib/utils'

/**
 * Prototipo: avisos con el aspecto del Alert de Palermo (palermo.tryprofound.com/docs/alert) y el
 * comportamiento del Toast: fondo tintado por tipo, radio 8, p-3, icono de contorno de 18 px en una caja
 * de una línea, título 13 px seminegrita y descripción 13/18 (máx. 2 líneas). Abajo a la derecha a 32 px; en móvil,
 * encima de la barra inferior. Apilado con 14 px y escala 0,95, curva de Palermo de 350 ms; la pila se
 * despliega al pasar el ratón (el tiempo se detiene) y se descarta deslizando a la derecha.
 */
const HUECO = 12 // gap-3 de Palermo con la pila desplegada
const ASOMA = 14 // desplazamiento de cada aviso anterior con la pila recogida (Palermo: -14px)
const VISIBLES = 3
const SALIDA_MS = 300
const ALTO_POR_DEFECTO = 56
const CURVA = 'cubic-bezier(0.27, 0, 0.07, 1.01)' // ease-toast de Palermo

const reducirMovimiento = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

export function Avisos() {
  const avisos = useSyncExternalStore(suscribirAvisos, leerAvisos)
  const [hover, setHover] = useState(false)
  const [oculta, setOculta] = useState(false)
  const [alturas, setAlturas] = useState<Record<number, number>>({})
  const [saliendo, setSaliendo] = useState<Set<number>>(() => new Set())

  useEffect(() => {
    const f = () => setOculta(document.hidden)
    document.addEventListener('visibilitychange', f)
    return () => document.removeEventListener('visibilitychange', f)
  }, [])

  const cerrar = useCallback((id: number) => {
    setSaliendo(s => new Set(s).add(id))
    setTimeout(() => {
      quitarAviso(id)
      setSaliendo(s => { const n = new Set(s); n.delete(id); return n })
    }, reducirMovimiento() ? 0 : SALIDA_MS)
  }, [])

  const medir = useCallback((id: number, alto: number) => {
    setAlturas(a => (a[id] === alto ? a : { ...a, [id]: alto }))
  }, [])

  // Más reciente primero; los que están saliendo no cuentan para colocar al resto
  const lista = [...avisos].reverse()
  const enPila = lista.filter(a => !saliendo.has(a.id))
  const abierto = hover && enPila.length > 1
  const alto = (id: number | undefined) => (id !== undefined ? alturas[id] : undefined) ?? ALTO_POR_DEFECTO
  const altoFrente = alto(enPila[0]?.id)
  const desplazamiento = (i: number) => enPila.slice(0, i).reduce((s, a) => s + alto(a.id) + HUECO, 0)
  const altoContenedor = enPila.length === 0
    ? 0
    : abierto
      ? desplazamiento(enPila.length - 1) + alto(enPila[enPila.length - 1].id)
      : altoFrente + ASOMA * Math.min(enPila.length - 1, VISIBLES - 1)

  return (
    <section
      aria-label="Avisos"
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{ height: altoContenedor }}
      className={cn(
        'fixed z-[70]',
        // Prototipo: si hay aviso de novedad abierto, los toasts suben por encima (--alto-novedad lo publica AvisoNovedad)
        'left-4 right-4 bottom-[calc(76px+env(safe-area-inset-bottom)+var(--alto-novedad,0px))]',
        'sm:left-auto sm:right-8 sm:bottom-[calc(2rem+var(--alto-novedad,0px))] sm:w-96',
        'transition-[height,bottom] duration-300 motion-reduce:transition-none'
      )}
    >
      {lista.map(aviso => {
        const i = enPila.findIndex(a => a.id === aviso.id)
        return (
          <Tarjeta
            key={aviso.id}
            aviso={aviso}
            indice={i === -1 ? 0 : i}
            abierto={abierto}
            desplazamiento={desplazamiento(i === -1 ? 0 : i)}
            altoFrente={altoFrente}
            altoPropio={alturas[aviso.id]}
            saliendo={saliendo.has(aviso.id)}
            pausado={hover || oculta}
            onCerrar={cerrar}
            onMedir={medir}
          />
        )
      })}
    </section>
  )
}

function Tarjeta({ aviso, indice, abierto, desplazamiento, altoFrente, altoPropio, saliendo, pausado, onCerrar, onMedir }: {
  aviso: Aviso
  indice: number
  abierto: boolean
  desplazamiento: number
  altoFrente: number
  altoPropio: number | undefined
  saliendo: boolean
  pausado: boolean
  onCerrar: (id: number) => void
  onMedir: (id: number, alto: number) => void
}) {
  const contenido = useRef<HTMLDivElement>(null)
  const [montado, setMontado] = useState(false)
  const [arrastre, setArrastre] = useState<number | null>(null)
  const inicioArrastre = useRef<number | null>(null)
  const restante = useRef(aviso.duracion)

  // Alto natural del contenido (para apilar y desplegar sin solaparse)
  useLayoutEffect(() => {
    const el = contenido.current
    if (!el) return
    const ro = new ResizeObserver(() => onMedir(aviso.id, el.offsetHeight))
    ro.observe(el)
    return () => ro.disconnect()
  }, [aviso.id, onMedir])

  // Entrada: primero se pinta abajo y transparente, y en el siguiente fotograma sube a su sitio
  useEffect(() => {
    const r = requestAnimationFrame(() => setMontado(true))
    return () => cancelAnimationFrame(r)
  }, [])

  // Cierre automático con pausa: se descuenta el tiempo transcurrido cada vez que se detiene
  useEffect(() => {
    if (pausado || saliendo) return
    const inicio = performance.now()
    const t = setTimeout(() => onCerrar(aviso.id), restante.current)
    return () => {
      clearTimeout(t)
      restante.current -= performance.now() - inicio
    }
  }, [pausado, saliendo, aviso.id, onCerrar])

  const detras = !abierto && indice > 0
  const oculto = !abierto && indice >= VISIBLES
  const y = !montado ? (altoPropio ?? ALTO_POR_DEFECTO) + 24 : abierto ? -desplazamiento : -indice * ASOMA
  const escala = abierto || !montado ? 1 : 1 - indice * 0.05
  const x = saliendo ? 'calc(100% + 32px)' : `${arrastre ?? 0}px`
  const sinTransicion = arrastre !== null || reducirMovimiento()

  const esError = aviso.tipo === 'error'

  return (
    <div
      role={esError ? 'alert' : 'status'}
      onPointerDown={e => {
        if ((e.target as HTMLElement).closest('button')) return
        inicioArrastre.current = e.clientX
        e.currentTarget.setPointerCapture(e.pointerId)
      }}
      onPointerMove={e => {
        if (inicioArrastre.current === null) return
        setArrastre(Math.max(0, e.clientX - inicioArrastre.current))
      }}
      onPointerUp={() => {
        const dx = arrastre ?? 0
        inicioArrastre.current = null
        setArrastre(null)
        if (dx > 90) onCerrar(aviso.id)
      }}
      onPointerCancel={() => { inicioArrastre.current = null; setArrastre(null) }}
      className="group absolute bottom-0 inset-x-0 touch-pan-y select-none"
      style={{
        zIndex: 100 - indice,
        height: detras ? altoFrente : altoPropio,
        transform: `translate3d(${x}, ${y}px, 0) scale(${escala})`,
        transformOrigin: 'bottom center',
        opacity: !montado || oculto || saliendo ? 0 : arrastre ? Math.max(0.2, 1 - arrastre / 260) : 1,
        transition: sinTransicion
          ? 'none'
          : `transform 350ms ${CURVA}, opacity ${saliendo ? 200 : 350}ms ${CURVA}, height 350ms ${CURVA}`,
      }}
    >
      <div
        className={cn(
          // Palermo Alert (docs/alert): rounded-8, fondo tintado según el tipo (bg-bg-green / bg-bg-red), texto primario.
          // Al flotar sobre la página se le añade la sombra alta de Palermo.
          'h-full overflow-hidden rounded-[8px] text-[var(--color-text)]',
          esError ? 'bg-[var(--color-error-bg)]' : 'bg-[var(--color-success-bg)]',
          'shadow-[0_4px_5px_0_rgba(0,0,0,0.02),0_8px_32px_0_rgba(0,0,0,0.08),0_0_0_1px_rgba(0,0,0,0.05)]'
        )}
      >
        <div
          ref={contenido}
          // Alert: flex items-start gap-2.5 p-3, text-paragraph-small (13/18)
          className="flex w-full items-start gap-2.5 p-3 text-[13px] leading-[18px] transition-opacity duration-200"
          style={{ opacity: detras ? 0 : 1 }}
        >
          {/* AlertIcon: caja de 1 línea (18 px) con el icono de contorno en el color del tipo */}
          <span className={cn('flex size-[18px] shrink-0', esError ? 'text-[var(--color-error)]' : 'text-[var(--color-success)]')} aria-hidden>
            {esError ? <CircleX className="size-[18px]" strokeWidth={1.75} /> : <CircleCheck className="size-[18px]" strokeWidth={1.75} />}
          </span>
          {/* AlertContent: título 13 px seminegrita (leading-none) y descripción debajo, gap-1 */}
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <p className="text-[13px] font-semibold leading-none pt-[2.5px] break-words">{aviso.texto}</p>
            {aviso.detalle && <div className="min-w-0 line-clamp-2 break-words">{aviso.detalle}</div>}
          </div>
          <button
            type="button"
            onClick={() => onCerrar(aviso.id)}
            aria-label="Cerrar aviso"
            className={cn(
              'flex size-[18px] shrink-0 items-center justify-center rounded-[4px] text-[var(--color-text)]',
              'opacity-40 hover:opacity-90 group-hover:opacity-70 focus-visible:opacity-90 transition-opacity duration-200'
            )}
          >
            <X className="size-3.5" strokeWidth={2} />
          </button>
        </div>
      </div>
    </div>
  )
}
