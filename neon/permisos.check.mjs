// Comprueba neon/0004 y 0005 contra la base del prototipo. Todo va en transacciones que se deshacen: no cambia ningún dato.
// Uso, desde prototipo-palermo: node neon/permisos.check.mjs   (con --migrar aplica antes 0005 dentro de cada prueba, sin guardarla)
import assert from 'node:assert/strict'
import fs from 'node:fs'
import pg from 'pg'

const env = Object.fromEntries(fs.readFileSync(new URL('../.env', import.meta.url), 'utf8').split('\n').filter(l => l.includes('=')).map(l => {
  const i = l.indexOf('='); return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^"|"$/g, '')]
}))
const c = new pg.Client({ connectionString: env.DATABASE_URL_UNPOOLED })
await c.connect()
const migracion = process.argv.includes('--migrar') ? fs.readFileSync(new URL('./0005_unificar_contactos.sql', import.meta.url), 'utf8') : null

const filas = async (sql, p) => (await c.query(sql, p)).rows
const uno = async (sql, p) => Object.values((await filas(sql, p))[0])[0]
const comoUsuario = async id => {
  await c.query("select set_config('request.jwt.claims', $1, true)", [JSON.stringify({ sub: id, role: 'authenticated' })])
  await c.query('set local role authenticated')
}
async function prueba(nombre, fn) {
  await c.query('begin')
  try { if (migracion) await c.query(migracion); await fn(); console.log('ok  ', nombre) }
  catch (e) { console.error('FALLA', nombre, '—', e.message); process.exitCode = 1 }
  finally { await c.query('rollback') }
}

const autor = await uno("select comercial_id from obras o join comerciales c on c.id = o.comercial_id where c.rol = 'comercial' and c.activo group by 1 order by count(*) desc limit 1")
const cuenta = (await filas(`select c.id from comerciales c join neon_auth."user" u on u.id = c.id where c.rol = 'admin' limit 1`))[0].id
const rolNeon = () => uno('select role from neon_auth."user" where id = $1', [cuenta])
const TABLAS = ['comerciales', 'comercial_provincias', 'obras', 'visitas', 'empresas', 'contactos']

await prueba('comercial activo: sigue viendo y editando lo suyo', async () => {
  await comoUsuario(autor)
  for (const t of TABLAS) assert.ok(Number(await uno(`select count(*) from ${t}`)) > 0, t)
  assert.ok((await c.query('update obras set notas = notas where comercial_id = $1', [autor])).rowCount > 0)
})
await prueba('comercial de baja: ni ve, ni edita, ni crea', async () => {
  await c.query('update comerciales set activo = false where id = $1', [autor])
  await comoUsuario(autor)
  for (const t of TABLAS) assert.equal(Number(await uno(`select count(*) from ${t}`)), 0, t)
  assert.equal((await c.query('update obras set notas = notas')).rowCount, 0)
  await assert.rejects(c.query("insert into empresas (nombre) values ('zz prueba')"), /row-level security/)
})
await prueba('quitar el rol o dar de baja a un admin le quita el de Neon Auth', async () => {
  await c.query("update comerciales set rol = 'comercial' where id = $1", [cuenta])
  assert.equal(await rolNeon(), 'user')
  await c.query("update comerciales set rol = 'admin' where id = $1", [cuenta])
  assert.equal(await rolNeon(), 'admin')
  await c.query('update comerciales set activo = false where id = $1', [cuenta])
  assert.equal(await rolNeon(), 'user')
})
await prueba('un admin cambia el rol desde la app (con sus permisos)', async () => {
  await comoUsuario(cuenta)
  assert.equal((await c.query("update comerciales set rol = 'area_manager' where id = $1", [cuenta])).rowCount, 1)
  await c.query('reset role')
  assert.equal(await rolNeon(), 'user')
})
await prueba('enlazar la cuenta de un admin le da el rol en Neon Auth', async () => {
  await c.query("select set_config('app.vinculando_cuenta', '1', true)")
  await c.query('update comerciales set id = gen_random_uuid() where id = $1', [cuenta])
  await c.query(`update neon_auth."user" set role = 'user' where id = $1`, [cuenta])
  await comoUsuario(cuenta)
  await c.query('select vincular_mi_cuenta()')
  assert.equal(await uno('select rol from comerciales where id = $1', [cuenta]), 'admin')
  await c.query('reset role')
  assert.equal(await rolNeon(), 'admin')
})
await prueba('renombrar como comercial cambia también las obras de otros', async () => {
  const emp = await uno('select constructora_id from obras where constructora_id is not null and comercial_id <> $1 limit 1', [autor])
  const con = await uno('select jefe_id from obras where jefe_id is not null and comercial_id <> $1 limit 1', [autor])
  await c.query('update empresas set creado_por = $1 where id = $2', [autor, emp])
  await c.query('update contactos set creado_por = $1 where id = $2', [autor, con])
  await comoUsuario(autor)
  await c.query("update empresas set nombre = 'ZZ Prueba' where id = $1", [emp])
  await c.query("update contactos set nombre = 'ZZ Persona', telefono = '600 000 000', email = null where id = $1", [con])
  await c.query('reset role')
  assert.equal(Number(await uno("select count(*) from obras where constructora_id = $1 and constructora <> 'ZZ Prueba'", [emp])), 0)
  assert.equal(Number(await uno("select count(*) from obras where jefe_id = $1 and (jefe_obra, contacto) is distinct from ('ZZ Persona', '600 000 000')", [con])), 0)
})
await prueba('unificar dos contactos: obras, teléfono y correo pasan al que se queda', async () => {
  const [queda, quita] = (await filas('select jefe_id from obras where jefe_id is not null group by 1 order by count(*) desc limit 2')).map(f => f.jefe_id)
  const total = Number(await uno('select count(*) from obras where jefe_id in ($1, $2)', [queda, quita]))
  await c.query("update contactos set nombre = 'ZZ Queda', telefono = '600 000 001', email = null where id = $1", [queda])
  await c.query("update contactos set telefono = '600 000 002', email = 'zz@ejemplo.es' where id = $1", [quita])
  await comoUsuario(cuenta)
  await c.query('select unificar_contactos($1, $2)', [queda, quita])
  await c.query('reset role')
  assert.equal(Number(await uno("select count(*) from obras where jefe_id = $1 and jefe_obra = 'ZZ Queda' and contacto = '600 000 001 · zz@ejemplo.es'", [queda])), total)
  assert.equal(Number(await uno('select count(*) from contactos where id = $1', [quita])), 0)
})
await prueba('unificar un contacto consigo mismo: no se borra', async () => {
  const id = await uno('select id from contactos limit 1')
  await comoUsuario(cuenta)
  await assert.rejects(c.query('select unificar_contactos($1, $1)', [id]), /dos contactos distintos/)
})
await prueba('unificar contactos: solo admins', async () => {
  const [a, b] = (await filas('select id from contactos limit 2')).map(f => f.id)
  await comoUsuario(autor)
  await assert.rejects(c.query('select unificar_contactos($1, $2)', [a, b]), /Solo los administradores/)
})
await c.end()
