/* Design system del editor de fichas · INTERACCIONES
   Solo lo que el CSS no puede hacer: teclado de menús y pestañas, Esc en las ayudas, tostadas,
   botón con carga y marca de hecho, y lista ordenable. Sin dependencias.
   Se carga con <script src="interacciones.js"></script> y deja un objeto: DS. */
const DS = (() => {
  const quieto = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ms = v => parseFloat(getComputedStyle(document.documentElement).getPropertyValue(v)) * 1000;
  const espera = t => new Promise(r => setTimeout(r, t));

  // un solo mensaje hablado a la vez, para lectores de pantalla
  let voz;
  function decir(t) {
    voz ??= document.body.appendChild(Object.assign(document.createElement('div'), { className: 'solo-lector', role: 'status' }));
    voz.textContent = t;
  }

  /* ---------- flechas en menús y pestañas · Esc en las ayudas ---------- */
  document.addEventListener('toggle', e => {
    if (e.newState === 'open' && e.target.matches?.('.menu[popover]')) e.target.querySelector('[role="menuitem"]')?.focus();
  }, true);
  document.addEventListener('click', e => e.target.closest('.menu[popover] [role="menuitem"]')?.closest('.menu').hidePopover());
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') document.querySelectorAll('.ayuda-flotante:is(:hover, :focus-within)').forEach(a => {
      a.classList.add('callada');
      const vuelve = () => { a.classList.remove('callada'); a.removeEventListener('pointerleave', vuelve); a.removeEventListener('focusout', vuelve); };
      a.addEventListener('pointerleave', vuelve); a.addEventListener('focusout', vuelve);
    });
    const grupo = e.target.closest('[role="menu"], [role="tablist"]');
    if (!grupo) return;
    const menu = grupo.matches('[role="menu"]');
    const paso = { [menu ? 'ArrowDown' : 'ArrowRight']: 1, [menu ? 'ArrowUp' : 'ArrowLeft']: -1 }[e.key];
    const todos = [...grupo.querySelectorAll(menu ? '[role="menuitem"]' : '[role="tab"]')].filter(b => !b.disabled);
    const i = todos.indexOf(e.target.closest('[role]'));
    const va = paso ? todos.at((i + paso) % todos.length) : { Home: todos[0], End: todos.at(-1) }[e.key];
    if (!va) return;
    e.preventDefault(); va.focus(); if (!menu) va.click();
  });

  /* ---------- tostada: se va a los 5 s; con el puntero o el foco encima, el tiempo se para ---------- */
  function tostada(texto, deshacer) {
    let zona = document.querySelector('.tostadas');
    zona ??= document.body.appendChild(Object.assign(document.createElement('div'), { className: 'tostadas' }));
    const t = document.createElement('div'); t.className = 'tostada'; t.setAttribute('role', 'status');
    const s = document.createElement('span'); s.textContent = texto; t.append(s);
    const plazo = document.createElement('span'); plazo.className = 'plazo'; plazo.hidden = !deshacer; t.append(plazo);
    const cuenta = t.animate([], { duration: 5000 });
    const barra = plazo.animate([{ transform: 'none' }, { transform: 'scaleX(0)' }], { duration: 5000, fill: 'forwards' });
    const quitar = async () => { cuenta.onfinish = null; t.classList.add('sale'); await espera(ms('--rapido')); t.remove(); };
    if (deshacer) {
      const b = Object.assign(document.createElement('button'), { type: 'button', className: 'lnk', textContent: 'Deshacer' });
      b.onclick = () => { deshacer(); quitar(); }; s.after(b);
    }
    const seguir = () => { if (!t.matches(':hover, :focus-within')) { cuenta.play(); barra.play(); } };
    const parar = () => { cuenta.pause(); barra.pause(); };
    t.onpointerenter = parar; t.onpointerleave = seguir; t.addEventListener('focusin', parar); t.addEventListener('focusout', () => setTimeout(seguir));
    cuenta.onfinish = quitar;
    zona.append(t);
    return t;
  }

  /* ---------- botón: giro mientras dura la tarea y marca al acabar. Si falla, vuelve a su sitio y el error sigue su curso ---------- */
  async function ocupar(btn, tarea, hecho = 'Hecho') {
    if (btn.ariaBusy === 'true' || btn.classList.contains('hecho')) return;
    btn.ariaBusy = 'true';
    try { await tarea(); } finally { btn.ariaBusy = 'false'; }
    btn.classList.add('hecho'); decir(hecho);
    await espera(1200); btn.classList.remove('hecho');
  }

  /* ---------- lista ordenable: por el asa o con Alt + flechas. alOrdenar(li, posición) al soltar ---------- */
  function ordenable(ol, alOrdenar = () => {}) {
    const filas = () => [...ol.children];
    const numerar = () => filas().forEach((li, i) => { const n = li.querySelector('.n'); if (n) n.textContent = i + 1; });
    const nombre = li => li.querySelector('.t').firstChild.textContent.trim();
    // las vecinas se deslizan desde donde estaban a su sitio nuevo
    function mover(cambio, salvo) {
      const antes = new Map(filas().map(li => [li, li.offsetTop]));
      cambio(); numerar();
      if (!quieto()) for (const [li, y] of antes) {
        const d = y - li.offsetTop;
        if (d && li !== salvo) li.animate([{ transform: `translateY(${d}px)` }, { transform: 'none' }], { duration: ms('--medio'), easing: getComputedStyle(li).getPropertyValue('--ease') });
      }
    }
    function soltar(li, desde) {
      const i = filas().indexOf(li);
      li.classList.remove('recien');
      if (i === desde) return;
      void li.offsetWidth; li.classList.add('recien');
      li.addEventListener('animationend', () => li.classList.remove('recien'), { once: true });
      decir(`${nombre(li)}, posición ${i + 1} de ${ol.children.length}`);
      alOrdenar(li, i);
    }
    ol.addEventListener('keydown', e => {
      const li = e.target.closest('li'), dir = { ArrowUp: -1, ArrowDown: 1 }[e.key];
      if (!li || !dir) return;
      const otra = dir < 0 ? li.previousElementSibling : li.nextElementSibling;
      if (!e.altKey) { if (otra) { e.preventDefault(); otra.querySelector('button.t')?.focus(); } return; }
      e.preventDefault();
      if (!otra) return;
      const desde = filas().indexOf(li);
      mover(() => dir < 0 ? li.after(otra) : li.before(otra));   // se mueve la vecina: la fila no pierde el foco
      soltar(li, desde);
    });
    ol.addEventListener('pointerdown', e => {
      const asa = e.target.closest('.asa'), li = asa?.closest('li');
      if (!li || e.button) return;
      e.preventDefault(); asa.setPointerCapture(e.pointerId);
      const desde = filas().indexOf(li), orden = filas(), agarre = e.clientY - li.getBoundingClientRect().top;
      li.classList.add('arrastrando');
      const sigue = ev => {
        const base = ol.getBoundingClientRect().top + ol.clientTop - ol.offsetTop;
        const tope = ol.offsetTop + ol.offsetHeight - li.offsetHeight;
        const y = Math.max(ol.offsetTop, Math.min(tope, ev.clientY - agarre - base));
        for (let otra; (otra = li.previousElementSibling) && y < otra.offsetTop + otra.offsetHeight / 2;) mover(() => li.after(otra), li);
        for (let otra; (otra = li.nextElementSibling) && y + li.offsetHeight > otra.offsetTop + otra.offsetHeight / 2;) mover(() => li.before(otra), li);
        li.style.transform = `translateY(${y - li.offsetTop}px)`;
      };
      const fin = cancelar => {
        asa.removeEventListener('pointermove', sigue); asa.removeEventListener('pointerup', acaba); asa.removeEventListener('pointercancel', anula); removeEventListener('keydown', esc, true);
        if (cancelar) mover(() => ol.append(...orden), li);
        const y = li.style.transform; li.style.transform = ''; li.classList.remove('arrastrando');
        if (y && !quieto()) li.animate([{ transform: y }, { transform: 'none' }], { duration: ms('--rapido'), easing: 'ease-out' });
        soltar(li, desde);
      };
      const acaba = () => fin(false), anula = () => fin(true);
      const esc = ev => { if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); fin(true); } };
      asa.addEventListener('pointermove', sigue); asa.addEventListener('pointerup', acaba); asa.addEventListener('pointercancel', anula); addEventListener('keydown', esc, true);
    });
  }

  return { tostada, ocupar, ordenable, decir };
})();
