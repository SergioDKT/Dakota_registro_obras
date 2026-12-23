import { useMemo, useState } from 'react'
import { AlertTriangle, ChevronRight, Search } from 'lucide-react'
import { useRendimiento } from '../../hooks/useRendimiento'
import {
  atendida, calidad, cierre, sumar, visitasDocumentadas,
  type Contadores, type Persona, type Zona,
} from '../../lib/rendimiento'
import { cn } from '../../lib/utils'
import { Input } from '../ui/Input'
import { MultiSelectFilter } from '../ui/MultiSelectFilter'
import { Bloque } from '../ui/Skeleton'
import { PeriodoSelector } from './PeriodoSelector'
import { calcularPeriodo, type PeriodoValue } from '../../lib/periodo'

/**
 * Prototipo: «Analíticas › Comerciales» para el Admin. Toda la red en dos niveles: zonas (tarjetas)
 * y tabla agrupada por zona.
 * Mismas columnas y colores que vería un Area Manager con su equipo.
 */

const VERDE = 'text-[var(--color-success-em)]'
const AMBAR = 'text-[var(--color-warning-em)]'
const ROJO = 'text-[var(--color-error-em)]'
const GRIS = 'text-[var(--color-muted)]'

const tonoAtendida = (v: number | null) => (v === null ? GRIS : v >= 70 ? VERDE : v >= 40 ? AMBAR : ROJO)
const tonoCierre = (c: Contadores) => {
  const v = cierre(c)
  return v === null || c.ganadas + c.perdidas < 5 ? GRIS : v >= 60 ? VERDE : v >= 40 ? AMBAR : ROJO
}
const tonoVisitas = (v: number | null) => (v === null ? GRIS : v >= 60 ? VERDE : v >= 25 ? AMBAR : ROJO)
const textoPct = (v: number | null) => (v === null ? '—' : `${v} %`)
const textoCierre = (c: Contadores) => (c.ganadas + c.perdidas === 0 ? 'Sin cerradas' : `${cierre(c)} % · ${c.ganadas}/${c.ganadas + c.perdidas}`)
const textoVisitas = (c: Contadores) => (c.visitasPeriodo ? `${c.visitasDoc} de ${c.visitasPeriodo}` : '—')
const iniciales = (n: string) => n.split(/\s+/).filter(Boolean).slice(0, 2).map(p => p[0]?.toUpperCase()).join('')

export function VisionGlobal() {
  const [periodo, setPeriodo] = useState<PeriodoValue>(() => calcularPeriodo('90d'))
  const [busqueda, setBusqueda] = useState('')
  const [soloAlertas, setSoloAlertas] = useState(false)
  const [zonasSel, setZonasSel] = useState<Set<string>>(new Set())
  const [plegado, setPlegado] = useState<Record<string, boolean>>({})
  const { resultado, cargando, error, semanas } = useRendimiento(periodo)

  const zonasVisibles = useMemo(() => {
    if (!resultado) return []
    const q = busqueda.trim().toLocaleLowerCase('es')
    return resultado.zonas
      .filter(z => zonasSel.size === 0 || zonasSel.has(z.id))
      .map(z => ({ ...z, personas: z.personas.filter(p => (!soloAlertas || p.alerta) && (!q || p.nombre.toLocaleLowerCase('es').includes(q))) }))
      .filter(z => z.personas.length > 0)
  }, [resultado, busqueda, soloAlertas, zonasSel])

  if (error) {
    return (
      <div className="flex items-center gap-2 rounded-[var(--radius-lg)] bg-[var(--color-error-bg)] px-4 py-3 text-[13px] text-[var(--color-error-em)]">
        <AlertTriangle className="h-4 w-4 shrink-0" /> {error}
      </div>
    )
  }

  const filtrando = busqueda.trim() !== '' || soloAlertas || zonasSel.size > 0
  // Pocas zonas: todas abiertas. Muchas: solo las que tienen alertas (o todas si se está filtrando)
  const abierta = (z: Zona) => plegado[z.id] === undefined ? (filtrando || (resultado?.zonas.length ?? 0) <= 3 || z.conAlerta > 0) : !plegado[z.id]
  const verZona = (z: Zona) => {
    setPlegado(p => ({ ...p, [z.id]: false }))
    requestAnimationFrame(() => document.getElementById(`zona-${z.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
  }

  return (
    <div className="flex flex-col gap-7">
      {/* Periodo: cambia toda la página */}
      <div className="flex flex-wrap items-center gap-2">
        <PeriodoSelector value={periodo} onChange={setPeriodo} />
      </div>

      {cargando || !resultado ? <Esqueleto /> : (
        <>
          <Kpis red={resultado.red} semanas={semanas} />

          {/* Nivel 1: zonas */}
          <section aria-labelledby="t-zonas" className="flex flex-col gap-3">
            <h2 id="t-zonas" className="text-[15px] leading-5 font-semibold text-[var(--color-text)]">Zonas</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
              {resultado.zonas.map(z => <TarjetaZona key={z.id} zona={z} semanas={semanas} onVer={() => verZona(z)} />)}
            </div>
          </section>

          {/* Nivel 3: tabla agrupada */}
          <section aria-labelledby="t-tabla" className="flex flex-col gap-3">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <h2 id="t-tabla" className="text-[15px] leading-5 font-semibold text-[var(--color-text)]">Todos los comerciales</h2>
              <span className="text-[12px] text-[var(--color-muted)]">Verde: bien · Ámbar: vigilar · Rojo: hablarlo esta semana</span>
            </div>
            {/* Filtros de la tabla: solo cambian qué comerciales se listan */}
            <div className="flex flex-wrap items-center gap-2">
            <div className="w-full sm:w-60">
              <Input
                placeholder="Buscar comercial…"
                value={busqueda}
                onChange={e => setBusqueda(e.target.value)}
                leftIcon={<Search className="h-3.5 w-3.5" />}
                className="h-8"
                aria-label="Buscar comercial"
              />
            </div>
            {resultado && resultado.zonas.length > 1 && (
              <MultiSelectFilter
                options={resultado.zonas.map(z => ({ id: z.id, nombre: z.nombre, color: z.color }))}
                selected={zonasSel}
                onChange={setZonasSel}
                titulo="Zonas"
                labelTodos="Todas las zonas"
                nounSingular="zona"
                nounPlural="zonas"
                searchPlaceholder="Buscar zona…"
              />
            )}
            <button
              type="button"
              aria-pressed={soloAlertas}
              onClick={() => setSoloAlertas(v => !v)}
              className={cn(
                'h-8 px-2.5 inline-flex items-center gap-1.5 rounded-[var(--radius-md)] text-[13px] font-medium transition-colors',
                soloAlertas ? 'bg-[var(--color-error-bg)] text-[var(--color-error-em)] shadow-[0_0_0_1px_rgba(220,38,38,0.25)]' : 'bg-white text-[var(--color-text)] shadow-[0_0_0_1px_var(--color-border-strong)] hover:bg-[var(--color-control-hover)]',
              )}
            >
              <span className="h-2 w-2 rounded-full bg-[var(--color-error)]" aria-hidden />
              Solo con alertas
            </button>
            </div>
            {zonasVisibles.length === 0 ? (
              <p className="rounded-[var(--radius-lg)] shadow-[0_0_0_1px_var(--color-border)] px-4 py-8 text-center text-[13px] text-[var(--color-muted)]">
                Ningún comercial coincide con los filtros.
              </p>
            ) : (
              <div className="overflow-x-auto rounded-[var(--radius-lg)] shadow-[0_0_0_1px_var(--color-border)]">
                <table className="tabla-cifras w-full min-w-[1080px] border-collapse text-left text-[13px]">
                  <thead>
                    <tr className="text-[var(--color-muted)] border-b border-[var(--color-border)]">
                      <th scope="col" className="px-4 h-9 font-normal">Comercial</th>
                      <th scope="col" className="px-3 h-9 font-normal">Obras en el periodo</th>
                      <th scope="col" className="px-3 h-9 font-normal">Última obra</th>
                      <th scope="col" className="px-3 h-9 font-normal">Cartera viva</th>
                      <th scope="col" className="px-3 h-9 font-normal">Atendida</th>
                      <th scope="col" className="px-3 h-9 font-normal">Cierre</th>
                      <th scope="col" className="px-3 h-9 font-normal">Calidad de ficha</th>
                      <th scope="col" className="px-4 h-9 font-normal">Visitas documentadas</th>
                    </tr>
                  </thead>
                  {zonasVisibles.map(z => (
                    <GrupoZona
                      key={z.id}
                      zona={z}
                      abierta={abierta(z)}
                      onToggle={() => setPlegado(p => ({ ...p, [z.id]: abierta(z) }))}
                    />
                  ))}
                </table>
              </div>
            )}
          </section>

          <section aria-label="Cómo se calcula" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-4 border-t border-[var(--color-border)] text-[12px] leading-4 text-[var(--color-muted)]">
            <p><strong className="font-medium text-[var(--color-text)]">Atendida</strong> · obras en negociación con una visita en los últimos 60 días.</p>
            <p><strong className="font-medium text-[var(--color-text)]">Cierre</strong> · ganadas entre ganadas y perdidas. Con menos de 5 cerradas se muestra en gris.</p>
            <p><strong className="font-medium text-[var(--color-text)]">Calidad de ficha</strong> · contacto, promotora, foto, notas y fase de la obra rellenos, sobre todas sus obras.</p>
            <p><strong className="font-medium text-[var(--color-text)]">Zona</strong> · el equipo de su Area Manager o, si no tiene, la comunidad de sus provincias.</p>
          </section>
        </>
      )}
    </div>
  )
}

/* ───────────────────────── Piezas ───────────────────────── */

function Kpis({ red, semanas }: { red: Contadores; semanas: number }) {
  const visitan = red.visitasPeriodo
  const kpis = [
    { label: 'Obras nuevas', valor: String(red.obrasPeriodo), ayuda: `${(red.obrasPeriodo / semanas).toLocaleString('es-ES', { maximumFractionDigits: 1 })} por semana en toda la red` },
    { label: 'Visitas', valor: String(visitan), ayuda: `${textoVisitas(red)} con resultado anotado` },
    { label: 'Cartera atendida', valor: textoPct(atendida(red)), ayuda: `${red.viva - red.vivaAtendida} obras en negociación sin visita en 60 días` },
    { label: 'Tasa de cierre', valor: textoPct(cierre(red)), ayuda: `${red.ganadas} ganadas de ${red.ganadas + red.perdidas} cerradas` },
    { label: 'Comerciales activos', valor: `${red.activos} de ${red.personas}`, ayuda: 'Con alguna obra en los últimos 30 días' },
  ]
  return (
    <section aria-label="Resumen de toda la red" className="cifras grid grid-cols-2 lg:grid-cols-5 gap-3">
      {kpis.map(k => (
        <div key={k.label} className="max-sm:last:col-span-2 flex flex-col gap-1.5 p-4 rounded-[var(--radius-lg)] shadow-[0_0_0_1px_var(--color-border)]">
          <span className="text-[13px] text-[var(--color-muted)]">{k.label}</span>
          <span className="text-[26px] leading-[30px] font-semibold tracking-[-0.5px] tabular-nums text-[var(--color-text)]">{k.valor}</span>
          <span className="text-[12px] leading-4 text-[var(--color-muted)]">{k.ayuda}</span>
        </div>
      ))}
    </section>
  )
}

/** Calidad de ficha como en la propuesta A: 10 segmentos, color según el nivel. */
function BarraCalidad({ valor, compacta = false }: { valor: number | null; compacta?: boolean }) {
  if (valor === null) return <span className={GRIS}>—</span>
  const color = valor >= 70 ? 'bg-[#16A34A]' : valor >= 45 ? 'bg-[var(--color-primary)]' : 'bg-[#EA580C]'
  return (
    <span className="inline-flex items-center gap-2" role="img" aria-label={`Calidad ${valor} de 100`}>
      <span className="w-6 font-semibold tabular-nums text-[var(--color-text)]">{valor}</span>
      <span className="flex gap-0.5" aria-hidden>
        {Array.from({ length: 10 }, (_, i) => (
          <span key={i} className={cn('w-[5px] rounded-[2px]', compacta ? 'h-3' : 'h-3.5', valor >= (i + 1) * 10 - 5 ? color : 'bg-[#EFEFEF]')} />
        ))}
      </span>
    </span>
  )
}

function TarjetaZona({ zona, semanas, onVer }: { zona: Zona; semanas: number; onVer: () => void }) {
  const t = zona.total
  const ritmo = t.obrasPeriodo / semanas / Math.max(1, t.personas)
  const at = atendida(t), ci = cierre(t)
  return (
    <article className="md:max-xl:last:odd:col-span-2 flex flex-col gap-3.5 p-4 rounded-[var(--radius-lg)] shadow-[0_0_0_1px_var(--color-border)]">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-[15px] leading-5 font-semibold text-[var(--color-text)]">
            <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ background: zona.color }} aria-hidden />
            <span className="truncate">{zona.nombre}</span>
          </p>
          <p className="text-[12px] text-[var(--color-muted)]">
            {zona.areaManager ? `Area Manager: ${zona.areaManager}` : 'Sin Area Manager'} · {t.personas} {t.personas === 1 ? 'comercial' : 'comerciales'}
          </p>
        </div>
        <span className={cn('shrink-0 rounded-[6px] px-1.5 py-0.5 text-[11px] font-medium', zona.conAlerta ? 'bg-[var(--color-error-bg)] text-[var(--color-error-em)]' : 'bg-[var(--color-success-bg)] text-[var(--color-success-em)]')}>
          {zona.conAlerta ? `${zona.conAlerta} ${zona.conAlerta === 1 ? 'alerta' : 'alertas'}` : 'Sin alertas'}
        </span>
      </div>
      <dl className="flex flex-col gap-2 text-[13px]">
        <FilaMetrica label="Obras / sem." texto={ritmo.toLocaleString('es-ES', { maximumFractionDigits: 1 })} sub="por comercial" pct={Math.min(100, ritmo / 2 * 100)} barra="bg-[var(--color-primary)]" />
        <FilaMetrica label="Atendida" texto={textoPct(at)} pct={at ?? 0} barra={at === null ? 'bg-transparent' : at >= 70 ? 'bg-[#16A34A]' : at >= 40 ? 'bg-[#EA580C]' : 'bg-[var(--color-error)]'} tono={tonoAtendida(at)} />
        <FilaMetrica label="Cierre" texto={ci === null ? '—' : `${ci} %`} pct={ci ?? 0} barra="bg-[#16A34A]" tono={tonoCierre(t)} />
        <div className="grid grid-cols-[96px_minmax(0,1fr)] items-center gap-2.5">
          <dt className="text-[var(--color-muted)]">Calidad</dt>
          <dd><BarraCalidad valor={calidad(t)} compacta /></dd>
        </div>
      </dl>
      <button type="button" onClick={onVer} className="self-start text-[13px] font-medium text-[var(--color-primary)] hover:underline underline-offset-2">
        Ver sus comerciales
      </button>
    </article>
  )
}

function FilaMetrica({ label, texto, sub, pct, barra, tono }: { label: string; texto: string; sub?: string; pct: number; barra: string; tono?: string }) {
  return (
    <div className="grid grid-cols-[96px_minmax(0,1fr)_64px] items-center gap-2.5">
      <dt className="text-[var(--color-muted)]">{label}</dt>
      <dd className="h-1.5 rounded-full bg-[#EFEFEF] overflow-hidden" aria-hidden>
        <span className={cn('block h-full rounded-full', barra)} style={{ width: `${pct}%` }} />
      </dd>
      <dd className={cn('text-right font-medium tabular-nums', tono ?? 'text-[var(--color-text)]')} title={sub}>{texto}</dd>
    </div>
  )
}

function GrupoZona({ zona, abierta, onToggle }: { zona: Zona; abierta: boolean; onToggle: () => void }) {
  const t = sumar(zona.personas)
  return (
    <tbody id={`zona-${zona.id}`} className="scroll-mt-4">
      <tr className="bg-[var(--color-bg)] border-t border-[var(--color-border)]">
        <th scope="rowgroup" className="px-4 py-2 text-left font-normal">
          <button type="button" onClick={onToggle} aria-expanded={abierta} className="inline-flex items-center gap-2 min-h-7 font-semibold text-[var(--color-text)]">
            <ChevronRight className={cn('h-3.5 w-3.5 transition-transform duration-150', abierta && 'rotate-90')} aria-hidden />
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: zona.color }} aria-hidden />
            {zona.nombre}
            <span className="font-normal text-[var(--color-muted)]">· {t.personas}</span>
          </button>
        </th>
        <td className="px-3 py-2 text-[var(--color-muted)] tabular-nums">{t.obrasPeriodo} obras</td>
        <td className="px-3 py-2 text-[var(--color-muted)]">{t.activos} de {t.personas} activos</td>
        <td className="px-3 py-2 font-medium tabular-nums">{t.viva}</td>
        <td className={cn('px-3 py-2 font-medium tabular-nums', tonoAtendida(atendida(t)))}>{textoPct(atendida(t))}</td>
        <td className={cn('px-3 py-2 font-medium tabular-nums whitespace-nowrap', tonoCierre(t))}>{textoCierre(t)}</td>
        <td className="px-3 py-2"><BarraCalidad valor={calidad(t)} compacta /></td>
        <td className={cn('px-4 py-2 font-medium tabular-nums', tonoVisitas(visitasDocumentadas(t)))}>{textoVisitas(t)}</td>
      </tr>
      {abierta && zona.personas.map(p => <FilaPersona key={p.id} p={p} />)}
    </tbody>
  )
}

function FilaPersona({ p }: { p: Persona }) {
  const max = Math.max(4, ...p.semanas)
  const dias = p.diasSinObra
  return (
    <tr className="border-t border-[#F1F1F1] hover:bg-[var(--color-bg)] transition-colors">
      <td className="py-2 pr-4 pl-[38px]">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="h-6 w-6 rounded-full grid place-items-center text-[10px] font-semibold text-white shrink-0" style={{ background: p.color }} aria-hidden>{iniciales(p.nombre)}</span>
          <span className="min-w-0">
            <span className="block font-medium text-[var(--color-text)] truncate">{p.nombre}</span>
            {p.alerta && <span className="block text-[12px] leading-4 text-[var(--color-error-em)] truncate">{p.alerta}</span>}
          </span>
        </div>
      </td>
      <td data-rotulo="Obras en el periodo" className="px-3 py-2">
        <span className="flex items-end gap-[3px] h-[22px]" role="img" aria-label={`${p.obrasPeriodo} obras en el periodo`}>
          {p.semanas.map((v, i) => (
            <span key={i} className="block w-[5px] rounded-[2px]" style={{ height: Math.max(2, Math.round(v / max * 22)), background: v ? p.color : '#E4E4E7' }} />
          ))}
          <span className="ml-2 self-center text-[12px] tabular-nums text-[var(--color-muted)]">{p.obrasPeriodo}</span>
        </span>
      </td>
      <td data-rotulo="Última obra" className={cn('px-3 py-2 whitespace-nowrap font-medium', dias === null || dias > 30 ? ROJO : dias > 10 ? AMBAR : 'text-[var(--color-text)]')}>
        {dias === null ? 'Nunca' : dias === 0 ? 'Hoy' : dias === 1 ? 'Ayer' : `Hace ${dias} días`}
      </td>
      <td data-rotulo="Cartera viva" className="px-3 py-2 tabular-nums">{p.viva}</td>
      <td data-rotulo="Atendida" className={cn('px-3 py-2 font-medium tabular-nums', tonoAtendida(atendida(p)))}>{textoPct(atendida(p))}</td>
      <td data-rotulo="Cierre" className={cn('px-3 py-2 font-medium tabular-nums whitespace-nowrap', tonoCierre(p))}>{textoCierre(p)}</td>
      <td data-rotulo="Calidad de ficha" className="px-3 py-2"><BarraCalidad valor={calidad(p)} /></td>
      <td data-rotulo="Visitas documentadas" className={cn('px-4 py-2 font-medium tabular-nums whitespace-nowrap', tonoVisitas(visitasDocumentadas(p)))}>{textoVisitas(p)}</td>
    </tr>
  )
}

function Esqueleto() {
  return (
    <div role="status" aria-live="polite" className="flex flex-col gap-7">
      <span className="sr-only">Cargando…</span>
      <div className="cifras grid grid-cols-2 lg:grid-cols-5 gap-3">
        {Array.from({ length: 5 }, (_, i) => (
          <div key={i} className="flex flex-col gap-2 p-4 rounded-[var(--radius-lg)] shadow-[0_0_0_1px_var(--color-border)]"><Bloque className="h-3.5 w-24" /><Bloque className="h-7 w-16" /><Bloque className="h-3 w-32" /></div>
        ))}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
        {Array.from({ length: 3 }, (_, i) => <Bloque key={i} className="h-[196px] rounded-[var(--radius-lg)]" />)}
      </div>
      <Bloque className="h-[320px] rounded-[var(--radius-lg)]" />
    </div>
  )
}

