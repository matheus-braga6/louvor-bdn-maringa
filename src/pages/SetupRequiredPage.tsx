import { Database } from 'lucide-react'

/** Mostrada quando o .env.local ainda não tem as chaves do Supabase. */
export function SetupRequiredPage() {
  return (
    <div className="flex min-h-svh items-center justify-center p-6">
      <div className="max-w-lg rounded-2xl bg-surface p-8 shadow-sm ring-1 ring-line">
        <div className="flex size-11 items-center justify-center rounded-xl bg-accent-soft text-accent">
          <Database className="size-5" />
        </div>
        <h1 className="mt-5 text-xl font-semibold">Falta conectar o Supabase</h1>
        <p className="mt-2 text-sm text-fg-soft">
          O app está rodando, mas ainda não sabe qual banco usar. Para terminar a configuração:
        </p>
        <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm text-fg-soft">
          <li>
            Copie <code className="rounded bg-muted px-1">.env.example</code> para{' '}
            <code className="rounded bg-muted px-1">.env.local</code>.
          </li>
          <li>
            Preencha <code className="rounded bg-muted px-1">VITE_SUPABASE_URL</code> e{' '}
            <code className="rounded bg-muted px-1">VITE_SUPABASE_PUBLISHABLE_KEY</code> com os
            dados do projeto (Supabase › Project Settings › API).
          </li>
          <li>
            Reinicie o servidor (<code className="rounded bg-muted px-1">npm run dev</code>).
          </li>
        </ol>
      </div>
    </div>
  )
}
