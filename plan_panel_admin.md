# Panel de administrador → panel analítico (v2, revisado)

## Contexto

Hoy `/admin` ([AdminPage.tsx](src/pages/AdminPage.tsx)) muestra exactamente lo mismo que `/obras`: un buscador + filtros + grid de `ObraCard`. Duplicación pura. Se convierte en un **panel analítico** para el director comercial: zonas y comerciales que más rinden, tendencia temporal, comparación entre periodos, filtros por provincia/comercial/estado. El listado de obras deja de duplicarse aquí (ya vive en `/obras`).

## Decisiones de arquitectura

- **Sin RPC nuevo.** Agregación en cliente con `useMemo` (patrón ya probado en `MapaPage.tsx`). Una sola query a `obras` con joins, acotada `.gte('creado_en', inicioAnterior)` **y `.lte('creado_en', fin)`** (el `lte` importa para rangos personalizados pasados); para "Todo", sin cotas.
- **Sin `d3-shape` ni librería de gráficas.** La gráfica de evolución será de **barras** (rects SVG + `d3-scale` ya instalado): con historial corto (hoy: 11 obras en ~8 días) una línea con 1-2 puntos parece rota, y para conteos discretos por día/semana las barras comunican mejor. Cero dependencias nuevas.
- **Comparación temporal** = periodo actual vs. anterior de igual duración (7d/30d/90d/año/todo/personalizado).
- **Comparación entre comerciales/provincias** = multi-select; series superpuestas en la gráfica.

## Reglas explícitas de casos límite (nuevo en v2)

- **Deltas con base 0:** si periodo anterior = 0 y actual > 0 → mostrar **"Nuevo"** (sin %). Si ambos 0 → "—". Nunca renderizar ∞% ni NaN%.
- **Periodo "Todo":** no existe periodo anterior → los deltas se ocultan por completo (no se calculan).
- **Prioridad de series en la gráfica:** comerciales seleccionados → una serie por comercial; si no hay y hay provincias seleccionadas → una por provincia; si no → serie única total. (Los filtros de la otra dimensión siguen aplicando como filtro plano a los datos.)
- **`estado_obra` nullable/texto libre:** bucket explícito **"Sin especificar"** en distribución y filtro.
- **Bucketing de la serie:** por día si el rango ≤ 31 días; por semana si ≤ 180; por mes en adelante. Buckets vacíos se rellenan con 0 (sin huecos en el eje).

## Colores estables compartidos (nuevo en v2)

Extraer `PALETA_COMERCIALES` + `COLOR_SIN_COMERCIAL` de `MapaPage.tsx` a **`src/lib/paleta.ts`** con `colorPorId(id, todosLosIds)`: asignación determinista (ids ordenados alfabéticamente → índice → color), NO por posición en el ranking. Así el mismo comercial tiene el mismo color en el Mapa, en el Admin y en cualquier periodo. `MapaPage.tsx` se actualiza para usarla (cambio pequeño y contenido).

## Piezas a construir

1. **`src/lib/paleta.ts`** — paleta compartida + asignación determinista por id (ver arriba). Actualizar `MapaPage.tsx` para consumirla.

2. **`src/components/ui/MultiSelectFilter.tsx`** — generalización de `ComercialFilter.tsx` (que ya tiene buscador, multi-select, click-fuera/Escape). Opciones `{id, nombre, color?, meta?: string}`. `ComercialFilter` queda como wrapper fino; el Mapa no cambia de comportamiento. Se reutiliza en Admin para comercial, provincia y estado.

3. **`PeriodoSelector.tsx`** — segmentado 7d/30d/90d/Año/Todo + "Personalizado" (dos `Input type="date"`). Expone `{inicio, fin, inicioAnterior, finAnterior} | {modo: 'todo'}`. JS plano.

4. **Capa de datos** en `src/hooks/useAdminAnalytics.ts`: query única + `useMemo`s → KPIs, serie temporal bucketizada (regla de arriba), ranking provincias y comerciales con delta, distribución de estados.

5. **`KpiCard.tsx`** — 4 tarjetas (redefinidas en v2, sin deltas sobre nombres):
   - **Total obras** del periodo (delta % vs. anterior)
   - **Ritmo** (obras/semana medio del periodo, delta %)
   - **Provincias con actividad** (delta absoluto: "+2")
   - **Comercial líder** (nombre + nº obras, **sin** delta)
   Reutiliza `Card`/`CardBody` + tokens `--color-success`/`--color-error`.

6. **`TrendChart.tsx`** — barras SVG (viewBox responsive como `MapaObras`), `scaleBand`+`scaleLinear` de d3-scale. Multi-serie = barras agrupadas por bucket con los colores de `paleta.ts`; tooltip pastilla al hover (mismo estilo que los mapas). Etiquetas de eje X escasas (primera/última/algunas intermedias) para no saturar en móvil.

7. **`RankingBarList.tsx`** — filas con barra proporcional + cifra + delta (▲/▼/"Nuevo"). Solo informativo (sin selección de provincia, coherente con la decisión previa del usuario).

8. **`EstadoDistribution.tsx`** — barra apilada horizontal con las 4 categorías + "Sin especificar", colores de `estadoObraIconMap` de `Badge.tsx` + gris muted para null.

9. **Reescribir `AdminPage.tsx`**: PeriodoSelector + 3 MultiSelectFilter → fila KPIs → TrendChart → 2 RankingBarList lado a lado → EstadoDistribution. Sin grid de ObraCard. Mismo guard `isAdmin`.

## Pasos de implementación

1. `src/lib/paleta.ts` + migrar `MapaPage.tsx` a ella (verificar Mapa intacto: mismos colores estables).
2. Extraer `MultiSelectFilter.tsx`; `ComercialFilter` como wrapper (verificar Mapa intacto).
3. `PeriodoSelector.tsx` aislado; verificar cálculo de fechas (incluye personalizado con `lte`).
4. `useAdminAnalytics.ts`: query + agregaciones; contrastar cifras contra SQL de control con los 11 registros reales, incluyendo los casos "Nuevo"/"—".
5. `KpiCard.tsx` + fila integrada.
6. `RankingBarList.tsx` (provincias y comerciales).
7. `EstadoDistribution.tsx`.
8. `TrendChart.tsx`: primero serie única, luego multi-serie según la regla de prioridad.
9. Montaje final de `AdminPage.tsx`.
10. Verificación completa: `tsc`/`eslint`/`build`, preview con sesión admin real (desktop + móvil), probar: periodo sin datos previos ("Nuevo"), modo "Todo" (sin deltas), filtros combinados, multi-serie.
11. CHANGELOG + memoria.

## Verificación

- `npx tsc --noEmit`, `npx eslint src`, `npm run build` sin errores nuevos.
- Cifras del panel contrastadas contra queries SQL de control directas.
- Casos límite en preview: "Todo" sin deltas, periodo anterior vacío → "Nuevo", estado null → "Sin especificar", colores idénticos entre Mapa y Admin para el mismo comercial.
- Responsive móvil.
