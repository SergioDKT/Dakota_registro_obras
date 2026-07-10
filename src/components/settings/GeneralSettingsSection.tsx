import { useAuth } from '../../hooks/useAuthContext'
import { SettingGroup, SettingRow } from './SettingRow'

/**
 * Sección "General" del modal de ajustes. Hoy un único grupo, "Listado de
 * obras", con el ajuste de vista previa al pulsar una obra.
 */
export function GeneralSettingsSection() {
  const { comercial, actualizarPreferencias } = useAuth()

  if (!comercial) return null

  const previewActivado = comercial.preferencias?.preview_obras_activado ?? true

  const alternarPreview = () => {
    actualizarPreferencias({ ...comercial.preferencias, preview_obras_activado: !previewActivado })
  }

  return (
    <SettingGroup title="Listado de obras">
      <SettingRow
        label="Vista previa al pulsar una obra"
        description="Abre una ficha resumida al pulsar una tarjeta o fila, en vez de ir directo al detalle."
        checked={previewActivado}
        onChange={alternarPreview}
      />
    </SettingGroup>
  )
}
