/**
 * Prototipo: avisos (toasts) de confirmación o error tras guardar, crear o borrar.
 * Viven fuera de las pantallas (los pinta <Avisos /> en App) para que sobrevivan a un cambio de página,
 * p. ej. "Obra eliminada" al volver a la lista. El cierre automático lo gestiona <Avisos />
 * (para poder pausarlo al pasar el ratón).
 */
export type TipoAviso = 'ok' | 'error'
export interface Aviso {
  id: number
  tipo: TipoAviso
  texto: string
  detalle?: string
  /** Milisegundos hasta cerrarse solo */
  duracion: number
}

const MAXIMO = 5

let avisos: Aviso[] = []
let siguienteId = 1
const oyentes = new Set<() => void>()
const emitir = () => oyentes.forEach(f => f())

export function suscribirAvisos(f: () => void) {
  oyentes.add(f)
  return () => { oyentes.delete(f) }
}
export const leerAvisos = () => avisos

export function quitarAviso(id: number) {
  avisos = avisos.filter(a => a.id !== id)
  emitir()
}

/** Muestra un aviso abajo a la derecha: 3,5 s si va bien (por defecto en Palermo), 6 s si es un error. */
export function avisar(tipo: TipoAviso, texto: string, detalle?: string) {
  const id = siguienteId++
  avisos = [...avisos, { id, tipo, texto, detalle, duracion: tipo === 'error' ? 6000 : 3500 }].slice(-MAXIMO)
  emitir()
}
