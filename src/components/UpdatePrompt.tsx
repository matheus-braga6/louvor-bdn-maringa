import { RefreshCw } from 'lucide-react'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { Button } from '@/components/ui/Button'

const CHECK_EVERY_MS = 60 * 60 * 1000 // procura versão nova a cada hora

/** Avisa quando há uma versão nova do app; só atualiza quando a pessoa clicar. */
export function UpdatePrompt() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, registration) {
      if (registration) setInterval(() => void registration.update(), CHECK_EVERY_MS)
    },
  })

  if (!needRefresh) return null

  return (
    <div
      role="status"
      className="fixed right-4 bottom-4 left-4 z-50 flex items-center gap-3 rounded-2xl border border-line bg-surface p-4 shadow-2xl shadow-black/40 sm:left-auto sm:max-w-sm"
    >
      <RefreshCw className="size-5 shrink-0 text-accent" />
      <p className="flex-1 text-sm text-fg">Nova versão disponível.</p>
      <Button size="sm" variant="ghost" onClick={() => setNeedRefresh(false)}>
        Depois
      </Button>
      <Button size="sm" onClick={() => void updateServiceWorker(true)}>
        Atualizar
      </Button>
    </div>
  )
}
