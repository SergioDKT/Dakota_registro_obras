import { useState, useEffect, useMemo } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Plus, Search, Filter, Building2 } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../hooks/useAuth'
import type { Obra } from '../types/database'
import { ObraCard } from '../components/ObraCard'
import { Layout, PageHeader, EmptyState } from '../components/Layout'
import { Input } from '../components/ui/Input'
import { Select } from '../components/ui/Select'
import { Button } from '../components/ui/Button'
import { PageSpinner } from '../components/ui/Spinner'
import { normalizeStr } from '../lib/utils'

type ObraConRelaciones = Obra & {
  comerciales: { nombre: string; rol: string } | null
  provincias: { nombre: string } | null
}

export function ObrasListPage() {
  const { provincias, isAdmin } = useAuth()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  const [obras, setObras] = useState<ObraConRelaciones[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  // Provincia inicial desde la URL (?provincia=XX), p. ej. al llegar desde el Mapa de obras.
  const [filterProvincia, setFilterProvincia] = useState<string>(searchParams.get('provincia') ?? '')

  useEffect(() => {
    let active = true

    async function fetchObras() {
      setLoading(true)
      setError(null)

      const query = supabase
        .from('obras')
        .select('*, comerciales(nombre, rol), provincias(nombre)')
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
    return obras.filter(obra => {
      const matchProv = !filterProvincia || obra.provincia_codigo === filterProvincia
      if (!matchProv) return false
      if (!q) return true
      return (
        normalizeStr(obra.nombre_obra).includes(q) ||
        normalizeStr(obra.direccion ?? '').includes(q) ||
        normalizeStr(obra.jefe_obra ?? '').includes(q) ||
        normalizeStr(obra.provincias?.nombre ?? '').includes(q)
      )
    })
  }, [obras, search, filterProvincia])

  const showProvinciaFilter = provincias.length > 1 || isAdmin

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
      <div className="flex flex-col sm:flex-row gap-3 mb-5">
        <Input
          placeholder="Buscar por nombre, dirección o jefe de obra…"
          value={search}
          onChange={e => setSearch(e.target.value)}
          leftIcon={<Search className="h-4 w-4" />}
          className="sm:max-w-xs"
          aria-label="Buscar obras"
        />
        {showProvinciaFilter && (
          <div className="flex items-center gap-2 sm:max-w-[200px] w-full">
            <Filter className="h-4 w-4 text-[var(--color-muted)] shrink-0" />
            <Select
              value={filterProvincia}
              onChange={e => setFilterProvincia(e.target.value)}
              aria-label="Filtrar por provincia"
            >
              <option value="">Todas las provincias</option>
              {(isAdmin
                ? [...new Map(obras.map(o => [o.provincia_codigo, o.provincias?.nombre ?? o.provincia_codigo])).entries()]
                : provincias.map(p => [p.codigo, p.nombre] as [string, string])
              ).map(([codigo, nombre]) => (
                <option key={codigo} value={codigo}>{nombre}</option>
              ))}
            </Select>
          </div>
        )}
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
          title={search || filterProvincia ? 'Sin resultados' : 'Aún no hay obras registradas'}
          description={
            search || filterProvincia
              ? 'Prueba con otros términos de búsqueda o cambia el filtro.'
              : 'Pulsa "Nueva obra" para registrar la primera prescripción.'
          }
          action={
            !search && !filterProvincia ? (
              <Button onClick={() => navigate('/obras/nueva')}>
                <Plus className="h-4 w-4" />
                Nueva obra
              </Button>
            ) : undefined
          }
        />
      )}

      {!loading && !error && obrasFiltradas.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pb-20 sm:pb-0">
          {obrasFiltradas.map(obra => (
            <ObraCard key={obra.id} obra={obra} />
          ))}
        </div>
      )}

      {/* FAB móvil */}
      <button
        onClick={() => navigate('/obras/nueva')}
        aria-label="Nueva obra"
        className="sm:hidden fixed bottom-20 right-4 z-20 h-14 w-14 rounded-full bg-[var(--color-primary)] text-white shadow-[var(--shadow-lg)] flex items-center justify-center hover:bg-[var(--color-primary-hover)] active:scale-95 transition-transform"
      >
        <Plus className="h-6 w-6" />
      </button>
    </Layout>
  )
}
