// Geocodificación aproximada de direcciones de obra mediante Nominatim (OpenStreetMap).
// Gratis y sin clave; uso ligero (pocas peticiones por alta/edición de obra, espaciadas).
// Política de uso: https://operations.osmfoundation.org/policies/nominatim/

export interface GeocodeInput {
  nombre_obra?: string | null
  direccion?: string | null
  codigo_postal?: string | null
  provincia_nombre?: string | null
}

export interface LatLng {
  lat: number
  lng: number
}

const NOMINATIM = 'https://nominatim.openstreetmap.org/search'

async function buscar(query: string, signal: AbortSignal): Promise<LatLng | null> {
  const url = `${NOMINATIM}?format=jsonv2&limit=1&countrycodes=es&accept-language=es&q=${encodeURIComponent(query)}`
  const res = await fetch(url, { signal, headers: { Accept: 'application/json' } })
  if (!res.ok) return null
  const data = (await res.json()) as Array<{ lat: string; lon: string }>
  if (!data.length) return null
  const lat = parseFloat(data[0].lat)
  const lng = parseFloat(data[0].lon)
  if (Number.isNaN(lat) || Number.isNaN(lng)) return null
  return { lat, lng }
}

function esperar(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) { reject(new DOMException('Aborted', 'AbortError')); return }
    const t = setTimeout(resolve, ms)
    signal.addEventListener('abort', () => { clearTimeout(t); reject(new DOMException('Aborted', 'AbortError')) }, { once: true })
  })
}

/**
 * Construye las consultas a probar, de más a menos específica. El nombre de la
 * obra suele ser un topónimo real (p. ej. "Real Fábrica de Artillería") que
 * Nominatim reconoce como lugar aunque la dirección en sí sea incompleta o
 * informal, así que se combina con la dirección antes de recurrir solo al CP
 * o a la provincia.
 */
function construirIntentos(input: GeocodeInput): string[] {
  const nombre = input.nombre_obra?.trim() || null
  const dir = input.direccion?.trim() || null
  const cp = input.codigo_postal?.trim() || null
  const prov = input.provincia_nombre?.trim() || null

  const construir = (...partes: (string | null)[]) => [...partes, 'España'].filter(Boolean).join(', ')

  const intentos = [
    dir && construir(dir, cp, prov),          // dirección completa (con CP)
    nombre && dir && construir(nombre, dir, prov), // nombre de obra + dirección (sin CP: a veces el CP estorba en búsquedas de topónimo)
    nombre && construir(nombre, prov),        // nombre de obra como topónimo, solo con provincia
    dir && construir(dir, prov),              // dirección sin CP
    cp && construir(cp, prov),                // solo CP + provincia (área aproximada)
    prov && construir(prov),                  // último recurso: centro de la provincia
  ].filter((q): q is string => Boolean(q))

  // Quita duplicados exactos (p. ej. si faltan partes, dos intentos pueden coincidir) sin reordenar.
  return [...new Set(intentos)]
}

/**
 * Intenta geocodificar una obra probando varias combinaciones de nombre,
 * dirección, CP y provincia, de lo más específico a lo más genérico.
 * Nunca lanza; devuelve null si nada funciona o si se agota el tiempo total.
 */
export async function geocodeObra(input: GeocodeInput, timeoutMs = 9000): Promise<LatLng | null> {
  const intentos = construirIntentos(input)
  if (intentos.length === 0) return null

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    for (let i = 0; i < intentos.length; i++) {
      try {
        const hit = await buscar(intentos[i], controller.signal)
        if (hit) return hit
      } catch {
        if (controller.signal.aborted) break
      }
      if (controller.signal.aborted) break
      if (i < intentos.length - 1) {
        try { await esperar(300, controller.signal) } catch { break }
      }
    }
    return null
  } finally {
    clearTimeout(timer)
  }
}
