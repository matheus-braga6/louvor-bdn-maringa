import { Download, ListMusic, Plus, Trash2, Upload, Zap } from 'lucide-react'
import { useEffect, useRef, type ChangeEvent } from 'react'
import { PageHeader } from '@/components/PageHeader'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { cn } from '@/lib/cn'
import { normalizeSong, validSong } from './engine'
import { AudioOutputs, BothPanel, ClickPanel, FreeBanner, PadPanel, TopControls } from './panels'
import { SongList } from './SongList'
import { useWorshipLive } from './useWorshipLive'

export function WorshipLivePage() {
  const { engine, snap, ui } = useWorshipLive()
  const fileRef = useRef<HTMLInputElement>(null)

  useEffect(() => engine.attachPage(), [engine])

  // Esc: parada imediata de emergência (como no original)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') engine.escape()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [engine])

  function goFree() {
    if (engine.goFree()) {
      requestAnimationFrame(() =>
        document.getElementById('wl-free-banner')?.scrollIntoView({ block: 'nearest' }),
      )
    }
  }

  function setup(target: 'click' | 'pad' | 'both') {
    engine.setShowBoth(target === 'both')
    requestAnimationFrame(() => {
      const panel = target === 'pad' ? 'wl-pad-panel' : 'wl-click-panel'
      document.getElementById(panel)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
      if (target === 'pad') {
        const keys = document.getElementById('wl-keys')
        const button =
          keys?.querySelector<HTMLButtonElement>('[aria-pressed="true"]') ??
          keys?.querySelector<HTMLButtonElement>('button')
        button?.focus()
      } else {
        const bpm = document.getElementById('wl-bpm') as HTMLInputElement | null
        ;(bpm?.disabled ? document.getElementById('wl-click') : bpm)?.focus()
      }
    })
  }

  function exportSongs() {
    const blob = new Blob([JSON.stringify({ version: 1, songs: snap.songs }, null, 2)], {
      type: 'application/json',
    })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'worship-live-repertorio.json'
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  function clearSongs() {
    const ok = window.confirm(
      'Limpar todo o repertório? As músicas serão removidas deste navegador. Para guardar uma cópia, use "Exportar" antes.',
    )
    if (ok) engine.clearSongs()
  }

  function importClick() {
    const s = engine.getSnapshot()
    if (s.clickOn || s.padOn || s.switching) {
      engine.setStatus('Pare os sons antes de importar')
      return
    }
    fileRef.current?.click()
  }

  async function handleFile(e: ChangeEvent<HTMLInputElement>) {
    const input = e.currentTarget
    try {
      const file = input.files?.[0]
      if (!file) return
      if (file.size > 1000000) throw Error('Arquivo muito grande')
      const data = JSON.parse(await file.text()) as { songs?: unknown }
      if (
        !Array.isArray(data?.songs) ||
        !data.songs.length ||
        data.songs.length > 500 ||
        !data.songs.every(validSong)
      ) {
        throw Error('Repertório inválido')
      }
      const s = engine.getSnapshot()
      if (s.clickOn || s.padOn || s.switching) return
      if (!window.confirm('Substituir o repertório atual?')) return
      engine.replaceSongs(data.songs.map(normalizeSong))
    } catch (err) {
      engine.setStatus(err instanceof Error ? err.message : String(err))
    } finally {
      input.value = ''
    }
  }

  const count = `${snap.songs.length} ${snap.songs.length === 1 ? 'música' : 'músicas'}`

  return (
    <>
      <PageHeader
        title="Worship Live"
        description="Continuous Pad e Clicks para ensaios e escalas"
      />

      <TopControls engine={engine} snap={snap} />

      {/* Modo de operação */}
      <nav
        aria-label="Modo de operação"
        className="mt-5 flex w-full gap-1.5 rounded-2xl border border-line bg-surface/80 p-1.5 sm:w-fit"
      >
        <button
          type="button"
          aria-pressed={!ui.free}
          disabled={ui.plannedDisabled}
          onClick={() => engine.goPlanned()}
          className={cn(
            'flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold transition-colors disabled:cursor-not-allowed sm:flex-none',
            !ui.free
              ? 'bg-linear-to-r from-brand-500 to-brand-700 text-white'
              : 'text-fg-muted hover:text-fg disabled:opacity-50',
          )}
        >
          <ListMusic className="size-4" />
          Repertório
        </button>
        <button
          type="button"
          aria-pressed={ui.free}
          disabled={ui.selectSongDisabled}
          onClick={goFree}
          className={cn(
            'flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold transition-colors disabled:cursor-not-allowed sm:flex-none',
            ui.free
              ? 'bg-highlight/15 text-highlight ring-1 ring-highlight/30 ring-inset'
              : 'text-fg-muted hover:text-fg disabled:opacity-50',
          )}
        >
          <Zap className="size-4" />
          Espontâneo
        </button>
      </nav>

      {ui.free && (
        <div className="mt-4">
          <FreeBanner snap={snap} onSetup={setup} />
        </div>
      )}

      <div
        className={cn(
          'mt-4 grid gap-4',
          !ui.free && 'xl:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]',
        )}
      >
        {!ui.free && (
          <Card className="min-w-0 p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-fg">Repertório</h2>
                <p className="text-xs text-fg-muted">{count}</p>
              </div>
              <Button onClick={() => engine.openEditor(-1)} disabled={ui.manageDisabled}>
                <Plus className="size-4" />
                Adicionar música
              </Button>
            </div>

            <SongList engine={engine} snap={snap} ui={ui} />

            {snap.songs.length > 0 && (
              <div className="mt-3 flex justify-end">
                <Button
                  variant="danger"
                  size="sm"
                  onClick={clearSongs}
                  disabled={ui.manageDisabled}
                >
                  <Trash2 className="size-4" />
                  Limpar repertório
                </Button>
              </div>
            )}

            <details className="mt-4 border-t border-line pt-4">
              <summary className="cursor-pointer text-sm text-fg-muted hover:text-fg">
                Compartilhar repertório
              </summary>
              <div className="mt-3 flex flex-wrap gap-2">
                <Button variant="secondary" onClick={exportSongs}>
                  <Download className="size-4" />
                  Exportar
                </Button>
                <Button variant="secondary" onClick={importClick} disabled={ui.manageDisabled}>
                  <Upload className="size-4" />
                  Importar
                </Button>
                <input
                  ref={fileRef}
                  type="file"
                  accept=".json,application/json"
                  hidden
                  onChange={handleFile}
                />
              </div>
              <p className="mt-2 text-xs text-fg-muted">
                Exporte para guardar ou compartilhar suas músicas.
              </p>
            </details>
          </Card>
        )}

        <div className={cn('grid min-w-0 content-start gap-4', ui.free && 'lg:grid-cols-2')}>
          <ClickPanel engine={engine} snap={snap} ui={ui} />
          <PadPanel engine={engine} snap={snap} ui={ui} />
        </div>
      </div>

      {ui.free && snap.showBoth && (
        <div className="mt-4">
          <BothPanel engine={engine} ui={ui} />
        </div>
      )}

      <div className="mt-4">
        <AudioOutputs engine={engine} snap={snap} ui={ui} />
      </div>
    </>
  )
}
