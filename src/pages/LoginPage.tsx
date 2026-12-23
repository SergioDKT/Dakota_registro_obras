import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuthContext'
import { DakotaLogo } from '../components/ui/Logo'
import { Input } from '../components/ui/Input'
import { Button } from '../components/ui/Button'
import pieza1 from '../assets/despiece/pieza-1.svg'
import pieza2 from '../assets/despiece/pieza-2.svg'
import pieza3 from '../assets/despiece/pieza-3.svg'
import pieza4 from '../assets/despiece/pieza-4.svg'
import '../estilo-fichas/entrada.css'

// De la base a la cabeza, en orden de dibujo. `alcance`: px que se mueve cada una con el ratón
const PIEZAS = [
  { src: pieza4, clase: 'pieza-4', alcance: 3 },
  { src: pieza3, clase: 'pieza-3', alcance: 7 },
  { src: pieza2, clase: 'pieza-2', alcance: 12 },
  { src: pieza1, clase: 'pieza-1', alcance: 18 },
]

/** Despiece que flota y sigue al ratón. Todo lo mueve la gráfica (ver entrada.css); aquí solo se avisa 4 veces por segundo como mucho */
function Despiece() {
  const ref = useRef<HTMLDivElement>(null)

  // Si un dibujo falla, los demás entran igual
  useEffect(() => {
    const despiece = ref.current!
    Promise.allSettled(Array.from(despiece.querySelectorAll('img'), img => img.decode()))
      .then(() => despiece.toggleAttribute('data-lista', true))
  }, [])

  useEffect(() => {
    if (!matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)').matches) return
    let raton: PointerEvent | null = null
    let descanso = 0
    const seguir = () => {
      descanso = 0
      ref.current?.toggleAttribute('data-raton', !!raton)
      if (!raton || !ref.current) return
      const x = raton.clientX / innerWidth * 2 - 1
      const y = raton.clientY / innerHeight - 0.5
      raton = null
      PIEZAS.forEach(({ alcance }, i) => {
        const pieza = ref.current!.children[i] as HTMLElement
        pieza.style.translate = `${Math.round(x * alcance)}px ${Math.round(y * alcance)}px`
      })
      descanso = window.setTimeout(seguir, 250)
    }
    const mover = (e: PointerEvent) => { raton = e; if (!descanso) seguir() }
    addEventListener('pointermove', mover, { passive: true })
    return () => { removeEventListener('pointermove', mover); clearTimeout(descanso) }
  }, [])

  return (
    <div ref={ref} className="despiece" aria-hidden>
      {PIEZAS.map(({ src, clase }) => <div key={clase} className={clase}><img src={src} alt="" /></div>)}
    </div>
  )
}

export function LoginPage() {
  const { session, loading, unauthorized, errorPerfil, iniciarSesion } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [status, setStatus] = useState<'idle' | 'loading' | 'error'>('idle')
  const [errorMsg, setErrorMsg] = useState('')

  // La primera pantalla se descarga mientras se escribe: al entrar, la animación no espera a la red
  useEffect(() => { import('./ObrasListPage').catch(() => {}) }, [])

  if (loading) return null
  if (session) return <Navigate to="/obras" replace />

  // Credenciales correctas pero cuenta no autorizada (sin fila en comerciales, o inactiva):
  // sin esto, el formulario se quedaba con el botón "Entrar" girando para siempre —
  // signInWithPassword no da error (la cuenta sí existe) y la redirección a /obras nunca
  // llega porque loadComercialData hace signOut internamente; la única señal es este flag
  // del contexto, así que el mensaje/estado se derivan aquí en vez de duplicarlos en local state.
  const mostrandoError = unauthorized || errorPerfil || status === 'error'
  const mensajeError = unauthorized
    ? 'Tu cuenta no está dada de alta o está desactivada. Contacta con el administrador.'
    : errorPerfil
      ? 'No se pudo cargar tu perfil. Revisa la conexión y vuelve a intentarlo.'
      : errorMsg

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setStatus('loading')
    setErrorMsg('')

    const { error } = await iniciarSesion(email.trim().toLowerCase(), password)

    if (error) {
      // Mensaje genérico para no revelar si el correo existe o no
      const msg = /invalid|credentials|password/i.test(error.message)
        ? 'Correo o contraseña incorrectos.'
        : error.message
      setErrorMsg(msg)
      setStatus('error')
    }
    // Si va bien, useAuth carga el perfil y la sesión redirige a /obras.
  }

  return (
    <main className="entrada">
      <section className="lamina">
        <DakotaLogo className="logo" color="var(--papel)" />
        <h1><span>Registro</span> <span>de obras</span></h1>
        <Despiece />
      </section>

      <section className="acceso">
        <h2>Iniciar sesión</h2>
        <p className="intro">Registra las obras que visitas, sigue su estado y ten a mano sus empresas y contactos.</p>

        <form onSubmit={handleSubmit}>
          <Input
            label="Correo electrónico"
            type="email"
            placeholder="nombre@dakotaspain.com"
            value={email}
            onChange={e => setEmail(e.target.value)}
            required
            autoComplete="email"
            autoFocus
            className="h-10 text-[15px]"
          />

          <div>
            <div className="relative">
              <Input
                label="Contraseña"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={e => setPassword(e.target.value)}
                required
                autoComplete="current-password"
                aria-invalid={mostrandoError}
                className="h-10 text-[15px] pr-10"
              />
              <button
                type="button"
                onClick={() => setShowPassword(s => !s)}
                aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                className="ojo"
              >
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d="M1.5 8S4 3.5 8 3.5 14.5 8 14.5 8 12 12.5 8 12.5 1.5 8 1.5 8Z" />
                  <circle cx="8" cy="8" r="2" />
                  <path className="barra" pathLength="1" d="M2.5 2.5l11 11" />
                </svg>
              </button>
            </div>
            {mostrandoError && (
              <p className="text-[13px] text-[var(--color-error)] mt-2" role="alert">{mensajeError}</p>
            )}
          </div>

          <p className="ayuda">Si no recuerdas la contraseña, pídele una nueva al administrador.</p>

          <Button type="submit" fullWidth loading={status === 'loading' && !unauthorized && !errorPerfil} size="lg" className="entrar">
            Entrar
          </Button>
        </form>

        <p className="pie">
          GRUPO EMPRESARIAL DAKOTA PENÍNSULA IBÉRICA, S.L.U.<br />
          www.dakota.eu/es/ – info@dakotaspain.com
        </p>
      </section>
    </main>
  )
}
