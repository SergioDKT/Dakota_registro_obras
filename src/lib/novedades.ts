import type { ComponentType } from 'react'
import { DemoDiseno, DemoImportes, DemoMapa, DemoRoles, DemoSinConexion, DemoVisitas } from '../components/novedades/Demos'

/**
 * Prototipo: novedades que se avisan en la app (mismo planteamiento que Gestión de Fichas Técnicas).
 * Añadir una función nueva es añadir una entrada aquí, de la más antigua a la más nueva: el aviso sale
 * solo, una por sesión, y el panel del menú del perfil las lista todas. Lo visto se guarda en la cuenta
 * (preferencias.novedad_vista), así no vuelve a salir en otro navegador.
 */
export interface Novedad {
  id: string
  /** 'YYYY-MM-DD': decide el orden y sale en la ventana de detalle */
  fecha: string
  /** En presente y en segunda persona: es lo único que se lee seguro */
  titulo: string
  /** El beneficio en una línea, para el aviso pequeño */
  linea: string
  /** Cuándo sirve, para la ventana de detalle */
  parrafo: string
  /** Dos o tres pasos, con dónde se pulsa */
  pasos: string[]
  Animacion: ComponentType
  /** Dónde se prueba: el botón de la ventana de detalle lleva allí */
  ruta: string
  /** Texto de ese botón, si «Probarlo» no encaja */
  boton?: string
  /** Solo administradores: a los demás no se les avisa ni aparece en el panel */
  soloAdmin?: boolean
}

export const NOVEDADES: Novedad[] = [
  {
    id: 'visitas',
    fecha: '2026-07-17',
    titulo: 'Ahora registras todas las visitas de una obra',
    linea: 'Cada visita queda en la ficha, con quién y qué se habló.',
    parrafo:
      'Una obra se visita varias veces hasta que se cierra. Ahora cada visita queda en la ficha como una línea de tiempo: fecha, quién fue, con quién se reunió y el resultado. Así cualquiera del equipo sabe en qué punto está antes de volver.',
    pasos: [
      'Abre una obra y busca el panel «Visitas» a la derecha.',
      'Pulsa «Añadir», rellena la fecha, con quién y el resultado, y guarda.',
      'La fecha de la última visita se actualiza sola en la lista de obras.',
    ],
    Animacion: DemoVisitas,
    ruta: '/obras',
    boton: 'Ver mis obras',
  },
  {
    id: 'importes',
    fecha: '2026-11-18',
    titulo: 'Ahora anotas el importe ofertado y el ganado',
    linea: 'Cada obra guarda lo que se ofreció y con cuánto se cerró.',
    parrafo:
      'Al ofertar, apunta el importe; cuando la obra se gane, el importe final con el que se cerró, sea mayor o menor. Los importes se ven en la ficha y salen en la exportación a CSV.',
    pasos: [
      'Edita la obra y rellena «Importe ofertado». Vale «12.500», «12.500,50» o «1.000 €».',
      'Cuando la ganes, cambia el estado del registro a «Obra ganada» y rellena «Importe ganado».',
      'Si una obra deja de estar ganada, su importe ganado se borra al guardar.',
    ],
    Animacion: DemoImportes,
    ruta: '/obras',
    boton: 'Ver mis obras',
  },
  {
    id: 'nuevo-diseno',
    fecha: '2026-11-18',
    titulo: 'Dakota Obras estrena diseño',
    linea: 'Más limpio, más rápido, y con la barra lateral a tu medida.',
    parrafo:
      'La app se ha rediseñado para que las obras se lean de un vistazo y todo responda al instante: las pantallas se abren sin esperas, cada cambio te confirma que se ha guardado y la barra lateral se puede contraer para tener más espacio.',
    pasos: [
      'Contrae o expande la barra con «Contraer barra», abajo, encima de tu perfil.',
      'Tu elección se guarda en tu cuenta: la tendrás igual en cualquier dispositivo.',
      'Con la barra contraída, pasa el ratón por un icono para ver su nombre.',
    ],
    Animacion: DemoDiseno,
    ruta: '/obras',
    boton: 'Ir a mis obras',
  },
  {
    id: 'mapa-filtros',
    fecha: '2026-11-18',
    titulo: 'Ahora filtras el mapa por fechas y por comercial',
    linea: 'Elige un periodo y marca comerciales: el mapa se recalcula al momento.',
    parrafo:
      'El mapa ya no enseña solo el total. Elige el periodo (7 días, 30 días, el año…) y pulsa los comerciales que quieras ver: los puntos, el color de las provincias y el ranking se recalculan. Pasa el ratón por una provincia del ranking para ver el reparto entre comerciales.',
    pasos: [
      'En el mapa, elige el periodo arriba: 7d, 30d, 90d, Año, Todo o Personalizado.',
      'Pulsa un comercial bajo el mapa para ver solo sus obras; pulsa otro para sumarlo.',
      '«Quitar filtro» vuelve a enseñar todas.',
    ],
    Animacion: DemoMapa,
    ruta: '/mapa',
    boton: 'Abrir el mapa',
  },
  {
    id: 'sin-conexion',
    fecha: '2026-11-18',
    titulo: 'Tus obras, también sin conexión',
    linea: 'Si te quedas sin cobertura en la obra, la lista sigue ahí.',
    parrafo:
      'La última lista de obras que viste queda guardada en tu dispositivo. Al abrir la app aparece al momento y, si no hay conexión, la sigues viendo con un aviso; en cuanto vuelve la cobertura, se actualiza sola.',
    pasos: [
      'No tienes que hacer nada: la lista se guarda cada vez que la abres con conexión.',
      'Sin conexión verás un aviso ámbar con la fecha de la copia guardada.',
      'Al cerrar sesión, la copia se borra del dispositivo.',
    ],
    Animacion: DemoSinConexion,
    ruta: '/obras',
    boton: 'Ver mis obras',
  },
  {
    id: 'roles',
    fecha: '2026-11-18',
    titulo: 'Gestiona los usuarios desde Roles',
    linea: 'Altas, bajas, rol y provincias de cada comercial, sin salir de la app.',
    parrafo:
      'La nueva sección Roles reúne a todos los usuarios: puedes dar de alta a un comercial con una contraseña temporal, cambiar su rol y sus provincias, ponerle una contraseña nueva o darle de baja. La baja no borra nada: sus obras y visitas se conservan.',
    pasos: [
      'Abre «Roles» en la barra lateral, dentro de Administración.',
      '«Nuevo usuario» crea la cuenta; comparte la contraseña temporal por un canal privado.',
      '«Editar» en cada fila cambia rol, provincias, contraseña o estado.',
    ],
    Animacion: DemoRoles,
    ruta: '/roles',
    boton: 'Abrir Roles',
    soloAdmin: true,
  },
]

export const fechaNovedad = (iso: string, conAnio = false) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', ...(conAnio ? { year: 'numeric' } : {}), timeZone: 'UTC' })
