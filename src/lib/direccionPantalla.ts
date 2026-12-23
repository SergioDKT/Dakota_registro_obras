/**
 * Móvil: por qué lado entra cada pantalla. Entre secciones, el de su sitio en la barra de navegación; dentro de una
 * sección, una ficha entra por la derecha y volver al listado, por la izquierda. Atrás deshace el movimiento con el que se entró.
 */
export type Lado = 'derecha' | 'izquierda'
type Lugar = { key: string; pathname: string; idx: number }

const contrario: Record<Lado, Lado> = { derecha: 'izquierda', izquierda: 'derecha' }
const entradas = new Map<string, Lado>() // por qué lado entró cada paso del historial
let actual: Lugar | undefined
let lado: Lado = 'derecha'

/** `orden`: rutas de la barra, de izquierda a derecha. `idx`: posición en el historial (la guarda react-router). */
export function ladoDeEntrada(orden: string[], lugar: Lugar, tipo: 'PUSH' | 'POP' | 'REPLACE'): Lado {
  if (lugar.key === actual?.key) return lado // React puede pintar varias veces la misma pantalla
  const previo = actual
  actual = lugar
  if (previo && tipo === 'POP') {
    lado = lugar.idx < previo.idx ? contrario[entradas.get(previo.key) ?? 'derecha'] : entradas.get(lugar.key) ?? 'derecha'
    return lado
  }
  const seccion = (ruta: string) => orden.findIndex(r => ruta.startsWith(r))
  if (!previo) lado = 'derecha'
  else if (previo.pathname === lugar.pathname) lado = tipo === 'REPLACE' ? entradas.get(previo.key) ?? 'derecha' : 'derecha'
  else if (!orden.includes(lugar.pathname)) lado = 'derecha' // una ficha, venga de donde venga
  else lado = seccion(lugar.pathname) > seccion(previo.pathname) ? 'derecha' : 'izquierda'
  entradas.set(lugar.key, lado)
  return lado
}
