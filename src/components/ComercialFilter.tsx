import { MultiSelectFilter } from './ui/MultiSelectFilter'

export interface ComercialFilterOption {
  id: string
  nombre: string
  color: string
  total: number
  provincias: number
}

interface ComercialFilterProps {
  options: ComercialFilterOption[]
  selected: Set<string>
  onChange: (next: Set<string>) => void
}

/**
 * Wrapper fino sobre `MultiSelectFilter` para el filtro de comerciales del
 * mapa: fija las etiquetas y arma el `meta` (nº de obras y provincias) a
 * partir del ranking.
 */
export function ComercialFilter({ options, selected, onChange }: ComercialFilterProps) {
  const opciones = options.map(o => ({
    id: o.id,
    nombre: o.nombre,
    color: o.color,
    meta: `${o.total} ${o.total === 1 ? 'obra' : 'obras'} · ${o.provincias} ${o.provincias === 1 ? 'provincia' : 'provincias'}`,
  }))

  return (
    <MultiSelectFilter
      options={opciones}
      selected={selected}
      onChange={onChange}
      titulo="Comerciales"
      labelTodos="Todos los comerciales"
      nounSingular="comercial"
      nounPlural="comerciales"
      searchPlaceholder="Buscar comercial…"
    />
  )
}
