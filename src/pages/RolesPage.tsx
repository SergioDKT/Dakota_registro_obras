import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AlertTriangle, Check, Copy, KeyRound, Pencil, Plus, Search, UserCog, Users } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { crearUsuario, ponerPassword } from '../lib/usuarios'
import { avisar } from '../lib/avisos'
import { useAuth } from '../hooks/useAuthContext'
import { cn, formatDate, normalizeStr } from '../lib/utils'
import { colorDeComercial } from '../lib/paleta'
import { BotonFlotante, Layout, PageHeader, EmptyState } from '../components/Layout'
import { Button } from '../components/ui/Button'
import { Badge, ComercialBadge } from '../components/ui/Badge'
import { Input } from '../components/ui/Input'
import { Select } from '../components/ui/Select'
import { Modal } from '../components/ui/Modal'
import { MultiSelectFilter } from '../components/ui/MultiSelectFilter'
import type { Comercial, ModoAvisos, RolComercial } from '../types/database'

/**
 * Prototipo Palermo — sección Roles (solo admins): ver usuarios, alta, baja/reactivación,
 * rol, provincias y contraseña. Rol/provincias/baja van por RLS ("gestiona admin");
 * alta y contraseña por la Edge Function `gestionar-usuarios` (necesitan la clave de servicio).
 */

type Usuario = Comercial & { provincias: string[] }
type FiltroEstado = 'todos' | 'activos' | 'baja'

const ROL_LABEL: Record<RolComercial, string> = { admin: 'Administrador', area_manager: 'Area Manager', comercial: 'Comercial' }

/** Avisos efectivos: sin ajuste guardado (null) cada rol se queda como siempre (ver notificar-obra). */
const modoAvisos = (u: Pick<Usuario, 'rol' | 'notificaciones' | 'provincias'>): ModoAvisos =>
  u.notificaciones ?? (u.rol === 'admin' ? (u.provincias.length ? 'area' : 'todas') : 'ninguna')
const MODO_POR_DEFECTO: Record<RolComercial, ModoAvisos> = { admin: 'todas', area_manager: 'area', comercial: 'ninguna' }

/**
 * Opciones de avisos por correo que tienen sentido para cada rol. Un admin con comerciales a su cargo actúa
 * también como su Area Manager: «area» = las de su equipo (si no tiene equipo, las de sus provincias).
 */
function opcionesAvisos(rol: RolComercial, tieneProvincias: boolean, tieneEquipo: boolean): [ModoAvisos, string][] {
  if (rol === 'area_manager') return [['area', 'Solo las de su equipo'], ['todas', 'Todas las obras'], ['ninguna', 'No recibe']]
  if (rol === 'comercial') return [['area', 'Las de sus provincias'], ['ninguna', 'No recibe']]
  const area: [ModoAvisos, string][] = tieneEquipo ? [['area', 'Solo las de su equipo']] : tieneProvincias ? [['area', 'Solo las de sus provincias']] : []
  return [['todas', 'Todas las obras'], ...area, ['ninguna', 'No recibe']]
}
const etiquetaAvisos = (u: Usuario, tieneEquipo: boolean) => {
  const modo = modoAvisos(u)
  if (modo === 'ninguna') return 'No'
  if (modo === 'todas') return 'Todas'
  if (u.rol === 'area_manager' || (u.rol === 'admin' && tieneEquipo)) return 'Su equipo'
  return u.rol === 'admin' && u.provincias.length === 0 ? 'Todas' : 'Sus provincias'
}

/** Hueco de esqueleto en línea: ocupa la misma línea de texto que el dato que sustituirá. */
function Hueco({ className }: { className: string }) {
  return <span className={`inline-block align-middle rounded-[4px] bg-[#EFEFEF] motion-safe:animate-pulse ${className}`} aria-hidden />
}

/** Nº de usuarios activos de la última carga: el esqueleto pinta tantas filas (la tabla no pagina). */
const FILAS_KEY = 'dk-roles-filas'
function leerFilasEsqueleto(): number {
  try { const n = Number(localStorage.getItem(FILAS_KEY)); return n > 0 ? Math.min(n, 20) : 10 } catch { return 10 }
}

/** Contraseña temporal legible: sin caracteres ambiguos (0/O, 1/l/I). */
function generarPassword(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789'
  const bytes = crypto.getRandomValues(new Uint32Array(12))
  return Array.from(bytes, b => chars[b % chars.length]).join('')
}

export function RolesPage() {
  const { isAdmin, comercial: yo, provincias: todasProvincias } = useAuth()
  const navigate = useNavigate()
  useEffect(() => { if (!isAdmin) navigate('/obras', { replace: true }) }, [isAdmin, navigate])

  const [usuarios, setUsuarios] = useState<Usuario[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [filtro, setFiltro] = useState<FiltroEstado>('activos')
  const [editando, setEditando] = useState<Usuario | null>(null)
  const [creando, setCreando] = useState(false)

  // Se incrementa para recargar tras un alta o una edición
  const [version, setVersion] = useState(0)
  const cargar = useCallback(() => setVersion(v => v + 1), [])

  useEffect(() => {
    if (!isAdmin) return
    let active = true
    Promise.all([
      supabase.from('comerciales').select('*').order('nombre'),
      supabase.from('comercial_provincias').select('comercial_id, provincia_codigo'),
    ]).then(([{ data: cs, error: e1 }, { data: cps, error: e2 }]) => {
      if (!active) return
      if (e1 || e2) { setError((e1 ?? e2)!.message); setLoading(false); return }
      const porComercial = new Map<string, string[]>()
      for (const r of cps ?? []) porComercial.set(r.comercial_id, [...(porComercial.get(r.comercial_id) ?? []), r.provincia_codigo])
      setUsuarios((cs ?? []).map(c => ({ ...c, provincias: porComercial.get(c.id) ?? [] })))
      try { localStorage.setItem(FILAS_KEY, String((cs ?? []).filter(c => c.activo).length)) } catch { /* solo afecta al esqueleto */ }
      setError(null)
      setLoading(false)
    })
    return () => { active = false }
  }, [isAdmin, version])

  const equipoDe = (amId: string) => usuarios.filter(u => u.area_manager_id === amId)
  const nombreProvincia = useMemo(() => new Map(todasProvincias.map(p => [p.codigo, p.nombre])), [todasProvincias])

  const visibles = useMemo(() => {
    const q = normalizeStr(search.trim())
    return usuarios.filter(u =>
      (filtro === 'todos' || (filtro === 'activos' ? u.activo : !u.activo)) &&
      (!q || normalizeStr(u.nombre).includes(q) || normalizeStr(u.email).includes(q))
    )
  }, [usuarios, search, filtro])

  // Cabecera compartida por la tabla y su esqueleto (así no cambia nada al llegar los datos)
  const cabeceraTabla = (
    <thead>
      <tr className="border-b border-[var(--color-border)] text-[13px] text-[var(--color-muted)]">
        <th scope="col" className="px-3 h-9 font-normal">Usuario</th>
        <th scope="col" className="px-3 h-9 font-normal">Rol</th>
        <th scope="col" className="px-3 h-9 font-normal">Provincias</th>
        <th scope="col" className="px-3 h-9 font-normal">Avisos</th>
        <th scope="col" className="px-3 h-9 font-normal">Alta</th>
        <th scope="col" className="px-3 h-9 font-normal">Estado</th>
        <th scope="col" className="px-3 h-9 font-normal"><span className="sr-only">Acciones</span></th>
      </tr>
    </thead>
  )

  const [filasEsqueleto] = useState(leerFilasEsqueleto)
  const activos = usuarios.filter(u => u.activo).length
  const conteo: Record<FiltroEstado, number> = { todos: usuarios.length, activos, baja: usuarios.length - activos }

  return (
    <Layout>
      <PageHeader
        title="Roles"
        subtitle={`${usuarios.length} usuarios · ${activos} activos`}
        action={
          <Button onClick={() => setCreando(true)} className="hidden sm:inline-flex">
            <Plus className="h-4 w-4" />
            Nuevo usuario
          </Button>
        }
      />

      <div className="flex flex-col sm:flex-row sm:items-center gap-2 mb-4">
        <div className="flex-1 min-w-0 sm:max-w-sm">
          <Input
            placeholder="Buscar por nombre o email…"
            value={search}
            onChange={e => setSearch(e.target.value)}
            leftIcon={<Search className="h-3.5 w-3.5" />}
            className="h-7"
            aria-label="Buscar usuarios"
          />
        </div>
        <div className="inline-flex rounded-[10px] bg-[#F5F5F5] p-0.5 gap-0.5 sm:ml-auto self-start" role="group" aria-label="Estado">
          {(['activos', 'baja', 'todos'] as const).map(f => (
            <button
              key={f}
              type="button"
              aria-pressed={filtro === f}
              onClick={() => setFiltro(f)}
              className={cn(
                'h-6 px-2.5 rounded-[var(--radius-md)] text-[12px] font-medium transition-colors duration-150',
                filtro === f ? 'bg-white text-[var(--color-text)] shadow-[var(--shadow-low)]' : 'text-[var(--color-muted)] hover:text-[var(--color-text)]'
              )}
            >
              {f === 'activos' ? 'Activos' : f === 'baja' ? 'De baja' : 'Todos'}
              <span className="ml-1.5 tabular-nums text-[var(--color-muted)]">{conteo[f]}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Esqueleto con la misma tabla (cabeceras reales y celdas con la forma de cada dato) */}
      {loading && (
        <div role="status" aria-live="polite" className="overflow-x-auto rounded-[var(--radius-lg)] bg-white shadow-[var(--shadow-low)]">
          <span className="sr-only">Cargando usuarios…</span>
          <table className="tabla-usuarios w-full text-left border-collapse lg:min-w-[760px]" aria-hidden>
            {cabeceraTabla}
            <tbody className="divide-y divide-[var(--color-border)]">
              {Array.from({ length: filasEsqueleto }, (_, i) => (
                <tr key={i}>
                  {/* Misma estructura que la celda real (avatar + nombre 13 px + email 12 px): misma altura de fila */}
                  <td className="px-3 py-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Hueco className="h-6 w-6 rounded-full shrink-0" />
                      <span className="min-w-0">
                        <span className="block text-[13px]"><Hueco className={['h-3 w-[120px]', 'h-3 w-[150px]', 'h-3 w-[104px]'][i % 3]} /></span>
                        <span className="block text-[12px]"><Hueco className={['h-2.5 w-[200px]', 'h-2.5 w-[230px]', 'h-2.5 w-[150px]'][i % 3]} /></span>
                      </span>
                    </div>
                  </td>
                  <td className="px-3 py-2 whitespace-nowrap"><Hueco className={i % 4 === 0 ? 'h-[18px] w-[93px] rounded-[6px]' : 'h-[18px] w-[70px] rounded-[6px]'} /></td>
                  <td className="px-3 py-2 text-[13px] max-w-[260px]"><Hueco className={['h-3 w-[236px]', 'h-3 w-[120px]', 'h-3 w-[200px]'][i % 3]} /></td>
                  <td className="px-3 py-2 text-[13px] whitespace-nowrap"><Hueco className="h-3 w-[56px]" /></td>
                  <td className="px-3 py-2 text-[13px] whitespace-nowrap"><Hueco className="h-3 w-[77px]" /></td>
                  <td className="px-3 py-2 whitespace-nowrap"><Hueco className="h-3 w-12" /></td>
                  <td className="px-3 py-2 text-right"><Hueco className="h-7 w-[72px] rounded-[8px]" /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {!loading && error && (
        <div className="flex items-center gap-2 rounded-[var(--radius-lg)] bg-[var(--color-error-bg)] px-4 py-3 text-[13px] text-[var(--color-error-em)]">
          <AlertTriangle className="h-4 w-4 shrink-0" /> {error}
        </div>
      )}
      {!loading && !error && visibles.length === 0 && (
        <EmptyState icon={Users} title="Sin usuarios" description={search ? 'Prueba con otro nombre o email.' : 'No hay usuarios en este estado.'} />
      )}

      {!loading && !error && visibles.length > 0 && (
        <div className="overflow-x-auto rounded-[var(--radius-lg)] bg-white shadow-[var(--shadow-low)]">
          <table className="tabla-usuarios w-full text-left border-collapse lg:min-w-[760px]">
            {cabeceraTabla}
            <tbody className="divide-y divide-[var(--color-border)]">
              {visibles.map(u => {
                const nombresProv = u.provincias.map(c => nombreProvincia.get(c) ?? c)
                return (
                  <tr key={u.id} className={cn('hover:bg-[var(--color-bg)] transition-colors', !u.activo && 'text-[var(--color-muted)]')}>
                    <td className="px-3 py-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={cn('h-6 w-6 rounded-full grid place-items-center text-[11px] font-medium text-white shrink-0', !u.activo && 'opacity-40')}
                          style={{ background: colorDeComercial(u) }}
                          aria-hidden
                        >
                          {u.nombre.split(/\s+/).filter(Boolean).slice(0, 2).map(p => p[0]?.toUpperCase()).join('')}
                        </span>
                        <span className="min-w-0">
                          <span className="block text-[13px] font-medium text-[var(--color-text)] truncate">
                            {u.nombre}{u.id === yo?.id && <span className="font-normal text-[var(--color-muted)]"> (tú)</span>}
                          </span>
                          <span className="block text-[12px] text-[var(--color-muted)] truncate">{u.email}</span>
                        </span>
                      </div>
                    </td>
                    <td className="px-3 py-2 whitespace-nowrap">
                      <Badge variant={u.rol === 'admin' ? 'primary' : 'default'}>{ROL_LABEL[u.rol]}</Badge>
                      {(u.rol === 'area_manager' || equipoDe(u.id).length > 0) && (
                        <span className="ml-1.5 text-[12px] text-[var(--color-muted)] tabular-nums">· {equipoDe(u.id).length} comerciales</span>
                      )}
                    </td>
                    <td data-rotulo="Provincias" className="px-3 py-2 text-[13px] max-w-[260px]">
                      {u.rol === 'admin'
                        ? <span className="text-[var(--color-muted)]">Todas</span>
                        : nombresProv.length === 0
                          ? <span className="text-[var(--color-warning-em)]">Sin asignar</span>
                          : <span className="block truncate" title={nombresProv.join(', ')}>{nombresProv.join(', ')}</span>}
                    </td>
                    <td data-rotulo="Avisos" className={cn('px-3 py-2 text-[13px] whitespace-nowrap', modoAvisos(u) === 'ninguna' && 'text-[var(--color-muted)]')}>{etiquetaAvisos(u, equipoDe(u.id).length > 0)}</td>
                    <td data-rotulo="Alta" className="px-3 py-2 text-[13px] whitespace-nowrap tabular-nums">{formatDate(u.creado_en)}</td>
                    <td className="px-3 py-2 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[var(--color-text)]">
                        <span className="h-1.5 w-1.5 rounded-full" style={{ background: u.activo ? 'var(--color-success)' : 'var(--color-disabled)' }} />
                        {u.activo ? 'Activo' : 'De baja'}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-right">
                      <Button variant="ghost" size="sm" onClick={() => setEditando(u)} aria-label={`Editar ${u.nombre}`}>
                        <Pencil className="h-3.5 w-3.5" /> Editar
                      </Button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      <BotonFlotante label="Nuevo usuario" onClick={() => setCreando(true)} />

      {creando && (
        <NuevoUsuarioModal
          provincias={todasProvincias}
          onClose={() => setCreando(false)}
          onCreated={cargar}
        />
      )}
      {editando && (
        <EditarUsuarioModal
          usuario={editando}
          esYo={editando.id === yo?.id}
          provincias={todasProvincias}
          usuarios={usuarios}
          onClose={() => setEditando(null)}
          onSaved={() => { setEditando(null); cargar() }}
        />
      )}
    </Layout>
  )
}

/* ───────────────────────── Campos compartidos ───────────────────────── */

function ProvinciasField({ provincias, selected, onChange }: {
  provincias: { codigo: string; nombre: string }[]
  selected: Set<string>
  onChange: (next: Set<string>) => void
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-[13px] font-medium text-[var(--color-text)]">Provincias</span>
      <MultiSelectFilter
        options={provincias.map(p => ({ id: p.codigo, nombre: p.nombre }))}
        selected={selected}
        onChange={onChange}
        titulo="Provincias"
        labelTodos="Ninguna asignada"
        nounSingular="provincia"
        nounPlural="provincias"
        searchPlaceholder="Buscar provincia…"
      />
      <p className="text-[12px] text-[var(--color-muted)]">Verá y podrá registrar obras de estas provincias.</p>
    </div>
  )
}

function PasswordField({ value, onChange, id }: { value: string; onChange: (v: string) => void; id: string }) {
  const [copiado, setCopiado] = useState(false)
  const copiar = async () => {
    try { await navigator.clipboard.writeText(value); setCopiado(true); setTimeout(() => setCopiado(false), 1500) } catch { /* sin permiso: el texto sigue visible para copiarlo a mano */ }
  }
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-[13px] font-medium text-[var(--color-text)]">Contraseña temporal</label>
      <div className="flex gap-2">
        <div className="flex-1 min-w-0">
          <Input id={id} value={value} onChange={e => onChange(e.target.value)} className="font-mono" autoComplete="new-password" />
        </div>
        <Button type="button" variant="secondary" className="h-8" onClick={() => onChange(generarPassword())}>Generar</Button>
        <Button type="button" variant="secondary" className="h-8 w-8 px-0" onClick={copiar} aria-label="Copiar contraseña" disabled={!value}>
          {copiado ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
        </Button>
      </div>
      <p className="text-[12px] text-[var(--color-muted)]">Mínimo 8 caracteres. Compártela con el usuario por un canal privado.</p>
    </div>
  )
}

/* ───────────────────────── Alta ───────────────────────── */

function NuevoUsuarioModal({ provincias, onClose, onCreated }: {
  provincias: { codigo: string; nombre: string }[]
  onClose: () => void
  onCreated: () => void
}) {
  const [nombre, setNombre] = useState('')
  const [email, setEmail] = useState('')
  const [rol, setRol] = useState<RolComercial>('comercial')
  const [provSel, setProvSel] = useState<Set<string>>(new Set())
  const [password, setPassword] = useState(() => generarPassword())
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [creado, setCreado] = useState(false)

  const crear = async () => {
    setError(null)
    if (!nombre.trim()) return setError('Falta el nombre.')
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setError('El email no es válido.')
    if (password.length < 8) return setError('La contraseña debe tener al menos 8 caracteres.')
    setSaving(true)
    const msg = await crearUsuario({ nombre: nombre.trim(), email: email.trim(), rol, password, provincias: rol !== 'admin' ? [...provSel] : [] })
    setSaving(false)
    if (msg) {
      avisar('error', 'No se pudo crear el usuario', msg)
      return setError(msg)
    }
    avisar('ok', 'Usuario creado', nombre.trim())
    setCreado(true)
    onCreated()
  }

  if (creado) {
    return (
      <Modal title="Usuario creado" onClose={onClose} footer={<Button onClick={onClose}>Hecho</Button>}>
        <div className="flex flex-col gap-4">
          <p className="text-[13px] text-[var(--color-text)]">
            <strong className="font-medium">{nombre}</strong> ya puede entrar con <span className="font-mono">{email.trim().toLowerCase()}</span> y esta contraseña. Recomiéndale cambiarla.
          </p>
          <PasswordField id="pw-creado" value={password} onChange={() => {}} />
        </div>
      </Modal>
    )
  }

  return (
    <Modal
      title="Nuevo usuario"
      onClose={onClose}
      footer={<>
        <Button variant="ghost" onClick={onClose}>Cancelar</Button>
        <Button onClick={crear} loading={saving}>Crear usuario</Button>
      </>}
    >
      <form className="flex flex-col gap-4" onSubmit={e => { e.preventDefault(); void crear() }}>
        <Input id="nu-nombre" label="Nombre" value={nombre} onChange={e => setNombre(e.target.value)} required autoFocus />
        <Input id="nu-email" label="Email" type="email" value={email} onChange={e => setEmail(e.target.value)} required />
        <Select id="nu-rol" label="Rol" value={rol} onChange={e => setRol(e.target.value as RolComercial)}>
          <option value="comercial">Comercial — ve y registra obras de sus provincias</option>
          <option value="area_manager">Area Manager — además ve las obras de su equipo</option>
          <option value="admin">Administrador — ve todo y gestiona usuarios</option>
        </Select>
        {rol !== 'admin' && <ProvinciasField provincias={provincias} selected={provSel} onChange={setProvSel} />}
        <PasswordField id="nu-password" value={password} onChange={setPassword} />
        {error && <p className="text-[13px] text-[var(--color-error-em)]" role="alert">{error}</p>}
      </form>
    </Modal>
  )
}

/* ───────────────────────── Edición, baja y contraseña ───────────────────────── */

function EditarUsuarioModal({ usuario, esYo, provincias, usuarios, onClose, onSaved }: {
  usuario: Usuario
  esYo: boolean
  provincias: { codigo: string; nombre: string }[]
  usuarios: Usuario[]
  onClose: () => void
  onSaved: () => void
}) {
  const [nombre, setNombre] = useState(usuario.nombre)
  const [rol, setRol] = useState<RolComercial>(usuario.rol)
  const [provSel, setProvSel] = useState<Set<string>>(new Set(usuario.provincias))
  const [activo, setActivo] = useState(usuario.activo)
  const equipoAntes = useMemo(() => new Set(usuarios.filter(u => u.area_manager_id === usuario.id).map(u => u.id)), [usuarios, usuario.id])
  const [equipo, setEquipo] = useState<Set<string>>(equipoAntes)
  const [avisos, setAvisos] = useState<ModoAvisos>(modoAvisos(usuario))
  const cambiarEquipo = (nuevo: Set<string>) => {
    setEquipo(nuevo)
    // Admin que se queda sin equipo ni provincias: «solo las de su equipo» deja de existir
    if (rol === 'admin' && nuevo.size === 0 && usuario.provincias.length === 0 && avisos === 'area') setAvisos('todas')
  }
  const cambiarRol = (r: RolComercial) => {
    setRol(r)
    setAvisos(r === usuario.rol ? modoAvisos(usuario) : MODO_POR_DEFECTO[r]) // al cambiar de rol, sus avisos habituales
  }
  const [confirmBaja, setConfirmBaja] = useState(false)
  const [nuevaPassword, setNuevaPassword] = useState<string | null>(null)
  const [pwMsg, setPwMsg] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const guardar = async () => {
    setError(null)
    if (!nombre.trim()) return setError('Falta el nombre.')
    setSaving(true)
    try {
      const cambios: Partial<Comercial> = { nombre: nombre.trim(), rol, activo }
      // Equipo: Area Managers y admins pueden tenerlo; un comercial no
      const equipoDespues = rol !== 'comercial' ? equipo : new Set<string>()
      // Sin tocar el ajuste se queda en null (lo de siempre). Un admin con equipo lo guarda siempre, para que
      // «Solo las de su equipo» signifique eso y no el comportamiento antiguo por provincias
      if (avisos !== modoAvisos(usuario) || rol !== usuario.rol || (rol === 'admin' && equipoDespues.size > 0)) cambios.notificaciones = avisos
      // Al dejar de ser admin sin color de identidad, asignarle el siguiente libre de la paleta (como en el alta)
      if (rol !== 'admin' && !usuario.color) {
        const { data } = await (supabase.rpc as unknown as (fn: string) => Promise<{ data: string | null }>)('siguiente_color_comercial')
        if (data) cambios.color = data
      }
      const { error: e1 } = await supabase.from('comerciales').update(cambios).eq('id', usuario.id)
      if (e1) throw e1

      const antes = new Set(usuario.provincias)
      const despues = rol !== 'admin' ? provSel : new Set<string>()
      const quitar = [...antes].filter(c => !despues.has(c))
      const poner = [...despues].filter(c => !antes.has(c))
      if (quitar.length) {
        const { error: e2 } = await supabase.from('comercial_provincias').delete().eq('comercial_id', usuario.id).in('provincia_codigo', quitar)
        if (e2) throw e2
      }
      if (poner.length) {
        const { error: e3 } = await supabase.from('comercial_provincias').insert(poner.map(provincia_codigo => ({ comercial_id: usuario.id, provincia_codigo })))
        if (e3) throw e3
      }

      // Si pasa a comercial, se queda sin equipo
      const sacar = [...equipoAntes].filter(id => !equipoDespues.has(id))
      const meter = [...equipoDespues].filter(id => !equipoAntes.has(id))
      if (sacar.length) {
        const { error: e4 } = await supabase.from('comerciales').update({ area_manager_id: null }).in('id', sacar)
        if (e4) throw e4
      }
      if (meter.length) {
        const { error: e5 } = await supabase.from('comerciales').update({ area_manager_id: usuario.id }).in('id', meter)
        if (e5) throw e5
      }
      avisar('ok', usuario.activo && !activo ? 'Usuario dado de baja' : !usuario.activo && activo ? 'Usuario reactivado' : 'Cambios guardados', nombre.trim())
      onSaved()
    } catch (e) {
      const msg = e instanceof Error ? e.message : String((e as { message?: string })?.message ?? e)
      avisar('error', 'No se pudieron guardar los cambios', msg)
      setError(msg)
    } finally {
      setSaving(false)
    }
  }

  const cambiarPassword = async () => {
    if (!nuevaPassword || nuevaPassword.length < 8) return setPwMsg('Mínimo 8 caracteres.')
    setPwMsg(null)
    const fallo = await ponerPassword(usuario, nuevaPassword)
    const msg = fallo ?? 'Contraseña cambiada. Compártela con el usuario.'
    if (fallo) avisar('error', 'No se pudo cambiar la contraseña', msg)
    else avisar('ok', 'Contraseña cambiada', usuario.nombre)
    setPwMsg(msg)
  }

  return (
    <Modal
      title={`Editar ${usuario.nombre}`}
      onClose={onClose}
      panelClassName="max-w-lg"
      footer={<>
        <Button variant="ghost" onClick={onClose}>Cancelar</Button>
        <Button onClick={guardar} loading={saving}>Guardar cambios</Button>
      </>}
    >
      <div className="flex flex-col gap-4">
        <div className="flex items-center gap-2 text-[13px] text-[var(--color-muted)]">
          <ComercialBadge nombre={usuario.nombre} rol={usuario.rol} color={usuario.color} />
          <span className="truncate">{usuario.email}</span>
        </div>
        <Input id="ed-nombre" label="Nombre" value={nombre} onChange={e => setNombre(e.target.value)} required />
        <Select
          id="ed-rol"
          label="Rol"
          value={rol}
          onChange={e => cambiarRol(e.target.value as RolComercial)}
          disabled={esYo}
          hint={esYo ? 'No puedes quitarte a ti mismo el rol de administrador.' : undefined}
        >
          <option value="comercial">Comercial</option>
          <option value="area_manager">Area Manager</option>
          <option value="admin">Administrador</option>
        </Select>
        {rol !== 'admin' && <ProvinciasField provincias={provincias} selected={provSel} onChange={setProvSel} />}
        {rol !== 'comercial' && (
          <div className="flex flex-col gap-1.5">
            <span className="text-[13px] font-medium text-[var(--color-text)]">
              Comerciales a su cargo{rol === 'admin' && <span className="font-normal text-[var(--color-muted)]"> · opcional</span>}
            </span>
            <MultiSelectFilter
              options={usuarios
                .filter(u => u.rol === 'comercial' && u.id !== usuario.id && (u.activo || equipoAntes.has(u.id)))
                .map(u => {
                  const otroAm = u.area_manager_id && u.area_manager_id !== usuario.id ? usuarios.find(a => a.id === u.area_manager_id) : undefined
                  return { id: u.id, nombre: u.nombre, color: colorDeComercial(u), meta: otroAm ? `con ${otroAm.nombre}` : undefined }
                })}
              selected={equipo}
              onChange={cambiarEquipo}
              titulo="Comerciales"
              labelTodos="Ninguno asignado"
              nounSingular="comercial"
              nounPlural="comerciales"
              searchPlaceholder="Buscar comercial…"
            />
            <p className="text-[12px] text-[var(--color-muted)]">
              {rol === 'admin'
                ? 'Sigue viéndolo todo, y además lleva este equipo: aparece como su zona en Analíticas y puede recibir solo sus avisos.'
                : 'Verá todas sus obras.'}{' '}
              Un comercial solo puede tener un responsable: si ya tenía otro, pasa a este.
            </p>
          </div>
        )}
        <Select
          id="ed-avisos"
          label="Avisos de obras nuevas por correo"
          value={avisos}
          onChange={e => setAvisos(e.target.value as ModoAvisos)}
        >
          {opcionesAvisos(rol, usuario.provincias.length > 0, equipo.size > 0).map(([m, label]) => <option key={m} value={m}>{label}</option>)}
        </Select>

        {/* Contraseña */}
        <div className="flex flex-col gap-2 pt-4 border-t border-[var(--color-border)]">
          {nuevaPassword === null ? (
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[13px] font-medium text-[var(--color-text)]">Contraseña</p>
                <p className="text-[12px] text-[var(--color-muted)]">Pon una temporal si el usuario la ha olvidado.</p>
              </div>
              <Button variant="secondary" onClick={() => setNuevaPassword(generarPassword())}>
                <KeyRound className="h-3.5 w-3.5" /> Cambiar
              </Button>
            </div>
          ) : (
            <>
              <PasswordField id="ed-password" value={nuevaPassword} onChange={setNuevaPassword} />
              <div className="flex items-center gap-2">
                <Button variant="secondary" onClick={cambiarPassword}>Aplicar contraseña</Button>
                <Button variant="ghost" onClick={() => { setNuevaPassword(null); setPwMsg(null) }}>Cancelar</Button>
              </div>
              {pwMsg && <p className="text-[12px] text-[var(--color-muted)]" role="status">{pwMsg}</p>}
            </>
          )}
        </div>

        {/* Baja / reactivación */}
        <div className="flex flex-col gap-2 pt-4 border-t border-[var(--color-border)]">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[13px] font-medium text-[var(--color-text)]">{activo ? 'Usuario activo' : 'Usuario de baja'}</p>
              <p className="text-[12px] text-[var(--color-muted)]">
                {activo ? 'De baja no puede entrar. Sus obras y visitas se conservan.' : 'Al reactivarlo podrá volver a entrar con su contraseña.'}
              </p>
            </div>
            {activo ? (
              <Button variant="ghost" className="text-[var(--color-error)] hover:bg-[var(--color-error-bg)]" onClick={() => setConfirmBaja(true)} disabled={esYo}>
                <UserCog className="h-3.5 w-3.5" /> Dar de baja
              </Button>
            ) : (
              <Button variant="secondary" onClick={() => setActivo(true)}>Reactivar</Button>
            )}
          </div>
          {esYo && <p className="text-[12px] text-[var(--color-muted)]">No puedes darte de baja a ti mismo.</p>}
          {confirmBaja && activo && (
            <div className="rounded-[var(--radius-lg)] bg-[var(--color-error-bg)] p-3 flex flex-col gap-2">
              <p className="text-[13px] text-[var(--color-error-em)]">
                {usuario.nombre} no podrá entrar en la app. Se aplica al pulsar «Guardar cambios».
              </p>
              <div className="flex gap-2">
                <Button size="sm" variant="danger" onClick={() => { setActivo(false); setConfirmBaja(false) }}>Confirmar baja</Button>
                <Button size="sm" variant="ghost" onClick={() => setConfirmBaja(false)}>Cancelar</Button>
              </div>
            </div>
          )}
        </div>

        {error && <p className="text-[13px] text-[var(--color-error-em)]" role="alert">{error}</p>}
      </div>
    </Modal>
  )
}
