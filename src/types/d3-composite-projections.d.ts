// d3-composite-projections no publica tipos propios.
// Declaramos solo lo que usamos: geoConicConformalSpain (encaja el recuadro de
// Canarias automáticamente) y el extra getCompositionBorders() para dibujar el
// marco del inset.
declare module 'd3-composite-projections' {
  import type { GeoProjection } from 'd3-geo'

  export interface GeoCompositeProjection extends GeoProjection {
    /** Devuelve un path SVG con los bordes de composición (p. ej. el recuadro de Canarias). */
    getCompositionBorders(): string
  }

  export function geoConicConformalSpain(): GeoCompositeProjection
}
