// Copia los datos de obras de Supabase (producción, SOLO LECTURA) a Neon (prototipo).
// Lee SUPABASE_DB_URL y DATABASE_URL_UNPOOLED del .env del prototipo. Uso, desde prototipo-palermo: node neon/copiar-datos.mjs (REEMPLAZA los datos de Neon)
import fs from 'node:fs'
import pg from 'pg'

const ENV = new URL('../.env', import.meta.url)
const env = Object.fromEntries(fs.readFileSync(ENV, 'utf8').split('\n').filter(l => l.includes('=')).map(l => {
  const i = l.indexOf('='); return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^"|"$/g, '')]
}))
if (!env.SUPABASE_DB_URL) { console.error('Falta SUPABASE_DB_URL en el .env del prototipo'); process.exit(1) }

const origen = new pg.Client({ connectionString: env.SUPABASE_DB_URL })
const destino = new pg.Client({ connectionString: env.DATABASE_URL_UNPOOLED })
await origen.connect()
await destino.connect()

// Supabase: sesión de solo lectura, cualquier escritura fallaría en la propia base
await origen.query('set session characteristics as transaction read only')
await origen.query('begin read only')

const TABLAS = ['provincias', 'comerciales', 'comercial_provincias', 'obras', 'visitas']
// Ojo: al vaciar comerciales en cascada también se vacían empresas y contactos (creado_por); se rehacen al final
try {
  await destino.query('begin')
  await destino.query(`truncate ${[...TABLAS].reverse().map(t => 'public.' + t).join(', ')} cascade`)
  // Sin disparadores durante la carga (fecha_visita y protección de campos ya vienen calculados)
  await destino.query('alter table public.obras disable trigger trg_obras_proteger')
  await destino.query('alter table public.visitas disable trigger trg_sync_fecha_visita')
  for (const t of TABLAS) {
    const { rows } = await origen.query(`select * from public.${t}`)
    if (!rows.length) { console.log(`${t}: 0`); continue }
    const cols = Object.keys(rows[0])
    // comerciales.area_manager_id apunta a la misma tabla: se carga después
    const colsCarga = t === 'comerciales' ? cols.filter(c => c !== 'area_manager_id') : cols
    for (const r of rows) {
      const vals = colsCarga.map(c => (r[c] !== null && typeof r[c] === 'object' && !(r[c] instanceof Date) ? JSON.stringify(r[c]) : r[c]))
      await destino.query(
        `insert into public.${t} (${colsCarga.map(c => `"${c}"`).join(', ')}) values (${colsCarga.map((_, i) => `$${i + 1}`).join(', ')})`,
        vals,
      )
    }
    if (t === 'comerciales') {
      for (const r of rows.filter(r => r.area_manager_id)) {
        await destino.query('update public.comerciales set area_manager_id = $1 where id = $2', [r.area_manager_id, r.id])
      }
    }
    console.log(`${t}: ${rows.length}`)
  }
  const { rows: [{ last_value }] } = await origen.query('select last_value from public.obras_ref_seq')
  await destino.query('select setval($1, $2)', ['public.obras_ref_seq', last_value])
  console.log(`obras_ref_seq: ${last_value}`)
  await destino.query('alter table public.obras enable trigger trg_obras_proteger')
  await destino.query('alter table public.visitas enable trigger trg_sync_fecha_visita')
  // El directorio (empresas y contactos) se rehace a partir del texto de las obras copiadas (neon/0003)
  await destino.query('select public.rellenar_directorio()')
  console.log('directorio: reconstruido')
  await destino.query('commit')
} catch (e) {
  await destino.query('rollback')
  console.error('ERROR (Neon sin cambios):', e.message)
  process.exitCode = 1
} finally {
  await origen.query('rollback')
  await origen.end()
  await destino.end()
}
