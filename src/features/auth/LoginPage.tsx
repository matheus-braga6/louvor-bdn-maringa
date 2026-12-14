import { useState, type FormEvent } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { ErrorAlert } from '@/components/ui/feedback'
import { Field, Input } from '@/components/ui/form'
import { useAuth } from './auth-context'

export function LoginPage() {
  const { session, isAdmin, loading, signIn } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as { from?: string } | null)?.from ?? '/admin'

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<unknown>(null)

  if (!loading && session && isAdmin) return <Navigate to={from} replace />

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitting(true)
    setError(null)
    try {
      await signIn(email.trim(), password)
      navigate(from, { replace: true })
    } catch (err) {
      setError(err)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    // Centralizado na altura da tela (descontando a barra do celular e o espaçamento da página)
    <div className="mx-auto flex min-h-[calc(100svh-8.5rem)] max-w-sm flex-col justify-center lg:min-h-[calc(100svh-5rem)]">
      <h1 className="text-center text-2xl font-semibold tracking-tight">Área da liderança</h1>
      <p className="mt-2 text-center text-sm text-fg-muted">Acesso restrito para configurações</p>

      <Card className="mt-8 p-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          <Field label="E-mail" htmlFor="email">
            <Input
              id="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </Field>
          <Field label="Senha" htmlFor="password">
            <Input
              id="password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </Field>
          <ErrorAlert error={error} />
          <Button type="submit" className="w-full" loading={submitting}>
            Entrar
          </Button>
        </form>
      </Card>
    </div>
  )
}
