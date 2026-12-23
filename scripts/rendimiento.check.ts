// Comprobación del cálculo de «Analíticas › Comerciales». Ejecutar: node scripts/rendimiento.check.ts
import assert from 'node:assert/strict'
import { calcularRendimiento, atendida, cierre, calidad, visitasDocumentadas } from '../src/lib/rendimiento.ts'
const ahora = Date.parse('2026-11-19T12:00:00Z')
const dias = (n: number) => new Date(ahora - n * 864e5).toISOString()
const fecha = (n: number) => dias(n).slice(0, 10)
const r = calcularRendimiento({
  comerciales: [
    { id: 'am', nombre: 'Ana', rol: 'area_manager', color: '#1', activo: true, area_manager_id: null },
    { id: 'a', nombre: 'Alba', rol: 'comercial', color: '#2', activo: true, area_manager_id: 'am' },
    { id: 'b', nombre: 'Bea', rol: 'comercial', color: '#3', activo: true, area_manager_id: null },
    { id: 'c', nombre: 'Cris', rol: 'comercial', color: '#4', activo: true, area_manager_id: null },
    { id: 'x', nombre: 'Admin', rol: 'admin', color: '#5', activo: true, area_manager_id: null },
    { id: 'd', nombre: 'Dani', rol: 'comercial', color: '#7', activo: true, area_manager_id: 'x' },
    { id: 'y', nombre: 'Baja', rol: 'comercial', color: '#6', activo: false, area_manager_id: null },
  ],
  provincias: [{ comercial_id: 'b', provincia_codigo: '41' }, { comercial_id: 'b', provincia_codigo: '11' }, { comercial_id: 'b', provincia_codigo: '46' }],
  obras: [
    { comercial_id: 'a', creado_en: dias(2), estado_registro: 'activa', fecha_visita: fecha(10), contacto: 'x', promotora: null, foto_url: null, notas: 'n', estado_obra: 'en_ejecucion' },
    { comercial_id: 'a', creado_en: dias(100), estado_registro: 'activa', fecha_visita: fecha(90), contacto: '', promotora: null, foto_url: null, notas: null, estado_obra: null },
    { comercial_id: 'a', creado_en: dias(50), estado_registro: 'ganada', fecha_visita: null, contacto: null, promotora: null, foto_url: null, notas: null, estado_obra: null },
    { comercial_id: 'b', creado_en: dias(40), estado_registro: 'perdida', fecha_visita: null, contacto: null, promotora: null, foto_url: null, notas: null, estado_obra: null },
    { comercial_id: 'x', creado_en: dias(1), estado_registro: 'activa', fecha_visita: null, contacto: null, promotora: null, foto_url: null, notas: null, estado_obra: null },
  ],
  visitas: [
    { comercial_id: 'a', fecha: fecha(5), resultado: 'ok' },
    { comercial_id: 'a', fecha: fecha(6), resultado: ' ' },
    { comercial_id: 'a', fecha: fecha(200), resultado: 'vieja' },
  ],
}, { inicio: ahora - 84 * 864e5, fin: ahora }, ahora)

assert.equal(r.personas.length, 5, 'sin admins ni bajas')
const p = Object.fromEntries(r.personas.map(x => [x.id, x]))
assert.equal(p.a.zonaId, 'am:am'); assert.equal(p.am.zonaId, 'am:am')
assert.equal(p.b.zonaId, 'cc:Andalucía', 'mayoría de provincias')
assert.equal(p.c.zonaId, 'sin-zona')
assert.equal(p.d.zonaId, 'am:x', 'un admin con comerciales a su cargo es su zona')
assert.equal(r.zonas.find(z => z.id === 'am:x')!.nombre, 'Equipo de Admin')
assert.equal(p.a.obrasPeriodo, 2); assert.equal(p.a.semanas.reduce((s, n) => s + n, 0), 2); assert.equal(p.a.semanas[11], 1)
assert.equal(atendida(p.a), 50); assert.equal(cierre(p.a), 100); assert.equal(calidad(p.a), 20) // 3 de 15
assert.equal(p.a.visitasPeriodo, 2); assert.equal(visitasDocumentadas(p.a), 50)
assert.equal(p.a.diasSinObra, 2); assert.equal(p.a.alerta, null)
assert.equal(p.b.alerta, '40 días sin registrar'); assert.equal(p.c.alerta, 'Nunca ha registrado obras')
assert.equal(r.zonas[0].id, 'am:am', 'equipos con AM primero'); assert.equal(r.zonas.at(-1)!.id, 'sin-zona')
assert.equal(r.zonas[0].nombre, 'Equipo de Ana'); assert.equal(r.zonas[0].total.obrasPeriodo, 2)
assert.equal(r.red.activos, 1); assert.equal(r.red.personas, 5)
console.log('ok')
