# Ajuste para activar/desactivar la vista previa de obras — v2 (menú de cuenta + modal de ajustes)

## Progreso hasta ahora (v1 del plan)

- ✅ **Paso 1**: `Preferencias.preview_obras_activado?: boolean` en `types/database.ts`.
- ✅ **Paso 2-3**: `UserMenu.tsx` creado y montado en `Layout.tsx` (sustituyó al `<span>{comercial.nombre}</span>`) — hoy es un botón (icono + nombre, oculto en móvil + chevron) que abre un desplegable con **un único checkbox** "Vista previa al pulsar una obra", persistido vía `actualizarPreferencias`. Verificado en real: abre/cierra, el toggle persiste en Supabase (RPC `actualizar_mis_preferencias`), sobrevive a recarga.
- ⏳ **Pendiente de v1**: paso 4 (wiring en `ObrasListPage.tsx` para que el ajuste tenga efecto real) — se hace en v2 sin cambios de fondo, ver más abajo.

## Por qué v2

Se pide ir más allá del checkbox suelto en el desplegable: el botón del nombre pasa a ser un **menú de cuenta** (con espacio para futuros enlaces tipo "Perfil") donde una de las opciones es **"Ajustes"** (con icono). Esa opción abre un **modal de ajustes** al estilo macOS/Claude Desktop: barra lateral con secciones (icono + nombre), cuerpo con los ajustes de la sección activa. Hoy solo hay una sección con un ajuste, pero la estructura queda lista para añadir más de ambas cosas (secciones y ajustes dentro de cada una) sin rehacer nada.

## Decisiones de diseño

- **`UserMenu.tsx` se simplifica a un menú de acciones**, no un panel de ajustes en sí. Lista de ítems `{ id, label, icon, onClick }` — hoy solo `Ajustes`; añadir `Perfil` en el futuro es una entrada más en el array, no una reestructuración.
- **`Modal.tsx` se extiende, no se duplica.** Se le añade una prop opcional `bodyClassName` para poder anular el `overflow-y-auto px-5 py-4` por defecto del cuerpo (necesario para un layout de dos columnas donde cada panel —sidebar y contenido— gestiona su propio scroll). Cambio aditivo: nadie más que use `Modal` cambia de comportamiento si no pasa esa prop. Se reutilizan tal cual el resto de piezas ya construidas y probadas: overlay tenue, clic-fuera, Escape, animación desde el origen, compensación del salto de scrollbar.
- **`SettingsModal.tsx`** — usa `Modal` con `title="Ajustes"`, `panelClassName` más ancho/alto que el resto (p. ej. `max-w-2xl h-[30rem]`, para que se sienta como un panel real y no colapse al tamaño del contenido) y `bodyClassName` a medida. Dentro, un layout `flex`: barra lateral (lista de secciones) a la izquierda, contenido de la sección activa a la derecha.
- **Secciones como datos, no como código repetido.** `src/components/settings/sections.tsx` exporta `SETTINGS_SECTIONS: { id, label, icon, Component }[]`. Hoy una sola entrada ("General", icono `SlidersHorizontal`) cuyo `Component` es `GeneralSettingsSection` (el checkbox de vista previa, movido tal cual desde el `UserMenu` actual). Añadir una sección futura = añadir un objeto a este array + su componente.
- **Sin buscador en la barra lateral.** Se planteó al principio (al estilo macOS/Claude Desktop), pero con una única sección no aporta nada — se retira del alcance. Si en el futuro hay muchas secciones y hace falta localizarlas rápido, se añade entonces; la barra lateral ya queda estructurada como una lista simple de secciones, así que añadirlo más adelante no obliga a rehacer nada.
- **Origen de la animación**: el modal de ajustes crece desde la posición del ítem "Ajustes" pulsado dentro del desplegable (mismo mecanismo `ModalOrigin` ya usado en el resto de la app), no desde el botón raíz del nombre.
- **El wiring pendiente de v1 (paso 4) no cambia**: `ObrasListPage.tsx` sigue leyendo `comercial?.preferencias?.preview_obras_activado ?? true` igual que iba a hacerlo antes; solo cambia dónde vive el control que lo modifica.

## Piezas a construir

1. **`Modal.tsx`**: añadir prop opcional `bodyClassName` (sin romper los usos actuales).
2. **`src/components/settings/GeneralSettingsSection.tsx`**: el checkbox "Vista previa al pulsar una obra" (contenido movido del `UserMenu` actual), recibe `comercial`/`actualizarPreferencias` vía `useAuth()` directamente.
3. **`src/components/settings/sections.ts`**: array `SETTINGS_SECTIONS` (por ahora una entrada).
4. **`src/components/settings/SettingsModal.tsx`**: barra lateral (lista de secciones con icono) + cuerpo con la sección activa.
5. **`UserMenu.tsx` (reescrito)**: botón igual que ahora (icono + nombre + chevron); el desplegable pasa a listar ítems de menú (hoy solo "Ajustes", icono `Settings`) en vez del checkbox; al pulsar "Ajustes" se cierra el desplegable y se abre `SettingsModal`.
6. **`ObrasListPage.tsx`**: wiring pendiente de v1 — leer la preferencia y condicionar `onPreview`.

## Pasos de implementación

1. `Modal.tsx` + `bodyClassName` — verificar que el changelog y el preview de obra (los dos usos actuales) siguen intactos sin pasar la prop nueva.
2. `GeneralSettingsSection.tsx` + `sections.ts` — el ajuste movido, aislado.
3. `SettingsModal.tsx` — montado de forma aislada (p. ej. abierto a mano temporalmente) para validar el layout de dos columnas antes de conectarlo al menú.
4. Reescribir `UserMenu.tsx`: menú de ítems + apertura de `SettingsModal` desde "Ajustes".
5. Wiring en `ObrasListPage.tsx` (el paso 4 pendiente de v1): condicionar `onPreview` según la preferencia.
6. Verificación completa: `tsc`/`eslint`/`build`; en preview real — abrir menú de cuenta → Ajustes → modal con sidebar; toggle persiste (igual que ya se probó); cerrar por X/clic-fuera/Escape; con el ajuste desactivado, clic en tarjeta/fila navega directo (Tarjetas y Lista); responsive móvil.
7. CHANGELOG + bump de versión.

## Verificación

- Modal de ajustes: sidebar con secciones, cuerpo con el ajuste de la sección activa.
- El changelog (`Modal` sin `bodyClassName`) sigue exactamente igual que antes.
- Persistencia del ajuste (recarga) y efecto real en `ObrasListPage` (clic navega directo si está desactivado).
- Móvil: menú de cuenta y modal de ajustes usables a 375px.
