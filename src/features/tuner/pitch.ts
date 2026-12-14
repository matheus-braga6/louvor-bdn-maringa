// Detecção de afinação (algoritmo YIN) e conversão frequência → nota.

/** Mesma notação do Worship Live. */
export const NOTE_NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B']

/** Referência fixa: Lá (A4) = 440 Hz. */
export const A4 = 440

export const noteName = (midi: number) => NOTE_NAMES[((midi % 12) + 12) % 12]
export const noteOctave = (midi: number) => Math.floor(midi / 12) - 1

/** Nota MIDI "contínua" (69 = A4) para uma frequência. */
export function midiFromFrequency(frequency: number, a4: number): number {
  return 69 + 12 * Math.log2(frequency / a4)
}

/**
 * Frequência fundamental de um trecho de áudio, ou null se não houver som claro.
 * YIN: diferença média normalizada + limiar + interpolação parabólica.
 */
export function detectPitch(
  buffer: Float32Array,
  sampleRate: number,
  minFrequency = 35,
  maxFrequency = 1500,
): number | null {
  // Silêncio: não tenta detectar
  let rms = 0
  for (let i = 0; i < buffer.length; i++) rms += buffer[i] * buffer[i]
  if (Math.sqrt(rms / buffer.length) < 0.01) return null

  const maxLag = Math.min(Math.floor(sampleRate / minFrequency), Math.floor(buffer.length / 2))
  const minLag = Math.max(2, Math.floor(sampleRate / maxFrequency))
  const window = buffer.length - maxLag

  // Função de diferença
  const diff = new Float32Array(maxLag + 1)
  for (let lag = 1; lag <= maxLag; lag++) {
    let sum = 0
    for (let i = 0; i < window; i++) {
      const delta = buffer[i] - buffer[i + lag]
      sum += delta * delta
    }
    diff[lag] = sum
  }

  // Diferença média normalizada acumulada
  const cmnd = new Float32Array(maxLag + 1)
  cmnd[0] = 1
  let running = 0
  for (let lag = 1; lag <= maxLag; lag++) {
    running += diff[lag]
    cmnd[lag] = running === 0 ? 1 : (diff[lag] * lag) / running
  }

  // Primeiro vale abaixo do limiar
  let tau = -1
  for (let lag = minLag; lag <= maxLag; lag++) {
    if (cmnd[lag] < 0.15) {
      while (lag + 1 <= maxLag && cmnd[lag + 1] < cmnd[lag]) lag++
      tau = lag
      break
    }
  }
  if (tau === -1) return null

  // Interpolação parabólica para precisão abaixo de uma amostra
  let refined = tau
  if (tau > 1 && tau < maxLag) {
    const s0 = cmnd[tau - 1]
    const s1 = cmnd[tau]
    const s2 = cmnd[tau + 1]
    const denominator = s0 - 2 * s1 + s2
    if (denominator !== 0) refined = tau + (s0 - s2) / (2 * denominator)
  }

  const frequency = sampleRate / refined
  return frequency >= minFrequency && frequency <= maxFrequency ? frequency : null
}

export type Reading = {
  frequency: number
  /** nota mais próxima (MIDI) */
  target: number
  /** desvio em cents em relação à nota (negativo = baixo, positivo = alto) */
  cents: number
}

/** Modo cromático: a nota mais próxima, com Lá = 440 Hz. */
export function readNote(frequency: number): Reading {
  const midi = midiFromFrequency(frequency, A4)
  const target = Math.round(midi)
  return { frequency, target, cents: (midi - target) * 100 }
}
