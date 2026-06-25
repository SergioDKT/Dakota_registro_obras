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
        Update: Partial<{ codigo: string; nombre: string }>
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
        Insert: Omit<Database['public']['Tables']['comerciales']['Row'], 'id' | 'creado_en'>
        Update: Partial<Database['public']['Tables']['comerciales']['Row']>
      }
      comercial_provincias: {
        Row: { comercial_id: string; provincia_codigo: string }
        Insert: { comercial_id: string; provincia_codigo: string }
        Update: never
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
          fecha_visita: string | null      // date → string (ISO)
          foto_url: string | null
          notas: string | null
          estado_obra: string | null       // texto libre, sin constraint
          estado_registro: EstadoRegistro  // activa | ganada | perdida, default 'activa'
          comercial_id: string
          creado_en: string
          actualizado_en: string
        }
        Insert: Omit<Database['public']['Tables']['obras']['Row'], 'id' | 'creado_en' | 'actualizado_en'>
        Update: Partial<Database['public']['Tables']['obras']['Row']>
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
