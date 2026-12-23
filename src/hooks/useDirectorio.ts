import { useCallback, useEffect, useState } from 'react'
import { cargarDirectorio, leerDirectorio, type DatosDirectorio } from '../lib/directorio'

/** Prototipo: datos del directorio (empresas, contactos y obras para contar). Pinta lo último cargado y refresca. */
export function useDirectorio() {
  const [datos, setDatos] = useState<DatosDirectorio | undefined>(leerDirectorio)
  const [error, setError] = useState<string | null>(null)

  const recargar = useCallback(async () => {
    try {
      setDatos(await cargarDirectorio())
      setError(null)
    } catch (e) {
      setError((e as { message?: string })?.message ?? 'No se pudo cargar el directorio')
    }
  }, [])

  useEffect(() => {
    let vivo = true
    cargarDirectorio()
      .then(d => { if (vivo) { setDatos(d); setError(null) } })
      .catch(e => { if (vivo) setError((e as { message?: string })?.message ?? 'No se pudo cargar el directorio') })
    return () => { vivo = false }
  }, [])

  return { datos, error, recargar }
}
