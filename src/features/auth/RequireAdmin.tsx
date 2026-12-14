import { ShieldAlert } from 'lucide-react'
import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router'
import { Button } from '@/components/ui/Button'
import { PageLoader } from '@/components/ui/Spinner'
import { useAuth } from './auth-context'

/** Protege as rotas /admin: exige login e registro na tabela public.admins. */
export function RequireAdmin({ children }: { children: ReactNode }) {
  const { session, isAdmin, loading, user, signOut } = useAuth()
  const location = useLocation()

  if (loading) return <PageLoader />

  if (!session) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }

  if (!isAdmin) {
    return (
      <div className="flex min-h-svh items-center justify-center p-6">
        <div className="max-w-md text-center">
          <ShieldAlert className="mx-auto size-10 text-warning" />
          <h1 className="mt-4 text-lg font-semibold">Acesso não liberado</h1>
          <p className="mt-2 text-sm text-fg-soft">
            A conta <strong>{user?.email}</strong> entrou, mas ainda não tem permissão de
            administrador. Peça à liderança para liberar o seu acesso.
          </p>
          <Button variant="secondary" className="mt-6" onClick={signOut}>
            Sair
          </Button>
        </div>
      </div>
    )
  }

  return children
}
