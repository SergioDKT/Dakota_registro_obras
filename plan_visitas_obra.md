# Visitas múltiples por obra — plan de implantación

## Contexto y decisiones cerradas

Una obra puede conllevar varias visitas. Hoy solo existe `obras.fecha_visita` (una fecha única), y registrar cada visita como obra independiente rompe conteos, mapa y analítica. Se acordó:

- **Modelo**: tabla `visitas` separada (1 obra → N visitas). La obra sigue siendo la ficha maestra.
- **Campos por visita**: `fecha` (obligatoria), `con_quien` (texto opcional — con quién se reunió), `resultado` (texto libre opcional — qué se vio/habló/resultado). Sin foto en v1 (ampliable).
- **Permisos**: solo el autor de la obra y los admins pueden añadir/borrar visitas. Ver visitas = quien pueda ver la obra. Editar visita queda fuera de v1 (borrar y recrear cubre el caso).
- **`obras.fecha_visita` NO se elimina**: pasa a ser "fecha de la última visita", mantenida por trigger en BD. Así listado, tabla, orden, CSV y mapa siguen funcionando sin tocarlos.
- **Analítica admin**: las visitas entran en el panel (KPI + gráfica de evolución), pedido explícitamente.

## Decisiones de diseño

- **RLS por delegación**: la policy SELECT de `visitas` es `exists (select 1 from obras o where o.id = obra_id)` — como `obras` ya tiene RLS, la subconsulta se evalúa con los permisos del usuario actual, así que una visita es visible exactamente cuando su obra lo es. Sin duplicar la lógica de provincias.
- **INSERT/DELETE**: `comercial_id = auth.uid()` (la visita la firma quien la registra) + la obra debe ser propia o ser admin: `exists (select 1 from obras o where o.id = obra_id and (o.comercial_id = auth.uid() or es_admin()))`.
- **Trigger `sync_fecha_visita`** (SECURITY DEFINER, para no chocar con el UPDATE RLS de obras): tras INSERT/UPDATE/DELETE en `visitas`, recalcula `obras.fecha_visita = max(fecha)` de sus visitas (NULL si no queda ninguna). Nota: ese UPDATE dispara `trg_obras_proteger` → `actualizado_en = now()`, lo cual es correcto (añadir una visita ES actividad en la obra), no un efecto indeseado.
- **Backfill idempotente y re-ejecutable, con clave (obra_id, fecha)**: inserta una visita para cada obra cuya `fecha_visita` no nula no tenga ya una visita con esa misma fecha (`not exists (... where obra_id = o.id and fecha = o.fecha_visita)`), con su `comercial_id` como autor. Al estar keyed por fecha y no por "tiene alguna visita", cubre tanto obras creadas como obras cuya fecha se editó con la app vieja durante la ventana entre migración y deploy del frontend — se re-ejecuta justo antes del deploy sin duplicar nada. Durante el backfill se desactiva temporalmente `trg_obras_proteger` (`alter table obras disable trigger trg_obras_proteger`) para que el histórico no marque las obras reales como "recién actualizadas".
- **Alta de obra**: `NuevaObraPage` deja de escribir `obras.fecha_visita` directamente — crea la obra y, si el usuario rellenó la fecha, inserta la primera visita (el trigger sincroniza la fecha en la obra). Una sola fuente de verdad. El label pasa a "Fecha de la primera visita".
- **Ficha de obra**: el campo "Fecha de visita" desaparece del modo edición y del bloque Prescripción (su lugar natural pasa a ser la nueva sección "Visitas"). Importante: quitarlo también de `startEdit()`/`editForm` para que un guardado no pise el valor sincronizado.
- **Preview del listado**: muestra "Última visita" + nº de visitas (`visitas(count)` en el select del listado — Supabase lo soporta sin fetch extra).
- **Panel admin**: `useAdminAnalytics` carga también las visitas del periodo (`select fecha, comercial_id, obras(provincia_codigo)` acotado por fecha) → nuevo KPI "Visitas" (total + delta vs periodo anterior) y la gráfica "Evolución" gana un conmutador de métrica: "Obras registradas | Visitas". Los filtros de comercial/provincia aplican también a visitas.

## Pasos de implantación

1. **Migración `0007_visitas_obra.sql`** (BD primero, es la base de todo):
   - Tabla `visitas` + índice compuesto `(obra_id, fecha)` (cubre tanto el listado por obra como el `max(fecha)` del trigger) + RLS (SELECT delegada a obras; INSERT/DELETE autor-o-admin) + trigger `sync_fecha_visita` + backfill idempotente.
   - Verificar con SQL: RLS simulando un comercial no-admin (patrón `set_config('request.jwt.claims', ...)` ya usado en migraciones 0003/0004); trigger probando insert/delete de visita y comprobando `obras.fecha_visita`.
2. **`types/database.ts`**: tabla `visitas` (Row/Insert/Update) + tipo derivado `Visita`.
3. **`src/components/VisitasSection.tsx`** + montaje en `DetalleObraPage`:
   - Lista cronológica descendente (fecha, quién, con quién, resultado) con fetch propio por `obra_id`.
   - "Añadir visita" (solo autor/admin): mini-form inline — fecha (hoy por defecto), con quién, resultado.
   - Borrar visita (solo autor/admin) con confirmación ligera; al añadir/borrar, refrescar lista y refetch de la obra (para ver la fecha sincronizada).
   - Quitar "Fecha de visita" del modo edición y de Prescripción en `DetalleObraPage`.
4. **`NuevaObraPage`**: label "Fecha de la primera visita"; al guardar, quitar `fecha_visita` del payload de obra e insertar la visita tras el insert de la obra.
5. **Preview + listado**: `visitas(count)` en el select de `ObrasListPage`; `ObraPreviewModal` muestra "Última visita: dd/mm/aaaa · N visitas".
6. **Panel admin** (`useAdminAnalytics` + `AdminPage`/`TrendChart`): fetch de visitas del periodo, KPI "Visitas" con delta, conmutador Obras/Visitas en la gráfica de evolución respetando filtros.
7. **Verificación completa**: `tsc`/`eslint`/`build`; en preview real — crear obra con primera visita, añadir 2ª y 3ª visita, comprobar que `fecha_visita` del listado refleja la última, borrar una visita y ver la fecha recalcular, RLS (comercial no puede añadir visita a obra ajena), preview con contador, KPI y gráfica de visitas en admin, responsive móvil.
8. **CHANGELOG + bump de versión** (v0.0.20).
9. **En el momento del deploy a producción**: re-ejecutar el backfill (mismo SQL, es idempotente) para cubrir obras creadas/editadas durante la ventana de desarrollo, y desplegar el frontend inmediatamente después.

## Restricción del entorno (¡importante durante todo el desarrollo!)

- **No hay staging**: el proyecto Supabase es plan Free (sin branching) y local + producción comparten la MISMA base de datos. La migración es aditiva y no cambia nada del comportamiento actual, pero **toda prueba del frontend en desarrollo escribe datos reales** → probar siempre con una obra desechable propia (patrón "Test ...") y borrarla al terminar cada sesión de pruebas.
- **La app en producción no se entera de nada** hasta que se despliegue el frontend nuevo: sigue leyendo/escribiendo `obras.fecha_visita` directamente y la tabla `visitas` le es invisible. El trigger solo actúa cuando cambian filas de `visitas`, cosa que solo hará el frontend nuevo (o nuestras pruebas).
- **Rollback trivial** si hiciera falta: `drop table visitas cascade` + `drop function sync_fecha_visita` — `obras` queda intacta.

## Verificación (resumen)

- Trigger: `obras.fecha_visita` = max(fecha) siempre, incluso al borrar la última visita (→ NULL).
- Backfill: nº de filas en `visitas` = nº de obras con `fecha_visita` no nula (a día de la migración).
- RLS real: comercial ve visitas de obras de su zona; NO puede insertar/borrar en obras ajenas; admin puede todo.
- Flujo de alta intacto para el comercial (mismo formulario, un campo renombrado).
- Panel admin: KPI Visitas cuadra con lo insertado en el periodo; filtros aplican.
