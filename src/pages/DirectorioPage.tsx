import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { AlertTriangle, BookUser, Copy, Plus, Search } from 'lucide-react'
import { BotonFlotante, Layout, PageHeader, EmptyState } from '../components/Layout'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { Pagination } from '../components/ui/Pagination'
import { ColumnPicker } from '../components/ui/ColumnPicker'
import { SortPicker } from '../components/ui/SortPicker'
import { FilterPicker } from '../components/ui/FilterPicker'
import { ModalContacto } from '../components/directorio/ModalContacto'
import { ModalEmpresa } from '../components/directorio/ModalEmpresa'
import { TablaDirectorio, TablaDirectorioSkeleton } from '../components/directorio/TablaDirectorio'
import { useAuth } from '../hooks/useAuthContext'
import { useEsMovil } from '../hooks/useEsMovil'
import { useDirectorio } from '../hooks/useDirectorio'
import { cargarDuplicados, ETIQUETA_TIPO } from '../lib/directorio'
import { filasContactos, filasEmpresas, TABLA_CONTACTOS, TABLA_EMPRESAS, type DefTabla } from '../lib/directorioTabla'
import { aplicarFiltro, contarCondicionesActivas, sanitizarFiltro } from '../lib/obraFiltros'
import { compararPor, sanitizarOrden } from '../lib/obraOrden'
import { cn, normalizeStr } from '../lib/utils'
import type { FiltroObras } from '../types/database'

/**
 * Prototipo: directorio de empresas (promotoras y constructoras) y contactos de las obras (propuesta F1).
 * Cada pestaña es una tabla como la de obras —filtrar, ordenar, columnas y paginación— y su configuración
 * se guarda en la cuenta. Los admins ven el aviso de posibles duplicados.
 */
type Pestana = 'empresas' | 'contactos'

const PAGE_SIZES = [10, 25, 50, 100]
const PAGE_SIZE_KEY = 'directorio-page-size'
function leerPageSize(): number {
  try {
    const n = Number(localStorage.getItem(PAGE_SIZE_KEY))
    return PAGE_SIZES.includes(n) ? n : 25
  } catch { return 25 }
}

export function DirectorioPage() {
  const { isAdmin } = useAuth()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const pestana: Pestana = params.get('tab') === 'contactos' ? 'contactos' : 'empresas'
  const [creando, setCreando] = useState<'empresa' | 'contacto' | null>(null)
  const [nDuplicados, setNDuplicados] = useState(0)
  const { datos, error, recargar } = useDirectorio()

  useEffect(() => {
    if (!isAdmin) return
    let vivo = true
    cargarDuplicados().then(d => { if (vivo) setNDuplicados(d.length) }).catch(() => {})
    return () => { vivo = false }
  }, [isAdmin, datos])

  const empresas = useMemo(() => (datos ? filasEmpresas(datos) : null), [datos])
  const contactos = useMemo(() => (datos ? filasContactos(datos) : null), [datos])

  return (
    <Layout>
      <PageHeader
        title="Directorio"
        subtitle="Empresas y contactos de vuestras obras: se crean una vez y se reutilizan en cada obra."
        action={
          <div className="hidden sm:flex gap-2">
            <Button variant="secondary" onClick={() => setCreando('contacto')}><Plus className="h-4 w-4" /> Nuevo contacto</Button>
            <Button onClick={() => setCreando('empresa')}><Plus className="h-4 w-4" /> Nueva empresa</Button>
          </div>
        }
      />

      {isAdmin && nDuplicados > 0 && (
        <Link
          to="/directorio/duplicados"
          className="mb-5 flex items-center gap-3 rounded-[var(--radius-md)] bg-[var(--color-warning-bg)] px-3.5 py-3 text-[13px] text-[var(--color-warning-em)] hover:brightness-[0.98]"
        >
          <Copy className="h-4 w-4 shrink-0 text-[var(--color-warning)]" aria-hidden />
          <span className="flex-1"><strong className="font-semibold">{nDuplicados} {nDuplicados === 1 ? 'posible duplicado' : 'posibles duplicados'}</strong> por revisar.</span>
          <span className="font-semibold whitespace-nowrap">Revisar →</span>
        </Link>
      )}

      <div className="flex gap-1 mb-4 border-b border-[var(--color-border)]" role="tablist" aria-label="Directorio">
        {(['empresas', 'contactos'] as const).map(p => (
          <button
            key={p}
            type="button"
            role="tab"
            aria-selected={pestana === p}
            onClick={() => setParams(p === 'empresas' ? {} : { tab: p }, { replace: true })}
            className={cn('-mb-px h-9 px-3 border-b-2 text-[13px] font-medium transition-colors', pestana === p ? 'border-[var(--color-primary)] text-[var(--color-text)]' : 'border-transparent text-[var(--color-muted)] hover:text-[var(--color-text)]')}
          >
            {p === 'empresas' ? 'Empresas' : 'Contactos'}
            {datos && <span className="ml-1.5 font-normal tabular-nums text-[var(--color-muted)]">{p === 'empresas' ? datos.empresas.length : datos.contactos.length}</span>}
          </button>
        ))}
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-[var(--radius-lg)] bg-[var(--color-error-bg)] px-4 py-3 text-[13px] text-[var(--color-error-em)]">
          <AlertTriangle className="h-4 w-4 shrink-0" /> {error}
        </div>
      )}

      {/* key: cada pestaña empieza con su propia búsqueda y en la página 1 */}
      {!error && pestana === 'empresas' && (
        <PestanaTabla
          key="empresas"
          def={TABLA_EMPRESAS}
          filas={empresas}
          titulo={{ label: 'Empresa', nombre: f => f.e.nombre, subtitulo: f => ETIQUETA_TIPO[f.e.tipo] }}
          clave={f => f.e.id}
          enlace={f => `/directorio/empresas/${f.e.id}`}
          buscar={f => [f.e.nombre]}
          placeholder="Buscar empresa…"
          nombre={{ singular: 'empresa', plural: 'empresas' }}
        />
      )}
      {!error && pestana === 'contactos' && (
        <PestanaTabla
          key="contactos"
          def={TABLA_CONTACTOS}
          filas={contactos}
          titulo={{ label: 'Contacto', nombre: f => f.c.nombre, subtitulo: f => f.c.cargo }}
          clave={f => f.c.id}
          enlace={f => `/directorio/contactos/${f.c.id}`}
          buscar={f => [f.c.nombre, f.empresa?.nombre, f.c.email, f.c.telefono?.replace(/\D/g, '')]}
          placeholder="Buscar nombre, empresa o teléfono…"
          nombre={{ singular: 'contacto', plural: 'contactos' }}
        />
      )}

      <BotonFlotante label={pestana === 'empresas' ? 'Nueva empresa' : 'Nuevo contacto'} onClick={() => setCreando(pestana === 'empresas' ? 'empresa' : 'contacto')} />

      {creando === 'empresa' && (
        <ModalEmpresa datos={datos} onClose={() => setCreando(null)} onGuardado={e => { setCreando(null); void recargar(); navigate(`/directorio/empresas/${e.id}`) }} />
      )}
      {creando === 'contacto' && (
        <ModalContacto datos={datos} onCreado={recargar} onClose={() => setCreando(null)} onGuardado={c => { setCreando(null); void recargar(); navigate(`/directorio/contactos/${c.id}`) }} />
      )}
    </Layout>
  )
}

/** Una pestaña: búsqueda + Filtrar / Ordenar / Columnas + tabla + paginación, como el listado de obras. */
function PestanaTabla<T>({ def, filas, titulo, clave, enlace, buscar, placeholder, nombre }: {
  def: DefTabla<T>
  filas: T[] | null
  titulo: { label: string; nombre: (f: T) => string; subtitulo: (f: T) => string }
  clave: (f: T) => string
  enlace: (f: T) => string
  /** Textos donde busca el buscador */
  buscar: (f: T) => (string | null | undefined)[]
  placeholder: string
  nombre: { singular: string; plural: string }
}) {
  const { comercial, actualizarPreferencias } = useAuth()
  const config = comercial?.preferencias?.[def.preferencia]
  const [busqueda, setBusqueda] = useState('')
  const [filtro, setFiltro] = useState<FiltroObras>(() => sanitizarFiltro(config?.filtro, def.filtros))
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(leerPageSize)

  const esMovil = useEsMovil()
  const columnas = useMemo(() => {
    if (esMovil) return def.columnasDefecto // móvil: una sola vista, sin configurar
    const validas = (config?.columnas ?? []).filter(id => id in def.columnas)
    return validas.length ? validas : def.columnasDefecto
  }, [config?.columnas, def, esMovil])
  const orden = useMemo(() => sanitizarOrden(config?.orden, def.orden), [config?.orden, def])

  // Se guarda sobre las preferencias más recientes (no las del render en que se programó el guardado del filtro)
  const prefsRef = useRef(comercial?.preferencias)
  useEffect(() => { prefsRef.current = comercial?.preferencias }, [comercial?.preferencias])
  const guardar = (cambio: Partial<NonNullable<typeof config>>) => {
    const prefs = prefsRef.current
    actualizarPreferencias({ ...prefs, [def.preferencia]: { ...prefs?.[def.preferencia], ...cambio } })
  }
  // Debounce como en obras: una RPC por pausa al escribir un filtro, no por tecla
  const timeoutFiltro = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  useEffect(() => () => clearTimeout(timeoutFiltro.current), [])
  const cambiarFiltro = (next: FiltroObras) => {
    setFiltro(next)
    setPage(1)
    clearTimeout(timeoutFiltro.current)
    timeoutFiltro.current = setTimeout(() => guardar({ filtro: next }), 800)
  }

  const q = normalizeStr(busqueda.trim())
  const visibles = useMemo(() => {
    const conFiltro = aplicarFiltro(filas ?? [], filtro, def.filtros)
    const buscadas = q ? conFiltro.filter(f => buscar(f).some(t => t && normalizeStr(t).includes(q))) : conFiltro
    return [...buscadas].sort((a, b) => compararPor(a, b, orden.length ? orden : def.ordenDefecto, def.orden))
    // `buscar` es una función nueva en cada render del padre; su lógica no cambia
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filas, filtro, q, orden, def])

  const totalPages = Math.max(1, Math.ceil(visibles.length / pageSize))
  const pageActual = Math.min(page, totalPages)
  const pagina = visibles.slice((pageActual - 1) * pageSize, pageActual * pageSize)
  const labels = useMemo(() => Object.fromEntries(Object.entries(def.columnas).map(([id, c]) => [id, c.label])), [def])
  const labelsOrden = useMemo(() => Object.fromEntries(Object.entries(def.orden).map(([id, c]) => [id, c.label])), [def])
  const conCriterios = !!q || contarCondicionesActivas(filtro) > 0

  return (
    <>
      <div className="flex flex-col sm:flex-row sm:items-center gap-2 mb-4">
        <div className="flex-1 min-w-0 sm:max-w-sm">
          <Input
            placeholder={placeholder}
            value={busqueda}
            onChange={e => { setBusqueda(e.target.value); setPage(1) }}
            leftIcon={<Search className="h-3.5 w-3.5" />}
            className="h-7 pl-8"
            aria-label={`Buscar ${nombre.plural}`}
          />
        </div>
        <div className="barra-tabla flex flex-wrap items-center gap-2 sm:flex-nowrap sm:ml-auto">
          {filas && conCriterios && (
            <span className="max-sm:w-full text-[13px] text-[var(--color-muted)] tabular-nums whitespace-nowrap">{visibles.length} de {filas.length}</span>
          )}
          <FilterPicker filtro={filtro} onChange={cambiarFiltro} filas={filas ?? []} campos={def.filtros} lista={Object.keys(def.filtros)} textoTodas={def.textoTodas} />
          <SortPicker criterios={orden} onChange={next => { guardar({ orden: next }); setPage(1) }} campos={Object.keys(def.orden)} labels={labelsOrden} textoDefecto={def.textoOrdenDefecto} />
          {!esMovil && <ColumnPicker columnas={columnas} onChange={next => guardar({ columnas: next })} labels={labels} />}
        </div>
      </div>

      {!filas && <TablaDirectorioSkeleton titulo={titulo.label} columnas={columnas} defs={def.columnas} filas={Math.min(pageSize, 12)} />}

      {filas && visibles.length === 0 && (
        <EmptyState
          icon={BookUser}
          title={conCriterios ? 'Sin resultados' : `Sin ${nombre.plural}`}
          description={conCriterios ? 'Prueba con otros términos de búsqueda o cambia el filtro.' : `Aún no hay ${nombre.plural} en el directorio.`}
        />
      )}

      {filas && visibles.length > 0 && (
        <>
          <TablaDirectorio filas={pagina} columnas={columnas} defs={def.columnas} titulo={titulo} clave={clave} enlace={enlace} />
          <Pagination
            page={pageActual}
            totalItems={visibles.length}
            pageSize={pageSize}
            pageSizeOptions={PAGE_SIZES}
            onPageChange={setPage}
            onPageSizeChange={n => {
              setPageSize(n)
              setPage(1)
              try { localStorage.setItem(PAGE_SIZE_KEY, String(n)) } catch { /* solo se pierde el recordarlo */ }
            }}
          />
        </>
      )}
    </>
  )
}
