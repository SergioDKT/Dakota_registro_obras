import { precargarMapa } from './datosMapa'
import { precargarFicha } from './datosObra'
import { precargarDirectorio } from './directorio'

/**
 * Prototipo: precarga de pantallas para que cambiar de sección sea instantáneo.
 * - El código de cada pantalla se descarga en segundo plano al arrancar (cuando el navegador está ocioso)
 *   y, por si acaso, al pasar el ratón o empezar a tocar su entrada del menú.
 * - Los datos se adelantan al apuntar al menú (mapa) o a una obra (ver ObraCard / ObraTable).
 * `import()` del mismo módulo que App.tsx carga con `lazy` → el navegador reutiliza el mismo fichero.
 */
const codigo: Record<string, () => Promise<unknown>> = {
  '/obras': () => import('../pages/ObrasListPage'),
  '/mapa': () => import('../pages/MapaPage'),
  '/admin': () => import('../pages/AdminPage'),
  '/roles': () => import('../pages/RolesPage'),
  '/login': () => import('../pages/LoginPage'), // al cerrar sesión, la animación no espera a la red
  '/directorio': () => import('../pages/DirectorioPage'),
  ficha: () => import('../pages/DetalleObraPage'),
  // Piezas que solo se usan al abrirlas: fuera del primer pintado, descargadas en reposo
  vistaPrevia: () => import('../components/ObraPreviewModal'),
  exportar: () => import('../components/ExportObrasModal'),
  checklist: () => import('../components/ui/SortableChecklist'),
}

const datos: Record<string, () => void> = {
  '/mapa': precargarMapa,
  '/directorio': precargarDirectorio,
}

export function precargarRuta(ruta: string) {
  codigo[ruta]?.().catch(() => {})
  datos[ruta]?.()
}

/** Ficha de una obra: código de la pantalla + obra + visitas, a la vez. */
export function precargarObra(id: string) {
  codigo.ficha().catch(() => {})
  codigo.vistaPrevia().catch(() => {})
  precargarFicha(id)
}

let hecho = false
/** Descarga en segundo plano el código de todas las pantallas, una vez por sesión. */
export function precargarCodigoEnReposo() {
  if (hecho) return
  hecho = true
  const ric = (window as Window & { requestIdleCallback?: (cb: () => void) => void }).requestIdleCallback ?? ((cb: () => void) => setTimeout(cb, 1500))
  ric(() => Object.values(codigo).forEach(f => f().catch(() => {})))
}
