import { Mic, MicOff } from 'lucide-react'
import { PageHeader } from '@/components/PageHeader'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { cn } from '@/lib/cn'
import { noteName, noteOctave, readNote } from './pitch'
import { useTuner } from './useTuner'

const IN_TUNE_CENTS = 5

/** Afinador cromático (qualquer instrumento ou voz), Lá = 440 Hz. */
export function TunerPage() {
  const { status, error, frequency, start, stop } = useTuner()

  const listening = status === 'listening'
  const reading = frequency ? readNote(frequency) : null
  const cents = reading ? Math.max(-50, Math.min(50, reading.cents)) : 0
  const inTune = !!reading && Math.abs(reading.cents) <= IN_TUNE_CENTS

  const hint = !reading
    ? listening
      ? 'Toque uma nota e deixe soar…'
      : 'Ative o microfone para começar.'
    : inTune
      ? 'Afinado!'
      : reading.cents < 0
        ? 'Baixo: suba a afinação'
        : 'Alto: desça a afinação'

  return (
    <>
      <PageHeader
        title="Afinador"
        description="Afinação pelo microfone do celular ou do computador. Funciona com qualquer instrumento e com a voz."
      />

      <Card className="flex w-full flex-col items-center px-5 py-10 text-center">
        <div
          className={cn(
            'flex items-start leading-none font-bold tracking-tight transition-colors',
            inTune ? 'text-success' : reading ? 'text-fg' : 'text-fg-subtle',
          )}
        >
          <span className="text-8xl sm:text-9xl">{reading ? noteName(reading.target) : '—'}</span>
          {reading && (
            <span className="mt-2 text-2xl text-fg-muted">{noteOctave(reading.target)}</span>
          )}
        </div>

        <p className="mt-3 h-5 text-sm text-fg-muted tabular-nums">
          {reading &&
            `${reading.frequency.toFixed(1)} Hz · ${reading.cents >= 0 ? '+' : ''}${Math.round(reading.cents)} cents`}
        </p>

        {/* Medidor de -50 a +50 cents */}
        <div className="relative mt-8 h-16 w-full max-w-xl" aria-hidden>
          <div className="absolute inset-x-0 top-6 h-1 rounded-full bg-muted" />
          <div
            className="absolute top-4 h-5 rounded-full bg-success/20"
            style={{ left: `${50 - IN_TUNE_CENTS}%`, width: `${IN_TUNE_CENTS * 2}%` }}
          />
          {[-50, -25, 0, 25, 50].map((tick) => (
            <div
              key={tick}
              className="absolute top-3 flex -translate-x-1/2 flex-col items-center"
              style={{ left: `${50 + tick}%` }}
            >
              <span className={cn('w-px bg-line-strong', tick === 0 ? 'h-7' : 'h-5')} />
              <span className="mt-1 text-[10px] text-fg-subtle tabular-nums">
                {tick > 0 ? `+${tick}` : tick}
              </span>
            </div>
          ))}
          {reading && (
            <div
              className={cn(
                'absolute top-1 h-11 w-1.5 -translate-x-1/2 rounded-full transition-[left] duration-150 ease-out',
                inTune ? 'bg-success' : 'bg-accent',
              )}
              style={{ left: `${50 + cents}%` }}
            />
          )}
        </div>

        <p
          className={cn(
            'mt-4 text-base font-medium',
            inTune ? 'text-success' : reading ? 'text-fg-soft' : 'text-fg-muted',
          )}
          role="status"
        >
          {hint}
        </p>

        <div className="mt-6">
          {listening ? (
            <Button variant="active" onClick={stop} className="min-h-11">
              <MicOff className="size-4" />
              Parar
            </Button>
          ) : (
            <Button
              onClick={() => void start()}
              loading={status === 'starting'}
              className="min-h-11"
            >
              <Mic className="size-4" />
              Ativar microfone
            </Button>
          )}
        </div>

        {error && (
          <p className="mt-4 max-w-md rounded-xl bg-danger/10 px-4 py-2.5 text-sm text-danger ring-1 ring-danger/25">
            {error}
          </p>
        )}

        <p className="mt-8 text-xs text-fg-muted">440Hz</p>
      </Card>
    </>
  )
}
