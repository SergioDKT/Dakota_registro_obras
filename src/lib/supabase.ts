import { createClient } from '@neon/neon-js/supabase'
import type { Database } from '../types/database'

/**
 * Prototipo Palermo: cliente de datos y acceso en Neon (no toca el Supabase de producción).
 * Neon Auth con el adaptador de Supabase (signInWithPassword, onAuthStateChange, signOut…) y la Data API,
 * compatible con PostgREST (from(), rpc()). Se mantiene el nombre `supabase` para no tocar el resto de la app.
 */
const authUrl = import.meta.env.VITE_NEON_AUTH_URL as string
const dataApiUrl = import.meta.env.VITE_NEON_DATA_API_URL as string

if (!authUrl || !dataApiUrl) {
  throw new Error('Faltan las variables de entorno de Neon (VITE_NEON_AUTH_URL y VITE_NEON_DATA_API_URL).')
}

export const supabase = createClient<Database>({ auth: { url: authUrl }, dataApi: { url: dataApiUrl } })
