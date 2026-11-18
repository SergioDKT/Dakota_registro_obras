import { supabase } from './supabase'
import { cargar, precargar } from './cacheDatos'
import type { Obra, Visita } from '../types/database'

/** Prototipo: consultas de la ficha de obra, compartidas por la ficha, sus visitas y la precarga desde la lista. */
export type ObraCompleta = Obra & {
  comerciales: { nombre: string; email: string; rol: string; color: string | null } | null
  provincias: { nombre: string } | null
}
export type VisitaConAutor = Visita & { comerciales: { nombre: string; rol: string; color: string | null } | null }

export const claveObra = (id: string) => `obra:${id}`
export const claveVisitas = (id: string) => `visitas:${id}`

async function pedirObra(id: string): Promise<ObraCompleta> {
  const { data, error } = await supabase
    .from('obras')
    .select('*, comerciales(nombre, email, rol, color), provincias(nombre)')
    .eq('id', id)
    .single()
  if (error) throw error
  return data as unknown as ObraCompleta
}

async function pedirVisitas(id: string): Promise<VisitaConAutor[]> {
  const { data, error } = await supabase
    .from('visitas')
    .select('*, comerciales(nombre, rol, color)')
    .eq('obra_id', id)
    .order('fecha', { ascending: false })
    .order('creado_en', { ascending: false })
  if (error) throw error
  return (data as unknown as VisitaConAutor[]) ?? []
}

export const cargarObra = (id: string) => cargar(claveObra(id), () => pedirObra(id))
export const cargarVisitas = (id: string) => cargar(claveVisitas(id), () => pedirVisitas(id))

/** Ficha y visitas a la vez (antes las visitas esperaban a que llegara la obra). */
export function precargarFicha(id: string) {
  precargar(claveObra(id), () => pedirObra(id))
  precargar(claveVisitas(id), () => pedirVisitas(id))
}
