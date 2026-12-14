import { GripVertical, Pencil, Play, Square } from 'lucide-react'
import { useRef, useState, type FormEvent, type KeyboardEvent, type PointerEvent } from 'react'
import { Button } from '@/components/ui/Button'
import { Field, Input, Select } from '@/components/ui/form'
import { cn } from '@/lib/cn'
import {
  labelFor,
  METERS,
  NOTES,
  type Meter,
  type Note,
  type Scale,
  type Snapshot,
  type Song,
  type WorshipLiveEngine,
} from './engine'
import type { WorshipUi } from './useWorshipLive'

type Props = { engine: WorshipLiveEngine; snap: Snapshot; ui: WorshipUi }
type DropTarget = { i: number; after: boolean }
type DragState = { from: number; target: DropTarget | null }

function targetAt(x: number, y: number): DropTarget | null {
  const row = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-song-row]')
  if (!row) return null
  const rect = row.getBoundingClientRect()
  return { i: Number(row.dataset.index), after: y > rect.top + rect.height / 2 }
}

export function SongList({ engine, snap, ui }: Props) {
  const listRef = useRef<HTMLDivElement>(null)
  // A ref guarda o arraste em andamento; o state só desenha os indicadores.
  const dragRef = useRef<DragState | null>(null)
  const [drag, setDrag] = useState<DragState | null>(null)

  function clearDrag() {
    dragRef.current = null
    setDrag(null)
  }

  function onPointerDown(e: PointerEvent<HTMLButtonElement>, i: number) {
    if (ui.manageDisabled || e.button !== 0) return
    e.preventDefault()
    e.currentTarget.setPointerCapture(e.pointerId)
    dragRef.current = { from: i, target: null }
    setDrag(dragRef.current)
  }

  function onPointerMove(e: PointerEvent<HTMLButtonElement>) {
    const current = dragRef.current
    if (!current) return
    dragRef.current = { ...current, target: targetAt(e.clientX, e.clientY) }
    setDrag(dragRef.current)
  }

  function onPointerUp(e: PointerEvent<HTMLButtonElement>) {
    const current = dragRef.current
    if (!current) return
    const target = targetAt(e.clientX, e.clientY) || current.target
    clearDrag()
    if (target) engine.reorder(current.from, target.i, target.after)
  }

  /** Alt + ↑/↓ move a música pelo teclado. */
  function onHandleKeyDown(e: KeyboardEvent<HTMLButtonElement>, i: number) {
    if (!e.altKey || (e.key !== 'ArrowUp' && e.key !== 'ArrowDown')) return
    e.preventDefault()
    const j = i + (e.key === 'ArrowUp' ? -1 : 1)
    if (j < 0 || j >= snap.songs.length) return
    engine.reorder(i, j, j > i)
    requestAnimationFrame(() =>
      listRef.current
        ?.querySelector<HTMLButtonElement>(`[data-index="${j}"] [data-handle]`)
        ?.focus(),
    )
  }

  return (
    <div ref={listRef} className="space-y-1.5">
      {snap.songs.map((song, i) => {
        if (snap.editor === i) {
          return <SongEditor key={`editor-${i}`} engine={engine} index={i} song={song} />
        }
        const playing = ui.isPlaying(i)
        const showDrop = drag?.target && drag.target.i === i && drag.from !== i
        return (
          <div
            key={i}
            data-song-row
            data-index={i}
            className={cn(
              'grid grid-cols-[24px_minmax(0,1fr)_84px_32px] items-center gap-1.5 rounded-xl border px-1.5 py-1 transition-colors',
              'max-[440px]:grid-cols-[20px_minmax(0,1fr)_68px_26px] max-[440px]:gap-1',
              playing
                ? 'border-success/50 bg-success/10'
                : i === snap.sel
                  ? 'border-brand-500/60 bg-accent-soft'
                  : 'border-line bg-muted/40',
              drag?.from === i && 'opacity-50',
              showDrop &&
                (drag.target?.after
                  ? 'shadow-[inset_0_-3px_0_0_var(--accent)]'
                  : 'shadow-[inset_0_3px_0_0_var(--accent)]'),
            )}
          >
            <button
              type="button"
              data-handle
              disabled={ui.manageDisabled}
              onPointerDown={(e) => onPointerDown(e, i)}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={clearDrag}
              onLostPointerCapture={clearDrag}
              onKeyDown={(e) => onHandleKeyDown(e, i)}
              title="Arrastar para reordenar; Alt + setas para mover"
              aria-label={`Mover ${song.name}`}
              className="flex cursor-grab touch-none justify-center py-1.5 text-fg-subtle hover:text-fg active:cursor-grabbing disabled:cursor-not-allowed disabled:opacity-40"
            >
              <GripVertical className="size-4" />
            </button>

            <button
              type="button"
              onClick={() => engine.select(i)}
              disabled={ui.selectSongDisabled}
              className="min-h-12 rounded-lg px-1 py-1.5 text-left text-sm leading-snug [overflow-wrap:anywhere] text-fg disabled:cursor-not-allowed max-[440px]:text-[13px]"
            >
              <span className="font-medium">
                {i + 1}. {song.name}
              </span>
              <small className="mt-1 block text-xs text-fg-muted max-[440px]:text-[11px]">
                {labelFor(song.key, song.scale)} · {song.bpm} BPM · {song.meter}
              </small>
            </button>

            <Button
              size="sm"
              variant={playing ? 'active' : 'secondary'}
              onClick={() => void engine.playSong(i)}
              disabled={ui.playDisabled}
              aria-label={`${playing ? 'Stop' : 'Play'} ${song.name}`}
              className="px-2"
            >
              {playing ? <Square className="size-3.5" /> : <Play className="size-3.5" />}
              {playing ? 'Stop' : 'Play'}
            </Button>

            <button
              type="button"
              onClick={() => engine.openEditor(i)}
              disabled={ui.manageDisabled}
              title="Editar música"
              aria-label={`Editar ${song.name}`}
              className="flex justify-center rounded-lg py-1.5 text-fg-subtle hover:text-fg disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Pencil className="size-4" />
            </button>
          </div>
        )
      })}

      {snap.editor === -1 && <SongEditor engine={engine} index={-1} song={null} />}

      {snap.songs.length === 0 && snap.editor === null && (
        <p className="py-6 text-center text-sm text-fg-muted">Nenhuma música no repertório.</p>
      )}
    </div>
  )
}

const scaleOptions: { value: Scale; label: string }[] = [
  { value: 'major', label: 'Maior' },
  { value: 'minor', label: 'Menor' },
  { value: 'neutral', label: 'Neutro' },
]

function SongEditor({
  engine,
  index,
  song,
}: {
  engine: WorshipLiveEngine
  index: number
  song: Song | null
}) {
  const [name, setName] = useState(song?.name ?? '')
  const [bpm, setBpm] = useState(song?.bpm ?? '')
  const [key, setKey] = useState<Note>(song?.key ?? 'C')
  const [scale, setScale] = useState<Scale>(song?.scale ?? 'major')
  const [meter, setMeter] = useState<Meter>(song?.meter ?? '4/4')
  const [error, setError] = useState('')
  const id = `wl-song-${index}`

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const message = engine.saveSong(index, { name, bpm, key, scale, meter })
    if (message) setError(message)
  }

  function handleDelete() {
    if (!song || !window.confirm('Excluir ' + song.name + '?')) return
    engine.deleteSong(index)
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-xl border border-brand-500/50 bg-accent-soft/50 p-3"
    >
      <div className="grid grid-cols-[minmax(0,2fr)_minmax(65px,.7fr)_minmax(68px,.7fr)] gap-2 max-[440px]:grid-cols-2">
        <Field label="Nome da música" htmlFor={`${id}-name`} className="max-[440px]:col-span-2">
          <Input
            id={`${id}-name`}
            required
            maxLength={160}
            placeholder="Nome da música"
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </Field>
        <Field label="BPM" htmlFor={`${id}-bpm`}>
          <Input
            id={`${id}-bpm`}
            type="number"
            min={30}
            max={250}
            step="any"
            required
            placeholder="BPM"
            value={bpm}
            onChange={(e) => setBpm(e.target.value)}
          />
        </Field>
        <Field label="Tom" htmlFor={`${id}-key`}>
          <Select id={`${id}-key`} value={key} onChange={(e) => setKey(e.target.value as Note)}>
            {NOTES.map((n) => (
              <option key={n}>{n}</option>
            ))}
          </Select>
        </Field>
        <Field label="Modo" htmlFor={`${id}-scale`}>
          <Select
            id={`${id}-scale`}
            value={scale}
            onChange={(e) => setScale(e.target.value as Scale)}
          >
            {scaleOptions.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Compasso" htmlFor={`${id}-meter`}>
          <Select
            id={`${id}-meter`}
            value={meter}
            onChange={(e) => setMeter(e.target.value as Meter)}
          >
            {METERS.map((m) => (
              <option key={m}>{m}</option>
            ))}
          </Select>
        </Field>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        {song && (
          <Button
            variant="ghost"
            size="sm"
            onClick={handleDelete}
            className="text-danger hover:bg-danger/10 hover:text-danger"
          >
            Excluir
          </Button>
        )}
        <span role="alert" className="mr-auto text-xs text-danger">
          {error}
        </span>
        <Button variant="secondary" size="sm" onClick={() => engine.closeEditor()}>
          Cancelar
        </Button>
        <Button type="submit" size="sm">
          Salvar
        </Button>
      </div>
    </form>
  )
}
