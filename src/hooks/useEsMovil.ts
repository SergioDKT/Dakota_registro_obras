import { useSyncExternalStore } from 'react'

const consulta = window.matchMedia('(max-width: 639px)') // el `sm` de la app, como movil.css
const suscribir = (avisar: () => void) => {
  consulta.addEventListener('change', avisar)
  return () => consulta.removeEventListener('change', avisar)
}

export const useEsMovil = () => useSyncExternalStore(suscribir, () => consulta.matches)
