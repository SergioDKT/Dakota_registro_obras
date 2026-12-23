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

export type RolComercial = 'comercial' | 'admin' | 'area_manager'
/** Avisos de obra nueva por correo. null = lo de siempre (admin: todas o sus provincias; resto: ninguna). 'area' = su equipo (Area Manager) o sus provincias. */
export type ModoAvisos = 'ninguna' | 'todas' | 'area'

export interface CriterioOrden {
  campo: string
  direccion: 'asc' | 'desc'
}

export interface FiltroCondicion {
  campo: string
  operador: string
  /** string (texto/selección simple/fecha), string[] (multi o rango [desde,hasta]), null (vacío/no vacío) */
  valor: string | string[] | null
}

export interface FiltroObras {
  conector: 'y' | 'o'
  condiciones: FiltroCondicion[]
}

// Preferencias de UI guardadas por cuenta (comerciales.preferencias)
export interface Preferencias {
  /** Ids de columnas de la tabla de obras, visibles y en el orden elegido por el usuario */
  obras_tabla_columnas?: string[]
  /** Criterios de ordenación de la lista de obras, por prioridad (el primero es el principal) */
  obras_tabla_orden?: CriterioOrden[]
  /** Vista previa (modal) al pulsar una obra del listado — por defecto activada (`undefined` = true) */
  preview_obras_activado?: boolean
  /** Filtro avanzado activo en el listado de obras (condiciones campo+operador+valor unidas por un conector Y/O) */
  obras_filtros?: FiltroObras
  /** Prototipo Palermo: barra lateral de escritorio colapsada a solo iconos */
  sidebar_colapsada?: boolean
  /** Prototipo: id de la última novedad vista (las anteriores también cuentan como vistas) */
  novedad_vista?: string
  /** Prototipo: configuración de las tablas del directorio (columnas, orden y filtro), como la de obras */
  directorio_empresas?: { columnas?: string[]; orden?: CriterioOrden[]; filtro?: FiltroObras }
  directorio_contactos?: { columnas?: string[]; orden?: CriterioOrden[]; filtro?: FiltroObras }
}

/** Prototipo: directorio de empresas y contactos (neon/0003_directorio.sql). */
export type TipoEmpresa = 'constructora' | 'promotora' | 'ambas'
export interface Empresa {
  id: string
  nombre: string
  tipo: TipoEmpresa
  provincia_codigo: string | null
  creado_por: string | null
  creado_en: string
}
export interface Contacto {
  id: string
  nombre: string
  telefono: string | null
  email: string | null
  cargo: string
  empresa_id: string | null
  creado_por: string | null
  creado_en: string
}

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
          preferencias: Preferencias
          /** Color de identidad, asignado al alta desde la paleta (`lib/paleta.ts`). Null en admins — la UI siempre los pinta en azul Dakota. */
          color: string | null
          /** Prototipo: Area Manager que lleva a este comercial */
          area_manager_id: string | null
          notificaciones: ModoAvisos | null
        }
        Insert: {
          nombre: string
          email: string
          rol: RolComercial
          activo: boolean
          color?: string | null
        }
        Update: {
          id?: string
          nombre?: string
          email?: string
          rol?: RolComercial
          activo?: boolean
          creado_en?: string
          preferencias?: Preferencias
          color?: string | null
          area_manager_id?: string | null
          notificaciones?: ModoAvisos | null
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
          promotora: string | null
          constructora: string | null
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
          motivo_registro: string | null
          importe_ofertado: number | null
          importe_ganado: number | null
          comercial_id: string
          referencia: string
          latitud: number | null
          longitud: number | null
          creado_en: string
          actualizado_en: string
          /** Prototipo: directorio (neon/0003). Los textos promotora, constructora, jefe_obra y contacto se mantienen en sincronía */
          promotora_id: string | null
          constructora_id: string | null
          jefe_id: string | null
        }
        Insert: {
          nombre_obra: string
          jefe_obra?: string | null
          promotora?: string | null
          constructora?: string | null
          promotora_id?: string | null
          constructora_id?: string | null
          jefe_id?: string | null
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
          motivo_registro?: string | null
          importe_ofertado?: number | null
          importe_ganado?: number | null
          comercial_id: string
          latitud?: number | null
          longitud?: number | null
        }
        Update: {
          id?: string
          nombre_obra?: string
          jefe_obra?: string | null
          promotora?: string | null
          constructora?: string | null
          promotora_id?: string | null
          constructora_id?: string | null
          jefe_id?: string | null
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
          motivo_registro?: string | null
          importe_ofertado?: number | null
          importe_ganado?: number | null
          comercial_id?: string
          latitud?: number | null
          longitud?: number | null
          creado_en?: string
          actualizado_en?: string
        }
        Relationships: []
      }
      empresas: {
        Row: Empresa
        Insert: { nombre: string; tipo?: TipoEmpresa; provincia_codigo?: string | null }
        Update: { nombre?: string; tipo?: TipoEmpresa; provincia_codigo?: string | null }
        Relationships: []
      }
      contactos: {
        Row: Contacto
        Insert: { nombre: string; telefono?: string | null; email?: string | null; cargo?: string; empresa_id?: string | null }
        Update: { nombre?: string; telefono?: string | null; email?: string | null; cargo?: string; empresa_id?: string | null }
        Relationships: []
      }
      visitas: {
        Row: {
          id: string
          obra_id: string
          comercial_id: string
          fecha: string
          con_quien: string | null
          resultado: string | null
          creado_en: string
        }
        Insert: {
          obra_id: string
          comercial_id?: string
          fecha: string
          con_quien?: string | null
          resultado?: string | null
        }
        Update: {
          fecha?: string
          con_quien?: string | null
          resultado?: string | null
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
      actualizar_mis_preferencias: {
        Args: { prefs: Preferencias }
        Returns: void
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
export type Visita = Database['public']['Tables']['visitas']['Row']
export type VisitaInsert = Database['public']['Tables']['visitas']['Insert']
export type ObrasPorProvincia = Database['public']['Functions']['obras_por_provincia']['Returns'][number]
