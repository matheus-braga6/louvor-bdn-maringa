import type { CSSProperties } from 'react'

const LOGO_URL = '/brand/logo-bola-de-neve.png'

// A logo (preta com fundo transparente) é usada como máscara: o desenho vem da imagem
// e a cor vem de `bg-fg`, então ela fica escura no tema claro e clara no escuro.
const maskStyle: CSSProperties = {
  maskImage: `url(${LOGO_URL})`,
  WebkitMaskImage: `url(${LOGO_URL})`,
  maskSize: 'contain',
  WebkitMaskSize: 'contain',
  maskRepeat: 'no-repeat',
  WebkitMaskRepeat: 'no-repeat',
  maskPosition: 'center',
  WebkitMaskPosition: 'center',
}

export function Logo() {
  return (
    <span className="flex items-center gap-3">
      <span
        role="img"
        aria-label="Bola de Neve Church"
        className="h-10 w-11 shrink-0 bg-fg"
        style={maskStyle}
      />
      <span className="leading-tight">
        <span className="block text-sm font-semibold tracking-wide text-fg">Louvor</span>
        <span className="block text-xs text-fg-muted">Bola de Neve Maringá</span>
      </span>
    </span>
  )
}
