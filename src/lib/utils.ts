import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export interface ChangelogEntry { version: string; date: string; changes: string[] }

export function parseChangelog(md: string): ChangelogEntry[] {
  return md
    .split(/^## /m)
    .filter(s => /^v[\d.]/.test(s.trim()))
    .map(section => {
      const lines = section.trim().split('\n')
      const header = lines[0]
      const match = header.match(/^(v[\d.]+)\s*[—-]\s*(.+)/)
      return {
        version: match?.[1] ?? header,
        date:    match?.[2]?.trim() ?? '',
        changes: lines.filter(l => l.startsWith('- ')).map(l => l.slice(2).trim()),
      }
    })
}

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/** Deduce el código de provincia a partir de los dos primeros dígitos del CP */
export function provinciaDesdeCP(cp: string): string | null {
  const match = cp.replace(/\D/g, '').match(/^(\d{2})/)
  if (!match) return null
  const codigo = match[1]
  // CP 52 → Melilla, 51 → Ceuta, 35-36 → Canarias, etc.
  const num = parseInt(codigo, 10)
  if (num < 1 || num > 52) return null
  return codigo.padStart(2, '0')
}

/** Formatea una fecha ISO a DD/MM/YYYY */
export function formatDate(iso: string | null): string {
  if (!iso) return '—'
  const d = new Date(iso)
  return d.toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric' })
}

/** Formatea un importe a "12.500,00 €" (null si no hay importe) */
export function formatEuros(n: number | null): string | null {
  return n == null ? null : n.toLocaleString('es-ES', { style: 'currency', currency: 'EUR', useGrouping: true })
}

/**
 * Lee un importe escrito a mano ("12.500,50", "12500.5", "1.000 €").
 * Vacío → null; texto no numérico → NaN (el formulario lo marca como error).
 */
export function parseImporte(s: string): number | null {
  let t = s.replace(/[\s€]/g, '')
  if (!t) return null
  if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.')
  else if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '') // "12.500" = doce mil quinientos
  return /^\d+(\.\d+)?$/.test(t) ? Math.round(Number(t) * 100) / 100 : NaN
}

/** Trunca un texto a n caracteres */
export function truncate(text: string, n = 80): string {
  return text.length > n ? text.slice(0, n) + '…' : text
}

/** Normaliza un string para comparaciones difusas (sin tildes, minúsculas) */
export function normalizeStr(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
}

/**
 * Comprime una imagen en el cliente antes de subirla.
 * Redimensiona a máx MAX_PX en el lado más largo y exporta como JPEG al 80%.
 * Devuelve un File listo para subir a Supabase Storage.
 */
export async function comprimirFoto(file: File, maxPx = 1600, quality = 0.6): Promise<File> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    const objectUrl = URL.createObjectURL(file)

    img.onload = () => {
      URL.revokeObjectURL(objectUrl)

      let { width, height } = img
      if (width > maxPx || height > maxPx) {
        if (width >= height) {
          height = Math.round((height * maxPx) / width)
          width = maxPx
        } else {
          width = Math.round((width * maxPx) / height)
          height = maxPx
        }
      }

      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      const ctx = canvas.getContext('2d')
      if (!ctx) { reject(new Error('Canvas no disponible')); return }
      ctx.drawImage(img, 0, 0, width, height)

      canvas.toBlob(
        (blob) => {
          if (!blob) { reject(new Error('Error al comprimir imagen')); return }
          const baseName = file.name.replace(/\.[^.]+$/, '')
          resolve(new File([blob], `${baseName}.jpg`, { type: 'image/jpeg' }))
        },
        'image/jpeg',
        quality,
      )
    }

    img.onerror = () => { URL.revokeObjectURL(objectUrl); reject(new Error('Error al cargar imagen')) }
    img.src = objectUrl
  })
}
