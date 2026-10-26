const BOM_UTF8 = '﻿'

/** Escapa un valor para CSV (RFC4180): comillas dobles si contiene coma, comilla o salto de línea. */
function escaparCampo(valor: string | number): string {
  const texto = String(valor)
  if (/[",\r\n]/.test(texto)) {
    return `"${texto.replace(/"/g, '""')}"`
  }
  return texto
}

/**
 * Construye un CSV (RFC4180) a partir de cabeceras + filas. Incluye BOM UTF-8
 * al inicio para que Excel muestre bien tildes/ñ sin configuración adicional,
 * y una línea `sep=,` (directiva que Excel reconoce) para que use coma como
 * separador aunque el sistema esté en configuración regional española (coma
 * decimal → separador de lista `;` por defecto), que si no ignora las comillas
 * y corta los campos por cualquier coma, incluida la de dentro del texto.
 */
export function filasACsv(cabeceras: string[], filas: (string | number)[][]): string {
  const lineas = [cabeceras, ...filas].map(fila => fila.map(escaparCampo).join(','))
  return BOM_UTF8 + 'sep=,\r\n' + lineas.join('\r\n')
}

/** Dispara la descarga de un CSV ya construido, sin dependencias externas. */
export function descargarCsv(nombreArchivo: string, contenido: string): void {
  const blob = new Blob([contenido], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const enlace = document.createElement('a')
  enlace.href = url
  enlace.download = nombreArchivo
  document.body.appendChild(enlace)
  enlace.click()
  document.body.removeChild(enlace)
  URL.revokeObjectURL(url)
}
