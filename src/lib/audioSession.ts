// Sessão de áudio no iOS/iPadOS.
//
// No Safari (e no app instalado), o Web Audio usa por padrão a categoria "ambient": com a
// chave de silêncio ligada, o click e o pad ficam mudos (vídeos e músicas tocam normalmente).
// A API `navigator.audioSession` (Safari 16.4+) permite pedir a categoria "playback", que
// ignora a chave de silêncio. Em versões sem essa API, um <audio> silencioso em loop,
// iniciado no toque, faz o mesmo efeito.

type SessionType = 'auto' | 'playback' | 'play-and-record'

function session() {
  return (navigator as unknown as { audioSession?: { type: string } }).audioSession
}

let wantsPlayback = false
let capturing = false
let silent: HTMLAudioElement | null = null

function apply() {
  const s = session()
  if (!s) return
  const type: SessionType = capturing ? 'play-and-record' : wantsPlayback ? 'playback' : 'auto'
  try {
    if (s.type !== type) s.type = type
  } catch {
    // navegador recusou o tipo; segue com o padrão
  }
}

/** 0,5 s de silêncio em WAV (8 kHz, 8 bits, mono). */
function silentWavUrl() {
  const rate = 8000
  const samples = rate / 2
  const buffer = new ArrayBuffer(44 + samples)
  const view = new DataView(buffer)
  const text = (offset: number, value: string) => {
    for (let i = 0; i < value.length; i++) view.setUint8(offset + i, value.charCodeAt(i))
  }
  text(0, 'RIFF')
  view.setUint32(4, 36 + samples, true)
  text(8, 'WAVE')
  text(12, 'fmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true) // PCM
  view.setUint16(22, 1, true) // mono
  view.setUint32(24, rate, true)
  view.setUint32(28, rate, true)
  view.setUint16(32, 1, true)
  view.setUint16(34, 8, true)
  text(36, 'data')
  view.setUint32(40, samples, true)
  new Uint8Array(buffer, 44).fill(128) // silêncio em 8 bits
  return URL.createObjectURL(new Blob([buffer], { type: 'audio/wav' }))
}

/**
 * Faz o áudio da página tocar mesmo com o iPhone no silencioso.
 * Chamar de forma síncrona dentro do toque do usuário (antes de criar/retomar o AudioContext).
 */
export function preferPlaybackSession() {
  wantsPlayback = true
  if (session()) {
    apply()
    return
  }
  // O fallback só faz sentido no iOS/iPadOS (iPadOS se apresenta como Mac com toque)
  const ios =
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)
  if (!ios || typeof Audio === 'undefined') return
  if (!silent) {
    silent = new Audio(silentWavUrl())
    silent.loop = true
    silent.setAttribute('playsinline', '')
  }
  if (silent.paused) silent.play().catch(() => {})
}

/** Microfone ligado/desligado (afinador): a captura precisa da categoria "play-and-record". */
export function setCaptureSession(active: boolean) {
  capturing = active
  apply()
}
