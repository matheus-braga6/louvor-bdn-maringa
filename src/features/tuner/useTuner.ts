import { useCallback, useEffect, useRef, useState } from 'react'
import { setCaptureSession } from '@/lib/audioSession'
import { detectPitch } from './pitch'

type Status = 'idle' | 'starting' | 'listening' | 'error'

type Audio = {
  context: AudioContext
  stream: MediaStream
  analyser: AnalyserNode
  buffer: Float32Array<ArrayBuffer>
  timer: ReturnType<typeof setInterval>
}

function microphoneError(error: unknown): string {
  const name = error instanceof DOMException ? error.name : ''
  if (name === 'NotAllowedError' || name === 'SecurityError') {
    return 'Permissão do microfone negada. Libere o acesso ao microfone nas configurações do navegador e tente de novo.'
  }
  if (name === 'NotFoundError') return 'Nenhum microfone encontrado neste aparelho.'
  if (name === 'NotReadableError') return 'O microfone está sendo usado por outro aplicativo.'
  return error instanceof Error ? error.message : 'Não foi possível acessar o microfone.'
}

/** Microfone + detecção contínua da frequência (≈20 leituras por segundo). */
export function useTuner() {
  const [status, setStatus] = useState<Status>('idle')
  const [error, setError] = useState<string | null>(null)
  const [frequency, setFrequency] = useState<number | null>(null)
  const audio = useRef<Audio | null>(null)
  const history = useRef<number[]>([])
  const lastHeard = useRef(0)

  /** Libera microfone e áudio (sem mexer no estado da tela). */
  const release = useCallback(() => {
    const current = audio.current
    if (!current) return
    setCaptureSession(false)
    clearInterval(current.timer)
    current.stream.getTracks().forEach((track) => track.stop())
    void current.context.close()
    audio.current = null
  }, [])

  const stop = useCallback(() => {
    release()
    history.current = []
    setFrequency(null)
    setStatus('idle')
  }, [release])

  const start = useCallback(async () => {
    if (audio.current) return
    setError(null)
    setStatus('starting')
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error('O microfone só funciona com o site em HTTPS (ou em localhost).')
      }
      // iOS: o Worship Live pode ter deixado a sessão em "playback", que não grava
      setCaptureSession(true)
      // Sem filtros de voz: eles distorcem a afinação
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
      })
      const context = new AudioContext()
      const analyser = context.createAnalyser()
      analyser.fftSize = 4096
      context.createMediaStreamSource(stream).connect(analyser)
      const buffer = new Float32Array(analyser.fftSize)

      const timer = setInterval(() => {
        analyser.getFloatTimeDomainData(buffer)
        const detected = detectPitch(buffer, context.sampleRate)
        const now = performance.now()
        if (detected) {
          lastHeard.current = now
          // Suaviza com a mediana das últimas leituras; troca de nota zera o histórico
          const last = history.current[history.current.length - 1]
          if (last && Math.abs(detected / last - 1) > 0.06) history.current = []
          history.current = [...history.current, detected].slice(-5)
          const sorted = [...history.current].sort((a, b) => a - b)
          setFrequency(sorted[Math.floor(sorted.length / 2)])
        } else if (now - lastHeard.current > 1500) {
          history.current = []
          setFrequency(null)
        }
      }, 50)

      audio.current = { context, stream, analyser, buffer, timer }
      setStatus('listening')
    } catch (err) {
      setCaptureSession(false)
      release()
      setError(microphoneError(err))
      setStatus('error')
    }
  }, [release])

  // Ao abrir o afinador, para o Worship Live (import dinâmico: não carrega o motor à toa)
  useEffect(() => {
    void import('@/features/worship-live/useWorshipLive').then((m) => m.stopWorshipLive())
  }, [])

  // Ao sair da tela, desliga o microfone
  useEffect(() => release, [release])

  return { status, error, frequency, start, stop }
}
