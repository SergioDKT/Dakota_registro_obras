// node src/lib/direccionPantalla.check.mjs
import assert from 'node:assert/strict'
import { ladoDeEntrada } from './direccionPantalla.ts'

const barra = ['/obras', '/mapa', '/directorio', '/admin', '/roles']
const historial = []
let i = -1
const ir = ruta => { historial.length = ++i; historial.push({ key: `${ruta}#${Math.random()}`, pathname: ruta, idx: i }); return ladoDeEntrada(barra, historial[i], 'PUSH') }
const mover = n => { i += n; return ladoDeEntrada(barra, historial[i], 'POP') }

ir('/obras')
// Todas las parejas de la barra, en los dos sentidos, y atrás/adelante
for (const a of barra) for (const b of barra) {
  if (a === b) continue
  ir(a)
  const ida = barra.indexOf(b) > barra.indexOf(a) ? 'derecha' : 'izquierda'
  const vuelta = ida === 'derecha' ? 'izquierda' : 'derecha'
  assert.equal(ir(b), ida, `${a} → ${b}`)
  assert.equal(mover(-1), vuelta, `atrás de ${b} a ${a}`)
  assert.equal(mover(1), ida, `adelante de ${a} a ${b}`)
}
// Fichas: entran por la derecha aunque su sección esté a la izquierda; volver, por la izquierda
ir('/mapa'); assert.equal(ir('/obras/1'), 'derecha'); assert.equal(mover(-1), 'izquierda')
ir('/directorio/duplicados'); assert.equal(ir('/directorio'), 'izquierda')
// De una ficha a otra sección por la barra, y atrás
ir('/directorio/empresas/1'); assert.equal(ir('/obras'), 'izquierda'); assert.equal(mover(-1), 'derecha')
// Repintar la misma pantalla no cambia nada
assert.equal(ladoDeEntrada(barra, historial[i], 'POP'), 'derecha')
console.log('ok')
