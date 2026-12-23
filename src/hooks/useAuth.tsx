import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'
import { limpiarCache } from '../lib/cacheDatos'
import { avisar } from '../lib/avisos'
import { cruzar } from '../lib/cruce'
import type { Comercial, Preferencias, Provincia } from '../types/database'
import { AuthContext, type AuthState } from './useAuthContext'

// Prototipo: perfil guardado en el dispositivo para arrancar al instante (se revalida siempre al abrir).
// Solo datos de la propia cuenta; los permisos reales los sigue aplicando la RLS en el servidor.
const PERFIL_KEY = 'dk-perfil'
type PerfilGuardado = { userId: string; comercial: Comercial; provincias: Provincia[] }
function leerPerfil(userId: string): PerfilGuardado | null {
  try {
    const p = JSON.parse(localStorage.getItem(PERFIL_KEY) ?? 'null') as PerfilGuardado | null
    return p && p.userId === userId && p.comercial?.activo ? p : null
  } catch { return null }
}
function guardarPerfil(userId: string, comercial: Comercial, provincias: Provincia[]) {
  try { localStorage.setItem(PERFIL_KEY, JSON.stringify({ userId, comercial, provincias })) } catch { /* sin almacenamiento: solo se pierde el arranque instantáneo */ }
}
function olvidarPerfil() {
  limpiarCache() // datos en memoria de la sesión anterior (obras, mapa, analíticas…)
  try {
    localStorage.removeItem(PERFIL_KEY)
    localStorage.removeItem('dk-obras') // lista de obras guardada en el dispositivo (ObrasListPage)
  } catch { /* nada que borrar */ }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({
    user: null,
    session: null,
    comercial: null,
    provincias: [],
    loading: true,
    unauthorized: false,
  })
  // Prototipo en Neon: su adaptador no siempre avisa del inicio o cierre de sesión hecho en esta pestaña,
  // así que iniciarSesion() y signOut() pasan la sesión a mano por este mismo manejador.
  const alCambiarSesion = useRef<(session: Session | null) => void>(() => {})

  useEffect(() => {
    // `signOut()` dispara su propio evento SIGNED_OUT, que el listener de abajo
    // también escucha — sin esta bandera, su rama "sin sesión" pisa el estado
    // `unauthorized: true` que se pone justo después (con `unauthorized: false`),
    // y la app vuelve a login en vez de mostrar "Sin autorización". Se marca
    // ANTES de pedir el signOut para blindar la condición de carrera.
    const signOutPorNoAutorizado = { current: false }
    // Prototipo: el perfil se carga UNA vez por usuario (antes: getSession + INITIAL_SESSION + cada
    // renovación de token lo recargaban). Las renovaciones solo actualizan la sesión.
    let perfilDe: string | null = null

    function falloPerfil() {
      perfilDe = null // el siguiente intento vuelve a cargar el perfil
      setState(s => ({ ...s, loading: false, errorPerfil: true }))
    }

    async function loadComercialData(userId: string, session: Session) {
      // Prototipo en Neon: la primera vez, enlaza la cuenta nueva con su comercial por email (ver neon/0002)
      await supabase.rpc('vincular_mi_cuenta' as never)
      // Prototipo: las tres consultas a la vez (antes en cadena, ~550 ms antes de poder pedir las obras).
      // La lista completa de provincias es pequeña (52 filas) y solo se usa si es admin.
      type ProvRow = { provincia_codigo: string; provincias: { codigo: string; nombre: string } | null }
      const [comercialRes, provRes, todasRes] = await Promise.all([
        supabase.from('comerciales').select('*').eq('id', userId).single(),
        supabase
          .from('comercial_provincias')
          .select('provincia_codigo, provincias(codigo, nombre)')
          .eq('comercial_id', userId) as unknown as Promise<{ data: ProvRow[] | null; error: unknown }>,
        supabase.from('provincias').select('codigo, nombre').order('nombre'),
      ])

      // Fallo transitorio (red, timeout, 5xx...) al leer la fila — NO significa que el usuario no
      // esté autorizado, así que no cerramos su sesión por esto (antes sí lo hacía, y en producción,
      // sobre red real, un fallo puntual bastaba para expulsar a alguien con credenciales correctas
      // justo después de iniciar sesión). 'PGRST116' es el único código que de verdad significa
      // "no hay ninguna fila con ese id" — ese sí es el caso de no autorizado.
      if (comercialRes.error && comercialRes.error.code !== 'PGRST116') {
        falloPerfil()
        return
      }

      // Sin fila en comerciales, o dado de baja → no autorizado (y se borra el perfil guardado)
      if (!comercialRes.data || !comercialRes.data.activo) {
        olvidarPerfil()
        perfilDe = null
        signOutPorNoAutorizado.current = true
        await supabase.auth.signOut()
        setState({ user: null, session: null, comercial: null, provincias: [], loading: false, unauthorized: true })
        return
      }

      let provincias = (provRes.data ?? [])
        .map((r: ProvRow) => r.provincias)
        .filter(Boolean) as { codigo: string; nombre: string }[]

      const esAdmin = comercialRes.data.rol === 'admin'

      // Un admin puede operar sobre cualquier provincia → siempre carga todas.
      // En dev, además, si una cuenta no tiene provincias asignadas, carga todas como fallback.
      if (esAdmin || (import.meta.env.DEV && provincias.length === 0)) {
        provincias = todasRes.data ?? provincias
      }

      guardarPerfil(userId, comercialRes.data, provincias)
      cruzar(() => setState({
        user: session.user,
        session,
        comercial: comercialRes.data,
        provincias,
        loading: false,
        unauthorized: false,
      }), 'app')
    }

    // Un único punto de entrada: Supabase emite INITIAL_SESSION al suscribirse (no hace falta getSession).
    function manejarSesion(session: Session | null) {
      if (session?.user) {
        const userId = session.user.id
        if (perfilDe === userId) {
          // Renovación de token o similar: mismo usuario, solo se actualiza la sesión
          // (si el perfil aún está en camino, la sesión se pone con él: entrar antes sería entrar sin perfil)
          setState(s => s.session ? { ...s, session, user: session.user } : s)
          return
        }
        perfilDe = userId
        // Pintar al instante con el perfil guardado (si es de este usuario) y revalidar por detrás
        const guardado = leerPerfil(userId)
        if (guardado) cruzar(() => setState({ user: session.user, session, comercial: guardado.comercial, provincias: guardado.provincias, loading: false, unauthorized: false }), 'app')
        // Fuera del callback: Supabase desaconseja llamar a su cliente dentro de onAuthStateChange
        setTimeout(() => loadComercialData(userId, session).catch(falloPerfil), 0)
      } else if (signOutPorNoAutorizado.current) {
        signOutPorNoAutorizado.current = false // el signOut que provocamos nosotros mismos: el estado unauthorized ya lo pone loadComercialData
      } else {
        perfilDe = null
        olvidarPerfil()
        cruzar(() => setState({ user: null, session: null, comercial: null, provincias: [], loading: false, unauthorized: false }), 'login')
      }
    }
    alCambiarSesion.current = manejarSesion
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => manejarSesion(session))

    return () => subscription.unsubscribe()
  }, [])

  async function iniciarSesion(email: string, password: string) {
    setState(s => ({ ...s, errorPerfil: false }))
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) return { error }
      const { data } = await supabase.auth.getSession()
      alCambiarSesion.current(data.session as Session | null)
      return { error: null }
    } catch { // sin red, el adaptador de Neon lanza el error en vez de devolverlo
      return { error: { message: 'No se pudo conectar. Revisa la conexión y vuelve a intentarlo.' } }
    }
  }

  async function signOut() {
    await supabase.auth.signOut()
    alCambiarSesion.current(null)
  }

  // Actualiza las preferencias de UI del usuario (optimista) y las persiste en su cuenta,
  // vía RPC — el UPDATE directo de comerciales está restringido a admins.
  async function actualizarPreferencias(prefs: Preferencias) {
    setState(s => {
      if (!s.comercial) return s
      const comercial = { ...s.comercial, preferencias: prefs }
      guardarPerfil(comercial.id, comercial, s.provincias)
      return { ...s, comercial }
    })
    // Las preferencias (barra, columnas, filtros…) se guardan en silencio: solo se avisa si fallan
    const { error } = await supabase.rpc('actualizar_mis_preferencias', { prefs })
    if (error) avisar('error', 'No se pudo guardar tu preferencia', 'Se aplicará solo en esta sesión.')
  }

  return (
    <AuthContext.Provider
      value={{
        ...state,
        signOut,
        iniciarSesion,
        isAdmin: state.comercial?.rol === 'admin',
        unauthorized: state.unauthorized,
        actualizarPreferencias,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
