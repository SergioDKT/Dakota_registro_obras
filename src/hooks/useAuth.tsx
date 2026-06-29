import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { User, Session } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'
import type { Comercial, Provincia } from '../types/database'

interface AuthState {
  user: User | null
  session: Session | null
  comercial: Comercial | null
  provincias: Provincia[]
  loading: boolean
  unauthorized: boolean
}

interface AuthContextType extends AuthState {
  signOut: () => Promise<void>
  isAdmin: boolean
}

const AuthContext = createContext<AuthContextType | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({
    user: null,
    session: null,
    comercial: null,
    provincias: [],
    loading: true,
    unauthorized: false,
  })

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        loadComercialData(session.user.id, session)
      } else {
        setState(s => ({ ...s, loading: false }))
      }
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        loadComercialData(session.user.id, session)
      } else {
        setState({ user: null, session: null, comercial: null, provincias: [], loading: false, unauthorized: false })
      }
    })

    return () => subscription.unsubscribe()
  }, [])

  async function loadComercialData(userId: string, session: Session) {
    const comercialRes = await supabase.from('comerciales').select('*').eq('id', userId).single()
    // El JOIN con provincias no se puede tipar con nuestro Database simplificado → cast explícito
    type ProvRow = { provincia_codigo: string; provincias: { codigo: string; nombre: string } | null }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: provinciasRaw } = (await supabase
      .from('comercial_provincias')
      .select('provincia_codigo, provincias(codigo, nombre)')
      .eq('comercial_id', userId)) as any as { data: ProvRow[] | null; error: unknown }

    // Si el usuario está autenticado pero no tiene fila en comerciales → no autorizado
    if (!comercialRes.data) {
      await supabase.auth.signOut()
      setState({ user: null, session: null, comercial: null, provincias: [], loading: false, unauthorized: true })
      return
    }

    // Si el usuario está dado de alta pero marcado como inactivo → no autorizado
    if (!comercialRes.data.activo) {
      await supabase.auth.signOut()
      setState({ user: null, session: null, comercial: null, provincias: [], loading: false, unauthorized: true })
      return
    }

    let provincias = (provinciasRaw ?? [])
      .map((r: ProvRow) => r.provincias)
      .filter(Boolean) as { codigo: string; nombre: string }[]

    const esAdmin = comercialRes.data.rol === 'admin'

    // Un admin puede operar sobre cualquier provincia → siempre carga todas.
    // En dev, además, si una cuenta no tiene provincias asignadas, carga todas como fallback.
    if (esAdmin || (import.meta.env.DEV && provincias.length === 0)) {
      const { data: todas } = await supabase
        .from('provincias')
        .select('codigo, nombre')
        .order('nombre')
      provincias = todas ?? provincias
    }

    setState({
      user: session.user,
      session,
      comercial: comercialRes.data,
      provincias,
      loading: false,
      unauthorized: false,
    })
  }

  async function signOut() {
    await supabase.auth.signOut()
  }

  return (
    <AuthContext.Provider
      value={{ ...state, signOut, isAdmin: state.comercial?.rol === 'admin', unauthorized: state.unauthorized }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth(): AuthContextType {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth debe usarse dentro de AuthProvider')
  return ctx
}
