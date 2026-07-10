import { SlidersHorizontal } from 'lucide-react'
import type { ComponentType } from 'react'
import { GeneralSettingsSection } from './GeneralSettingsSection'

export interface SettingsSection {
  id: string
  label: string
  icon: ComponentType<{ className?: string }>
  Component: ComponentType
}

/**
 * Secciones del modal de ajustes, como datos — añadir una sección futura es
 * un objeto más en este array (+ su componente), sin tocar `SettingsModal`.
 */
export const SETTINGS_SECTIONS: SettingsSection[] = [
  { id: 'general', label: 'General', icon: SlidersHorizontal, Component: GeneralSettingsSection },
]
