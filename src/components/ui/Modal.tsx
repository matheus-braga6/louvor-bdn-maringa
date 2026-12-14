import { X } from 'lucide-react'
import { useEffect, useRef, type ReactNode } from 'react'
import { cn } from '@/lib/cn'

type ModalProps = {
  open: boolean
  onClose: () => void
  title: string
  description?: string
  size?: 'md' | 'lg'
  children: ReactNode
  footer?: ReactNode
}

/** Modal baseado no <dialog> nativo (foco, Esc e acessibilidade de graça). */
export function Modal({
  open,
  onClose,
  title,
  description,
  size = 'md',
  children,
  footer,
}: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === ref.current) onClose()
      }}
      className={cn(
        'm-auto max-h-[90vh] w-[calc(100%-2rem)] overflow-hidden rounded-2xl border border-line bg-surface p-0 text-fg shadow-2xl shadow-black/40',
        'backdrop:bg-black/60 backdrop:backdrop-blur-sm',
        size === 'md' ? 'max-w-lg' : 'max-w-2xl',
      )}
    >
      {open && (
        // 90vh menos a borda do dialog: só o corpo rola, nunca o dialog inteiro
        <div className="flex max-h-[calc(90vh-2px)] flex-col">
          <header className="flex items-start justify-between gap-4 border-b border-line px-6 py-4">
            <div>
              <h2 className="text-lg font-semibold text-fg">{title}</h2>
              {description && <p className="mt-0.5 text-sm text-fg-muted">{description}</p>}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="-mr-2 rounded-lg p-1.5 text-fg-subtle hover:bg-muted hover:text-fg"
              aria-label="Fechar"
            >
              <X className="size-5" />
            </button>
          </header>
          <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
          {footer && (
            <footer className="flex justify-end gap-2 border-t border-line bg-muted/50 px-6 py-3">
              {footer}
            </footer>
          )}
        </div>
      )}
    </dialog>
  )
}
