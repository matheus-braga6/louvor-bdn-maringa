import { useSyncExternalStore } from 'react'

// Instalação do app (PWA).
// O navegador avisa que dá para instalar pelo evento "beforeinstallprompt" (Chrome, Edge,
// Android). Ele pode chegar antes da tela montar, então fica guardado aqui. No iPhone não
// existe esse evento: a instalação é por Compartilhar → Adicionar à Tela de Início.

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

let deferred: BeforeInstallPromptEvent | null = null
const listeners = new Set<() => void>()
const notify = () => listeners.forEach((listener) => listener())

window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault() // mostramos o nosso botão "Instalar app"
  deferred = event as BeforeInstallPromptEvent
  notify()
})

window.addEventListener('appinstalled', () => {
  deferred = null
  notify()
})

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** O site já está aberto como app instalado? */
export function isStandalone() {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  )
}

export function isIos() {
  return /iphone|ipad|ipod/i.test(navigator.userAgent)
}

export function useInstallPrompt() {
  const canInstall = useSyncExternalStore(subscribe, () => deferred !== null)
  return {
    canInstall,
    install: async () => {
      if (!deferred) return
      await deferred.prompt()
      await deferred.userChoice
      deferred = null
      notify()
    },
  }
}
