// Edge Function del prototipo Palermo: alta de usuarios y cambio de contraseña desde la sección Roles.
// Solo la pueden usar administradores activos. Lo demás (rol, provincias, bajas) lo hace el cliente con RLS normal.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } })

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PROVINCIA_RE = /^\d{2}$/

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })
  if (req.method !== 'POST') return json({ error: 'Método no permitido' }, 405)

  const url = Deno.env.get('SUPABASE_URL')!
  const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)

  // 1. Quién llama: token de sesión → usuario → debe ser admin activo
  const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '')
  const { data: userData, error: userErr } = await admin.auth.getUser(token)
  if (userErr || !userData.user) return json({ error: 'Sesión no válida' }, 401)
  const { data: caller } = await admin.from('comerciales').select('rol, activo').eq('id', userData.user.id).maybeSingle()
  if (!caller || caller.rol !== 'admin' || !caller.activo) return json({ error: 'Solo los administradores pueden gestionar usuarios' }, 403)

  let body: Record<string, unknown>
  try { body = await req.json() } catch { return json({ error: 'Cuerpo no válido' }, 400) }

  const password = typeof body.password === 'string' ? body.password : ''
  if (password.length < 8) return json({ error: 'La contraseña debe tener al menos 8 caracteres' }, 400)

  // 2a. Cambiar contraseña de un usuario existente
  if (body.action === 'reset_password') {
    const id = typeof body.id === 'string' ? body.id : ''
    if (!id) return json({ error: 'Falta el usuario' }, 400)
    const { error } = await admin.auth.admin.updateUserById(id, { password })
    if (error) return json({ error: error.message }, 400)
    return json({ ok: true })
  }

  // 2b. Alta de usuario
  if (body.action !== 'crear') return json({ error: 'Acción no válida' }, 400)

  const nombre = typeof body.nombre === 'string' ? body.nombre.trim() : ''
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''
  const rol = typeof body.rol === 'string' && ['admin', 'comercial', 'area_manager'].includes(body.rol) ? body.rol : null
  const provincias = Array.isArray(body.provincias) ? body.provincias.filter((p): p is string => typeof p === 'string' && PROVINCIA_RE.test(p)) : []

  if (!nombre) return json({ error: 'Falta el nombre' }, 400)
  if (!EMAIL_RE.test(email)) return json({ error: 'El email no es válido' }, 400)
  if (!rol) return json({ error: 'Rol no válido' }, 400)

  const { data: created, error: createErr } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: nombre },
  })
  if (createErr || !created.user) {
    const msg = createErr?.message?.includes('already') ? 'Ya existe un usuario con ese email' : (createErr?.message ?? 'No se pudo crear el usuario')
    return json({ error: msg }, 400)
  }
  const id = created.user.id

  // El trigger on_auth_user_created ya creó la fila en comerciales (rol comercial + color). Ajustar rol y provincias.
  const { error: rolErr } = await admin.from('comerciales')
    .update(rol === 'admin' ? { nombre, rol, color: null } : { nombre, rol })
    .eq('id', id)
  if (rolErr) return json({ error: `Usuario creado, pero no se pudo fijar el rol: ${rolErr.message}`, id }, 500)

  if (provincias.length > 0) {
    const { error: provErr } = await admin.from('comercial_provincias')
      .insert(provincias.map(provincia_codigo => ({ comercial_id: id, provincia_codigo })))
    if (provErr) return json({ error: `Usuario creado, pero no se pudieron asignar las provincias: ${provErr.message}`, id }, 500)
  }

  return json({ ok: true, id })
})
