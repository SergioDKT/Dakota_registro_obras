import { Compass, Hammer, CheckCircle, Pause } from 'lucide-react'
import type { EstadoObra, EstadoRegistro } from '../types/database'

export const ESTADO_REGISTRO_LABEL: Record<EstadoRegistro, string> = {
  activa: 'Obra en negociación',
  ganada: 'Obra ganada',
  perdida: 'Obra perdida',
}

type IconComponent = React.ComponentType<{ width?: number; height?: number; strokeWidth?: number; className?: string }>

export const estadoObraIconMap: Record<EstadoObra, { label: string; color: string; bg: string; Icon: IconComponent }> = {
  en_proyecto:  { label: 'En proyecto',  color: 'var(--color-info)',    bg: '#E6EEF5', Icon: Compass as IconComponent },
  en_ejecucion: { label: 'En ejecución', color: 'var(--color-success)', bg: '#F0FDF4', Icon: Hammer as IconComponent },
  finalizada:   { label: 'Finalizada',   color: 'var(--color-muted)',   bg: '#F0F0F0', Icon: CheckCircle as IconComponent },
  pausada:      { label: 'Pausada',      color: 'var(--color-warning)', bg: '#FFF8F0', Icon: Pause as IconComponent },
}
