/* La marca que se desliza en los segmentados y las pestañas. Se mide la opción actual y el CSS (estilo.css) anima el recorrido.
   No se usa anchor() porque Firefox coloca la marca pero no anima el cambio de ancla, y Safari anterior al 26 no lo tiene. */
const GRUPO = "[role='group'][class*='bg-[#F5F5F5]'], [role='tablist']"
const ACTUAL = ":scope > :is([aria-pressed='true'], [aria-selected='true'])"

function colocar(g: HTMLElement, desliza: boolean) {
  const actual = g.querySelector(ACTUAL)
  if (!actual) { delete g.dataset.marca; return }
  const a = actual.getBoundingClientRect(), b = g.getBoundingClientRect()
  if (!b.width) return // oculto: ya avisará medidas cuando se muestre
  const medida = [a.left - b.left, b.right - a.right, a.top - b.top, b.bottom - a.bottom].map(v => `${v.toFixed(2)}px`).join(' ')
  const antes = g.style.getPropertyValue('--marca')
  if (medida === antes) return
  // Hacia dónde va: el borde de ese lado sale primero. «quieta»: primera vez o cambio de tamaño, sin recorrido
  g.dataset.marca = !desliza || !antes ? 'quieta' : a.left - b.left < parseFloat(antes) ? 'izquierda' : 'derecha'
  const [izq, der, arr, aba] = medida.split(' ')
  g.style.setProperty('--marca', medida)
  g.style.setProperty('--sitio', `${arr} ${der} ${aba} ${izq}`)
}

const medidas = new ResizeObserver(rs => {
  for (const g of new Set(rs.map(r => r.target.closest<HTMLElement>(GRUPO)))) if (g) colocar(g, false)
})

new MutationObserver(cambios => {
  const pulsados = new Set<HTMLElement>()
  for (const c of cambios) {
    if (c.type === 'attributes') { const g = c.target.parentElement; if (g?.matches(GRUPO)) pulsados.add(g); continue }
    for (const n of Array.from(c.addedNodes)) if (n instanceof HTMLElement) for (const g of [n, ...Array.from(n.querySelectorAll<HTMLElement>(GRUPO))]) if (g.matches(GRUPO)) {
      colocar(g, false)
      medidas.observe(g)
      for (const o of Array.from(g.children)) medidas.observe(o)
    }
  }
  pulsados.forEach(g => colocar(g, true))
}).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['aria-pressed', 'aria-selected'] })
