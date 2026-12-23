# Changelog

<!-- Prototipo: «- [admin] …» = solo lo ven los administradores en el historial de versiones -->

## v0.0.22 — 18 nov 2026

- Nuevo campo "Importe ofertado (€)": el importe que se ha ofrecido a la obra. Se puede indicar al crear la obra o al editarla
- Nuevo campo "Importe ganado (€)": el importe final con el que se ha cerrado la obra, sea mayor o menor que el ofertado. Solo se puede rellenar cuando el estado del registro es "Obra ganada"; en otro estado el campo se ve desactivado, con un aviso que lo explica
- Si una obra deja de estar ganada, su importe ganado se borra al guardar
- Los importes se pueden escribir como "12.500,50", "12500" o "1.000 €"; en la ficha se muestran en euros (p. ej. "12.500,50 €") y se incluyen en la exportación a CSV
- Corregido: el "Motivo del estado del registro" no se guardaba. Además, si un guardado falla, ahora se muestra un aviso con el error en lugar de no hacer nada

## v0.0.21 — 24 jul 2026

- El "Estado del registro" vuelve a estar visible: se puede añadir como columna en la vista de Lista (desde "Columnas") y aparece en la ficha de la obra, en su propio apartado dentro de "Información", separado del estado de la obra
- Renombrados los estados del registro: "Activa" pasa a ser "Obra en negociación", "Ganada" a "Obra ganada" y "Perdida" a "Obra perdida"
- Nuevo campo de texto "Motivo del estado del registro" para anotar por qué se ha ganado o perdido una obra; se rellena al editar la obra y se incluye en la exportación a CSV
- En la ficha de la obra, el mapa de ubicación pasa al final, debajo de las visitas

## v0.0.20 — 17 jul 2026

- Ahora una obra puede tener varias visitas: nueva sección "Visitas" en la ficha, con histórico (fecha, quién, con quién se reunió y resultado) y opción de añadir o borrar visitas
- Al crear una obra, la fecha que pongas queda como su primera visita; el listado y el mapa siguen mostrando la fecha de la última visita
- El listado (vista previa) indica la última visita y cuántas hay
- [admin] Panel de administración: nuevo indicador de "Visitas" y la gráfica de evolución permite alternar entre obras registradas y visitas, respetando los filtros

## v0.0.19 — 13 jul 2026

- Nuevos campos "Promotora" y "Constructora" en las obras: se rellenan al crear o editar una obra, junto a "Jefe / encargado" y "Contacto"
- Se pueden mostrar como columnas en la vista de Lista (desde "Columnas") y aparecen en la vista previa y en la ficha completa

## v0.0.18 — 10 jul 2026

- Nuevo menú de cuenta (junto al nombre en la cabecera): reemplaza al desplegable de ajustes suelto, con espacio para futuras opciones como "Perfil"
- Nuevo modal de Ajustes con barra lateral de secciones (por ahora "General"), listo para añadir más ajustes sin rehacer el diseño
- El ajuste de vista previa al pulsar una obra pasa a vivir ahí, ahora con interruptor y una breve descripción de qué hace

## v0.0.17 — 6 jul 2026

- Vista previa rápida al pulsar una obra del listado (tarjetas o lista): se abre una ficha resumida sin salir de la página, con opción de cerrarla o entrar a la ficha completa
- Abrir en pestaña nueva (Cmd/Ctrl+clic o clic central) sigue yendo directo a la ficha completa, sin pasar por la vista previa

## v0.0.16 — 6 jul 2026

- [admin] Mejorado el panel de administración

## v0.0.15 — 3 jul 2025

- Corregido: las tarjetas de obra ya no cambian de alto si falta algún dato opcional (dirección, comercial, fecha o estado) — cada campo reserva su espacio aunque esté vacío, así el listado no da saltos visuales

## v0.0.14 — 2 jul 2025

- Mapa de obras: ahora visible para todos los comerciales, no solo administradores. Cada comercial ve únicamente las obras de sus propias zonas (la base de datos ya filtraba por provincia); los admins siguen viendo todas las zonas igual que antes
- [admin] El botón "Buscar ubicaciones pendientes" (re-geocodificación en lote) queda solo para admins, ya que un comercial no puede editar obras de compañeros aunque las vea
- Corregido: si un admin registra una obra en la zona de un comercial, ese comercial ahora ve el nombre del admin (antes solo veía "Registrado por" en blanco/sin nombre visible)

## v0.0.13 — 2 jul 2025

- Corregido: un comercial ahora ve el nombre de otros comerciales de su misma provincia en el listado de obras compartido (antes solo lo veían los admins; era una restricción de la base de datos, no del listado en sí)

## v0.0.12 — 2 jul 2025

- Mapa de obras: las provincias ya no se pueden seleccionar (ni en el mapa ni en "Más obras" ni en "Sin obras") — el hover y el resto de interacciones (zoom, puntos, tooltip) siguen igual
- Se elimina el pie "Ver obras" / "Pulsa una provincia..." al no tener ya función

## v0.0.11 — 2 jul 2025

- Mapa de obras: los puntos se colorean siempre por comercial (se elimina el selector "Color por defecto / Por comercial")
- La leyenda de comerciales y el filtro con buscador quedan siempre visibles

## v0.0.10 — 1 jul 2025

- Mapa de obras: nuevo desplegable con buscador para filtrar por uno o varios comerciales (sustituye a las pastillas clicables, pensado para escalar cuando haya muchos comerciales)
- El filtro funciona igual en el mapa de provincias y en el de calles, y es independiente del modo de color

## v0.0.9 — 1 jul 2025

- [admin] Mapa de obras (solo admin): opción "Por comercial" para colorear los puntos según quién registró cada obra
- Leyenda con el nombre, nº de obras y nº de provincias de cada comercial — clic para filtrar el mapa a uno solo
- El tooltip al pasar el cursor muestra el comercial en vez de la provincia cuando este modo está activo

## v0.0.8 — 1 jul 2025

- Mapa de calles: al pasar el cursor por una obra aparece una pastilla con su nombre y provincia, igual que en el mapa de provincias

## v0.0.7 — 1 jul 2025

- [admin] Mapa de obras: botón "Buscar ubicaciones pendientes" (admin) que re-geocodifica en lote todas las obras sin coordenadas y actualiza el mapa al instante
- Backfill de las 7 obras reales que faltaban por localizar

## v0.0.6 — 1 jul 2025

- Geocodificación de obras más precisa: si la dirección es incompleta o informal, se prueba también con el nombre de la obra (a menudo un topónimo real) combinado con la dirección y la provincia antes de rendirse

## v0.0.5 — 29 jun 2025

- Mapa de obras: toggle "Provincias / Calles" para alternar entre el mapa coroplético y un mapa de calles real (OpenStreetMap)
- Vista "Calles": cada obra aparece como marcador sobre calles, edificios y nombres de vía reales, con zoom libre hasta nivel de calle
- La vista de calles se centra en la provincia seleccionada (o en todas las obras si no hay selección)
- Ficha de una obra: mini-mapa de calles con su ubicación exacta (si tiene dirección geocodificada)
- Aviso cuando alguna obra no tiene ubicación exacta, en vez de ocultarla en silencio

## v0.0.4 — 29 jun 2025

- Nueva vista "Mapa de obras" (admin): mapa coroplético de provincias coloreado por densidad de obras
- Canarias en su recuadro mediante la proyección cónica conforme de España
- Cada obra se marca como un punto en su ubicación (dirección geocodificada); zoom y desplazamiento (pellizco en móvil)
- Geocodificación automática de la dirección al crear o editar una obra
- Clic en un punto abre la ficha de la obra
- Tooltip, leyenda por tramos y clic para filtrar el listado por provincia
- Ranking de provincias con más obras y listado de provincias sin actividad
- [admin] El usuario administrador vuelve a poder seleccionar cualquier provincia
- Enlaces de notificaciones por correo arreglados (rewrite SPA en Vercel)

## v0.0.3 — 26 jun 2025

- Pastillas de color para identificar comerciales y admins
- Icono de estado de obra con animación al pasar el cursor
- Compresión automática de fotos antes de subir (60% calidad, máx. 1600 px)
- Subida y sustitución de fotos al editar una obra
- Referencia alfanumérica única por obra (DAO-XXXXX)
- Eliminada la detección de duplicados — se gestiona manualmente
- Borde de tarjeta con color según estado de la obra
- Cursor tipo mano en todos los elementos interactivos
- Botón "Volver" redirige a /obras al entrar desde enlace de notificación
- Bucket de Storage creado con políticas RLS en Supabase
- Footer con copyright, versión y overlay de novedades con animación

## v0.0.2 — 22 jun 2025

- Lanzamiento inicial de Dakota Registro de Obras
- Autenticación con email y contraseña
- Registro, edición y borrado de obras
- Filtrado por provincia y búsqueda por nombre o dirección
- [admin] Notificaciones por correo a admins al registrar una obra (Brevo)
- [admin] Panel de administración con vista global
- Diseño Progressive Web App (PWA) instalable en móvil
- Dakota Design System aplicado (tipografía Geist, azul #005496)
