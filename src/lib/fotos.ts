import { avisar } from './avisos'

/**
 * Prototipo en Neon: subida de la foto de una obra. Devuelve su URL pública o null si no se pudo subir.
 * shortcut: aún no hay almacenamiento de fotos en Neon (y el de Supabase es producción), así que la obra se
 * guarda sin foto y se avisa. Siguiente paso: un bucket de Neon Object Storage y una función que firme la subida.
 * Las fotos ya existentes siguen viéndose (son enlaces públicos de solo lectura).
 */
export async function subirFotoObra(foto: Blob, comercialId: string): Promise<string | null> {
  void foto
  void comercialId
  avisar('error', 'Foto no guardada', 'La subida de fotos aún no está disponible en el prototipo.')
  return null
}
