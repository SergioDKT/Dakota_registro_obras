# Preview de obra estilo Notion (peek modal)

## Contexto

Hoy, clic en una `ObraCard` (vista "Tarjetas") o en una fila de `ObraTable` (vista "Lista", añadida en paralelo por otra sesión mientras se escribía este plan — ver nota abajo) del listado (`/obras`) navega directamente a `/obras/:id`. Se quiere un paso intermedio estilo Notion: clic → modal con la ficha resumida, desde el que se puede **cerrar** (volver al listado tal como estaba) o **abrir la ficha completa**.

**Nota (actualizado tras iniciar la implementación):** `ObrasListPage.tsx` ganó entretanto una segunda vista ("Lista", `ObraTable.tsx`) con paginación, orden y selector de columnas. El preview debe cubrir **ambas vistas** (Tarjetas y Lista) para no ser inconsistente — se confirmó con el usuario. `ObraTable.tsx` ya expone `ObraConRelaciones` como tipo compartido desde `src/lib/obraTableColumns.tsx`, útil para tipar el preview.

## Decisiones de diseño

- **Cero queries nuevas.** `ObrasListPage` ya descarga la fila completa de cada obra (`select '*, comerciales(nombre, rol), provincias(nombre)'`). El preview renderiza desde datos ya en memoria — apertura instantánea, sin spinner. La ficha completa (`DetalleObraPage`) sigue haciendo su fetch fresco, así que si algo cambió en segundo plano, allí se ve actualizado; el preview es una vista rápida, no la fuente de verdad.
- **Estado en la URL (`?obra=<id>`), no en `useState`.** Como hace Notion (`?p=`). Tres ventajas concretas: el botón **atrás** del móvil cierra el modal en vez de salir del listado (crítico en PWA), los previews son **compartibles/recargables**, y `ObrasListPage` ya usa `useSearchParams` para `?provincia=` — es el mismo patrón, no uno nuevo. Al abrir/cerrar se preserva `?provincia=`.
- **`ObraCard` sigue siendo un `<Link>`; la fila de `ObraTable` sigue siendo `<tr onClick>`.** En ambos se intercepta solo el clic izquierdo sin modificadores (`preventDefault` → abrir preview). Cmd/Ctrl+clic, clic central y "abrir en pestaña nueva" sobre el `<Link>` de la tarjeta (o del nombre dentro de la fila) siguen yendo directos a `/obras/:id` — exactamente el comportamiento de Notion, sin perder accesibilidad ni el `href`. El resto de la fila de `ObraTable` (celdas sin link propio) simplemente llama a `onPreview` en el click normal, igual que hoy llama a `navigate`.
- **Modal genérico extraído, no duplicado.** El modal de "Novedades" en `Layout.tsx` ya tiene overlay, clic-fuera y animación de apertura/cierre (keyframes en `index.css`). Se extrae a `src/components/ui/Modal.tsx` y lo consumen ambos (changelog + preview) — mismo patrón que ya seguimos con `MultiSelectFilter` y `paleta.ts`: extraer, migrar al consumidor existente, verificar intacto.
- **Preview de solo lectura.** Sin edición (eso vive en la ficha completa) y **sin mini-mapa** (el chunk lazy de Leaflet pesa ~155 KB; cargarlo para un vistazo rápido va contra el objetivo del preview).

## Casos límite explícitos

- **`?obra=<id>` que no está en el listado** (borrada, o de otra zona por RLS al compartir el enlace): se ignora en silencio — no se abre modal ni se rompe nada. Limpiar el param sería opcional; con no renderizar basta.
- **Campos opcionales vacíos** (foto, notas, jefe de obra, contacto…): la fila se omite del preview (aquí no hace falta reservar altura como en las tarjetas; el modal puede variar de alto).
- **Cierre**: X, clic fuera, Escape y botón atrás — los cuatro deben dejar el listado con sus filtros/búsqueda intactos (garantizado porque el listado nunca se desmonta).
- **Scroll**: contenido largo (notas + productos + foto) hace scroll dentro del modal (`max-h` + `overflow-y-auto`, como el de Novedades); bloquear el scroll del body mientras esté abierto.

## Piezas a construir

1. **`src/components/ui/Modal.tsx`** — extraído del modal de Novedades de `Layout.tsx`: overlay con clic-fuera, animación open/close (reutiliza los keyframes existentes, quizá renombrados a `modal-open`/`modal-close`), cierre con Escape, scroll-lock del body, cabecera con título + botón X, `role="dialog"` + `aria-modal`. Props: `{ title, onClose, children, footer? }`. Migrar el changelog de `Layout.tsx` a él.

2. **`src/components/ObraPreviewModal.tsx`** — recibe la obra ya cargada (mismo tipo `ObraConRelaciones` del listado) y `onClose`. Contenido de solo lectura reutilizando piezas existentes: `ComercialBadge`, `EstadoObraBadge`/`EstadoRegistroBadge`, `formatDate` — dirección + CP + provincia, fecha de visita, jefe de obra, contacto, productos prescritos, plazo, almacén, notas y foto (si hay, `max-h` con `object-cover`). Footer: botón primario **"Abrir ficha completa"** (`navigate('/obras/:id')`) + secundario "Cerrar".

3. **`ObraCard.tsx`** — prop opcional `onPreview?: (obra) => void`. Si existe, el `onClick` del `<Link>` hace `preventDefault` **solo** para clic izquierdo puro y llama a `onPreview`; con modificadores no toca nada. Sin la prop, la tarjeta se comporta como hasta ahora (por si se reutiliza en otro sitio).

4. **`ObraTable.tsx`** — misma idea: prop opcional `onPreview?: (obra) => void`. La fila (`<tr onClick>`) llama a `onPreview` en vez de `navigate` cuando existe la prop; el `<Link>` interno del nombre de la obra sigue intacto para cmd/ctrl+clic y clic central (ya usa `tabIndex={-1}` para no duplicar el foco de teclado con la fila).

5. **`ObrasListPage.tsx`** — derivar `previewObra` de `searchParams.get('obra')` contra las obras cargadas; abrir = añadir el param (preservando `provincia`), cerrar = quitarlo. Pasar `onPreview` a `ObraCard` (vista grid) y a `ObraTable` (vista lista) por igual. Renderizar `<ObraPreviewModal>` cuando haya match, independientemente de qué vista esté activa.

## Pasos de implementación

1. ✅ Extraer `Modal.tsx` + migrar el changelog de `Layout.tsx` (verificado Novedades intacto: apertura, animación, clic fuera, Escape).
2. ✅ `ObraPreviewModal.tsx`.
3. ✅ Prop `onPreview` en `ObraCard.tsx` (verificado cmd+clic sin interceptar, `defaultPrevented=false`).
4. ✅ Prop `onPreview` en `ObraTable.tsx` (misma verificación + clic en celda de la fila).
5. ✅ Wiring en `ObrasListPage.tsx` con `?obra=<id>`, pasando `onPreview` a ambas vistas.
6. ✅ Verificación completa: `tsc`/`eslint`/`build` limpios; preview real con sesión en Tarjetas y Lista — clic abre preview con datos reales, "Abrir ficha completa" navega y muestra mini-mapa, atrás/adelante del navegador abren/cierran el modal preservando `?provincia=`, Escape cierra, `?obra=<id-inexistente>` no rompe nada, móvil (375px) ancla el modal abajo con scroll interno y footer fijo.
7. ✅ CHANGELOG v0.0.17 + bump de versión (`0.0.16` → `0.0.17`).

**Nota de alcance:** mientras se implementaba esto, otra sesión concurrente añadió a `ObrasListPage.tsx` paginación, `SortPicker` y `ColumnPicker` (con algunos avisos de lint preexistentes en `ColumnPicker.tsx`/`usePopoverPosition.ts` no relacionados con este plan, no tocados). El preview se integró igualmente sobre ambas vistas sin conflicto.

## Verificación

- Las 4 vías de cierre devuelven al listado con búsqueda y filtros intactos, en Tarjetas y en Lista.
- Atrás del navegador/móvil cierra el modal (no sale del listado); adelante lo reabre.
- Cmd/Ctrl+clic y clic central sobre una tarjeta o sobre el nombre en una fila de la lista abren la ficha completa directamente (sin preview).
- `?obra=<id-inexistente>` no rompe la página.
- Responsive móvil y scroll interno con contenido largo.
