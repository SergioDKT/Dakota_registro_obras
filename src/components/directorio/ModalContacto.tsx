import { useMemo, useState } from 'react'
import { Modal } from '../ui/Modal'
import { Input } from '../ui/Input'
import { Select } from '../ui/Select'
import { SelectorDirectorio } from './SelectorDirectorio'
import { Button } from '../ui/Button'
import { actualizarContacto, claveTelefono, crearContacto, type DatosDirectorio } from '../../lib/directorio'
import { avisar } from '../../lib/avisos'
import type { Contacto } from '../../types/database'

const CARGOS = ['Jefe de obra', 'Encargado', 'Técnico', 'Arquitecto', 'Compras', 'Otro']

/**
 * Prototipo: crear o editar un contacto del directorio. Al escribir el teléfono o el correo comprueba si ya
 * es de otro contacto y ofrece usar ese, para no crear duplicados.
 */
export function ModalContacto({ datos, inicial, contacto, onClose, onGuardado, onCreado }: {
  datos: DatosDirectorio | undefined
  /** Para refrescar el directorio si se crea una empresa desde aquí */
  onCreado?: () => void
  inicial?: { nombre?: string; empresa_id?: string | null }
  /** Si viene, se edita este contacto */
  contacto?: Contacto
  onClose: () => void
  onGuardado: (c: Contacto) => void
}) {
  const [nombre, setNombre] = useState(contacto?.nombre ?? inicial?.nombre ?? '')
  const [cargo, setCargo] = useState(contacto?.cargo ?? 'Jefe de obra')
  const [empresaId, setEmpresaId] = useState<string>(contacto?.empresa_id ?? inicial?.empresa_id ?? '')
  const [telefono, setTelefono] = useState(contacto?.telefono ?? '')
  const [email, setEmail] = useState(contacto?.email ?? '')
  const [ignorarDuplicado, setIgnorarDuplicado] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const empresas = datos?.empresas ?? []
  const duplicado = useMemo(() => {
    if (ignorarDuplicado) return null
    const tel = claveTelefono(telefono)
    const mail = email.trim().toLowerCase()
    return (datos?.contactos ?? []).find(c => c.id !== contacto?.id && (
      (tel && tel.length === 9 && claveTelefono(c.telefono) === tel) || (mail && c.email?.toLowerCase() === mail)
    )) ?? null
  }, [telefono, email, datos, contacto?.id, ignorarDuplicado])
  const obrasDe = (id: string) => (datos?.obras ?? []).filter(o => o.jefe_id === id).length

  const guardar = async () => {
    setError(null)
    if (!nombre.trim()) return setError('Falta el nombre.')
    if (!telefono.trim() && !email.trim()) return setError('Indica al menos un teléfono o un correo.')
    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setError('El correo no es válido.')
    setGuardando(true)
    const valores = { nombre, cargo, empresa_id: empresaId || null, telefono: telefono.trim() || null, email: email.trim() || null }
    try {
      if (contacto) {
        await actualizarContacto(contacto.id, valores)
        avisar('ok', 'Contacto guardado', nombre.trim())
        onGuardado({ ...contacto, ...valores })
      } else {
        const c = await crearContacto(valores)
        avisar('ok', 'Contacto creado', c.nombre)
        onGuardado(c)
      }
    } catch (e) {
      const msg = (e as { message?: string })?.message ?? 'Error desconocido'
      setError(msg)
      avisar('error', 'No se pudo guardar el contacto', msg)
    } finally {
      setGuardando(false)
    }
  }

  return (
    <Modal
      title={contacto ? 'Editar contacto' : 'Nuevo contacto'}
      onClose={onClose}
      // Sin recorte: la lista del buscador de empresa puede sobresalir de la ventana
      bodyClassName="overflow-visible px-5 py-4"
      footer={<>
        <Button variant="ghost" onClick={onClose}>Cancelar</Button>
        <Button onClick={guardar} loading={guardando}>{contacto ? 'Guardar' : 'Crear y asignar'}</Button>
      </>}
    >
      <form className="flex flex-col gap-4" onSubmit={e => { e.preventDefault(); void guardar() }}>
        <Input id="nc-nombre" label="Nombre completo" value={nombre} onChange={e => setNombre(e.target.value)} required autoFocus />
        <div className="grid grid-cols-1 gap-3">
          <Select id="nc-cargo" label="Cargo" value={cargo} onChange={e => setCargo(e.target.value)}>
            {[...new Set([...CARGOS, cargo])].map(c => <option key={c} value={c}>{c}</option>)}
          </Select>
        </div>
        {/* Se busca escribiendo, como en la obra (la lista completa de empresas es larga) */}
        <SelectorDirectorio tipo="empresa" tipoEmpresa="constructora" label="Empresa" datos={datos} onCreado={() => onCreado?.()}
          valor={empresaId || null} onChange={e => setEmpresaId(e?.id ?? '')} />
        <div className="grid grid-cols-2 gap-3">
          <Input id="nc-telefono" label="Teléfono" type="tel" inputMode="tel" value={telefono} onChange={e => { setTelefono(e.target.value); setIgnorarDuplicado(false) }} placeholder="600 000 000" />
          <Input id="nc-email" label="Correo" type="email" value={email} onChange={e => { setEmail(e.target.value); setIgnorarDuplicado(false) }} placeholder="opcional" />
        </div>

        {duplicado && (
          <div role="status" className="flex flex-col gap-2.5 rounded-[var(--radius-md)] bg-[var(--color-warning-bg)] px-3.5 py-3 text-[13px] text-[var(--color-warning-em)]">
            <p>
              <strong className="font-semibold">Este {claveTelefono(duplicado.telefono) === claveTelefono(telefono) ? 'teléfono' : 'correo'} ya es de {duplicado.nombre}</strong>
              {' '}({[empresas.find(e => e.id === duplicado.empresa_id)?.nombre, (n => `${n} ${n === 1 ? 'obra' : 'obras'}`)(obrasDe(duplicado.id))].filter(Boolean).join(', ')}). ¿Es la misma persona?
            </p>
            <div className="flex flex-wrap gap-2">
              {!contacto && <Button size="sm" type="button" onClick={() => onGuardado(duplicado)}>Sí, usar {duplicado.nombre}</Button>}
              <Button size="sm" variant="ghost" type="button" onClick={() => setIgnorarDuplicado(true)}>No, es otra persona</Button>
            </div>
          </div>
        )}
        {error && <p className="text-[13px] text-[var(--color-error-em)]" role="alert">{error}</p>}
      </form>
    </Modal>
  )
}
