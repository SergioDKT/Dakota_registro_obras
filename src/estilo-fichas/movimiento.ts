import './interacciones.js' // flechas en menús y pestañas

const raiz = document.documentElement

/* ---------- Lo que el CSS no puede hacer ---------- */
const tiempo = (v: string) => parseFloat(getComputedStyle(raiz).getPropertyValue(v)) * 1000
const FLOTA = "[role='menu'], [role='listbox'].absolute, .z-20.bg-white[style*='position: fixed'], [role='tooltip'].fixed"
const destello = (fila: Element) =>
  fila.animate([{ backgroundColor: 'color-mix(in srgb, #004a9a 18%, transparent)' }, { backgroundColor: 'transparent' }], { duration: tiempo('--lento'), easing: 'ease-out' })
const posicion = (fila: Element) => Array.from(fila.parentElement!.children).indexOf(fila)
const salidas = new WeakMap<Element, number>()
// Al reponer un panel quitado se pierde por dónde iba su scroll: se recuerda
const scrolls = new WeakMap<Element, number>()
document.addEventListener('scroll', e => { if (e.target instanceof Element) scrolls.set(e.target, e.target.scrollTop) }, { capture: true, passive: true })

new MutationObserver(cambios => {
  if (raiz.dataset.estilo !== 'fichas' || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  // «Cancelar» desmonta el diálogo sin pasar por su cierre animado: se retira aquí, con su fondo
  const quitados = new Set(cambios.flatMap(c => Array.from(c.removedNodes))) // al reordenar, React quita y repone filas
  const cancelado = Array.from(quitados).some(n => n instanceof HTMLElement && n.matches('.modal-open') && !n.dataset.sale)
  for (const c of cambios) {
    // Cerrar: React quita el panel de golpe; se repone 160 ms, inerte, para que se retire
    for (const n of Array.from(c.removedNodes)) {
      if (!(n instanceof HTMLElement) || !(n.matches(FLOTA) || (cancelado && n.matches('.modal-open, .fixed.inset-0.z-50'))) || n.dataset.sale || !c.target.isConnected) continue
      n.dataset.sale = '1'
      n.inert = true
      n.style.transition = 'none'
      // La ventana sale con su propio cierre (.modal-close). Repuesta como .modal-open volvería a hacer su entrada
      const ventana = n.classList.replace('modal-open', 'modal-close')
      const y = n.matches('.inset-0') ? 0 : n.matches('aside [role=menu]') || (c.target as Element).closest('aside') ? 4 : -4
      c.target.appendChild(n)
      for (const e of [n, ...Array.from(n.querySelectorAll('.overflow-y-auto'))]) if (scrolls.get(e)) e.scrollTop = scrolls.get(e)!
      if (ventana) { setTimeout(() => n.remove(), tiempo('--rapido')); continue }
      // Móvil: los desplegables son hojas y bajan como las ventanas
      const hoja = n.style.position === 'fixed' && matchMedia('(max-width: 639px)').matches
      n.animate(hoja ? [{ transform: 'none' }, { transform: 'translateY(100%)', boxShadow: '0 0 0 100vmax transparent' }] : [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translateY(${y}px)` }], { duration: tiempo('--rapido'), easing: 'cubic-bezier(.4, 0, 1, 1)', fill: 'forwards' })
        .finished.then(() => n.remove())
    }
    // Lista ordenable: destella la fila recién añadida o recién soltada en otro sitio
    for (const n of Array.from(c.addedNodes)) if (n instanceof HTMLElement && !quitados.has(n) && n.matches('[role=option]:has(> [aria-roledescription])')) destello(n)
    if (c.type === 'attributes') {
      const asa = c.target as Element
      const fila = asa.closest('[role=option]')
      if (!fila || !asa.matches('[aria-roledescription]')) continue
      if (asa.ariaPressed === 'true') salidas.set(fila, posicion(fila))
      else setTimeout(() => { if (posicion(fila) !== salidas.get(fila)) destello(fila) }, 30)
    }
  }
}).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['aria-pressed'] })
