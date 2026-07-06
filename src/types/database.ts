// Estado de la obra (campo libre de texto en la BD, sin check constraint)
export type EstadoObra =
  | 'en_proyecto'
  | 'en_ejecucion'
  | 'finalizada'
  | 'pausada'

// Estado del registro — check constraint real: activa | ganada | perdida
export type EstadoRegistro =
  | 'activa'
  | 'ganada'
  | 'perdida'

export type RolComercial = 'comercial' | 'admin'

export interface Database {
  public: {
    Tables: {
      provincias: {
        Row: { codigo: string; nombre: string }
        Insert: { codigo: string; nombre: string }
        Update: { codigo?: string; nombre?: string }
        Relationships: []
      }
      comerciales: {
        Row: {
          id: string
          nombre: string
          email: string
          rol: RolComercial
          activo: boolean
          creado_en: string
        }
        Insert: {
          nombre: string
          email: string
          rol: RolComercial
          activo: boolean
        }
        Update: {
          id?: string
          nombre?: string
          email?: string
          rol?: RolComercial
          activo?: boolean
          creado_en?: string
        }
        Relationships: []
      }
      comercial_provincias: {
        Row: { comercial_id: string; provincia_codigo: string }
        Insert: { comercial_id: string; provincia_codigo: string }
        Update: { comercial_id?: string; provincia_codigo?: string }
        Relationships: []
      }
      obras: {
        Row: {
          id: string
          nombre_obra: string
          jefe_obra: string | null
          direccion: string | null
          codigo_postal: string | null
          provincia_codigo: string
          contacto: string | null
          productos_prescritos: string | null
          plazo_ejecucion: string | null
          almacen_sugerido: string | null
          fecha_visita: string | null
          foto_url: string | null
          notas: string | null
          estado_obra: string | null
          estado_registro: EstadoRegistro
          comercial_id: string
          referencia: string
          latitud: number | null
          longitud: number | null
          creado_en: string
          actualizado_en: string
        }
        Insert: {
          nombre_obra: string
          jefe_obra?: string | null
          direccion?: string | null
          codigo_postal?: string | null
          provincia_codigo: string
          contacto?: string | null
          productos_prescritos?: string | null
          plazo_ejecucion?: string | null
          almacen_sugerido?: string | null
          fecha_visita?: string | null
          foto_url?: string | null
          notas?: string | null
          estado_obra?: string | null
          estado_registro?: EstadoRegistro
          comercial_id: string
          latitud?: number | null
          longitud?: number | null
        }
        Update: {
          id?: string
          nombre_obra?: string
          jefe_obra?: string | null
          direccion?: string | null
          codigo_postal?: string | null
          provincia_codigo?: string
          contacto?: string | null
          productos_prescritos?: string | null
          plazo_ejecucion?: string | null
          almacen_sugerido?: string | null
          fecha_visita?: string | null
          foto_url?: string | null
          notas?: string | null
          estado_obra?: string | null
          estado_registro?: EstadoRegistro
          comercial_id?: string
          latitud?: number | null
          longitud?: number | null
          creado_en?: string
          actualizado_en?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      obras_por_provincia: {
        Args: Record<string, never>
        Returns: {
          provincia_codigo: string
          provincia_nombre: string
          total: number
        }[]
      }
    }
  }
}

// Tipos derivados para comodidad
export type Provincia = Database['public']['Tables']['provincias']['Row']
export type Comercial = Database['public']['Tables']['comerciales']['Row']
export type ComercialProvincia = Database['public']['Tables']['comercial_provincias']['Row']
export type Obra = Database['public']['Tables']['obras']['Row']
export type ObraInsert = Database['public']['Tables']['obras']['Insert']
export type ObraUpdate = Database['public']['Tables']['obras']['Update']
export type ObrasPorProvincia = Database['public']['Functions']['obras_por_provincia']['Returns'][number]
