// Motor do Worship Live: port fiel do "Worship Live 1.0 RC8" (HTML standalone) para TypeScript.
// Toda a síntese (click e pad), os tempos e as regras de bloqueio seguem o original.
// A interface (React) só lê o `Snapshot` e chama os métodos públicos.

import { preferPlaybackSession } from '@/lib/audioSession'

export const NOTES =['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'] as const
export type Note = (typeof NOTES)[number]
export const METERS = ['4/4', '3/4', '2/4', '6/8', '12/8'] as const
export type Meter = (typeof METERS)[number]
export type Scale = 'neutral' | 'major' | 'minor'
export type ClickTone = 'digital' | 'wood' | 'rim' | 'cow' | 'soft'
export type PadTone = 'ambient' | 'organic' | 'classic'
export type Route = 'L' | 'R'
export type ScreenState = 'idle' | 'active' | 'warning'

export type Song = { name: string; key: Note; scale: Scale; bpm: string; meter: Meter }
type SongInput = Omit<Song, 'bpm'> & { bpm: string | number }

const SCALES: Scale[] = ['neutral', 'major', 'minor']
const CLICK_TONES: ClickTone[] = ['digital', 'wood', 'rim', 'cow', 'soft']

const STORAGE = {
  songs: 'worship-live-v1-1',
  clickMode: 'worship-live-click-mode',
  clickTone: 'worship-live-click-tone',
}

const DEFAULT_SONGS: Song[] = (
  [
    ['Meia Noite', 'B', 'minor', 98],
    ['Quando a Luz Se Apagar / É Tudo Sobre Você', 'Bb', 'major', 68],
    ['Volto os Meus Olhos / Vem Derrama', 'E', 'major', 71.5],
    ['Toda Terra', 'Bb', 'major', 68],
    ['Aclame ao Senhor', 'Bb', 'major', 70],
    ['Jesus, Filho de Deus', 'B', 'major', 76],
  ] as const
).map(([name, key, scale, bpm]) => ({ name, key, scale, bpm: String(bpm), meter: '4/4' }))

export function validSong(s: unknown): s is SongInput {
  if (!s || typeof s !== 'object') return false
  const o = s as Record<string, unknown>
  return (
    typeof o.name === 'string' &&
    o.name.trim() !== '' &&
    o.name.length <= 160 &&
    NOTES.includes(o.key as Note) &&
    SCALES.includes(o.scale as Scale) &&
    Number(o.bpm) >= 30 &&
    Number(o.bpm) <= 250 &&
    METERS.includes(o.meter as Meter)
  )
}

export function normalizeSong(s: SongInput): Song {
  return { name: s.name, key: s.key, scale: s.scale, bpm: String(s.bpm), meter: s.meter }
}

export function isValidBpm(bpm: string) {
  return Number(bpm) >= 30 && Number(bpm) <= 250
}

/** "Bm", "E", "C (5)" */
export function labelFor(key: Note, scale: Scale) {
  return key + (scale === 'minor' ? 'm' : scale === 'neutral' ? ' (5)' : '')
}

function readStorage(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

function writeStorage(key: string, value: string): boolean {
  try {
    localStorage.setItem(key, value)
    return true
  } catch {
    return false
  }
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))
const errorMessage = (e: unknown) => (e instanceof Error ? e.message : String(e))

type Envelope = { from: number; to: number; start: number; end: number }
type Voice = { g: GainNode; os: AudioScheduledSourceNode[]; nodes?: AudioNode[]; env?: Envelope }
type AudioGraph = {
  ctx: AudioContext
  cb: GainNode
  pb: GainNode
  merger: ChannelMergerNode
  filter: BiquadFilterNode
}

export type Snapshot = {
  songs: Song[]
  sel: number
  live: number
  /** null = nenhum editor; -1 = nova música; >= 0 = editando a música i */
  editor: number | null
  plannedEmpty: boolean
  switching: boolean
  clickOn: boolean
  padOn: boolean
  hasTails: boolean
  testing: boolean
  audioReady: boolean
  status: string
  key: Note
  scale: Scale
  padTone: PadTone
  fade: string
  bright: number
  padVolume: number
  clickVolume: number
  bpm: string
  meter: Meter
  clickTone: ClickTone
  route: Route
  requestedDouble: boolean
  doubled: boolean
  beat: { index: number; count: number } | null
  showBoth: boolean
  keepScreen: boolean
  screenMessage: string
  screenState: ScreenState
}

export class WorshipLiveEngine {
  // Repertório
  private songs: Song[] = DEFAULT_SONGS
  private sel = -1
  private live = -1
  private editor: number | null = null
  private plannedEmpty = false
  private lastPlanned: Song | undefined

  // Controle de concorrência
  private switching = false
  private generation = 0
  private smoothStopping = false

  // Áudio
  private audio: AudioGraph | null = null
  private clickOn = false
  private padOn = false
  private key: Note = 'C'
  private voices: Voice[] = []
  private tails: Voice[] = []
  private clicks: AudioScheduledSourceNode[] = []
  private next = 0
  private idx = 0
  private timer: ReturnType<typeof setInterval> | undefined
  private taps: number[] = []
  private visual: [time: number, beat: number, count: number][] = []
  private testUntil = 0
  private doubled = true
  private requestedDouble = true
  private clickGroup: GainNode | null = null
  private noiseBuffer: AudioBuffer | undefined
  private roomImpulse: AudioBuffer | undefined
  private rafId = 0

  // Controles (equivalentes aos inputs do original)
  private bpm = ''
  private meter: Meter = '4/4'
  private clickTone: ClickTone = 'digital'
  private clickVolume = 80
  private padVolume = 80
  private bright = 25
  private fade = '3'
  private scale: Scale = 'neutral'
  private padTone: PadTone = 'ambient'
  private route: Route = 'L'

  // Interface
  private statusText = 'Áudio desativado'
  private audioReady = false
  private beat: Snapshot['beat'] = null
  private showBoth = false

  // Manter tela ligada (Screen Wake Lock)
  private keepScreen = true
  private screenText = 'Verificando proteção da tela…'
  private screenState: ScreenState = 'idle'
  private screenLock: WakeLockSentinel | null = null
  private screenPending = false
  private screenEpoch = 0
  private pageAttached = false

  private listeners = new Set<() => void>()
  private snapshot: Snapshot

  constructor() {
    try {
      const saved: unknown = JSON.parse(readStorage(STORAGE.songs) ?? 'null')
      if (Array.isArray(saved) && saved.every(validSong)) this.songs = saved.map(normalizeSong)
    } catch {
      // mantém o repertório padrão
    }
    this.requestedDouble = readStorage(STORAGE.clickMode) !== '1'
    this.doubled = this.requestedDouble
    const tone = readStorage(STORAGE.clickTone) as ClickTone | null
    if (tone && CLICK_TONES.includes(tone)) this.clickTone = tone

    this.snapshot = this.buildSnapshot()
    this.plannedEmpty = !this.songs.length
    this.select(this.songs.length ? 0 : -1)

    document.addEventListener('visibilitychange', this.onVisibilityChange)
  }

  // -------------------------------------------------------------------------
  // Store (useSyncExternalStore)
  // -------------------------------------------------------------------------

  subscribe = (listener: () => void) => {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  getSnapshot = () => this.snapshot

  private emit() {
    // syncMode(): fora do modo espontâneo o painel "click + pad" some
    if (!(this.sel < 0 && !this.plannedEmpty)) this.showBoth = false
    this.snapshot = this.buildSnapshot()
    this.listeners.forEach((listener) => listener())
  }

  private buildSnapshot(): Snapshot {
    return {
      songs: [...this.songs],
      sel: this.sel,
      live: this.live,
      editor: this.editor,
      plannedEmpty: this.plannedEmpty,
      switching: this.switching,
      clickOn: this.clickOn,
      padOn: this.padOn,
      hasTails: this.tails.length > 0,
      testing: !!this.audio && this.audio.ctx.currentTime < this.testUntil,
      audioReady: this.audioReady,
      status: this.statusText,
      key: this.key,
      scale: this.scale,
      padTone: this.padTone,
      fade: this.fade,
      bright: this.bright,
      padVolume: this.padVolume,
      clickVolume: this.clickVolume,
      bpm: this.bpm,
      meter: this.meter,
      clickTone: this.clickTone,
      route: this.route,
      requestedDouble: this.requestedDouble,
      doubled: this.doubled,
      beat: this.beat,
      showBoth: this.showBoth,
      keepScreen: this.keepScreen,
      screenMessage: this.screenText,
      screenState: this.screenState,
    }
  }

  private status(text: string) {
    this.statusText = text
    this.emit()
  }

  setStatus(text: string) {
    this.status(text)
  }

  // -------------------------------------------------------------------------
  // Ciclo de vida da página
  // -------------------------------------------------------------------------

  /** Chamado ao abrir a tela; devolve a função de saída. O áudio continua ao navegar. */
  attachPage() {
    this.pageAttached = true
    document.addEventListener('click', this.onDocumentClick)
    window.addEventListener('pagehide', this.onPageHide)
    window.addEventListener('pageshow', this.onPageShow)
    void this.acquireScreenLock()
    return () => {
      this.pageAttached = false
      document.removeEventListener('click', this.onDocumentClick)
      window.removeEventListener('pagehide', this.onPageHide)
      window.removeEventListener('pageshow', this.onPageShow)
      void this.releaseScreenLock()
    }
  }

  private onVisibilityChange = () => {
    if (document.hidden) {
      if (this.clickOn) {
        this.stopClick()
        this.status(
          'Click parado: tela bloqueada ou aplicativo em segundo plano. Reinicie o click.',
        )
      }
      void this.releaseScreenLock()
    } else {
      void this.acquireScreenLock()
    }
  }

  private onDocumentClick = () => {
    if (this.keepScreen && (!this.screenLock || this.screenLock.released)) {
      void this.acquireScreenLock()
    }
  }

  private onPageHide = () => void this.releaseScreenLock()
  private onPageShow = () => void this.acquireScreenLock()

  // -------------------------------------------------------------------------
  // Grafo de áudio
  // -------------------------------------------------------------------------

  private get a(): AudioGraph {
    if (!this.audio) throw new Error('Áudio não iniciado')
    return this.audio
  }

  private valid() {
    return isValidBpm(this.bpm)
  }

  private fadeTime() {
    return Math.min(10, Math.max(0.5, Number(this.fade) || 3))
  }

  async init() {
    void this.acquireScreenLock()
    // iOS: sem isso o click e o pad ficam mudos com o aparelho no silencioso
    preferPlaybackSession()
    if (!this.audio) {
      const Ctor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!Ctor) throw new Error('Áudio não suportado neste navegador')
      const ctx = new Ctor()
      const cb = ctx.createGain()
      const pb = ctx.createGain()
      for (const n of [cb, pb]) {
        n.channelCount = 1
        n.channelCountMode = 'explicit'
      }
      const filter = ctx.createBiquadFilter()
      filter.type = 'lowpass'
      filter.Q.value = 0.4
      filter.connect(pb)
      const merger = ctx.createChannelMerger(2)
      merger.connect(ctx.destination)
      this.audio = { ctx, cb, pb, merger, filter }
      this.routing()
      this.vol()
      ctx.onstatechange = () => this.status('Áudio: ' + ctx.state)
    }
    await this.audio.ctx.resume()
    this.audioReady = true
    this.status('Áudio ativo')
  }

  private routing() {
    const { cb, pb, merger } = this.a
    cb.disconnect()
    pb.disconnect()
    const l = this.route === 'L'
    cb.connect(merger, 0, l ? 0 : 1)
    pb.connect(merger, 0, l ? 1 : 0)
  }

  private vol() {
    if (!this.audio) return
    const { ctx, cb, pb, filter } = this.audio
    cb.gain.setTargetAtTime(this.clickVolume / 100, ctx.currentTime, 0.03)
    pb.gain.setTargetAtTime(this.padVolume / 100, ctx.currentTime, 0.03)
    filter.frequency.setTargetAtTime(
      450 + (800 * Math.min(25, this.bright)) / 25 + (750 * Math.max(0, this.bright - 25)) / 75,
      ctx.currentTime,
      0.1,
    )
  }

  // -------------------------------------------------------------------------
  // Click
  // -------------------------------------------------------------------------

  private tick(t: number, accent: boolean, sub = false) {
    const { ctx, cb } = this.a
    const style = this.clickTone
    const level = sub ? 0.2 : accent ? 0.8 : 0.5

    const voice = (
      freq: number,
      amp: number,
      dur: number,
      type: OscillatorType = 'sine',
      noise = false,
    ) => {
      let o: AudioScheduledSourceNode
      const g = ctx.createGain()
      let f: BiquadFilterNode | undefined
      if (noise) {
        if (!this.noiseBuffer) {
          this.noiseBuffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 0.1), ctx.sampleRate)
          const d = this.noiseBuffer.getChannelData(0)
          for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
        }
        const src = ctx.createBufferSource()
        src.buffer = this.noiseBuffer
        f = ctx.createBiquadFilter()
        f.type = 'bandpass'
        f.frequency.value = freq
        f.Q.value = 0.8
        src.connect(f).connect(g)
        o = src
      } else {
        const osc = ctx.createOscillator()
        osc.type = type
        osc.frequency.value = freq
        osc.connect(g)
        o = osc
      }
      g.gain.setValueAtTime(0, t)
      g.gain.linearRampToValueAtTime(level * amp, t + 0.002)
      g.gain.exponentialRampToValueAtTime(0.001, t + dur)
      g.connect(this.clickGroup || cb)
      o.start(t)
      o.stop(t + dur + 0.005)
      this.clicks.push(o)
      o.onended = () => {
        this.clicks = this.clicks.filter((x) => x !== o)
        o.disconnect()
        g.disconnect()
        if (f) f.disconnect()
      }
    }

    if (style === 'wood') {
      const f = accent ? 1700 : sub ? 1000 : 1250
      voice(f, 0.65, 0.033)
      voice(f * 1.57, 0.22, 0.017)
      voice(2500, 0.12, 0.012, 'sine', true)
    } else if (style === 'rim') {
      voice(accent ? 2350 : 1650, 0.65, 0.028, 'sine', true)
      voice(accent ? 1050 : 780, 0.24, 0.022)
      voice(3100, 0.11, 0.012)
    } else if (style === 'cow') {
      const f = accent ? 790 : sub ? 480 : 620
      voice(f, 0.4, 0.065, 'square')
      voice(f * 1.48, 0.25, 0.048, 'square')
    } else if (style === 'soft') {
      voice(accent ? 1100 : sub ? 500 : 750, 0.65, 0.038)
    } else {
      voice(accent ? 1500 : sub ? 700 : 1050, 1, 0.055)
    }
  }

  setClickMode(value: boolean) {
    this.requestedDouble = value
    writeStorage(STORAGE.clickMode, value ? '2' : '1')
    if (!this.clickOn) this.doubled = value
    this.emit()
  }

  private schedule = () => {
    if (!this.clickOn) return
    const { ctx } = this.a
    const [n, d] = this.meter.split('/').map(Number)
    const compound = d === 8
    const step = 60 / Number(this.bpm) / (compound ? 3 : 1) / 2
    if (this.next < ctx.currentTime - 0.05) {
      this.stopClick()
      this.status('Click interrompido por atraso de processamento. Reinicie.')
      return
    }
    while (this.next < ctx.currentTime + 0.15) {
      if (this.idx === 0 && this.doubled !== this.requestedDouble) {
        this.doubled = this.requestedDouble
        this.emit()
      }
      const extra = this.idx % 2 !== 0
      const beat = Math.floor(this.idx / 2)
      if (!extra || this.doubled) {
        this.tick(this.next, this.idx === 0, extra || (compound && beat % 3 !== 0))
        if (!extra) this.visual.push([this.next, beat, n])
      }
      this.idx = (this.idx + 1) % (n * 2)
      this.next += step
    }
  }

  /** Atualiza o indicador de tempo (●○○○) em sincronia com o áudio. */
  private draw = () => {
    if (!this.clickOn || !this.audio) {
      this.rafId = 0
      return
    }
    let changed = false
    while (this.visual.length && this.visual[0][0] <= this.audio.ctx.currentTime) {
      const [, index, count] = this.visual.shift()!
      this.beat = { index, count }
      changed = true
    }
    if (changed) this.emit()
    this.rafId = requestAnimationFrame(this.draw)
  }

  private stopClick() {
    this.clickOn = false
    this.doubled = this.requestedDouble
    clearInterval(this.timer)
    for (const o of this.clicks) {
      try {
        o.stop()
      } catch {
        // já parado
      }
    }
    this.clicks = []
    if (this.clickGroup) {
      this.clickGroup.disconnect()
      this.clickGroup = null
    }
    this.visual = []
    this.beat = null
    if (this.rafId) cancelAnimationFrame(this.rafId)
    this.rafId = 0
    this.emit()
  }

  private startClick(ramp = 0) {
    if (!this.valid()) {
      this.status('Informe BPM entre 30 e 250')
      return
    }
    const { ctx, cb } = this.a
    this.clickGroup = ctx.createGain()
    this.clickGroup.connect(cb)
    if (ramp) {
      this.clickGroup.gain.setValueAtTime(0, ctx.currentTime)
      this.clickGroup.gain.linearRampToValueAtTime(1, ctx.currentTime + ramp)
    }
    this.clickOn = true
    this.doubled = this.requestedDouble
    this.idx = 0
    this.next = ctx.currentTime + 0.06
    this.timer = setInterval(this.schedule, 25)
    this.schedule()
    if (!this.rafId) this.rafId = requestAnimationFrame(this.draw)
    this.emit()
  }

  private async fadeClickStop() {
    if (!this.clickOn) return
    const group = this.clickGroup
    if (group) {
      const t = this.a.ctx.currentTime
      group.gain.cancelScheduledValues(t)
      group.gain.setTargetAtTime(0, t, 0.045)
    }
    await sleep(180)
  }

  // -------------------------------------------------------------------------
  // Pad
  // -------------------------------------------------------------------------

  private envelope(v: Voice, t: number) {
    const e = v.env
    if (!e) return 1
    return (
      e.from +
      (e.to - e.from) * Math.max(0, Math.min(1, (t - e.start) / (e.end - e.start || 0.001)))
    )
  }

  private retire(v: Voice, t: number, f: number) {
    const g = v.g.gain
    const level = this.envelope(v, t)
    g.cancelScheduledValues(t)
    g.setValueAtTime(level, t)
    g.linearRampToValueAtTime(0, t + f)
    v.env = { from: level, to: 0, start: t, end: t + f }
    this.tails.push(v)
    let remaining = v.os.length
    for (const o of v.os) {
      o.onended = () => {
        o.disconnect()
        if (--remaining === 0) {
          v.g.disconnect()
          for (const n of v.nodes || []) n.disconnect()
          this.tails = this.tails.filter((x) => x !== v)
          if (!this.padOn && !this.tails.length)
            this.status(this.clickOn ? 'Pad parado' : 'Tudo parado')
          else this.emit()
        }
      }
      try {
        o.stop(t + f + 0.05)
      } catch {
        remaining--
      }
    }
  }

  private ambientImpulse() {
    if (this.roomImpulse) return this.roomImpulse
    const { ctx } = this.a
    const sr = ctx.sampleRate
    const len = Math.floor(sr * 2.8)
    this.roomImpulse = ctx.createBuffer(1, len, sr)
    const d = this.roomImpulse.getChannelData(0)
    let low = 0
    let seed = 78321
    for (let i = 0; i < len; i++) {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
      const n = seed / 2147483648 - 1
      low += 0.19 * (n - low)
      const x = i / sr
      d[i] = low * Math.min(1, x / 0.035) * Math.exp(-x * 2.6)
    }
    return this.roomImpulse
  }

  private changePad() {
    const { ctx, filter } = this.a
    const t = ctx.currentTime
    const f = this.fadeTime()
    for (const v of this.voices) this.retire(v, t, f)
    this.voices = []
    if (!this.padOn) return

    const g = ctx.createGain()
    g.gain.setValueAtTime(0, t)
    g.connect(filter)
    const root = 130.8128 * Math.pow(2, NOTES.indexOf(this.key) / 12)
    const intervals =
      this.scale === 'neutral' ? [0, 7, 12] : [0, this.scale === 'minor' ? 3 : 4, 7, 12]
    const os: AudioScheduledSourceNode[] = []
    const nodes: AudioNode[] = []
    const audible: AudioNode[] = []
    const preset = this.padTone

    const layer = (
      freq: number,
      amp: number,
      type: OscillatorType,
      det: number,
      rate: number,
      depth: number,
    ) => {
      const o = ctx.createOscillator()
      const a = ctx.createGain()
      o.type = type
      o.frequency.value = freq
      o.detune.value = det
      a.gain.value = amp
      o.connect(a).connect(g)
      o.start(t)
      os.push(o)
      nodes.push(a)
      audible.push(a)
      if (depth) {
        const l = ctx.createOscillator()
        const m = ctx.createGain()
        l.frequency.value = rate
        m.gain.value = amp * depth
        l.connect(m).connect(a.gain)
        l.start(t)
        os.push(l)
        nodes.push(m)
      }
    }

    if (preset === 'classic') {
      for (const sem of intervals) {
        for (const det of [-5, 5]) {
          layer(
            root * Math.pow(2, sem / 12),
            0.34 / intervals.length,
            sem === 0 ? 'sine' : 'triangle',
            det,
            0,
            0,
          )
        }
      }
    } else if (preset === 'organic') {
      // Pico: soma dos ganhos das camadas (com modulação) < 0.8 no volume 100%.
      layer(root / 2, 0.075, 'sine', 0, 0.11, 0.12)
      for (const [i, sem] of intervals.entries()) {
        const freq = root * Math.pow(2, sem / 12)
        const w = sem === 0 || sem === 7 ? 1 : 0.72
        layer(freq, (0.3 * w) / intervals.length, 'sine', -2 - i, 0.09 + i * 0.027, 0.19)
        layer(freq, (0.23 * w) / intervals.length, 'triangle', 3 + i, 0.14 + i * 0.019, 0.2)
        layer(freq * 2, (0.065 * w) / intervals.length, 'sine', -4 + i, 0.21 + i * 0.031, 0.32)
      }
    } else {
      // Síntese aditiva sem samples: espectro suave tipo cordas, movimento lento e independente.
      layer(root / 2, 0.045, 'sine', 0, 0.073, 0.16)
      for (const [i, sem] of intervals.entries()) {
        const hz = root * Math.pow(2, sem / 12)
        const w = sem === 0 || sem === 7 ? 1 : 0.65
        const a = w / intervals.length
        layer(hz, 0.22 * a, 'sine', -4 - i, 0.079 + i * 0.017, 0.24)
        layer(hz, 0.19 * a, 'triangle', 5 + i, 0.113 + i * 0.029, 0.3)
        layer(hz, 0.075 * a, 'sine', 1 - i, 0.173 + i * 0.021, 0.35)
        layer(hz * 2, 0.045 * a, 'sine', -3 + i, 0.057 + i * 0.033, 0.45)
        layer(hz * 3, 0.012 * a, 'sine', 2 - i, 0.127 + i * 0.019, 0.45)
      }
      // Sala sintética difusa, dentro do envelope da voz (fades e parada continuam determinísticos).
      const room = ctx.createConvolver()
      const wet = ctx.createGain()
      room.buffer = this.ambientImpulse()
      wet.gain.value = 0.28
      // Cada ganho audível vai em paralelo para a sala (os ganhos de modulação não).
      for (const n of audible) n.connect(room)
      room.connect(wet).connect(g)
      nodes.push(room, wet)
    }

    this.voices.push({ g, os, nodes, env: { from: 0, to: 1, start: t, end: t + f } })
    g.gain.linearRampToValueAtTime(1, t + f)
  }

  private setPad(on: boolean) {
    this.padOn = on
    this.changePad()
    this.status(on ? 'Pad entrando / ativo' : 'Pad em fade-out')
  }

  // -------------------------------------------------------------------------
  // Parar
  // -------------------------------------------------------------------------

  /** Esc: interrompe tudo imediatamente (emergência). */
  panic() {
    this.smoothStopping = false
    this.generation++
    this.switching = false
    this.live = -1
    this.stopClick()
    this.padOn = false
    for (const v of [...this.voices, ...this.tails]) {
      try {
        v.g.disconnect()
        for (const o of v.os) {
          try {
            o.stop()
          } catch {
            // já parado
          }
          o.disconnect()
        }
        for (const n of v.nodes || []) n.disconnect()
      } catch {
        // ignora nós já desconectados
      }
    }
    this.voices = []
    this.tails = []
    this.testUntil = 0
    if (this.audio) this.vol()
    this.status('Tudo parado')
  }

  /** Esc também fecha o editor de música. */
  escape() {
    this.panic()
    this.editor = null
    this.emit()
  }

  /** "Parar tudo (fade)": pad em fade-out e click com parada suave. */
  async stopAllSmooth() {
    if (!this.audio) {
      this.status('Tudo parado')
      return
    }
    if (this.smoothStopping) return
    const token = ++this.generation
    this.smoothStopping = true
    this.switching = true
    this.live = -1
    this.emit()
    try {
      if (this.padOn || this.voices.length) this.setPad(false)
      // Vozes do pad que já estão saindo mantêm o fade original.
      if (this.clickOn) await this.fadeClickStop()
      else if (this.clicks.length) {
        const { ctx, cb } = this.a
        const t = ctx.currentTime
        cb.gain.cancelScheduledValues(t)
        cb.gain.setTargetAtTime(0, t, 0.035)
        await sleep(180)
      }
      if (token !== this.generation) return
      this.stopClick()
      this.vol()
      this.status(this.tails.length ? 'Click parado — pad em fade-out' : 'Tudo parado')
    } finally {
      if (token === this.generation) {
        this.smoothStopping = false
        this.switching = false
        this.emit()
      }
    }
  }

  private editLocked() {
    return this.clickOn || this.padOn || this.switching || this.tails.length > 0
  }

  // -------------------------------------------------------------------------
  // Repertório
  // -------------------------------------------------------------------------

  select(i: number) {
    if (this.clickOn) return
    if (i < 0 && this.sel >= 0) this.lastPlanned = this.songs[this.sel]
    this.sel = i
    if (i < 0) this.live = -1
    else this.plannedEmpty = false
    this.doubled = this.requestedDouble
    const s = this.songs[i] as Song | undefined
    this.bpm = s ? s.bpm : ''
    this.meter = s ? s.meter : '4/4'
    if (s) {
      if (!this.switching && this.padOn) this.live = i
      const changed = this.key !== s.key || this.scale !== s.scale
      this.key = s.key
      this.scale = s.scale
      if (this.padOn && changed) this.changePad()
    }
    this.emit()
  }

  private persist() {
    return writeStorage(STORAGE.songs, JSON.stringify(this.songs))
  }

  reorder(from: number, to: number, after: boolean) {
    if (this.editLocked() || this.editor !== null || from === to) return
    const selected = this.songs[this.sel] as Song | undefined
    const active = this.songs[this.live] as Song | undefined
    const moved = this.songs.splice(from, 1)[0]
    const pos = to + (after ? 1 : 0) - (from < to || (from === to && after) ? 1 : 0)
    this.songs.splice(Math.max(0, pos), 0, moved)
    this.sel = selected ? this.songs.indexOf(selected) : -1
    this.live = active ? this.songs.indexOf(active) : -1
    this.status(this.persist() ? 'Ordem salva' : 'Ordem alterada; exporte para guardar')
  }

  /** Abre o editor: -1 = nova música. */
  openEditor(i: number) {
    if (this.editLocked()) return
    if (i < 0 && this.editor !== null) return
    this.editor = i
    this.emit()
  }

  closeEditor() {
    this.editor = null
    this.emit()
  }

  /** Salva a música; devolve uma mensagem de erro de validação ou null. */
  saveSong(index: number, input: SongInput): string | null {
    if (this.editLocked()) return null
    const item = { ...input, name: input.name.trim() }
    if (!validSong(item)) return 'Confira nome, BPM e tonalidade.'
    let i = index
    if (i < 0) {
      this.songs.push(normalizeSong(item))
      i = this.songs.length - 1
    } else {
      this.songs[i] = normalizeSong(item)
    }
    this.editor = null
    const saved = this.persist()
    this.select(i)
    this.status(saved ? 'Repertório salvo' : 'Mantido nesta sessão; exporte para guardar')
    return null
  }

  deleteSong(i: number) {
    if (this.editLocked()) return
    const s = this.songs[i]
    const selected = this.songs[this.sel] as Song | undefined
    this.songs.splice(i, 1)
    if (!this.songs.length) this.plannedEmpty = true
    this.editor = null
    this.live = -1
    this.persist()
    this.select(
      selected === s
        ? Math.min(i, this.songs.length - 1)
        : selected
          ? this.songs.indexOf(selected)
          : -1,
    )
  }

  /** Remove todas as músicas (fica igual a excluir a última música). */
  clearSongs() {
    if (this.editLocked() || this.editor !== null || !this.songs.length) return
    this.songs = []
    this.plannedEmpty = true
    this.live = -1
    const saved = this.persist()
    this.select(-1)
    this.lastPlanned = undefined
    this.status(saved ? 'Repertório limpo' : 'Repertório limpo nesta sessão')
  }

  /** Importação: troca o repertório inteiro (validação e confirmação ficam na tela). */
  replaceSongs(songs: Song[]) {
    if (this.clickOn || this.padOn || this.switching) return
    this.songs = songs
    this.live = -1
    const saved = this.persist()
    this.select(0)
    this.status(
      saved ? 'Repertório importado e salvo' : 'Importado nesta sessão; exporte para guardar',
    )
  }

  async playSong(i: number) {
    if (this.switching) return
    const token = ++this.generation
    this.switching = true
    this.emit()
    try {
      await this.init()
      if (token !== this.generation) return
      const stopping = this.live === i && (this.clickOn || this.padOn)
      if (stopping && this.padOn) this.setPad(false)
      await this.fadeClickStop()
      if (token !== this.generation) return
      this.stopClick()
      if (stopping) {
        this.live = -1
        this.status('Música encerrada — pad em fade-out')
        return
      }
      const wasPad = this.padOn
      this.select(i)
      this.live = i
      if (!wasPad) this.setPad(true)
      this.startClick(0.18)
      this.status('Em reprodução: ' + this.songs[i].name)
    } catch (e) {
      this.status(errorMessage(e))
    } finally {
      if (token === this.generation) {
        this.switching = false
        this.emit()
      }
    }
  }

  // -------------------------------------------------------------------------
  // Modos (repertório / espontâneo)
  // -------------------------------------------------------------------------

  /** Botão "Espontâneo". Devolve true quando entrou no modo. */
  goFree(): boolean {
    if (this.sel < 0 && !this.plannedEmpty) return false
    this.plannedEmpty = false
    this.select(-1)
    this.status(
      this.padOn ? 'Modo espontâneo — pad mantido' : 'Modo espontâneo — configure click e/ou pad',
    )
    return true
  }

  goPlanned() {
    if (
      this.sel >= 0 ||
      this.plannedEmpty ||
      this.clickOn ||
      this.switching ||
      this.editor !== null
    )
      return
    if (!this.songs.length) {
      this.plannedEmpty = true
      this.status('Adicione uma música para voltar ao repertório')
      return
    }
    const i = this.lastPlanned ? this.songs.indexOf(this.lastPlanned) : -1
    this.select(i < 0 ? 0 : i)
    this.status('Repertório selecionado')
  }

  setShowBoth(value: boolean) {
    this.showBoth = value
    this.emit()
  }

  async startBoth() {
    if (this.sel >= 0 || this.switching || !this.valid()) return
    try {
      await this.init()
      if (this.sel >= 0 || this.switching) return
      if (!this.padOn) this.setPad(true)
      if (!this.clickOn) this.startClick(0.18)
      this.live = -1
      this.emit()
    } catch (e) {
      this.status(errorMessage(e))
    }
  }

  // -------------------------------------------------------------------------
  // Botões e controles
  // -------------------------------------------------------------------------

  enable() {
    this.init().catch((e) => this.status(errorMessage(e)))
  }

  async toggleClick() {
    try {
      await this.init()
      if (this.clickOn) this.stopClick()
      else this.startClick()
      this.live = this.sel
      this.emit()
    } catch (e) {
      this.status(errorMessage(e))
    }
  }

  async togglePad() {
    try {
      await this.init()
      this.setPad(!this.padOn)
      this.live = this.sel
      this.emit()
    } catch (e) {
      this.status(errorMessage(e))
    }
  }

  setKey(n: Note) {
    if (this.key === n) return
    this.key = n
    if (this.padOn) this.changePad()
    this.emit()
  }

  setScale(scale: Scale) {
    this.scale = scale
    if (this.padOn) this.changePad()
    this.emit()
  }

  setPadTone(tone: PadTone) {
    this.padTone = tone
    if (this.padOn) this.changePad()
    this.emit()
  }

  setFade(value: string) {
    this.fade = value
    this.emit()
  }

  setBpm(value: string) {
    this.bpm = value
    this.emit()
  }

  setMeter(value: Meter) {
    this.meter = value
    this.emit()
  }

  setClickTone(tone: ClickTone) {
    this.clickTone = tone
    writeStorage(STORAGE.clickTone, tone)
    this.emit()
  }

  setVolume(which: 'click' | 'pad' | 'bright', value: number) {
    if (which === 'click') this.clickVolume = value
    else if (which === 'pad') this.padVolume = value
    else this.bright = value
    this.vol()
    this.emit()
  }

  setRoute(route: Route) {
    this.route = route
    if (this.audio) this.routing()
    this.emit()
  }

  tap() {
    const t = performance.now()
    if (this.taps.length && t - this.taps[this.taps.length - 1] > 2100) this.taps = []
    this.taps.push(t)
    this.taps = this.taps.slice(-6)
    if (this.taps.length > 1) {
      this.bpm = String(
        Math.min(
          250,
          Math.max(30, Math.round((60000 * (this.taps.length - 1)) / (t - this.taps[0]))),
        ),
      )
    }
    this.emit()
  }

  /** Reavalia os bloqueios quando um teste de som termina. */
  private scheduleTestEnd() {
    const ms = (this.testUntil - this.a.ctx.currentTime) * 1000 + 20
    setTimeout(() => this.emit(), Math.max(0, ms))
  }

  async previewTone() {
    try {
      await this.init()
      const { ctx } = this.a
      if (this.clickOn || this.padOn || this.tails.length || ctx.currentTime < this.testUntil)
        return
      const t = ctx.currentTime + 0.03
      this.testUntil = t + 1.4
      this.tick(t, true)
      this.tick(t + 0.35, false)
      this.tick(t + 0.7, false, true)
      this.tick(t + 1.05, false)
      this.scheduleTestEnd()
      this.emit()
    } catch (e) {
      this.status(errorMessage(e))
    }
  }

  async testClick() {
    try {
      await this.init()
      const { ctx } = this.a
      this.testUntil = ctx.currentTime + 0.25
      this.tick(ctx.currentTime + 0.02, true)
      this.scheduleTestEnd()
      this.emit()
    } catch (e) {
      this.status(errorMessage(e))
    }
  }

  async testPad() {
    try {
      await this.init()
      const { ctx, filter } = this.a
      this.testUntil = ctx.currentTime + 1.2
      const o = ctx.createOscillator()
      const g = ctx.createGain()
      const t = ctx.currentTime
      o.frequency.value = 261.63
      g.gain.setValueAtTime(0, t)
      g.gain.linearRampToValueAtTime(0.3, t + 0.15)
      g.gain.linearRampToValueAtTime(0, t + 1)
      o.connect(g).connect(filter)
      o.start()
      o.stop(t + 1)
      this.voices.push({ g, os: [o] })
      o.onended = () => {
        this.voices = this.voices.filter((v) => v.g !== g)
        g.disconnect()
      }
      this.scheduleTestEnd()
      this.emit()
    } catch (e) {
      this.status(errorMessage(e))
    }
  }

  // -------------------------------------------------------------------------
  // Manter tela ligada (Screen Wake Lock)
  // -------------------------------------------------------------------------

  private screenMessage(message: string, state: ScreenState) {
    this.screenText = message
    this.screenState = state
    this.emit()
  }

  private async releaseScreenLock() {
    this.screenEpoch++
    const lock = this.screenLock
    this.screenLock = null
    if (lock && !lock.released) {
      try {
        await lock.release()
      } catch {
        // já liberado
      }
    }
  }

  private async acquireScreenLock(): Promise<void> {
    if (!this.pageAttached) return
    if (!this.keepScreen) {
      this.screenMessage('Proteção desativada', 'idle')
      return
    }
    if (
      !window.isSecureContext ||
      !navigator.wakeLock ||
      typeof navigator.wakeLock.request !== 'function'
    ) {
      this.screenMessage(
        'Indisponível neste navegador — ajuste o bloqueio de tela do aparelho.',
        'warning',
      )
      return
    }
    if (document.hidden || this.screenPending) return
    if (this.screenLock && !this.screenLock.released) {
      this.screenMessage('Tela protegida contra bloqueio automático', 'active')
      return
    }
    this.screenPending = true
    const epoch = this.screenEpoch
    this.screenMessage('Solicitando proteção da tela…', 'idle')
    try {
      const lock = await navigator.wakeLock.request('screen')
      if (epoch !== this.screenEpoch || document.hidden || !this.keepScreen) {
        await lock.release()
        return
      }
      this.screenLock = lock
      lock.addEventListener(
        'release',
        () => {
          if (this.screenLock !== lock) return
          this.screenLock = null
          if (this.keepScreen) {
            this.screenMessage(
              'Proteção liberada pelo sistema — toque na tela para tentar novamente.',
              'warning',
            )
          }
        },
        { once: true },
      )
      this.screenMessage('Tela protegida contra bloqueio automático', 'active')
    } catch {
      if (epoch === this.screenEpoch && this.keepScreen) {
        this.screenMessage(
          'Proteção não concedida — toque na tela ou ajuste o bloqueio do aparelho.',
          'warning',
        )
      }
    } finally {
      this.screenPending = false
      if (epoch !== this.screenEpoch && !document.hidden && this.keepScreen) {
        void this.acquireScreenLock()
      }
    }
  }

  setKeepScreen(value: boolean) {
    this.keepScreen = value
    if (value) void this.acquireScreenLock()
    else {
      void this.releaseScreenLock()
      this.screenMessage('Proteção desativada', 'idle')
    }
  }
}
