import { useEffect, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'
import type { Preferencias } from '../types/database'
import { AuthContext, type AuthState } from './useAuthContext'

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
    // `signOut()` dispara su propio evento SIGNED_OUT, que el listener de abajo
    // también escucha — sin esta bandera, su rama "sin sesión" pisa el estado
    // `unauthorized: true` que se pone justo después (con `unauthorized: false`),
    // y la app vuelve a login en vez de mostrar "Sin autorización". Se marca
    // ANTES de pedir el signOut para blindar la condición de carrera.
    const signOutPorNoAutorizado = { current: false }

    async function loadComercialData(userId: string, session: Session) {
      const comercialRes = await supabase.from('comerciales').select('*').eq('id', userId).single()

      // Fallo transitorio (red, timeout, 5xx...) al leer la fila — NO significa que el usuario no
      // esté autorizado, así que no cerramos su sesión por esto (antes sí lo hacía, y en producción,
      // sobre red real, un fallo puntual bastaba para expulsar a alguien con credenciales correctas
      // justo después de iniciar sesión). 'PGRST116' es el único código que de verdad significa
      // "no hay ninguna fila con ese id" — ese sí es el caso de no autorizado.
      if (comercialRes.error && comercialRes.error.code !== 'PGRST116') {
        setState(s => ({ ...s, loading: false }))
        return
      }

      // El JOIN con provincias no se puede tipar con nuestro Database simplificado → cast explícito
      type ProvRow = { provincia_codigo: string; provincias: { codigo: string; nombre: string } | null }
      const { data: provinciasRaw } = (await supabase
        .from('comercial_provincias')
        .select('provincia_codigo, provincias(codigo, nombre)')
        .eq('comercial_id', userId)) as unknown as { data: ProvRow[] | null; error: unknown }

      // Si el usuario está autenticado pero no tiene fila en comerciales → no autorizado
      if (!comercialRes.data) {
        signOutPorNoAutorizado.current = true
        await supabase.auth.signOut()
        setState({ user: null, session: null, comercial: null, provincias: [], loading: false, unauthorized: true })
        return
      }

      // Si el usuario está dado de alta pero marcado como inactivo → no autorizado
      if (!comercialRes.data.activo) {
        signOutPorNoAutorizado.current = true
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
      } else if (signOutPorNoAutorizado.current) {
        signOutPorNoAutorizado.current = false // el signOut que provocamos nosotros mismos: el estado unauthorized ya lo pone loadComercialData
      } else {
        setState({ user: null, session: null, comercial: null, provincias: [], loading: false, unauthorized: false })
      }
    })

    return () => subscription.unsubscribe()
  }, [])

  async function signOut() {
    await supabase.auth.signOut()
  }

  // Actualiza las preferencias de UI del usuario (optimista) y las persiste en su cuenta,
  // vía RPC — el UPDATE directo de comerciales está restringido a admins.
  async function actualizarPreferencias(prefs: Preferencias) {
    setState(s => (s.comercial ? { ...s, comercial: { ...s.comercial, preferencias: prefs } } : s))
    await supabase.rpc('actualizar_mis_preferencias', { prefs })
  }

  return (
    <AuthContext.Provider
      value={{
        ...state,
        signOut,
        isAdmin: state.comercial?.rol === 'admin',
        unauthorized: state.unauthorized,
        actualizarPreferencias,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
