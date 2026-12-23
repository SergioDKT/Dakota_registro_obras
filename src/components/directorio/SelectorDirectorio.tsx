import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { Plus, Search, X } from 'lucide-react'
import { claveNombre, crearEmpresa, type DatosDirectorio } from '../../lib/directorio'
import { avisar } from '../../lib/avisos'
import { cn, normalizeStr } from '../../lib/utils'
import type { Contacto, Empresa, TipoEmpresa } from '../../types/database'
import { ModalContacto } from './ModalContacto'

/**
 * Prototipo: campo de la obra que busca en el directorio (empresa o contacto) o crea uno nuevo sin salir del
 * formulario. Los contactos de la empresa indicada (la constructora de la obra) salen primero.
 */
type Props = {
  label: string
  datos: DatosDirectorio | undefined
  onCreado: () => void
} & (
  | { tipo: 'empresa'; tipoEmpresa: Exclude<TipoEmpresa, 'ambas'>; valor: string | null; onChange: (e: Empresa | null) => void; empresaPreferida?: never; excluir?: never }
  | { tipo: 'contacto'; empresaPreferida: string | null; valor: string | null; onChange: (c: Contacto | null) => void; tipoEmpresa?: never
      /** Elegir entre los que ya existen, menos este: no ofrece crear (unificar contactos) */
      excluir?: string }
)

type Opcion = { id: string; nombre: string; detalle: string; grupo: string; item: Empresa | Contacto } | { id: '__crear__'; nombre: string; detalle: string; grupo: ''; item: null }

const iniciales = (n: string) => n.split(/\s+/).filter(Boolean).slice(0, 2).map(p => p[0]?.toUpperCase()).join('')

export function SelectorDirectorio(props: Props) {
  const { label, datos, onCreado, tipo, valor } = props
  const idCampo = useId()
  const [abierto, setAbierto] = useState(false)
  const [q, setQ] = useState('')
  const [activo, setActivo] = useState(0)
  const [creandoContacto, setCreandoContacto] = useState<string | null>(null)
  // Lo último elegido o creado: se muestra aunque el directorio aún no se haya recargado con ello
  const [ultimo, setUltimo] = useState<Empresa | Contacto | null>(null)
  const caja = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)

  const empresas = useMemo(() => new Map((datos?.empresas ?? []).map(e => [e.id, e])), [datos])
  const obrasPor = useMemo(() => {
    const m = new Map<string, number>()
    for (const o of datos?.obras ?? []) for (const k of [o.promotora_id, o.constructora_id, o.jefe_id]) if (k) m.set(k, (m.get(k) ?? 0) + 1)
    return m
  }, [datos])
  const nObras = (id: string) => { const n = obrasPor.get(id) ?? 0; return n === 1 ? '1 obra' : `${n} obras` }

  const elegido: Empresa | Contacto | undefined = valor
    ? (tipo === 'empresa' ? empresas.get(valor) : datos?.contactos.find(c => c.id === valor)) ?? (ultimo?.id === valor ? ultimo : undefined)
    : undefined

  const opciones: Opcion[] = useMemo(() => {
    const t = normalizeStr(q.trim())
    const coincide = (n: string) => !t || normalizeStr(n).includes(t)
    let lista: Opcion[]
    if (tipo === 'empresa') {
      // Primero las del tipo del campo (o de ambos tipos)
      const encaja = (e: Empresa) => e.tipo === props.tipoEmpresa || e.tipo === 'ambas'
      const preferidas = (datos?.empresas ?? []).filter(e => coincide(e.nombre))
        .sort((a, b) => Number(encaja(b)) - Number(encaja(a)))
      lista = preferidas.slice(0, 12).map(e => ({
        id: e.id, nombre: e.nombre, grupo: '', item: e,
        detalle: `${e.tipo === 'ambas' ? 'Promotora y constructora' : e.tipo === 'promotora' ? 'Promotora' : 'Constructora'} · ${nObras(e.id)}`,
      }))
    } else {
      const pref = props.empresaPreferida
      const cands = (datos?.contactos ?? []).filter(c => c.id !== props.excluir && coincide(c.nombre))
      const deLaEmpresa = pref ? cands.filter(c => c.empresa_id === pref) : []
      const otros = cands.filter(c => !pref || c.empresa_id !== pref)
      const aOpcion = (grupo: string) => (c: Contacto): Opcion => ({
        id: c.id, nombre: c.nombre, grupo, item: c,
        detalle: [c.cargo, c.empresa_id ? empresas.get(c.empresa_id)?.nombre : null, nObras(c.id)].filter(Boolean).join(' · '),
      })
      lista = [
        ...deLaEmpresa.slice(0, 8).map(aOpcion(`En ${empresas.get(pref!)?.nombre ?? 'la constructora'}`)),
        ...otros.slice(0, deLaEmpresa.length ? 6 : 12).map(aOpcion(deLaEmpresa.length ? 'Otras empresas' : '')),
      ]
    }
    const yaExiste = q.trim() && (tipo === 'empresa'
      ? (datos?.empresas ?? []).some(e => claveNombre(e.nombre) === claveNombre(q))
      : false)
    if (q.trim() && !yaExiste && !props.excluir) lista.push({ id: '__crear__', nombre: q.trim(), detalle: '', grupo: '', item: null })
    return lista
  }, [q, datos, tipo, props.tipoEmpresa, props.empresaPreferida, props.excluir, empresas, obrasPor]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!abierto) return
    const fuera = (e: MouseEvent) => { if (!caja.current?.contains(e.target as Node)) setAbierto(false) }
    document.addEventListener('mousedown', fuera)
    return () => document.removeEventListener('mousedown', fuera)
  }, [abierto])

  const abrir = () => { setAbierto(true); setQ(''); setActivo(0) }

  const elegir = async (o: Opcion) => {
    if (o.id !== '__crear__') {
      setAbierto(false)
      setUltimo(o.item)
      if (props.tipo === 'empresa') props.onChange(o.item as Empresa)
      else props.onChange(o.item as Contacto)
      return
    }
    if (props.tipo === 'contacto') { setAbierto(false); setCreandoContacto(o.nombre); return }
    try {
      const e = await crearEmpresa(o.nombre, props.tipoEmpresa)
      avisar('ok', 'Empresa añadida al directorio', e.nombre)
      onCreado()
      setUltimo(e)
      props.onChange(e)
      setAbierto(false)
    } catch (err) {
      avisar('error', 'No se pudo crear la empresa', (err as { message?: string })?.message)
    }
  }

  const teclas = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setActivo(i => Math.min(opciones.length - 1, i + 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActivo(i => Math.max(0, i - 1)) }
    else if (e.key === 'Enter') { e.preventDefault(); const o = opciones[activo]; if (o) void elegir(o) }
    else if (e.key === 'Escape') { e.stopPropagation(); setAbierto(false) }
  }

  const textoCrear = tipo === 'empresa' ? `Crear «${q.trim()}» como ${props.tipoEmpresa}` : `Crear «${q.trim()}» como contacto nuevo`

  return (
    <div className="flex flex-col gap-1.5" ref={caja}>
      <label htmlFor={idCampo} className="text-[13px] font-medium text-[var(--color-text)]">{label}</label>
      <div className="relative">
        {!abierto ? (
          <button
            id={idCampo}
            type="button"
            onClick={abrir}
            className="w-full h-8 px-1.5 flex items-center gap-2 rounded-[var(--radius-md)] bg-white text-left shadow-[var(--shadow-low)] hover:shadow-[var(--shadow-low-hover)] focus-visible:shadow-[var(--shadow-focus)] focus-visible:outline-none"
          >
            {elegido ? (
              <span className="inline-flex min-w-0 items-center gap-1.5 h-6 px-2 rounded-[6px] bg-[var(--color-primary-light)] text-[var(--color-primary)] text-[13px] font-medium">
                <span className="truncate">{elegido.nombre}</span>
              </span>
            ) : (
              <span className="px-1 text-[13px] text-[var(--color-muted)] truncate">
                {tipo === 'empresa' ? `Buscar o crear ${props.tipoEmpresa}…` : props.excluir ? 'Buscar contacto…' : 'Buscar o crear contacto…'}
              </span>
            )}
          </button>
        ) : (
          <div className="flex items-center gap-2 h-8 px-2.5 rounded-[var(--radius-md)] bg-white shadow-[var(--shadow-focus)]">
            <Search className="h-3.5 w-3.5 shrink-0 text-[var(--color-muted)]" aria-hidden />
            <input
              ref={input}
              autoFocus // al aparecer, ya con el foco: lo que se escribe justo después del clic no se pierde
              id={idCampo}
              role="combobox"
              aria-expanded
              aria-controls={`${idCampo}-lista`}
              aria-activedescendant={opciones[activo] ? `${idCampo}-${activo}` : undefined}
              value={q}
              onChange={e => { setQ(e.target.value); setActivo(0) }}
              onKeyDown={teclas}
              placeholder="Escribe para buscar…"
              // El halo de foco lo pinta el contenedor: sin esto, la regla global :focus-visible dibuja un segundo marco dentro
              className="sin-halo flex-1 min-w-0 bg-transparent text-[13px] outline-none"
              autoComplete="off"
            />
          </div>
        )}
        {elegido && !abierto && (
          <button
            type="button"
            onClick={() => (props.tipo === 'empresa' ? props.onChange(null) : props.onChange(null))}
            aria-label={`Quitar ${label.toLowerCase()}`}
            className="absolute right-1.5 top-1/2 -translate-y-1/2 h-6 w-6 grid place-items-center rounded-[6px] text-[var(--color-muted)] hover:bg-[var(--color-control-hover)] hover:text-[var(--color-text)]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
        {abierto && (
          <ul
            id={`${idCampo}-lista`}
            role="listbox"
            aria-label={label}
            className="absolute z-30 left-0 right-0 mt-1 max-h-72 overflow-y-auto rounded-[10px] bg-white p-1.5 shadow-[var(--shadow-md)]"
          >
            {opciones.length === 0 && <li className="px-2 py-2 text-[13px] text-[var(--color-muted)]">{props.excluir ? 'Ningún contacto con ese nombre.' : 'Escribe un nombre para buscar o crear.'}</li>}
            {opciones.map((o, i) => (
              <li key={o.id} className="list-none">
                {o.grupo && (i === 0 || opciones[i - 1].grupo !== o.grupo) && (
                  <p className="px-2 pt-2 pb-1 text-[11px] font-semibold tracking-[0.3px] uppercase text-[var(--color-disabled)]">{o.grupo}</p>
                )}
                {o.id === '__crear__' && i > 0 && <div className="h-px my-1 bg-[var(--color-border)]" />}
                <div
                  id={`${idCampo}-${i}`}
                  role="option"
                  aria-selected={i === activo}
                  onMouseDown={e => e.preventDefault()}
                  onClick={() => void elegir(o)}
                  onMouseEnter={() => setActivo(i)}
                  className={cn('flex items-center gap-2.5 px-2 py-1.5 rounded-[8px] cursor-pointer', i === activo && 'bg-[var(--color-control-hover)]')}
                >
                  {o.id === '__crear__' ? (
                    <>
                      <span className="h-7 w-7 shrink-0 grid place-items-center rounded-full shadow-[inset_0_0_0_1.5px_var(--color-primary-light)] text-[var(--color-primary)]"><Plus className="h-3.5 w-3.5" /></span>
                      <span className="text-[13px] font-medium text-[var(--color-primary)] truncate">{textoCrear}</span>
                    </>
                  ) : (
                    <>
                      <span className={cn('h-7 w-7 shrink-0 grid place-items-center text-[11px] font-semibold', tipo === 'empresa' ? 'rounded-[7px] bg-[var(--color-primary-light)] text-[var(--color-primary)]' : 'rounded-full bg-[#F4F4F5] text-[#52525B]')} aria-hidden>
                        {iniciales(o.nombre)}
                      </span>
                      <span className="flex-1 min-w-0">
                        <span className="block text-[13px] font-medium text-[var(--color-text)] truncate">{o.nombre}</span>
                        <span className="block text-[12px] leading-4 text-[var(--color-muted)] truncate">{o.detalle}</span>
                      </span>
                      {tipo === 'contacto' && (o.item as Contacto).telefono && (
                        <span className="shrink-0 text-[12px] tabular-nums text-[var(--color-muted)]">{(o.item as Contacto).telefono}</span>
                      )}
                    </>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {creandoContacto !== null && props.tipo === 'contacto' && (
        <ModalContacto
          datos={datos}
          inicial={{ nombre: creandoContacto, empresa_id: props.empresaPreferida }}
          onClose={() => setCreandoContacto(null)}
          onCreado={onCreado}
          onGuardado={c => { setCreandoContacto(null); onCreado(); setUltimo(c); props.onChange(c) }}
        />
      )}
    </div>
  )
}
