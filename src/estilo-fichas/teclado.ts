/* Teclado del móvil: tapa la pantalla sin avisar al CSS. Aquí se mide y se deja en <html>:
   `data-teclado` mientras está abierto, `--teclado` (lo que tapa por abajo) y `--visible` (el alto que queda). Lo usa movil.css.
   En Android la página encoge con él (interactive-widget en index.html) y `--teclado` es 0; en iPhone se superpone. */
const raiz = document.documentElement
const vv = window.visualViewport
const BUSCADOR = "input[aria-label^='Buscar']"
let ancho = 0
let altoSinTeclado = 0
let colocado: Element | null = null

function medir() {
  if (!vv || vv.scale > 1.01) return // con zoom de pellizco las medidas no valen
  if (window.innerWidth !== ancho) { ancho = window.innerWidth; altoSinTeclado = 0 }
  altoSinTeclado = Math.max(altoSinTeclado, vv.height)
  const campo = document.activeElement
  // más de 120 px: la barra de direcciones, al plegarse, mueve menos
  const abierto = altoSinTeclado - vv.height > 120 && !!campo?.matches('input, textarea')
  raiz.toggleAttribute('data-teclado', abierto)
  raiz.style.setProperty('--teclado', `${Math.max(0, window.innerHeight - vv.height - vv.offsetTop)}px`)
  raiz.style.setProperty('--visible', `${vv.height}px`)
  if (!abierto) { colocado = null; return }
  if (campo === colocado) return
  colocado = campo
  // Los que muestran resultados debajo suben arriba del todo, para dejarles sitio
  campo!.scrollIntoView({ block: campo!.matches(`${BUSCADOR}, [role='combobox']`) ? 'start' : 'nearest' })
}

vv?.addEventListener('resize', medir)
vv?.addEventListener('scroll', medir)
// Sin focusout: quitar el modo al tocar un resultado movería la lista bajo el dedo antes del clic
document.addEventListener('focusin', medir)
// «Buscar» en el teclado: lo cierra y deja ver los resultados
document.addEventListener('keydown', e => {
  if (e.key === 'Enter' && raiz.hasAttribute('data-teclado') && e.target instanceof HTMLElement && e.target.matches(BUSCADOR)) e.target.blur()
})
medir()
