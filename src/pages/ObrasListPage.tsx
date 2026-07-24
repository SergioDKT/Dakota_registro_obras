import { useState, useEffect, useMemo, useRef } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Plus, Search, Building2, LayoutGrid, List, Download } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../hooks/useAuthContext'
import type { Obra, FiltroObras } from '../types/database'
import { ObraCard } from '../components/ObraCard'
import { ObraTable } from '../components/ObraTable'
import { ObraPreviewModal } from '../components/ObraPreviewModal'
import { ExportObrasModal } from '../components/ExportObrasModal'
import { Layout, PageHeader, EmptyState } from '../components/Layout'
import type { ModalOrigin } from '../components/ui/Modal'
import { Input } from '../components/ui/Input'
import { Button } from '../components/ui/Button'
import { PageSpinner } from '../components/ui/Spinner'
import { Pagination } from '../components/ui/Pagination'
import { ColumnPicker } from '../components/ui/ColumnPicker'
import { SortPicker } from '../components/ui/SortPicker'
import { FilterPicker } from '../components/ui/FilterPicker'
import { sanitizarColumnasObra } from '../lib/obraTableColumns'
import { compararObras, sanitizarOrdenObras } from '../lib/obraOrden'
import { aplicarFiltroObras, contarCondicionesActivas, sanitizarFiltroObras } from '../lib/obraFiltros'
import { normalizeStr, cn } from '../lib/utils'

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

export function ObrasListPage() {
  const { comercial, actualizarPreferencias } = useAuth()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()

  const [obras, setObras] = useState<ObraConRelaciones[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [filtro, setFiltro] = useState<FiltroObras>(() => {
    const provinciaUrlInicial = searchParams.get('provincia')
    return provinciaUrlInicial
      ? filtroDesdeProvinciaUrl(provinciaUrlInicial)
      : sanitizarFiltroObras(comercial?.preferencias?.obras_filtros)
  })
  const [vista, setVistaState] = useState<VistaObras>(
    () => (localStorage.getItem(VISTA_STORAGE_KEY) as VistaObras) ?? 'grid'
  )
  const [pageSize, setPageSizeState] = useState(() => readPageSize(vista))
  const [page, setPage] = useState(1)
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
      setLoading(true)
      setError(null)

      const query = supabase
        .from('obras')
        .select('*, comerciales(nombre, rol, color), provincias(nombre), visitas(count)')
        .order('creado_en', { ascending: false })

      const { data, error: err } = await query

      if (!active) return
      if (err) {
        setError('No se pudieron cargar las obras. Inténtalo de nuevo.')
      } else {
        setObras((data ?? []) as unknown as ObraConRelaciones[])
      }
      setLoading(false)
    }

    fetchObras()
    return () => { active = false }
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

  return (
    <Layout>
      <PageHeader
        title="Obras"
        subtitle={`${obrasFiltradas.length} ${obrasFiltradas.length === 1 ? 'registro' : 'registros'}`}
        action={
          <Button onClick={() => navigate('/obras/nueva')} size="md">
            <Plus className="h-4 w-4" />
            <span className="hidden sm:inline">Nueva obra</span>
            <span className="sm:hidden">Nueva</span>
          </Button>
        }
      />

      {/* Filtros */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-5">
        <Input
          placeholder="Buscar por nombre, dirección o jefe de obra…"
          value={search}
          onChange={e => cambiarSearch(e.target.value)}
          leftIcon={<Search className="h-4 w-4" />}
          className="sm:max-w-xs"
          aria-label="Buscar obras"
        />
        <div className="flex items-center gap-2 sm:ml-auto">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setExportOpen(true)}
            disabled={loading || obras.length === 0}
            aria-label="Exportar CSV"
          >
            <Download className="h-4 w-4" />
            <span className="hidden sm:inline">Exportar CSV</span>
          </Button>

          <FilterPicker filtro={filtro} onChange={cambiarFiltro} obras={obras} />

          <SortPicker criterios={criteriosOrden} onChange={handleOrdenChange} />

          <ColumnPicker columnas={columnasTabla} onChange={handleColumnasChange} disabled={vista !== 'lista'} />

          <div
            className="inline-flex rounded-[var(--radius-md)] border border-[var(--color-border)] p-0.5 ml-auto sm:ml-0"
            role="group"
            aria-label="Tipo de vista"
          >
            <button
              type="button"
              aria-pressed={vista === 'grid'}
              onClick={() => cambiarVista('grid')}
              className={cn(
                'flex items-center gap-1.5 px-3 py-1.5 rounded-[3px] text-[13px] font-medium transition-colors duration-150',
                vista === 'grid' ? 'bg-[#E6EEF5] text-[#005496]' : 'text-[var(--color-muted)] hover:text-[var(--color-text)]'
              )}
            >
              <LayoutGrid className="h-4 w-4" />
              <span className="hidden sm:inline">Tarjetas</span>
            </button>
            <button
              type="button"
              aria-pressed={vista === 'lista'}
              onClick={() => cambiarVista('lista')}
              className={cn(
                'flex items-center gap-1.5 px-3 py-1.5 rounded-[3px] text-[13px] font-medium transition-colors duration-150',
                vista === 'lista' ? 'bg-[#E6EEF5] text-[#005496]' : 'text-[var(--color-muted)] hover:text-[var(--color-text)]'
              )}
            >
              <List className="h-4 w-4" />
              <span className="hidden sm:inline">Lista</span>
            </button>
          </div>
        </div>
      </div>

      {/* Estado de carga */}
      {loading && <PageSpinner />}

      {!loading && error && (
        <div className="rounded-[var(--radius-md)] bg-[var(--color-error-bg)] border border-red-200 px-4 py-3 text-sm text-[var(--color-error)]">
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

      {!loading && !error && obrasFiltradas.length > 0 && vista === 'grid' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {obrasPagina.map(obra => (
            <ObraCard key={obra.id} obra={obra} onPreview={previewActivado ? abrirPreview : undefined} />
          ))}
        </div>
      )}

      {!loading && !error && obrasFiltradas.length > 0 && vista === 'lista' && (
        <ObraTable obras={obrasPagina} columnas={columnasTabla} onPreview={previewActivado ? abrirPreview : undefined} />
      )}

      {!loading && !error && obrasFiltradas.length > 0 && (
        <Pagination
          page={pageActual}
          totalItems={obrasFiltradas.length}
          pageSize={pageSize}
          pageSizeOptions={PAGE_SIZE_OPTIONS[vista]}
          onPageChange={setPage}
          onPageSizeChange={cambiarPageSize}
        />
      )}

      {/* FAB móvil */}
      <button
        onClick={() => navigate('/obras/nueva')}
        aria-label="Nueva obra"
        className="sm:hidden fixed bottom-20 right-4 z-20 h-14 w-14 rounded-full bg-[var(--color-primary)] text-white shadow-[var(--shadow-lg)] flex items-center justify-center hover:bg-[var(--color-primary-hover)] active:scale-95 transition-transform"
      >
        <Plus className="h-6 w-6" />
      </button>

      {previewObra && <ObraPreviewModal obra={previewObra} onClose={cerrarPreview} origin={previewOrigin} />}
      {exportOpen && <ExportObrasModal obras={obras} onClose={() => setExportOpen(false)} />}
    </Layout>
  )
}
