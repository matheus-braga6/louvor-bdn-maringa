import { Smartphone } from 'lucide-react'
import { useState } from 'react'
import { isIos, isStandalone, useInstallPrompt } from '@/lib/pwa'

const linkClass =
  'flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm text-fg-muted hover:bg-muted hover:text-fg'

/** "Instalar app" no menu lateral. Some quando o site já está aberto como app. */
export function InstallAppButton() {
  const { canInstall, install } = useInstallPrompt()
  const [showIosHint, setShowIosHint] = useState(false)

  if (isStandalone()) return null

  if (canInstall) {
    return (
      <button type="button" onClick={() => void install()} className={linkClass}>
        <Smartphone className="size-4" />
        Instalar app
      </button>
    )
  }

  // iPhone/iPad: não há botão de instalação automática
  if (isIos()) {
    return (
      <div>
        <button type="button" onClick={() => setShowIosHint((v) => !v)} className={linkClass}>
          <Smartphone className="size-4" />
          Instalar no iPhone
        </button>
        {showIosHint && (
          <p className="px-3 pt-1 text-xs leading-relaxed text-fg-muted">
            No Safari, toque em <strong>Compartilhar</strong> e depois em{' '}
            <strong>Adicionar à Tela de Início</strong>.
          </p>
        )}
      </div>
    )
  }

  return null
}
