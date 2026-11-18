/**
 * Prototipo: animaciones en miniatura de cada novedad (aviso flotante y ventana de detalle).
 * Puramente decorativas (aria-hidden), hechas con CSS (`.nov-*` en index.css) y quietas si el
 * sistema pide reducir movimiento. Colores de la app: azul Dakota, superficies Palermo.
 */
const linea = 'block h-1.5 rounded-full bg-[#E4E4E7]'

/** Nuevo diseño: la barra lateral azul se contrae a iconos y vuelve a abrirse. */
export function DemoDiseno() {
  return (
    <div className="h-full p-4 flex" aria-hidden>
      <div className="flex w-full overflow-hidden rounded-[10px] bg-[#005496] shadow-[0_8px_24px_-8px_rgba(0,84,150,0.45)]">
        <div className="nov-barra flex flex-col gap-2 p-2.5 shrink-0">
          <span className="h-3.5 w-3.5 rounded-[4px] bg-white" />
          {[0, 1, 2].map(i => (
            <span key={i} className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-[3px] bg-white/80 shrink-0" />
              <span className="nov-barra-texto h-1.5 w-12 rounded-full bg-white/50" />
            </span>
          ))}
        </div>
        <div className="flex-1 my-1.5 mr-1.5 rounded-[7px] bg-white p-2.5 grid grid-cols-2 gap-1.5 content-start">
          {[0, 1, 2, 3].map(i => (
            <span key={i} className="flex flex-col gap-1 rounded-[5px] p-1.5 shadow-[0_0_0_1px_rgba(0,0,0,0.06)]">
              <span className={`${linea} w-4/5`} />
              <span className={`${linea} w-1/2`} />
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}

/** Visitas: la línea de tiempo de la ficha recibe una visita nueva arriba. */
export function DemoVisitas() {
  return (
    <div className="h-full px-6 pt-10 pb-4 flex flex-col gap-2.5" aria-hidden>
      {['nov-visita-nueva', '', ''].map((cls, i) => (
        <div key={i} className={`flex items-center gap-2.5 ${cls}`}>
          <span className="h-5 w-5 rounded-full shrink-0" style={{ background: ['#059669', '#7C3AED', '#059669'][i] }} />
          <span className="flex-1 flex flex-col gap-1 rounded-[6px] bg-white px-2.5 py-1.5 shadow-[0_0_0_1px_rgba(0,0,0,0.06)]">
            <span className={`${linea} ${i === 0 ? 'w-2/3 bg-[#005496]/30' : 'w-1/2'}`} />
            <span className={`${linea} w-1/3`} />
          </span>
        </div>
      ))}
    </div>
  )
}

/** Importes: el importe ofertado se escribe y la obra pasa a «Obra ganada». */
export function DemoImportes() {
  return (
    <div className="h-full px-6 pt-10 pb-4 flex flex-col justify-center gap-2.5" aria-hidden>
      <div className="rounded-[8px] bg-white p-3 shadow-[0_0_0_1px_rgba(0,0,0,0.06)] flex items-end justify-between">
        <span className="flex flex-col gap-1">
          <span className="text-[10px] text-[#787878]">Importe ofertado</span>
          <span className="nov-cifra text-[20px] leading-6 tracking-[-0.25px] tabular-nums text-[#18181A]">12.500 €</span>
        </span>
        <span className="nov-ganada rounded-[5px] px-1.5 py-0.5 text-[10px] font-medium">Obra ganada</span>
      </div>
    </div>
  )
}

/** Mapa: se marca un comercial y las barras del ranking se recalculan. */
export function DemoMapa() {
  return (
    <div className="h-full px-6 pt-10 pb-4 flex flex-col gap-2" aria-hidden>
      <div className="flex gap-1.5">
        <span className="nov-chip rounded-full px-2 py-0.5 text-[9px] font-medium">Salvador</span>
        <span className="rounded-full bg-white px-2 py-0.5 text-[9px] text-[#787878] shadow-[0_0_0_1px_rgba(0,0,0,0.06)]">Miguel</span>
        <span className="rounded-full bg-white px-2 py-0.5 text-[9px] text-[#787878] shadow-[0_0_0_1px_rgba(0,0,0,0.06)]">Víctor</span>
      </div>
      {[['nov-bar-a', '#7C3AED'], ['nov-bar-b', '#0891B2'], ['nov-bar-c', '#DB2777']].map(([cls, c], i) => (
        <div key={i} className="flex items-center gap-2">
          <span className={`${linea} w-12`} />
          <span className="flex-1 h-1.5 rounded-full bg-[#EFEFEF] overflow-hidden">
            <span className={`block h-full rounded-full ${cls}`} style={{ background: c }} />
          </span>
        </div>
      ))}
    </div>
  )
}

/** Sin conexión: la lista sigue ahí y aparece el aviso ámbar. */
export function DemoSinConexion() {
  return (
    <div className="h-full px-6 pt-10 pb-4 flex flex-col gap-2" aria-hidden>
      <span className="nov-offline flex items-center gap-1.5 rounded-[6px] bg-[#FFF7ED] px-2 py-1 text-[9px] text-[#9A3412]">
        <span className="h-1.5 w-1.5 rounded-full bg-[#EA580C]" /> Sin conexión: obras guardadas
      </span>
      <div className="grid grid-cols-2 gap-1.5">
        {[0, 1, 2, 3].map(i => (
          <span key={i} className="flex flex-col gap-1 rounded-[6px] bg-white p-2 shadow-[0_0_0_1px_rgba(0,0,0,0.06)]">
            <span className={`${linea} w-4/5`} />
            <span className={`${linea} w-1/2`} />
          </span>
        ))}
      </div>
    </div>
  )
}

/** Roles: aparece un usuario nuevo en la tabla. */
export function DemoRoles() {
  return (
    <div className="h-full px-6 pt-10 pb-4 flex flex-col gap-1.5" aria-hidden>
      {[0, 1, 2].map(i => (
        <div key={i} className={`flex items-center gap-2 rounded-[6px] bg-white px-2 py-1.5 shadow-[0_0_0_1px_rgba(0,0,0,0.06)] ${i === 0 ? 'nov-usuario' : ''}`}>
          <span className="h-4 w-4 rounded-full shrink-0" style={{ background: ['#005496', '#059669', '#D97706'][i] }} />
          <span className={`${linea} flex-1 max-w-24`} />
          <span className={`ml-auto rounded-[4px] px-1.5 py-0.5 text-[8px] font-medium ${i === 0 ? 'bg-[#E6EEF5] text-[#005496]' : 'bg-[#F5F5F5] text-[#18181A]'}`}>
            {i === 0 ? 'Nuevo' : 'Comercial'}
          </span>
        </div>
      ))}
    </div>
  )
}
