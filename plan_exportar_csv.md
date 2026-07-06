# Exportar CSV — panel analítico

## Contexto

El panel analítico (`/admin`) ya calcula todo en cliente vía `useAdminAnalytics` (KPIs, ranking de provincias/comerciales, distribución por estado, serie temporal), acotado por `PeriodoSelector` y los 3 `MultiSelectFilter`. Se pide poder exportar "los datos analíticos" a CSV.

## Decisión: qué se exporta

Dos formas de entender "exportar los datos analíticos":

- **(A) Filas crudas del periodo filtrado** — una fila por obra (fecha, obra, provincia, comercial, estado), ya acotada por el periodo actual y los 3 filtros activos. Un único CSV, estructura plana.
- **(B) Las tablas agregadas ya visibles en pantalla** — ranking de provincias, ranking de comerciales, distribución de estados, serie temporal. Varias tablas de forma distinta (algunas con delta, otras sin), habría que decidir si van en un solo CSV con secciones o en varios ficheros.

**Se elige (A).** Es la opción más simple y la más eficaz: da al director comercial flexibilidad total para pivotar en Excel (por comercial, por provincia, por semana...) sin que tengamos que decidir de antemano qué agregados incluir. Los KPIs y rankings que ya ve en el panel son recalculables al instante desde esa misma tabla cruda — no se pierde información. Descarta (B) por ser más trabajo (varias estructuras distintas) para un beneficio menor.

El export **solo incluye el periodo actual** (no el periodo anterior de comparación) — es "lo que estoy viendo filtrado ahora", no la comparación entre periodos.

## Piezas a construir

1. **`src/lib/csv.ts`** — utilidades genéricas sin dependencias nuevas:
   - `filasACsv(cabeceras: string[], filas: (string | number)[][]): string` — construye el CSV con escapado RFC4180 correcto (comillas dobles si el valor contiene coma, comilla o salto de línea) + BOM UTF-8 al principio (para que Excel abra bien tildes/ñ sin configurar nada).
   - `descargarCsv(nombreArchivo: string, contenido: string): void` — `Blob` + `URL.createObjectURL` + `<a download>` sintético, sin librerías.

2. **Extender `useAdminAnalytics.ts`**: exponer las filas del periodo actual ya filtradas (reaprovechando el array interno `actual`, que ya aplica comercial/provincia/estado) como `obrasExportables: { fecha: Date; nombreObra: string; provinciaNombre: string; comercialNombre: string; estadoLabel: string }[]`. Solo hace falta añadir `nombre_obra` al `select` de la query (hoy no se trae, ya que la agregación no lo necesitaba) y mapearlo.

3. **Botón "Exportar CSV"** en `AdminPage.tsx` — icono `Download` de `lucide-react`, como `action` de `PageHeader` (prop ya soportada) o junto a los filtros. Al pulsar:
   - Construye cabeceras (`Fecha, Obra, Provincia, Comercial, Estado`) y filas desde `obrasExportables`.
   - Nombre de archivo con el periodo activo, p. ej. `obras_30d_2026-07-06.csv` / `obras_personalizado_2026-06-01_2026-06-10.csv` / `obras_todo_2026-07-06.csv`.
   - Deshabilitado (`disabled`) si `obrasExportables.length === 0`.

## Pasos de implementación

1. `src/lib/csv.ts` con `filasACsv`/`descargarCsv`, probado de forma aislada con casos límite (nombre de obra con coma, con comillas, con tilde/ñ, vacío).
2. Añadir `nombre_obra` al select de `useAdminAnalytics.ts` y exponer `obrasExportables`.
3. Botón + wiring en `AdminPage.tsx` (construcción de cabeceras/filas + nombre de archivo según periodo).
4. Verificación manual en preview: exportar con varios periodos/filtros reales y abrir el CSV descargado en una hoja de cálculo.

## Verificación

- Casos límite: 0 resultados (botón deshabilitado), nombres de obra con comas/comillas (`"Obra, fase 2"`), estado `null` → "Sin especificar", export en modo "Todo".
- Abrir el CSV real descargado (no solo inspeccionar el string) en Excel/Numbers/Google Sheets: comprobar que tildes/ñ se ven bien (BOM), que las comas dentro de nombres de obra no rompen columnas (comillas), y que las columnas se separan correctamente.
- `npx tsc --noEmit`, `npx eslint src`, `npm run build` sin errores nuevos.
