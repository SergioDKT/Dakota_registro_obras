import { useState } from 'react'
import { Modal } from '../ui/Modal'
import { Button } from '../ui/Button'
import { SelectorDirectorio } from './SelectorDirectorio'
import { actualizarContacto, claveTelefono, unificar, type DatosDirectorio } from '../../lib/directorio'
import { avisar } from '../../lib/avisos'
import { cn } from '../../lib/utils'
import type { Contacto } from '../../types/database'

const CAMPOS = [['nombre', 'Nombre'], ['telefono', 'Teléfono'], ['email', 'Correo'], ['cargo', 'Cargo'], ['empresa_id', 'Empresa']] as const
type Campo = (typeof CAMPOS)[number][0]

/**
 * Prototipo: unificar este contacto con otro cualquiera, aunque no se haya propuesto como duplicado. Donde los dos
 * tienen un dato distinto se elige cuál se queda; donde solo lo tiene uno, se conserva. Solo admins.
 */
export function ModalUnificarContacto({ datos, contacto, onClose, onHecho }: {
  datos: DatosDirectorio | undefined
  contacto: Contacto
  onClose: () => void
  onHecho: () => void
}) {
  const [otro, setOtro] = useState<Contacto | null>(null)
  const [delOtro, setDelOtro] = useState<Partial<Record<Campo, boolean>>>({})
  const [guardando, setGuardando] = useState(false)

  const clave = (c: Contacto, k: Campo) => (k === 'telefono' ? claveTelefono(c.telefono) : c[k])
  const texto = (c: Contacto, k: Campo) => (k === 'empresa_id' ? datos?.empresas.find(e => e.id === c.empresa_id)?.nombre ?? '—' : c[k])
  const distintos = otro ? CAMPOS.filter(([k]) => clave(contacto, k) && clave(otro, k) && clave(contacto, k) !== clave(otro, k)) : []
  const n = otro ? (datos?.obras ?? []).filter(o => o.jefe_id === otro.id).length : 0

  const guardar = async () => {
    if (!otro) return
    setGuardando(true)
    const valor = <K extends Campo>(k: K): Contacto[K] => (delOtro[k] ? otro[k] : contacto[k] || otro[k])
    const nombre = valor('nombre')
    try {
      // Primero los datos elegidos: si lo segundo falla, siguen estando los dos contactos y se puede repetir
      await actualizarContacto(contacto.id, { nombre, telefono: valor('telefono'), email: valor('email'), cargo: valor('cargo'), empresa_id: valor('empresa_id') })
      await unificar('contacto', contacto.id, otro.id)
      avisar('ok', 'Contactos unificados', nombre)
      onHecho()
    } catch (e) {
      avisar('error', 'No se pudieron unificar', (e as { message?: string })?.message)
      setGuardando(false)
    }
  }

  return (
    <Modal
      title="Unificar con otro contacto"
      onClose={onClose}
      // Mientras se busca, sin recorte: la lista del buscador puede sobresalir de la ventana
      bodyClassName={cn('px-5 py-4', otro ? 'overflow-y-auto' : 'overflow-visible')}
      footer={<>
        <Button variant="ghost" onClick={onClose}>Cancelar</Button>
        <Button onClick={guardar} loading={guardando} disabled={!otro}>Unificar</Button>
      </>}
    >
      <div className="flex flex-col gap-4">
        <SelectorDirectorio tipo="contacto" label={`¿Quién es la misma persona que ${contacto.nombre}?`} datos={datos} onCreado={() => {}}
          empresaPreferida={contacto.empresa_id} excluir={contacto.id} valor={otro?.id ?? null} onChange={c => { setOtro(c); setDelOtro({}) }} />
        {otro && distintos.map(([k, etiqueta]) => (
          <fieldset key={k}>
            <legend className="mb-1.5 text-[12px] text-[var(--color-muted)]">{etiqueta} que se queda</legend>
            <div className="grid grid-cols-2 gap-1.5">
              {[contacto, otro].map(c => {
                const elegido = !!delOtro[k] === (c === otro)
                return (
                  <label key={c.id} className={cn('flex items-center gap-2.5 rounded-[8px] px-2.5 py-2 cursor-pointer', elegido ? 'bg-[#F3F7FB] shadow-[inset_0_0_0_1px_#B3CDE3]' : 'shadow-[inset_0_0_0_1px_var(--color-border)]')}>
                    <input type="radio" name={`unificar-${k}`} checked={elegido} onChange={() => setDelOtro(d => ({ ...d, [k]: c === otro }))} className="accent-[var(--color-primary)]" />
                    <span className="min-w-0 text-[13px] [overflow-wrap:anywhere]">{texto(c, k)}</span>
                  </label>
                )
              })}
            </div>
          </fieldset>
        ))}
        {otro && (
          <p className="text-[13px] text-[var(--color-text)]">
            {n > 0 && `${n === 1 ? 'Su obra pasa' : `Sus ${n} obras pasan`} a este contacto. `}La ficha de {otro.nombre} se borra del directorio. No se puede deshacer.
          </p>
        )}
      </div>
    </Modal>
  )
}
