import { supabase } from './supabase'
import type { RolComercial } from '../types/database'

/**
 * Prototipo en Neon: alta de usuarios y contraseñas desde Roles con el plugin de administración de Neon Auth
 * (sustituye a la Edge Function gestionar-usuarios de Supabase). Solo funciona con sesión de administrador
 * (role 'admin' en Neon Auth, que vincular_mi_cuenta() pone a los administradores de la app).
 * Devuelven el mensaje de error o null si ha ido bien.
 */
const adminAuth = () => supabase.auth.getBetterAuthInstance().admin
const mensaje = (e: unknown) => (e as { message?: string })?.message ?? 'Error desconocido'

export async function crearUsuario(u: { nombre: string; email: string; rol: RolComercial; password: string; provincias: string[] }): Promise<string | null> {
  const email = u.email.trim().toLowerCase()
  const { data, error } = await adminAuth().createUser({ email, password: u.password, name: u.nombre, role: u.rol === 'admin' ? 'admin' : 'user' })
  if (error || !data?.user) return error?.message ?? 'No se pudo crear la cuenta'
  const id = data.user.id

  // Si ya había un comercial con ese email (datos traídos de Supabase), se enlaza solo en su primer acceso
  const { data: existente } = await supabase.from('comerciales').select('id').eq('email', email).maybeSingle()
  if (existente) return null

  const { data: color } = u.rol === 'admin' ? { data: null } : await supabase.rpc('siguiente_color_comercial' as never)
  const { error: e1 } = await supabase.from('comerciales').insert({ id, nombre: u.nombre, email, rol: u.rol, activo: true, color: (color as string | null) ?? null } as never)
  if (e1) return `Cuenta creada, pero no se pudo dar de alta como comercial: ${mensaje(e1)}`
  if (u.provincias.length) {
    const { error: e2 } = await supabase.from('comercial_provincias').insert(u.provincias.map(provincia_codigo => ({ comercial_id: id, provincia_codigo })) as never)
    if (e2) return `Usuario creado, pero no se pudieron asignar las provincias: ${mensaje(e2)}`
  }
  return null
}

/**
 * Pone una contraseña nueva. Si el comercial aún no tiene cuenta en Neon (viene de Supabase y nadie le ha dado
 * acceso todavía), se le crea con esa contraseña; su ficha se enlaza en su primer inicio de sesión.
 */
export async function ponerPassword(u: { id: string; nombre: string; email: string; rol: RolComercial }, password: string): Promise<string | null> {
  const { error } = await adminAuth().setUserPassword({ userId: u.id, newPassword: password })
  if (!error) return null
  const { error: e2 } = await adminAuth().createUser({ email: u.email.trim().toLowerCase(), password, name: u.nombre, role: u.rol === 'admin' ? 'admin' : 'user' })
  return e2 ? e2.message ?? error.message ?? 'No se pudo poner la contraseña' : null
}
