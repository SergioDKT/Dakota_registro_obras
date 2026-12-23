// Prototipo en Neon: crea la primera cuenta (la del administrador) en Neon Auth.
// Pide email y contraseña en la terminal (la contraseña no se ve ni se guarda) y da de alta la cuenta.
// Uso, desde la carpeta prototipo-palermo:  node scripts/crear-admin.mjs
// Al entrar en el prototipo con esa cuenta se enlaza con su ficha de comercial (por email) y recibe permisos de admin.
import fs from 'node:fs'
import readline from 'node:readline'

const env = Object.fromEntries(fs.readFileSync(new URL('../.env', import.meta.url), 'utf8').split('\n').filter(l => l.includes('=')).map(l => {
  const i = l.indexOf('='); return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^"|"$/g, '')]
}))
const authUrl = env.VITE_NEON_AUTH_URL
if (!authUrl) { console.error('Falta VITE_NEON_AUTH_URL en .env'); process.exit(1) }

const rl = readline.createInterface({ input: process.stdin, output: process.stdout })
const preguntar = (q, oculto = false) => new Promise(res => {
  rl.question(q, r => { if (oculto) process.stdout.write('\n'); res(r.trim()) })
  if (oculto) rl._writeToOutput = () => {} // no mostrar lo que se escribe
})

const email = await preguntar('Email: ')
const nombre = await preguntar('Nombre: ')
const password = await preguntar('Contraseña (no se verá al escribir): ', true)
rl.close()
if (password.length < 8) { console.error('La contraseña debe tener al menos 8 caracteres.'); process.exit(1) }

const res = await fetch(`${authUrl}/sign-up/email`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', Origin: 'http://localhost:5180' },
  body: JSON.stringify({ email, password, name: nombre || email }),
})
const cuerpo = await res.json().catch(() => ({}))
if (!res.ok) { console.error('No se pudo crear la cuenta:', cuerpo?.message ?? res.status); process.exit(1) }
console.log(`Cuenta creada para ${email}. Ya puedes entrar en el prototipo con ella.`)
