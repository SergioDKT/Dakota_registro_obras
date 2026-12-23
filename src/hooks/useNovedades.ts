import { useState } from 'react'
import { useAuth } from './useAuthContext'
import { NOVEDADES, type Novedad } from '../lib/novedades'

const SESION_KEY = 'dk-novedad-sesion'

/**
 * Prototipo: qué novedades quedan por ver (mismo criterio que Gestión de Fichas Técnicas).
 * Se guarda el id de la última vista en la cuenta (preferencias.novedad_vista): ver una da por vistas
 * también las anteriores. El aviso flotante enseña solo la siguiente, una vez por sesión.
 */
export function useNovedades() {
  const { comercial, isAdmin, actualizarPreferencias } = useAuth()
  const [avisoCerradoEnSesion, setAvisoCerradoEnSesion] = useState(() => {
    try { return sessionStorage.getItem(SESION_KEY) === '1' } catch { return false }
  })

  const lista = NOVEDADES.filter(n => !n.soloAdmin || isAdmin)
  const indiceVistoGlobal = NOVEDADES.findIndex(n => n.id === comercial?.preferencias?.novedad_vista)
  const vista = (n: Novedad) => NOVEDADES.indexOf(n) <= indiceVistoGlobal
  const sinVer = comercial ? lista.filter(n => !vista(n)).length : 0
  const siguiente = comercial && !avisoCerradoEnSesion ? lista.find(n => !vista(n)) ?? null : null

  function marcarVista(n: Novedad) {
    if (!comercial || vista(n)) return
    void actualizarPreferencias({ ...comercial.preferencias, novedad_vista: n.id })
  }

  /** Cierra el aviso flotante hasta la próxima sesión (y da por vista su novedad). */
  function cerrarAviso(n: Novedad) {
    marcarVista(n)
    setAvisoCerradoEnSesion(true)
    try { sessionStorage.setItem(SESION_KEY, '1') } catch { /* sin almacenamiento: volvería a salir al recargar */ }
  }

  return { lista, vista, sinVer, siguiente, marcarVista, cerrarAviso }
}
