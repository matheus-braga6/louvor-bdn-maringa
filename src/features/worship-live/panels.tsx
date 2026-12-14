import {
  AudioWaveform,
  Headphones,
  Layers,
  Play,
  Square,
  Timer,
  Volume2,
  Zap,
  type LucideIcon,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Checkbox, Field, Input, Select } from '@/components/ui/form'
import { Segmented } from '@/components/ui/Segmented'
import { cn } from '@/lib/cn'
import {
  METERS,
  NOTES,
  type ClickTone,
  type Meter,
  type PadTone,
  type Route,
  type Scale,
  type Snapshot,
  type WorshipLiveEngine,
} from './engine'
import type { WorshipUi } from './useWorshipLive'

type PanelProps = { engine: WorshipLiveEngine; snap: Snapshot; ui: WorshipUi }

// ---------------------------------------------------------------------------
// Peças pequenas
// ---------------------------------------------------------------------------

function RangeField({
  label,
  value,
  onChange,
}: {
  label: string
  value: number
  onChange: (value: number) => void
}) {
  return (
    <label className="flex items-center gap-2 text-sm text-fg-soft">
      {label}
      <input
        type="range"
        min={0}
        max={100}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-36 accent-brand-500 max-[420px]:w-28"
      />
    </label>
  )
}

function Hint({ children }: { children: string }) {
  return <p className="mt-1 text-sm leading-relaxed text-fg-soft">{children}</p>
}

// ---------------------------------------------------------------------------
// Controles gerais
// ---------------------------------------------------------------------------

const screenTone = { idle: 'text-fg-muted', active: 'text-success', warning: 'text-warning' }

export function TopControls({ engine, snap }: Omit<PanelProps, 'ui'>) {
  return (
    <Card className="p-5">
      <div className="flex flex-wrap items-center gap-3">
        <Button variant={snap.audioReady ? 'active' : 'primary'} onClick={() => engine.enable()}>
          <Volume2 className="size-4" />
          {snap.audioReady ? 'Áudio ativo' : 'Ativar áudio'}
        </Button>
        <Button
          variant="danger"
          onClick={() => void engine.stopAllSmooth()}
          title="Parada suave; Esc interrompe imediatamente em emergência"
        >
          <Square className="size-4" />
          Parar tudo (fade)
        </Button>
        <span role="status" className="min-h-6 text-sm [overflow-wrap:anywhere] text-fg-soft">
          {snap.status}
        </span>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 rounded-xl border border-line bg-muted/40 px-3 py-2.5">
        <Checkbox
          label="Manter tela ligada"
          checked={snap.keepScreen}
          onChange={(e) => engine.setKeepScreen(e.target.checked)}
        />
        <small
          role="status"
          aria-live="polite"
          className={cn('text-xs', screenTone[snap.screenState])}
        >
          {snap.screenMessage}
        </small>
      </div>
    </Card>
  )
}

// ---------------------------------------------------------------------------
// Modo espontâneo
// ---------------------------------------------------------------------------

type SetupTarget = 'click' | 'pad' | 'both'

const freeOptions: { target: SetupTarget; title: string; text: string; icon: LucideIcon }[] = [
  { target: 'click', title: 'Apenas click', text: 'Informe o BPM ou use Tap Tempo', icon: Timer },
  { target: 'pad', title: 'Apenas pad', text: 'Escolha o tom e o modo', icon: AudioWaveform },
  { target: 'both', title: 'Click + pad', text: 'Configure os dois e inicie juntos', icon: Layers },
]

export function FreeBanner({
  snap,
  onSetup,
}: {
  snap: Snapshot
  onSetup: (target: SetupTarget) => void
}) {
  const pills = [
    { on: snap.clickOn, label: snap.clickOn ? 'Click ativo' : 'Click parado' },
    { on: snap.padOn, label: snap.padOn ? 'Pad ativo' : 'Pad parado' },
  ]

  return (
    <div
      id="wl-free-banner"
      className="rounded-2xl border border-highlight/30 bg-highlight/[0.06] p-5 max-[850px]:p-4"
    >
      <h2 className="flex items-center gap-2 text-lg font-semibold text-highlight">
        <Zap className="size-5" />
        Ministração espontânea
      </h2>
      <p className="mt-1 text-sm leading-relaxed text-fg-soft">
        Música decidida na hora? Escolha o que deseja preparar. O repertório permanece salvo. Nenhum
        som inicia automaticamente.
      </p>
      <div className="mt-4 grid gap-2 sm:grid-cols-3">
        {freeOptions.map(({ target, title, text, icon: Icon }) => (
          <button
            key={target}
            type="button"
            onClick={() => onSetup(target)}
            className="rounded-xl border border-highlight/25 bg-surface/60 p-3 text-left transition-colors hover:bg-highlight/10"
          >
            <strong className="flex items-center gap-2 text-sm text-fg">
              <Icon className="size-4 text-highlight" />
              {title}
            </strong>
            <small className="mt-1 block text-xs text-fg-muted">{text}</small>
          </button>
        ))}
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        {pills.map(({ on, label }) => (
          <span
            key={label}
            className={cn(
              'rounded-lg px-2.5 py-1 text-xs font-medium',
              on ? 'bg-success/15 text-success' : 'bg-muted text-fg-muted',
            )}
          >
            {label}
          </span>
        ))}
      </div>
      <p className="mt-2 text-xs text-fg-muted">
        {snap.clickOn
          ? 'Pare apenas o click para voltar ao repertório.'
          : 'Você pode voltar ao repertório mantendo o pad ativo.'}
      </p>
    </div>
  )
}

export function BothPanel({ engine, ui }: Omit<PanelProps, 'snap'>) {
  return (
    <Card className="flex flex-wrap items-center gap-3 p-5">
      <Button onClick={() => void engine.startBoth()} disabled={ui.bothStartDisabled}>
        <Play className="size-4" />
        Iniciar click + pad
      </Button>
      <small className="text-sm text-fg-muted">
        Use os controles individuais para parar apenas um deles.
      </small>
    </Card>
  )
}

// ---------------------------------------------------------------------------
// Click
// ---------------------------------------------------------------------------

const clickTones: { value: ClickTone; label: string }[] = [
  { value: 'digital', label: 'Digital (original)' },
  { value: 'wood', label: 'Woodblock' },
  { value: 'rim', label: 'Rimshot' },
  { value: 'cow', label: 'Cowbell' },
  { value: 'soft', label: 'Soft' },
]

function BeatIndicator({ beat }: { beat: Snapshot['beat'] }) {
  return (
    <div className="my-4 flex min-h-6 flex-wrap items-center gap-2" aria-hidden>
      {beat ? (
        Array.from({ length: beat.count }, (_, j) => (
          <span
            key={j}
            className={cn(
              'size-3.5 rounded-full transition-colors',
              j === beat.index
                ? 'bg-fg shadow-[0_0_12px] shadow-fg/50'
                : 'ring-1 ring-fg/35 ring-inset',
            )}
          />
        ))
      ) : (
        <span className="text-xl leading-none text-fg-muted">—</span>
      )}
    </div>
  )
}

export function ClickPanel({ engine, snap, ui }: PanelProps) {
  return (
    <Card id="wl-click-panel" className="min-w-0 p-5">
      <h2 className="text-lg font-semibold [overflow-wrap:anywhere] text-fg">{ui.currentTitle}</h2>
      {ui.free && (
        <Hint>1. Defina o andamento e o compasso. 2. Inicie o click quando estiver pronto.</Hint>
      )}

      <div className="mt-4 flex flex-wrap items-end gap-3">
        <Field label="BPM" htmlFor="wl-bpm">
          <div className="w-24">
            <Input
              id="wl-bpm"
              type="number"
              min={30}
              max={250}
              step={0.5}
              placeholder="BPM"
              value={snap.bpm}
              disabled={ui.tempoDisabled}
              onChange={(e) => engine.setBpm(e.target.value)}
            />
          </div>
        </Field>
        <Button variant="secondary" onClick={() => engine.tap()} disabled={ui.tempoDisabled}>
          Tap tempo
        </Button>
        <Field label="Compasso" htmlFor="wl-meter" className="min-w-28">
          <Select
            id="wl-meter"
            value={snap.meter}
            disabled={ui.tempoDisabled}
            onChange={(e) => engine.setMeter(e.target.value as Meter)}
          >
            {METERS.map((m) => (
              <option key={m}>{m}</option>
            ))}
          </Select>
        </Field>
      </div>
      <p className="mt-2 text-xs text-fg-muted">6/8 e 12/8: BPM em semínimas pontuadas.</p>

      <div className="mt-4">
        <Segmented
          label="Modo do click"
          value={snap.requestedDouble}
          onChange={(value) => engine.setClickMode(value)}
          options={[
            { value: false, label: 'Normal ×1' },
            { value: true, label: 'Dobrado ×2' },
          ]}
        />
        <strong className="mt-2 block text-sm font-medium text-accent" aria-live="polite">
          {ui.effective}
        </strong>
      </div>

      <BeatIndicator beat={snap.beat} />

      <div className="flex flex-wrap items-end gap-3">
        <Field label="Timbre do click" htmlFor="wl-click-tone" className="min-w-44">
          <Select
            id="wl-click-tone"
            value={snap.clickTone}
            onChange={(e) => engine.setClickTone(e.target.value as ClickTone)}
          >
            {clickTones.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </Select>
        </Field>
        <Button
          variant="secondary"
          onClick={() => void engine.previewTone()}
          disabled={ui.testDisabled}
        >
          Ouvir timbre
        </Button>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-4">
        <Button
          id="wl-click"
          variant={snap.clickOn ? 'active' : 'primary'}
          onClick={() => void engine.toggleClick()}
          disabled={ui.clickPadDisabled}
          className="min-h-11"
        >
          {snap.clickOn ? 'Parar click' : 'Iniciar click'}
        </Button>
        <RangeField
          label="Volume"
          value={snap.clickVolume}
          onChange={(v) => engine.setVolume('click', v)}
        />
      </div>
    </Card>
  )
}

// ---------------------------------------------------------------------------
// Pad
// ---------------------------------------------------------------------------

const scales: { value: Scale; label: string }[] = [
  { value: 'neutral', label: 'Neutro (sem terça)' },
  { value: 'major', label: 'Maior' },
  { value: 'minor', label: 'Menor' },
]

const padTones: { value: PadTone; label: string }[] = [
  { value: 'ambient', label: 'Atmosférico (novo)' },
  { value: 'organic', label: 'Orgânico' },
  { value: 'classic', label: 'Clássico (anterior)' },
]

export function PadPanel({ engine, snap, ui }: PanelProps) {
  return (
    <Card id="wl-pad-panel" className="min-w-0 p-5">
      <h2 className="flex items-baseline gap-3 text-lg font-semibold text-fg">
        Pad
        <span className="text-4xl font-bold tracking-tight text-accent max-[420px]:text-3xl">
          {ui.toneLabel}
        </span>
      </h2>
      {ui.free && <Hint>Escolha o tom e o modo. Você pode iniciar o pad sem definir BPM.</Hint>}

      <div id="wl-keys" className="mt-4 grid grid-cols-4 gap-1.5 sm:grid-cols-6">
        {NOTES.map((n) => (
          <button
            key={n}
            type="button"
            aria-pressed={snap.key === n}
            onClick={() => engine.setKey(n)}
            className={cn(
              'h-10 rounded-xl text-sm font-semibold ring-1 transition-colors ring-inset',
              snap.key === n
                ? 'bg-linear-to-b from-brand-500 to-brand-700 text-white ring-white/10'
                : 'bg-muted/60 text-fg-soft ring-line hover:bg-muted hover:text-fg',
            )}
          >
            {n}
          </button>
        ))}
      </div>

      <div className="mt-4 flex flex-wrap items-end gap-3">
        <Field label="Modo" htmlFor="wl-scale" className="min-w-44">
          <Select
            id="wl-scale"
            value={snap.scale}
            onChange={(e) => engine.setScale(e.target.value as Scale)}
          >
            {scales.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Fade (s)" htmlFor="wl-fade">
          <div className="w-24">
            <Input
              id="wl-fade"
              type="number"
              min={0.5}
              max={10}
              step={0.5}
              value={snap.fade}
              onChange={(e) => engine.setFade(e.target.value)}
            />
          </div>
        </Field>
      </div>

      <div className="mt-4 flex flex-wrap items-end gap-x-5 gap-y-3">
        <Field label="Timbre" htmlFor="wl-pad-tone" className="min-w-44">
          <Select
            id="wl-pad-tone"
            value={snap.padTone}
            onChange={(e) => engine.setPadTone(e.target.value as PadTone)}
          >
            {padTones.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </Select>
        </Field>
        <div className="flex flex-wrap gap-x-5 gap-y-3 pb-2">
          <RangeField
            label="Brilho"
            value={snap.bright}
            onChange={(v) => engine.setVolume('bright', v)}
          />
          <RangeField
            label="Volume"
            value={snap.padVolume}
            onChange={(v) => engine.setVolume('pad', v)}
          />
        </div>
      </div>

      <Button
        variant={snap.padOn ? 'active' : 'primary'}
        onClick={() => void engine.togglePad()}
        disabled={ui.clickPadDisabled}
        className="mt-5 min-h-11"
      >
        {snap.padOn ? 'Parar pad (fade)' : 'Iniciar pad'}
      </Button>
    </Card>
  )
}

// ---------------------------------------------------------------------------
// Saídas de áudio
// ---------------------------------------------------------------------------

export function AudioOutputs({ engine, snap, ui }: PanelProps) {
  return (
    <Card className="p-5">
      <details>
        <summary className="flex cursor-pointer items-center gap-2 text-sm font-medium text-fg-soft hover:text-fg">
          <Headphones className="size-4" />
          Saídas de áudio e passagem de som
        </summary>
        <div className="mt-4 flex flex-wrap items-end gap-3">
          <Field label="Click" htmlFor="wl-route" className="min-w-40">
            <Select
              id="wl-route"
              value={snap.route}
              disabled={ui.routeDisabled}
              onChange={(e) => engine.setRoute(e.target.value as Route)}
            >
              <option value="L">L — esquerda</option>
              <option value="R">R — direita</option>
            </Select>
          </Field>
          <span className="pb-2.5 text-sm text-fg-muted">{ui.routingLabel}</span>
          <Button
            variant="secondary"
            onClick={() => void engine.testClick()}
            disabled={ui.testDisabled}
          >
            Testar click
          </Button>
          <Button
            variant="secondary"
            onClick={() => void engine.testPad()}
            disabled={ui.testDisabled}
          >
            Testar pad
          </Button>
        </div>
        <p className="mt-4 text-sm leading-relaxed text-fg-soft">
          Use fones primeiro. Desative áudio mono no Windows e efeitos que misturem canais. Confirme
          fisicamente as duas saídas antes de conectar ao PA. Roteamento só pode mudar com os sons
          parados. Mantenha o navegador em primeiro plano e o notebook sem suspensão. Confira se a
          proteção da tela está ativa; caso indisponível, ajuste o tempo de bloqueio nas
          configurações do aparelho.
        </p>
      </details>
    </Card>
  )
}
