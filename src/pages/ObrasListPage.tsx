import { lazy, Suspense, useState, useEffect, useMemo, useRef } from 'react'
import { useNavigate, useNavigationType, useSearchParams } from 'react-router-dom'
import { Plus, Search, Building2, LayoutGrid, List, Download } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../hooks/useAuthContext'
import { useEsMovil } from '../hooks/useEsMovil'
import type { Obra, FiltroObras } from '../types/database'
import { ObraCard, ObraFila } from '../components/ObraCard'
import { ObraTable, ObraTableSkeleton } from '../components/ObraTable'
// Prototipo: la vista previa y la exportación solo se descargan al abrirlas (o antes, en segundo plano)
const ObraPreviewModal = lazy(() => import('../components/ObraPreviewModal').then(m => ({ default: m.ObraPreviewModal })))
const ExportObrasModal = lazy(() => import('../components/ExportObrasModal').then(m => ({ default: m.ExportObrasModal })))
import { BotonFlotante, Layout, PageHeader, EmptyState } from '../components/Layout'
import type { ModalOrigin } from '../components/ui/Modal'
import { Input } from '../components/ui/Input'
import { Button } from '../components/ui/Button'
import { SkeletonFilas, SkeletonTarjetas } from '../components/ui/Skeleton'
import { Pagination } from '../components/ui/Pagination'
import { ColumnPicker } from '../components/ui/ColumnPicker'
import { SortPicker } from '../components/ui/SortPicker'
import { FilterPicker } from '../components/ui/FilterPicker'
import { sanitizarColumnasObra } from '../lib/obraTableColumns'
import { compararObras, sanitizarOrdenObras } from '../lib/obraOrden'
import { aplicarFiltroObras, CAMPOS_FILTRO, CAMPOS_FILTRO_LISTA, contarCondicionesActivas, sanitizarFiltroObras } from '../lib/obraFiltros'
import { normalizeStr, cn, formatDate } from '../lib/utils'

type VistaObras = 'grid' | 'lista'
const VISTA_STORAGE_KEY = 'obras-vista'

// Tarjetas: bloques grandes, 3 columnas en desktop -> 12 (4 filas) es un buen default.
// Lista: filas compactas, se pueden escanear muchas de un vistazo -> 25 por página.
const PAGE_SIZE_OPTIONS: Record<VistaObras, number[]> = {
  grid: [6, 12, 24, 48],
  lista: [10, 25, 50, 100],
}
const PAGE_SIZE_DEFAULT: Record<VistaObras, number> = { grid: 12, lista: 25 }
const PAGE_SIZE_STORAGE_KEY: Record<VistaObras, string> = {
  grid: 'obras-page-size-grid',
  lista: 'obras-page-size-lista',
}

// Móvil: una sola vista (ObraFila) y sin opciones
const PAGE_SIZE_MOVIL = 25

function readPageSize(vista: VistaObras): number {
  const stored = Number(localStorage.getItem(PAGE_SIZE_STORAGE_KEY[vista]))
  return PAGE_SIZE_OPTIONS[vista].includes(stored) ? stored : PAGE_SIZE_DEFAULT[vista]
}

type ObraConRelaciones = Obra & {
  comerciales: { nombre: string; rol: string; color: string | null } | null
  provincias: { nombre: string } | null
}

// Filtro derivado del deep-link `?provincia=XX` (p. ej. al llegar desde el Mapa de obras) —
// intención explícita e inmediata del clic, así que sustituye (no se combina con) el filtro
// guardado en preferencias, y no se persiste hasta que el usuario lo edite.
function filtroDesdeProvinciaUrl(codigo: string): FiltroObras {
  return { conector: 'y', condiciones: [{ campo: 'provincia', operador: 'es', valor: codigo }] }
}

/**
 * Prototipo: caché en memoria de la lista (por usuario). Al volver de una ficha se pinta al
 * instante con lo último cargado y se refresca en segundo plano. Página y scroll solo se recuperan al volver
 * atrás (desde una obra); entrando desde el menú se empieza en la página 1. La búsqueda se mantiene siempre.
 * Vive solo en esta pestaña; un logout/login de otro usuario no la reutiliza (clave = id).
 */
const cacheLista: { userId?: string; obras?: ObraConRelaciones[]; page?: number; search?: string; scrollY?: number } = {}

/**
 * Prototipo: además, la última lista se guarda en el dispositivo (por usuario). Al abrir la app se pinta
 * al instante y, sin conexión, se sigue viendo con un aviso. Se borra al cerrar sesión (useAuth).
 */
const OBRAS_GUARDADAS_KEY = 'dk-obras' // useAuth la borra al cerrar sesión
type ObrasGuardadas = { userId: string; guardadoEn: string; obras: ObraConRelaciones[] }
function leerObrasGuardadas(userId: string | undefined): ObrasGuardadas | null {
  if (!userId) return null
  try {
    const g = JSON.parse(localStorage.getItem(OBRAS_GUARDADAS_KEY) ?? 'null') as ObrasGuardadas | null
    return g && g.userId === userId && Array.isArray(g.obras) ? g : null
  } catch { return null }
}
function guardarObras(userId: string, obras: ObraConRelaciones[]) {
  try { localStorage.setItem(OBRAS_GUARDADAS_KEY, JSON.stringify({ userId, guardadoEn: new Date().toISOString(), obras })) } catch { /* sin espacio: solo se pierde la apertura instantánea */ }
}

export function ObrasListPage() {
  const { comercial, actualizarPreferencias } = useAuth()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  // Volver atrás (p. ej. desde una obra) recupera página y scroll; entrar desde el menú empieza en la página 1, arriba
  const tipoNavegacion = useNavigationType()
  const [volviendo] = useState(() => tipoNavegacion === 'POP')

  const [cached] = useState(() => {
    if (cacheLista.userId === comercial?.id && cacheLista.obras) return { ...cacheLista }
    const g = leerObrasGuardadas(comercial?.id)
    return g ? { obras: g.obras, page: undefined, search: undefined, scrollY: undefined, guardadoEn: g.guardadoEn } : null
  })
  // Fecha de la copia guardada que se está mostrando porque no se pudo actualizar (sin conexión)
  const [sinConexionDesde, setSinConexionDesde] = useState<string | null>(null)
  const [obras, setObras] = useState<ObraConRelaciones[]>(() => cached?.obras ?? [])
  const [loading, setLoading] = useState(!cached)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState(() => cached?.search ?? '')
  const [filtro, setFiltro] = useState<FiltroObras>(() => {
    const provinciaUrlInicial = searchParams.get('provincia')
    return provinciaUrlInicial
      ? filtroDesdeProvinciaUrl(provinciaUrlInicial)
      : sanitizarFiltroObras(comercial?.preferencias?.obras_filtros)
  })
  const [vista, setVistaState] = useState<VistaObras>(
    () => (localStorage.getItem(VISTA_STORAGE_KEY) as VistaObras) ?? 'grid'
  )
  const esMovil = useEsMovil()
  const [pageSizeElegido, setPageSizeState] = useState(() => readPageSize(vista))
  const pageSize = esMovil ? PAGE_SIZE_MOVIL : pageSizeElegido
  const [page, setPage] = useState(() => (volviendo ? cached?.page ?? 1 : 1))
  const [exportOpen, setExportOpen] = useState(false)

  // La página vuelve a 1 en el mismo gesto que cambia vista/tamaño/búsqueda/filtro/orden
  // (no reaccionando a esos cambios desde un efecto aparte): son acciones discretas del
  // usuario, no valores derivados de props que cambien "solos" entre renders.
  const cambiarVista = (next: VistaObras) => {
    setVistaState(next)
    localStorage.setItem(VISTA_STORAGE_KEY, next)
    const nextPageSize = readPageSize(next)
    setPageSizeState(nextPageSize)
    localStorage.setItem(PAGE_SIZE_STORAGE_KEY[next], String(nextPageSize))
    setPage(1)
  }
  const cambiarPageSize = (next: number) => {
    setPageSizeState(next)
    localStorage.setItem(PAGE_SIZE_STORAGE_KEY[vista], String(next))
    setPage(1)
  }
  const cambiarPagina = (next: number) => {
    setPage(next)
    // En móvil la página siguiente se leería desde el final
    if (esMovil) document.getElementById('contenido')?.scrollTo(0, 0)
  }
  const cambiarSearch = (next: string) => { setSearch(next); setPage(1) }

  // Debounce (no una RPC por tecla/click): `actualizarPreferencias` hace un update
  // optimista + llamada a la RPC en cada invocación.
  const persistFiltroTimeout = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const cambiarFiltro = (next: FiltroObras) => {
    setFiltro(next)
    setPage(1)
    clearTimeout(persistFiltroTimeout.current)
    persistFiltroTimeout.current = setTimeout(() => {
      actualizarPreferencias({ ...comercial?.preferencias, obras_filtros: next })
    }, 800)
  }

  useEffect(() => {
    let active = true

    async function fetchObras() {
      // Con caché no se muestra el spinner: la lista ya está pintada y se actualiza al llegar los datos
      if (!cached) setLoading(true)
      setError(null)

      const query = supabase
        .from('obras')
        .select('*, comerciales(nombre, rol, color), provincias(nombre), visitas(count)')
        .order('creado_en', { ascending: false })

      const { data, error: err } = await query

      if (!active) return
      if (err) {
        if (!cached) setError('No se pudieron cargar las obras. Inténtalo de nuevo.')
        else setSinConexionDesde(leerObrasGuardadas(comercial?.id)?.guardadoEn ?? new Date().toISOString())
      } else {
        const nuevas = (data ?? []) as unknown as ObraConRelaciones[]
        setObras(nuevas)
        setSinConexionDesde(null)
        if (comercial?.id) guardarObras(comercial.id, nuevas)
      }
      setLoading(false)
    }

    fetchObras()
    return () => { active = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Mantener la caché al día y recordar el scroll al salir (para volver al mismo punto)
  useEffect(() => {
    Object.assign(cacheLista, { userId: comercial?.id, obras, page, search })
  }, [comercial?.id, obras, page, search])
  useEffect(() => {
    // El scroll vive en el panel de contenido del Layout (#contenido), no en la ventana
    const panel = () => document.getElementById('contenido')
    if (volviendo && cached?.scrollY) requestAnimationFrame(() => panel()?.scrollTo(0, cached.scrollY!))
    const el = panel()
    const guardar = () => { if (el) cacheLista.scrollY = el.scrollTop }
    el?.addEventListener('scroll', guardar, { passive: true })
    return () => el?.removeEventListener('scroll', guardar)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const obrasFiltradas = useMemo(() => {
    const q = normalizeStr(search.trim())
    const conFiltro = aplicarFiltroObras(obras, filtro)
    if (!q) return conFiltro
    return conFiltro.filter(obra =>
      normalizeStr(obra.nombre_obra).includes(q) ||
      normalizeStr(obra.direccion ?? '').includes(q) ||
      normalizeStr(obra.jefe_obra ?? '').includes(q) ||
      normalizeStr(obra.provincias?.nombre ?? '').includes(q)
    )
  }, [obras, search, filtro])

  const criteriosOrden = useMemo(
    () => sanitizarOrdenObras(comercial?.preferencias?.obras_tabla_orden),
    [comercial?.preferencias]
  )
  const handleOrdenChange = (next: typeof criteriosOrden) => {
    actualizarPreferencias({ ...comercial?.preferencias, obras_tabla_orden: next })
    setPage(1)
  }

  const obrasOrdenadas = useMemo(() => {
    if (criteriosOrden.length === 0) return obrasFiltradas
    return [...obrasFiltradas].sort((a, b) => compararObras(a, b, criteriosOrden))
  }, [obrasFiltradas, criteriosOrden])

  const totalPages = Math.max(1, Math.ceil(obrasOrdenadas.length / pageSize))
  const pageActual = Math.min(page, totalPages)
  const obrasPagina = useMemo(
    () => obrasOrdenadas.slice((pageActual - 1) * pageSize, pageActual * pageSize),
    [obrasOrdenadas, pageActual, pageSize]
  )

  const columnasTabla = useMemo(
    () => sanitizarColumnasObra(comercial?.preferencias?.obras_tabla_columnas),
    [comercial?.preferencias]
  )
  const handleColumnasChange = (next: typeof columnasTabla) => {
    actualizarPreferencias({ ...comercial?.preferencias, obras_tabla_columnas: next })
  }

  // Preview estilo Notion: el id vive en la URL (?obra=), no en useState — así el
  // botón atrás lo cierra en vez de salir del listado, y es compartible/recargable.
  // El origen (para que el modal crezca desde la tarjeta/fila pulsada) sí vive en
  // useState aparte: no tiene sentido en la URL y se pierde con recarga/atrás —
  // en ese caso el modal cae de vuelta a crecer desde el centro.
  const previewObraId = searchParams.get('obra')
  const previewObra = useMemo(
    () => (previewObraId ? obras.find(o => o.id === previewObraId) ?? null : null),
    [obras, previewObraId]
  )
  const [previewOrigin, setPreviewOrigin] = useState<ModalOrigin | undefined>()
  const previewActivado = comercial?.preferencias?.preview_obras_activado ?? true
  const abrirPreview = (obra: ObraConRelaciones, origin: ModalOrigin) => {
    setPreviewOrigin(origin)
    setSearchParams(prev => {
      const next = new URLSearchParams(prev)
      next.set('obra', obra.id)
      return next
    })
  }
  const cerrarPreview = () => {
    setSearchParams(prev => {
      const next = new URLSearchParams(prev)
      next.delete('obra')
      return next
    })
  }

  // En móvil va arriba, junto al título; en escritorio, en la barra de la tabla
  const exportar = (
    <Button
      variant="secondary"
      size="sm"
      onClick={() => setExportOpen(true)}
      disabled={loading || obras.length === 0}
      aria-label="Exportar CSV"
    >
      <Download className="h-4 w-4" />
      <span className="hidden sm:inline">Exportar<span className="max-lg:hidden"> CSV</span></span>
    </Button>
  )
  const tipoVista = (
    <div
      className="inline-flex rounded-[10px] bg-[#F5F5F5] p-0.5 gap-0.5"
      role="group"
      aria-label="Tipo de vista"
    >
      <button
        type="button"
        aria-pressed={vista === 'grid'}
        onClick={() => cambiarVista('grid')}
        className={cn(
          'flex items-center gap-1.5 h-6 px-2.5 rounded-[var(--radius-md)] text-[12px] font-medium transition-colors duration-150',
          vista === 'grid' ? 'bg-white text-[var(--color-text)] shadow-[var(--shadow-low)]' : 'text-[var(--color-muted)] hover:text-[var(--color-text)]'
        )}
      >
        <LayoutGrid className="h-4 w-4" />
        <span>Tarjetas</span>
      </button>
      <button
        type="button"
        aria-pressed={vista === 'lista'}
        onClick={() => cambiarVista('lista')}
        className={cn(
          'flex items-center gap-1.5 h-6 px-2.5 rounded-[var(--radius-md)] text-[12px] font-medium transition-colors duration-150',
          vista === 'lista' ? 'bg-white text-[var(--color-text)] shadow-[var(--shadow-low)]' : 'text-[var(--color-muted)] hover:text-[var(--color-text)]'
        )}
      >
        <List className="h-4 w-4" />
        <span>Lista</span>
      </button>
    </div>
  )

  return (
    <Layout>
      <PageHeader
        title="Obras"
        subtitle={`${obrasFiltradas.length} ${obrasFiltradas.length === 1 ? 'registro' : 'registros'}`}
        action={
          <>
            <Button onClick={() => navigate('/obras/nueva')} size="md" className="hidden sm:inline-flex">
              <Plus className="h-4 w-4" />
              Nueva obra
            </Button>
            <div className="sm:hidden">{exportar}</div>
          </>
        }
      />

      {/* Filtros */}
      <div className="flex flex-col lg:flex-row lg:items-center gap-2 mb-4">
        <div className="flex-1 min-w-0 lg:max-w-sm">
          <Input
            placeholder={esMovil ? 'Buscar obra, dirección o jefe…' : 'Buscar por nombre, dirección o jefe de obra…'}
            value={search}
            onChange={e => cambiarSearch(e.target.value)}
            leftIcon={<Search className="h-3.5 w-3.5" />}
            className="h-7 pl-8"
            aria-label="Buscar obras"
          />
        </div>
        <div className="barra-tabla flex sm:flex-wrap items-center gap-2 lg:ml-auto">
          <div className="hidden sm:block">{exportar}</div>

          <FilterPicker filtro={filtro} onChange={cambiarFiltro} filas={obras} campos={CAMPOS_FILTRO} lista={CAMPOS_FILTRO_LISTA} />

          <SortPicker criterios={criteriosOrden} onChange={handleOrdenChange} />

          {!esMovil && <div className={vista === 'lista' ? undefined : 'max-lg:hidden'}><ColumnPicker columnas={columnasTabla} onChange={handleColumnasChange} disabled={vista !== 'lista'} /></div>}

          <div className="hidden sm:block max-lg:ml-auto">{tipoVista}</div>
        </div>
      </div>

      {/* Estado de carga */}
      {/* Esqueleto con la configuración del usuario: sus columnas y su tamaño de página (hasta lo que cabe en pantalla) */}
      {loading && (esMovil ? <SkeletonFilas /> : vista === 'grid'
        ? <SkeletonTarjetas n={Math.min(pageSize, 12)} />
        : <ObraTableSkeleton columnas={columnasTabla} filas={Math.min(pageSize, 12)} />)}

      {sinConexionDesde && (
        <div className="mb-4 flex items-center gap-2 rounded-[var(--radius-lg)] bg-[var(--color-warning-bg)] px-4 py-2.5 text-[13px] text-[var(--color-warning-em)]" role="status">
          <span className="h-1.5 w-1.5 rounded-full bg-[var(--color-warning)] shrink-0" aria-hidden />
          Sin conexión: mostrando las obras guardadas el {formatDate(sinConexionDesde)}. Se actualizarán al recuperar la conexión.
        </div>
      )}

      {!loading && error && (
        <div className="rounded-[var(--radius-md)] bg-[var(--color-error-bg)] px-4 py-3 text-[13px] text-[var(--color-error)]">
          {error}
        </div>
      )}

      {/* Grid de obras */}
      {!loading && !error && obrasFiltradas.length === 0 && (
        <EmptyState
          icon={Building2}
          title={search || contarCondicionesActivas(filtro) > 0 ? 'Sin resultados' : 'Aún no hay obras registradas'}
          description={
            search || contarCondicionesActivas(filtro) > 0
              ? 'Prueba con otros términos de búsqueda o cambia el filtro.'
              : 'Pulsa "Nueva obra" para registrar la primera prescripción.'
          }
          action={
            !search && contarCondicionesActivas(filtro) === 0 ? (
              <Button onClick={() => navigate('/obras/nueva')}>
                <Plus className="h-4 w-4" />
                Nueva obra
              </Button>
            ) : undefined
          }
        />
      )}

      {!loading && !error && esMovil && obrasFiltradas.length > 0 && (
        <div>
          {obrasPagina.map(obra => (
            <ObraFila key={obra.id} obra={obra} onPreview={previewActivado ? abrirPreview : undefined} />
          ))}
        </div>
      )}

      {!loading && !error && !esMovil && obrasFiltradas.length > 0 && vista === 'grid' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-4 xl:gap-5">
          {obrasPagina.map(obra => (
            <ObraCard key={obra.id} obra={obra} onPreview={previewActivado ? abrirPreview : undefined} />
          ))}
        </div>
      )}

      {!loading && !error && !esMovil && obrasFiltradas.length > 0 && vista === 'lista' && (
        <ObraTable obras={obrasPagina} columnas={columnasTabla} onPreview={previewActivado ? abrirPreview : undefined} />
      )}

      {!loading && !error && obrasFiltradas.length > 0 && (
        <Pagination
          page={pageActual}
          totalItems={obrasFiltradas.length}
          pageSize={pageSize}
          pageSizeOptions={esMovil ? [PAGE_SIZE_MOVIL] : PAGE_SIZE_OPTIONS[vista]}
          onPageChange={cambiarPagina}
          onPageSizeChange={cambiarPageSize}
        />
      )}

      <BotonFlotante label="Nueva obra" onClick={() => navigate('/obras/nueva')} />

      <Suspense fallback={null}>
        {previewObra && <ObraPreviewModal obra={previewObra} onClose={cerrarPreview} origin={previewOrigin} />}
        {exportOpen && <ExportObrasModal obras={obras} onClose={() => setExportOpen(false)} />}
      </Suspense>
    </Layout>
  )
}
