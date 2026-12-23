import { flushSync } from 'react-dom'

let viva: ViewTransition | undefined

/**
 * Entrar y cerrar sesión: la lámina azul del login se convierte en la barra lateral, y al revés (ver estilo-fichas/cruce.css).
 * `cambio` pone o quita la sesión; las rutas hacen el resto. Solo se anima si se parte de la otra orilla: abrir la app con
 * la sesión ya iniciada, o renovarla, va directo. Sin soporte del navegador o con movimiento reducido, también.
 */
export function cruzar(cambio: () => void, hacia: 'app' | 'login') {
  const [origen, destino] = hacia === 'app' ? ['.entrada', '#contenido'] : ['#contenido', '.entrada']
  if (!document.startViewTransition || !document.querySelector(origen) || matchMedia('(prefers-reduced-motion: reduce)').matches) return cambio()

  document.documentElement.dataset.cruce = hacia
  const esta = viva = document.startViewTransition(async () => {
    flushSync(cambio)
    // La ruta nueva llega un poco después (Navigate y carga diferida). La pantalla está congelada: como mucho 2 s
    for (let i = 0; i < 200 && !document.querySelector(destino); i++) await new Promise(r => setTimeout(r, 10))
  })
  esta.ready.catch(() => {}) // pestaña oculta: el navegador cambia sin animar
  esta.finished.finally(() => { if (viva === esta) delete document.documentElement.dataset.cruce })
}
