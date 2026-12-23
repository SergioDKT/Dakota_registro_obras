import { useEffect, useMemo, useState } from 'react'
import { supabase } from '../lib/supabase'
import { cargar, leerCache } from '../lib/cacheDatos'
import { colorDeComercial } from '../lib/paleta'
import { calcularRendimiento, type DatosRendimiento } from '../lib/rendimiento'
import type { PeriodoValue } from '../lib/periodo'

const CLAVE = 'rendimiento'

// shortcut: trae todas las obras y visitas al navegador (cientos hoy); con decenas de miles, pasar el cálculo a una vista SQL
async function pedir(): Promise<DatosRendimiento> {
  const [cs, cps, os, vs] = await Promise.all([
    supabase.from('comerciales').select('id, nombre, rol, color, activo, area_manager_id'),
    supabase.from('comercial_provincias').select('comercial_id, provincia_codigo'),
    supabase.from('obras').select('comercial_id, creado_en, estado_registro, fecha_visita, contacto, promotora, foto_url, notas, estado_obra').range(0, 9999),
    supabase.from('visitas').select('comercial_id, fecha, resultado').range(0, 9999),
  ])
  const error = cs.error ?? cps.error ?? os.error ?? vs.error
  if (error) throw error
  return {
    comerciales: (cs.data ?? []).map(c => ({ ...c, color: colorDeComercial(c) })),
    provincias: cps.data ?? [],
    obras: os.data ?? [],
    visitas: vs.data ?? [],
  }
}

/** Prototipo: datos de «Analíticas › Comerciales» (caché compartida: al volver a la pantalla se pinta al instante). */
export function useRendimiento(periodo: PeriodoValue) {
  const [datos, setDatos] = useState(() => leerCache<DatosRendimiento>(CLAVE))
  const [error, setError] = useState<string | null>(null)
  const [ahora] = useState(() => Date.now())

  useEffect(() => {
    let vivo = true
    cargar(CLAVE, pedir)
      .then(d => { if (vivo) { setDatos(d); setError(null) } })
      .catch(e => { if (vivo) setError(e instanceof Error ? e.message : String(e?.message ?? e)) })
    return () => { vivo = false }
  }, [])

  // «Todo»: desde lo más antiguo, obra o visita (una visita puede llevar fecha anterior a cuando se registró la obra)
  const rango = useMemo(() => {
    if (periodo.modo !== 'todo') return { inicio: periodo.inicio.getTime(), fin: periodo.fin.getTime() }
    const primera = Math.min(
      ...(datos?.obras ?? []).map(o => new Date(o.creado_en).getTime()),
      ...(datos?.visitas ?? []).map(v => new Date(`${v.fecha}T00:00:00`).getTime()),
    )
    return { inicio: Number.isFinite(primera) ? primera : ahora - 365 * 864e5, fin: ahora }
  }, [periodo, datos, ahora])
  const resultado = useMemo(() => (datos ? calcularRendimiento(datos, rango, ahora) : null), [datos, rango, ahora])
  return { resultado, cargando: !datos && !error, error, semanas: Math.max(1, (rango.fin - rango.inicio) / (7 * 864e5)) }
}
