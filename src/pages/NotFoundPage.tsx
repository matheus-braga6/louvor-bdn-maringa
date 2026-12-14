import { Link } from 'react-router'

export function NotFoundPage() {
  return (
    <div className="flex min-h-svh flex-col items-center justify-center p-6 text-center">
      <p className="text-sm font-semibold text-accent">404</p>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight">Página não encontrada</h1>
      <p className="mt-2 text-sm text-fg-muted">O endereço pode estar errado ou ter mudado.</p>
      <Link to="/" className="mt-6 text-sm font-medium text-accent hover:underline">
        Ir para as escalas
      </Link>
    </div>
  )
}
