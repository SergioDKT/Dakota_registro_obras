import { useState, type FormEvent } from 'react'
import { Navigate } from 'react-router-dom'
import { Mail, FlaskConical } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../hooks/useAuth'
import { DakotaLogo } from '../components/ui/Logo'
import { Input } from '../components/ui/Input'
import { Button } from '../components/ui/Button'
import { Card, CardBody } from '../components/ui/Card'

// Solo activo en `npm run dev`. Vite elimina este bloque en el build de producción.
const DEV_EMAIL = import.meta.env.DEV ? (import.meta.env.VITE_DEV_EMAIL as string | undefined) : undefined
const DEV_PASS  = import.meta.env.DEV ? (import.meta.env.VITE_DEV_PASS  as string | undefined) : undefined
const DEV_BYPASS = import.meta.env.DEV && !!DEV_EMAIL && !!DEV_PASS

export function LoginPage() {
  const { session, loading } = useAuth()
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState<'idle' | 'loading' | 'sent' | 'error' | 'dev-loading'>('idle')
  const [errorMsg, setErrorMsg] = useState('')

  if (loading) return null
  if (session) return <Navigate to="/obras" replace />

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setStatus('loading')
    setErrorMsg('')

    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${window.location.origin}/obras` },
    })

    if (error) {
      setErrorMsg(error.message)
      setStatus('error')
    } else {
      setStatus('sent')
    }
  }

  const handleDevBypass = async () => {
    if (!DEV_EMAIL || !DEV_PASS) return
    setStatus('dev-loading')
    setErrorMsg('')

    const { error } = await supabase.auth.signInWithPassword({
      email: DEV_EMAIL,
      password: DEV_PASS,
    })

    if (error) {
      setErrorMsg(`Dev bypass: ${error.message}`)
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
        {status === 'sent' ? (
          <CardBody className="py-8 flex flex-col items-center gap-4 text-center">
            <div className="h-12 w-12 rounded-full bg-[var(--color-success-bg)] flex items-center justify-center">
              <Mail className="h-6 w-6 text-[var(--color-success)]" />
            </div>
            <div>
              <p className="font-semibold text-[var(--color-text)]">Enlace enviado</p>
              <p className="text-[13px] text-[var(--color-text-secondary)] mt-1">
                Hemos enviado un enlace de acceso a <strong>{email}</strong>. Revisa tu bandeja de entrada.
              </p>
            </div>
            <Button variant="ghost" size="sm" onClick={() => { setStatus('idle'); setEmail('') }}>
              Usar otro correo
            </Button>
          </CardBody>
        ) : (
          <CardBody className="flex flex-col gap-5">
            <form onSubmit={handleSubmit} className="flex flex-col gap-5">
              <div>
                <h2 className="text-[14px] font-semibold text-[var(--color-text)]">Acceder</h2>
                <p className="text-[13px] text-[var(--color-muted)] mt-0.5">
                  Introduce tu correo y te enviaremos un enlace de acceso.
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
                error={status === 'error' ? errorMsg : undefined}
              />

              <Button type="submit" fullWidth loading={status === 'loading'} size="lg">
                Enviar enlace de acceso
              </Button>
            </form>

            {/* ── Dev bypass — solo visible en `npm run dev` ── */}
            {DEV_BYPASS && (
              <div className="border-t border-dashed border-[var(--color-border)] pt-4">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--color-muted)] mb-2 flex items-center gap-1">
                  <FlaskConical className="h-3 w-3" />
                  Acceso desarrollo
                </p>
                <Button
                  variant="secondary"
                  fullWidth
                  size="sm"
                  loading={status === 'dev-loading'}
                  onClick={handleDevBypass}
                >
                  Entrar como {DEV_EMAIL}
                </Button>
              </div>
            )}
          </CardBody>
        )}
      </Card>

      <p className="mt-6 text-[11px] text-[var(--color-muted)] text-center max-w-xs">
        Solo pueden acceder los comerciales dados de alta por el administrador.
      </p>
    </div>
  )
}
