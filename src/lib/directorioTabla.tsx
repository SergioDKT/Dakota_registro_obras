import type { ReactNode } from 'react'
import type { Contacto, CriterioOrden, Empresa, FiltroObras, TipoEmpresa } from '../types/database'
import { ETIQUETA_TIPO, fechaCorta, resumenObras, textoSituacion, type DatosDirectorio, type ObraDirectorio } from './directorio'
import { opcionesUnicas, type CatalogoFiltro } from './obraFiltros'
import { claveDiaLocal, type CampoOrdenDef } from './obraOrden'
import { ESTADO_REGISTRO_LABEL } from './estadoObra'
import { colorDeComercial } from './paleta'
import { cn } from './utils'
import { ComercialesDirectorio } from '../components/directorio/TablaDirectorio'

/**
 * Prototipo: tablas del directorio con la misma potencia que la de obras — columnas visibles y su orden,
 * ordenación por varios criterios y filtro avanzado, con los mismos componentes (ColumnPicker, SortPicker,
 * FilterPicker). Cada pestaña guarda su configuración en las preferencias de la cuenta.
 */

type Resumen = ReturnType<typeof resumenObras>

export interface FilaEmpresa { e: Empresa; obras: ObraDirectorio[]; r: Resumen; contactos: Contacto[] }
export interface FilaContacto { c: Contacto; empresa: Empresa | null; obras: ObraDirectorio[]; r: Resumen }

export function filasEmpresas(d: DatosDirectorio): FilaEmpresa[] {
  return d.empresas.map(e => {
    const obras = d.obras.filter(o => o.constructora_id === e.id || o.promotora_id === e.id)
    return { e, obras, r: resumenObras(obras), contactos: d.contactos.filter(c => c.empresa_id === e.id) }
  })
}
export function filasContactos(d: DatosDirectorio): FilaContacto[] {
  const empresas = new Map(d.empresas.map(e => [e.id, e]))
  return d.contactos.map(c => {
    const obras = d.obras.filter(o => o.jefe_id === c.id)
    return { c, empresa: (c.empresa_id && empresas.get(c.empresa_id)) || null, obras, r: resumenObras(obras) }
  })
}

export interface ColumnaDef<T> {
  label: string
  /** Móvil: palabra que acompaña al dato en la lista, si no se explica solo */
  rotulo?: string
  cellClassName?: string
  render: (fila: T) => ReactNode
  /** Forma del dato en el esqueleto de carga */
  hueco: string
}

export interface ConfigTabla { columnas?: string[]; orden?: CriterioOrden[]; filtro?: FiltroObras }

export interface DefTabla<T> {
  /** Clave en las preferencias de la cuenta */
  preferencia: 'directorio_empresas' | 'directorio_contactos'
  columnas: Record<string, ColumnaDef<T>>
  columnasDefecto: string[]
  orden: Record<string, CampoOrdenDef<T>>
  ordenDefecto: CriterioOrden[]
  textoOrdenDefecto: string
  filtros: CatalogoFiltro<T>
  textoTodas: string
}

export const COLOR_TIPO: Record<TipoEmpresa, string> = {
  constructora: 'bg-[var(--color-primary-light)] text-[var(--color-primary)]',
  promotora: 'bg-[#F3E8FF] text-[#6B21A8]',
  ambas: 'bg-[#E0F2FE] text-[#075985]',
}

const TEXTO = 'text-[13px] text-[var(--color-text)] whitespace-nowrap'
const NUMERO = 'text-[13px] text-[var(--color-text)] tabular-nums whitespace-nowrap'

/** Comerciales Dakota de un grupo de obras, sin repetir, por nombre. */
const comercialesDe = (obras: ObraDirectorio[]) =>
  [...new Map(obras.filter(o => o.comerciales).map(o => [o.comerciales!.nombre, o.comerciales!])).values()].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))

// Columnas, orden y filtros comunes (a partir de las obras de la fila)
const comunes = <T extends { obras: ObraDirectorio[]; r: Resumen }>() => ({
  columnas: {
    obras: { label: 'Obras', rotulo: 'Obras', cellClassName: NUMERO, render: (f: T) => f.r.total, hueco: 'h-3 w-[20px]' },
    situacion: { label: 'Situación', cellClassName: TEXTO, render: (f: T) => textoSituacion(f.r), hueco: 'h-3 w-[150px]' },
    ganadas: { label: 'Ganadas', rotulo: 'Ganadas', cellClassName: NUMERO, render: (f: T) => f.r.ganadas, hueco: 'h-3 w-[20px]' },
    provincia: { label: 'Provincia', cellClassName: TEXTO, render: (f: T) => f.r.provincia ?? '—', hueco: 'h-3 w-[90px]' },
    comerciales: { label: 'Comercial Dakota', cellClassName: 'whitespace-nowrap', render: (f: T) => <ComercialesDirectorio lista={comercialesDe(f.obras)} />, hueco: 'h-3 w-[110px]' },
    ultima: { label: 'Última obra', rotulo: 'Última', cellClassName: NUMERO, render: (f: T) => fechaCorta(f.r.ultima), hueco: 'h-3 w-[60px]' },
  } satisfies Record<string, ColumnaDef<T>>,
  orden: {
    obras: { label: 'Obras', valor: (f: T) => f.r.total },
    ganadas: { label: 'Ganadas', valor: (f: T) => f.r.ganadas },
    provincia: { label: 'Provincia', valor: (f: T) => f.r.provincia },
    ultima: { label: 'Última obra', valor: (f: T) => f.r.ultima },
  } satisfies Record<string, CampoOrdenDef<T>>,
  filtros: {
    provincia: {
      label: 'Provincia (de sus obras)', tipo: 'seleccion', nullable: true, conBuscador: true,
      valor: (f: T) => [...new Set(f.obras.map(o => o.provincia_codigo))],
      opciones: (filas: T[]) => opcionesUnicas(filas, f => f.obras.map(o => ({ id: o.provincia_codigo, nombre: o.provincias?.nombre ?? o.provincia_codigo }))),
    },
    comercial: {
      label: 'Comercial Dakota', tipo: 'seleccion', nullable: true, conBuscador: true,
      valor: (f: T) => comercialesDe(f.obras).map(c => c.nombre),
      opciones: (filas: T[]) => opcionesUnicas(filas, f => comercialesDe(f.obras).map(c => ({ id: c.nombre, nombre: c.nombre, color: colorDeComercial(c) }))),
    },
    estado_registro: {
      label: 'Tiene obras', tipo: 'seleccion', nullable: true,
      valor: (f: T) => [...new Set(f.obras.map(o => o.estado_registro))],
      opciones: () => Object.entries(ESTADO_REGISTRO_LABEL).map(([id, nombre]) => ({ id, nombre })),
    },
    ultima: { label: 'Fecha última obra', tipo: 'fecha', nullable: true, valor: (f: T) => (f.r.ultima ? claveDiaLocal(f.r.ultima) : null) },
  } satisfies CatalogoFiltro<T>,
})

const cEmp = comunes<FilaEmpresa>()
export const TABLA_EMPRESAS: DefTabla<FilaEmpresa> = {
  preferencia: 'directorio_empresas',
  columnas: {
    tipo: {
      label: 'Tipo', cellClassName: 'whitespace-nowrap max-sm:hidden' /* en móvil ya va bajo el nombre */, hueco: 'h-[18px] w-[90px] rounded-[6px]',
      render: f => <span className={cn('inline-flex px-1.5 rounded-[6px] text-[12px] leading-[18px] font-medium', COLOR_TIPO[f.e.tipo])}>{ETIQUETA_TIPO[f.e.tipo]}</span>,
    },
    obras: cEmp.columnas.obras,
    situacion: cEmp.columnas.situacion,
    ganadas: cEmp.columnas.ganadas,
    contactos: {
      label: 'Contactos', rotulo: 'Contactos', cellClassName: 'text-[13px] text-[var(--color-text)] max-w-[240px] truncate', hueco: 'h-3 w-[160px]',
      render: f => (f.contactos.length ? <span title={f.contactos.map(c => c.nombre).join(', ')}>{f.contactos.map(c => c.nombre).join(', ')}</span> : '—'),
    },
    provincia: cEmp.columnas.provincia,
    comerciales: cEmp.columnas.comerciales,
    ultima: cEmp.columnas.ultima,
    alta: { label: 'Alta en el directorio', rotulo: 'Alta', cellClassName: NUMERO, render: f => fechaCorta(f.e.creado_en), hueco: 'h-3 w-[60px]' },
  },
  columnasDefecto: ['obras', 'situacion', 'contactos', 'provincia', 'ultima'],
  orden: {
    nombre: { label: 'Empresa', valor: f => f.e.nombre },
    tipo: { label: 'Tipo', valor: f => ETIQUETA_TIPO[f.e.tipo] },
    ...cEmp.orden,
    contactos: { label: 'Contactos', valor: f => f.contactos.length },
    alta: { label: 'Alta en el directorio', valor: f => f.e.creado_en },
  },
  ordenDefecto: [{ campo: 'obras', direccion: 'desc' }, { campo: 'nombre', direccion: 'asc' }],
  textoOrdenDefecto: 'más obras primero',
  filtros: {
    nombre: { label: 'Empresa', tipo: 'seleccion', nullable: false, conBuscador: true, valor: f => f.e.id, opciones: filas => opcionesUnicas(filas, f => ({ id: f.e.id, nombre: f.e.nombre })) },
    tipo: {
      label: 'Tipo', tipo: 'seleccion', nullable: false,
      // «Promotora y constructora» cuenta como las dos
      valor: f => (f.e.tipo === 'ambas' ? ['constructora', 'promotora'] : [f.e.tipo]),
      opciones: () => [{ id: 'constructora', nombre: 'Constructora' }, { id: 'promotora', nombre: 'Promotora' }],
    },
    contactos: {
      label: 'Contactos', tipo: 'seleccion', nullable: true, conBuscador: true,
      valor: f => f.contactos.map(c => c.id),
      opciones: filas => opcionesUnicas(filas, f => f.contactos.map(c => ({ id: c.id, nombre: c.nombre }))),
    },
    ...cEmp.filtros,
    alta: { label: 'Alta en el directorio', tipo: 'fecha', nullable: false, valor: f => claveDiaLocal(f.e.creado_en) },
  },
  textoTodas: 'se muestran todas las empresas',
}

const cCon = comunes<FilaContacto>()
export const TABLA_CONTACTOS: DefTabla<FilaContacto> = {
  preferencia: 'directorio_contactos',
  columnas: {
    empresa: { label: 'Empresa', cellClassName: TEXTO, render: f => f.empresa?.nombre ?? '—', hueco: 'h-3 w-[140px]' },
    cargo: { label: 'Cargo', cellClassName: `${TEXTO} max-sm:hidden`, render: f => f.c.cargo, hueco: 'h-3 w-[90px]' },
    telefono: { label: 'Teléfono', cellClassName: NUMERO, render: f => f.c.telefono ?? '—', hueco: 'h-3 w-[90px]' },
    email: { label: 'Correo', cellClassName: 'text-[13px] text-[var(--color-text)] max-w-[220px] truncate', render: f => f.c.email ?? '—', hueco: 'h-3 w-[150px]' },
    obras: cCon.columnas.obras,
    situacion: cCon.columnas.situacion,
    ganadas: cCon.columnas.ganadas,
    provincia: cCon.columnas.provincia,
    comerciales: cCon.columnas.comerciales,
    ultima: cCon.columnas.ultima,
    alta: { label: 'Alta en el directorio', rotulo: 'Alta', cellClassName: NUMERO, render: f => fechaCorta(f.c.creado_en), hueco: 'h-3 w-[60px]' },
  },
  columnasDefecto: ['empresa', 'telefono', 'obras', 'situacion', 'ultima'],
  orden: {
    nombre: { label: 'Contacto', valor: f => f.c.nombre },
    empresa: { label: 'Empresa', valor: f => f.empresa?.nombre ?? null },
    cargo: { label: 'Cargo', valor: f => f.c.cargo },
    ...cCon.orden,
    alta: { label: 'Alta en el directorio', valor: f => f.c.creado_en },
  },
  ordenDefecto: [{ campo: 'obras', direccion: 'desc' }, { campo: 'nombre', direccion: 'asc' }],
  textoOrdenDefecto: 'más obras primero',
  filtros: {
    nombre: { label: 'Contacto', tipo: 'seleccion', nullable: false, conBuscador: true, valor: f => f.c.id, opciones: filas => opcionesUnicas(filas, f => ({ id: f.c.id, nombre: f.c.nombre })) },
    empresa: {
      label: 'Empresa', tipo: 'seleccion', nullable: true, conBuscador: true,
      valor: f => f.empresa?.id ?? null,
      opciones: filas => opcionesUnicas(filas, f => (f.empresa ? { id: f.empresa.id, nombre: f.empresa.nombre } : null)),
    },
    cargo: { label: 'Cargo', tipo: 'seleccion', nullable: false, valor: f => f.c.cargo, opciones: filas => opcionesUnicas(filas, f => ({ id: f.c.cargo, nombre: f.c.cargo })) },
    telefono: { label: 'Teléfono', tipo: 'texto', nullable: true, valor: f => f.c.telefono },
    email: { label: 'Correo', tipo: 'texto', nullable: true, valor: f => f.c.email },
    ...cCon.filtros,
    alta: { label: 'Alta en el directorio', tipo: 'fecha', nullable: false, valor: f => claveDiaLocal(f.c.creado_en) },
  },
  textoTodas: 'se muestran todos los contactos',
}
