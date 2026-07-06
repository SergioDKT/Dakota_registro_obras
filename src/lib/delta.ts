// Reglas de deltas con base 0 (ver plan_panel_admin.md): nunca ∞% ni NaN%.
// 'nuevo' = periodo anterior 0 y actual > 0 (solo aplica a deltas porcentuales).
// 'sin_datos' = ambos periodos en 0 → se muestra "—".
// 'no_aplica' = no hay periodo anterior que comparar (p. ej. periodo "Todo") → el delta se oculta por completo.
export type DeltaPct =
  | { tipo: 'pct'; valor: number }
  | { tipo: 'nuevo' }
  | { tipo: 'sin_datos' }
  | { tipo: 'no_aplica' }

export type DeltaAbs =
  | { tipo: 'abs'; valor: number }
  | { tipo: 'sin_datos' }
  | { tipo: 'no_aplica' }

export function calcularDeltaPct(actual: number, anterior: number): DeltaPct {
  if (anterior === 0 && actual === 0) return { tipo: 'sin_datos' }
  if (anterior === 0) return { tipo: 'nuevo' }
  return { tipo: 'pct', valor: ((actual - anterior) / anterior) * 100 }
}

export function calcularDeltaAbs(actual: number, anterior: number): DeltaAbs {
  if (anterior === 0 && actual === 0) return { tipo: 'sin_datos' }
  return { tipo: 'abs', valor: actual - anterior }
}
