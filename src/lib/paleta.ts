// Paleta categórica para distinguir comerciales — deliberadamente distinta del
// azul del Dakota Design System (que ya se usa para densidad/selección).
export const PALETA_COMERCIALES = [
  '#DC2626', '#059669', '#D97706', '#7C3AED', '#DB2777', '#0891B2',
  '#65A30D', '#EA580C', '#4F46E5', '#0D9488', '#B45309', '#9333EA',
]

export const COLOR_SIN_COMERCIAL = '#8899A6'

export const SIN_COMERCIAL_ID = '__sin_comercial__'

/**
 * Asigna color de forma determinista por id (ids ordenados alfabéticamente → índice → color),
 * NO por posición en un ranking. Así el mismo comercial mantiene el mismo color en cualquier
 * vista y con cualquier conjunto de datos filtrado, siempre que `todosLosIds` sea estable.
 */
export function colorPorId(id: string, todosLosIds: string[]): string {
  if (id === SIN_COMERCIAL_ID) return COLOR_SIN_COMERCIAL
  const ordenados = [...new Set(todosLosIds)].filter(i => i !== SIN_COMERCIAL_ID).sort()
  const index = ordenados.indexOf(id)
  if (index === -1) return COLOR_SIN_COMERCIAL
  return PALETA_COMERCIALES[index % PALETA_COMERCIALES.length]
}
