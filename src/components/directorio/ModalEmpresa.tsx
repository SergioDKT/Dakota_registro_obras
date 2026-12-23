import { useState } from 'react'
import { Modal } from '../ui/Modal'
import { Input } from '../ui/Input'
import { Select } from '../ui/Select'
import { Button } from '../ui/Button'
import { actualizarEmpresa, claveNombre, crearEmpresa, ETIQUETA_TIPO, type DatosDirectorio } from '../../lib/directorio'
import { avisar } from '../../lib/avisos'
import type { Empresa, TipoEmpresa } from '../../types/database'

/** Prototipo: crear o editar una empresa del directorio (avisa si ya hay una con el mismo nombre). */
export function ModalEmpresa({ datos, empresa, onClose, onGuardado }: {
  datos: DatosDirectorio | undefined
  empresa?: Empresa
  onClose: () => void
  onGuardado: (e: Empresa) => void
}) {
  const [nombre, setNombre] = useState(empresa?.nombre ?? '')
  const [tipo, setTipo] = useState<TipoEmpresa>(empresa?.tipo ?? 'constructora')
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const repetida = nombre.trim() && (datos?.empresas ?? []).find(e => e.id !== empresa?.id && claveNombre(e.nombre) === claveNombre(nombre))

  const guardar = async () => {
    setError(null)
    if (!nombre.trim()) return setError('Falta el nombre.')
    if (repetida) return setError(`Ya existe «${repetida.nombre}» en el directorio.`)
    setGuardando(true)
    try {
      if (empresa) {
        await actualizarEmpresa(empresa.id, { nombre, tipo })
        avisar('ok', 'Empresa guardada', nombre.trim())
        onGuardado({ ...empresa, nombre: nombre.trim(), tipo })
      } else {
        const e = await crearEmpresa(nombre, tipo)
        avisar('ok', 'Empresa creada', e.nombre)
        onGuardado(e)
      }
    } catch (e) {
      const msg = (e as { message?: string })?.message ?? 'Error desconocido'
      setError(msg)
      avisar('error', 'No se pudo guardar la empresa', msg)
    } finally {
      setGuardando(false)
    }
  }

  return (
    <Modal
      title={empresa ? 'Editar empresa' : 'Nueva empresa'}
      onClose={onClose}
      footer={<>
        <Button variant="ghost" onClick={onClose}>Cancelar</Button>
        <Button onClick={guardar} loading={guardando}>{empresa ? 'Guardar' : 'Crear empresa'}</Button>
      </>}
    >
      <form className="flex flex-col gap-4" onSubmit={e => { e.preventDefault(); void guardar() }}>
        <Input id="ne-nombre" label="Nombre" value={nombre} onChange={e => setNombre(e.target.value)} required autoFocus
          error={repetida ? `Ya existe «${repetida.nombre}»` : undefined} />
        <Select id="ne-tipo" label="Tipo" value={tipo} onChange={e => setTipo(e.target.value as TipoEmpresa)}>
          {(Object.keys(ETIQUETA_TIPO) as TipoEmpresa[]).map(t => <option key={t} value={t}>{ETIQUETA_TIPO[t]}</option>)}
        </Select>
        {empresa && <p className="text-[12px] text-[var(--color-muted)]">Al cambiar el nombre se actualiza en todas sus obras.</p>}
        {error && !repetida && <p className="text-[13px] text-[var(--color-error-em)]" role="alert">{error}</p>}
      </form>
    </Modal>
  )
}
