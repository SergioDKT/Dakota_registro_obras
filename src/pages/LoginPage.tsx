import { useState, type FormEvent } from 'react'
import { Navigate } from 'react-router-dom'
import { Mail, Lock, Eye, EyeOff } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../hooks/useAuthContext'
import { DakotaLogo } from '../components/ui/Logo'
import { Input } from '../components/ui/Input'
import { Button } from '../components/ui/Button'
import { Card, CardBody } from '../components/ui/Card'

export function LoginPage() {
  const { session, loading, unauthorized } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [status, setStatus] = useState<'idle' | 'loading' | 'error'>('idle')
  const [errorMsg, setErrorMsg] = useState('')

  if (loading) return null
  if (session) return <Navigate to="/obras" replace />

  // Credenciales correctas pero cuenta no autorizada (sin fila en comerciales, o inactiva):
  // sin esto, el formulario se quedaba con el botón "Entrar" girando para siempre —
  // signInWithPassword no da error (la cuenta sí existe) y la redirección a /obras nunca
  // llega porque loadComercialData hace signOut internamente; la única señal es este flag
  // del contexto, así que el mensaje/estado se derivan aquí en vez de duplicarlos en local state.
  const mostrandoError = unauthorized || status === 'error'
  const mensajeError = unauthorized
    ? 'Tu cuenta no está dada de alta o está desactivada. Contacta con el administrador.'
    : errorMsg

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setStatus('loading')
    setErrorMsg('')

    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    })

    if (error) {
      // Mensaje genérico para no revelar si el correo existe o no
      const msg = error.message.toLowerCase().includes('invalid login credentials')
        ? 'Correo o contraseña incorrectos.'
        : error.message
      setErrorMsg(msg)
      setStatus('error')
    }
    // Si va bien, onAuthStateChange en useAuth redirige automáticamente.
  }

  return (
    <div className="min-h-svh flex flex-col items-center justify-center bg-[var(--color-bg)] px-4">
      {/* Splash / logo */}
      <div className="mb-8 flex flex-col items-center gap-3">
        <DakotaLogo className="h-9 w-auto" />
        <p className="text-[13px] text-[var(--color-muted)]">
          Registro de Prescripciones de Obra
        </p>
      </div>

      <Card className="w-full max-w-sm">
        <CardBody>
          <form onSubmit={handleSubmit} className="flex flex-col gap-5">
            <div>
              <h2 className="text-[14px] font-semibold text-[var(--color-text)]">Acceder</h2>
              <p className="text-[13px] text-[var(--color-muted)] mt-0.5">
                Introduce tus credenciales para entrar.
              </p>
            </div>

            <Input
              label="Correo electrónico"
              type="email"
              placeholder="tu@email.com"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
              autoComplete="email"
              autoFocus
              leftIcon={<Mail className="h-4 w-4" />}
            />

            <div>
              <div className="relative">
                <Input
                  label="Contraseña"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                  leftIcon={<Lock className="h-4 w-4" />}
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(s => !s)}
                  aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  className="absolute right-3 top-[34px] text-[var(--color-muted)] hover:text-[var(--color-text)]"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {mostrandoError && (
                <p className="text-[12px] text-[var(--color-error)] mt-1.5" role="alert">{mensajeError}</p>
              )}
            </div>

            <Button type="submit" fullWidth loading={status === 'loading' && !unauthorized} size="lg">
              Entrar
            </Button>
          </form>
        </CardBody>
      </Card>

      <p className="mt-6 text-[11px] text-[var(--color-muted)] text-center max-w-xs">
        Solo pueden acceder los comerciales dados de alta por el administrador.
        Si no recuerdas tu contraseña, contacta con él.
      </p>
    </div>
  )
}
