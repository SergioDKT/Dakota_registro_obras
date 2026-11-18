/**
 * Prototipo: caché en memoria compartida entre pantallas ("enseña lo último y actualiza por detrás").
 * - `leerCache(clave)`: lo último cargado, para pintar al instante.
 * - `cargar(clave, fn)`: pide datos frescos; si ya hay una petición en curso para esa clave, la reutiliza
 *   (así una precarga al pasar el ratón y la pantalla que se abre después comparten la misma petición).
 * Vive solo en esta pestaña y se vacía al cerrar sesión (`limpiarCache`).
 */
const datos = new Map<string, unknown>()
const enCurso = new Map<string, Promise<unknown>>()

export function leerCache<T>(clave: string): T | undefined {
  return datos.get(clave) as T | undefined
}

export function cargar<T>(clave: string, fn: () => Promise<T>): Promise<T> {
  const pendiente = enCurso.get(clave)
  if (pendiente) return pendiente as Promise<T>
  const p = fn()
    .then(v => { datos.set(clave, v); return v })
    .finally(() => enCurso.delete(clave))
  enCurso.set(clave, p)
  return p
}

/** Precarga sin esperar ni avisar de errores (si falla, la pantalla lo volverá a intentar al abrirse). */
export function precargar<T>(clave: string, fn: () => Promise<T>): void {
  if (datos.has(clave) || enCurso.has(clave)) return
  cargar(clave, fn).catch(() => {})
}

export function limpiarCache(): void {
  datos.clear()
  enCurso.clear()
}
