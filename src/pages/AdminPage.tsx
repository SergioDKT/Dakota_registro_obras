import { useState, useEffect, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, Filter, Building2 } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../hooks/useAuth'
import type { Obra, Comercial, Provincia } from '../types/database'
import { ObraCard } from '../components/ObraCard'
import { Layout, PageHeader, EmptyState } from '../components/Layout'
import { Input } from '../components/ui/Input'
import { Select } from '../components/ui/Select'
import { PageSpinner } from '../components/ui/Spinner'
import { normalizeStr } from '../lib/utils'

type ObraConRelaciones = Obra & {
  comerciales: { nombre: string; rol: string } | null
  provincias: { nombre: string } | null
}

export function AdminPage() {
  const { isAdmin } = useAuth()
  const navigate = useNavigate()

  useEffect(() => { if (!isAdmin) navigate('/obras', { replace: true }) }, [isAdmin, navigate])

  const [obras, setObras] = useState<ObraConRelaciones[]>([])
  const [comerciales, setComercialesData] = useState<Comercial[]>([])
  const [allProvincias, setAllProvincias] = useState<Provincia[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filterProv, setFilterProv] = useState('')
  const [filterCom, setFilterCom] = useState('')

  useEffect(() => {
    if (!isAdmin) return
    let active = true
    Promise.all([
      supabase.from('obras').select('*, comerciales(nombre, rol), provincias(nombre)').order('creado_en', { ascending: false }),
      supabase.from('comerciales').select('*').eq('activo', true).order('nombre'),
      supabase.from('provincias').select('*').order('nombre'),
    ]).then(([obrasRes, comRes, provRes]) => {
      if (!active) return
      setObras((obrasRes.data ?? []) as unknown as ObraConRelaciones[])
      setComercialesData(comRes.data ?? [])
      setAllProvincias(provRes.data ?? [])
      setLoading(false)
    })
    return () => { active = false }
  }, [isAdmin])

  const obrasFiltradas = useMemo(() => {
    const q = normalizeStr(search.trim())
    return obras.filter(o => {
      if (filterProv && o.provincia_codigo !== filterProv) return false
      if (filterCom && o.comercial_id !== filterCom) return false
      if (!q) return true
      return (
        normalizeStr(o.nombre_obra).includes(q) ||
        normalizeStr(o.direccion ?? '').includes(q) ||
        normalizeStr(o.jefe_obra ?? '').includes(q)
      )
    })
  }, [obras, search, filterProv, filterCom])

  if (!isAdmin) return null

  return (
    <Layout>
      <PageHeader
        title="Vista administrador"
        subtitle={`${obrasFiltradas.length} obras · todas las provincias`}
      />

      {/* Filtros */}
      <div className="flex flex-col sm:flex-row gap-3 mb-5 flex-wrap">
        <Input
          placeholder="Buscar obras…"
          value={search}
          onChange={e => setSearch(e.target.value)}
          leftIcon={<Search className="h-4 w-4" />}
          className="sm:max-w-xs"
        />
        <div className="flex items-center gap-2 sm:max-w-[200px] w-full">
          <Filter className="h-4 w-4 text-[var(--color-muted)] shrink-0" />
          <Select value={filterProv} onChange={e => setFilterProv(e.target.value)} aria-label="Filtrar por provincia">
            <option value="">Todas las provincias</option>
            {allProvincias.map(p => <option key={p.codigo} value={p.codigo}>{p.nombre}</option>)}
          </Select>
        </div>
        <div className="sm:max-w-[200px] w-full">
          <Select value={filterCom} onChange={e => setFilterCom(e.target.value)} aria-label="Filtrar por comercial">
            <option value="">Todos los comerciales</option>
            {comerciales.map(c => <option key={c.id} value={c.id}>{c.nombre}</option>)}
          </Select>
        </div>
      </div>

      {loading && <PageSpinner />}

      {!loading && obrasFiltradas.length === 0 && (
        <EmptyState
          icon={Building2}
          title="Sin resultados"
          description="No hay obras que coincidan con los filtros seleccionados."
        />
      )}

      {!loading && obrasFiltradas.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {obrasFiltradas.map(obra => (
            <ObraCard key={obra.id} obra={obra} />
          ))}
        </div>
      )}
    </Layout>
  )
}
