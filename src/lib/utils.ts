import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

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

/** Similitud simple entre dos strings (umbral ≥ 0.6 = probable duplicado) */
export function similarityScore(a: string, b: string): number {
  const na = normalizeStr(a)
  const nb = normalizeStr(b)
  if (na === nb) return 1
  if (na.length < 3 || nb.length < 3) return 0
  if (na.includes(nb) || nb.includes(na)) return 0.9
  // Bigrams
  const bigrams = (s: string) => new Set(Array.from({ length: s.length - 1 }, (_, i) => s.slice(i, i + 2)))
  const bg1 = bigrams(na)
  const bg2 = bigrams(nb)
  const intersection = [...bg1].filter(b => bg2.has(b)).length
  return (2 * intersection) / (bg1.size + bg2.size)
}
