export type PeriodoModo = '7d' | '30d' | '90d' | 'anio' | 'todo' | 'personalizado'

export type PeriodoValue =
  | { modo: 'todo' }
  | { modo: Exclude<PeriodoModo, 'todo'>; inicio: Date; fin: Date; inicioAnterior: Date; finAnterior: Date }

const DIA_MS = 24 * 60 * 60 * 1000

function inicioDelDia(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0)
}

function finDelDia(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999)
}

function sumarDias(d: Date, n: number): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)
}

/** Construye el rango actual + anterior (misma duración) para un preset o un rango personalizado ya validado. */
function calcularRango(inicio: Date, fin: Date): { inicio: Date; fin: Date; inicioAnterior: Date; finAnterior: Date } {
  const duracionDias = Math.round((fin.getTime() - inicio.getTime() + 1) / DIA_MS)
  const finAnterior = new Date(inicio.getTime() - 1)
  const inicioAnterior = inicioDelDia(sumarDias(finAnterior, -(duracionDias - 1)))
  return { inicio, fin, inicioAnterior, finAnterior }
}

const DIAS_POR_MODO: Record<'7d' | '30d' | '90d' | 'anio', number> = {
  '7d': 7,
  '30d': 30,
  '90d': 90,
  anio: 365,
}

export function calcularPeriodo(
  modo: PeriodoModo,
  personalizado?: { inicio: string; fin: string },
): PeriodoValue {
  if (modo === 'todo') return { modo: 'todo' }

  if (modo === 'personalizado') {
    if (!personalizado?.inicio || !personalizado?.fin) return { modo: 'todo' }
    const inicio = inicioDelDia(new Date(`${personalizado.inicio}T00:00:00`))
    const fin = finDelDia(new Date(`${personalizado.fin}T00:00:00`))
    if (inicio.getTime() > fin.getTime()) return { modo: 'todo' }
    return { modo, ...calcularRango(inicio, fin) }
  }

  const hoy = new Date()
  const fin = finDelDia(hoy)
  const inicio = inicioDelDia(sumarDias(hoy, -(DIAS_POR_MODO[modo] - 1)))
  return { modo, ...calcularRango(inicio, fin) }
}

export function aInputDate(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}
