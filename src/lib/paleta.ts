// Paleta categórica para distinguir comerciales — deliberadamente distinta del
// azul del Dakota Design System (que ya se usa para densidad/selección).
// IMPORTANTE: debe coincidir EXACTAMENTE (mismo orden) con la paleta usada en
// `siguiente_color_comercial()` (Supabase, trigger de alta) — es la misma
// fuente de colores, solo que asignados server-side de forma persistente.
export const PALETA_COMERCIALES = [
  '#DC2626', '#059669', '#D97706', '#7C3AED', '#DB2777', '#0891B2',
  '#65A30D', '#EA580C', '#4F46E5', '#0D9488', '#B45309', '#9333EA',
]

export const COLOR_SIN_COMERCIAL = '#8899A6'

/** Azul primario del Dakota Design System — todos los admins se muestran siempre con este color, nunca con uno de la paleta. */
export const DAKOTA_BLUE = '#005496'

export const SIN_COMERCIAL_ID = '__sin_comercial__'

/**
 * Color de identidad de un comercial: los admins siempre en azul Dakota
 * (nunca tienen `color` propio en BD); el resto usa el color persistido al
 * darse de alta (`comerciales.color`, asignado por `siguiente_color_comercial()`
 * evitando colisiones con los ya usados). Sin datos (obra sin comercial) cae
 * al gris neutro.
 */
export function colorDeComercial(comercial: { rol: string; color: string | null } | null | undefined): string {
  if (!comercial) return COLOR_SIN_COMERCIAL
  if (comercial.rol === 'admin') return DAKOTA_BLUE
  return comercial.color ?? COLOR_SIN_COMERCIAL
}

/**
 * Asigna color de forma determinista por id (ids ordenados alfabéticamente → índice → color),
 * NO por posición en un ranking. Uso reservado a agrupaciones que no son comerciales
 * (p. ej. provincias en `TrendChart`) — para comerciales usar `colorDeComercial`, que
 * respeta el color persistido en BD y el azul fijo de los admins.
 */
export function colorPorId(id: string, todosLosIds: string[]): string {
  if (id === SIN_COMERCIAL_ID) return COLOR_SIN_COMERCIAL
  const ordenados = [...new Set(todosLosIds)].filter(i => i !== SIN_COMERCIAL_ID).sort()
  const index = ordenados.indexOf(id)
  if (index === -1) return COLOR_SIN_COMERCIAL
  return PALETA_COMERCIALES[index % PALETA_COMERCIALES.length]
}
