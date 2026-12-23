import { createContext, useContext } from 'react'
import type { User, Session } from '@supabase/supabase-js'
import type { Comercial, Provincia, Preferencias } from '../types/database'

export interface AuthState {
  user: User | null
  session: Session | null
  comercial: Comercial | null
  provincias: Provincia[]
  loading: boolean
  unauthorized: boolean
  /** La cuenta es correcta, pero no se pudo leer su perfil (red, servidor): se puede reintentar */
  errorPerfil?: boolean
}

export interface AuthContextType extends AuthState {
  signOut: () => Promise<void>
  /** Prototipo en Neon: inicia sesión y carga el perfil sin esperar al aviso del adaptador. */
  iniciarSesion: (email: string, password: string) => Promise<{ error: { message: string } | null }>
  isAdmin: boolean
  actualizarPreferencias: (prefs: Preferencias) => Promise<void>
}

export const AuthContext = createContext<AuthContextType | null>(null)

export function useAuth(): AuthContextType {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth debe usarse dentro de AuthProvider')
  return ctx
}
