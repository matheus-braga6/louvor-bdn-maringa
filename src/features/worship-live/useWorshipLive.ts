import { useSyncExternalStore } from 'react'
import { isValidBpm, labelFor, WorshipLiveEngine, type Snapshot } from './engine'

// Uma única instância por aba: o áudio continua tocando ao navegar para outras telas.
let engine: WorshipLiveEngine | null = null

function getEngine() {
  engine ??= new WorshipLiveEngine()
  return engine
}

/** Para click e pad (com fade), se o Worship Live já foi aberto nesta aba. */
export function stopWorshipLive() {
  if (engine) void engine.stopAllSmooth()
}

export function useWorshipLive() {
  const instance = getEngine()
  const snap = useSyncExternalStore(instance.subscribe, instance.getSnapshot)
  return { engine: instance, snap, ui: deriveUi(snap) }
}

export type WorshipUi = ReturnType<typeof deriveUi>

/** Equivalente às funções locks(), syncMode(), showDouble() e display() do original. */
function deriveUi(s: Snapshot) {
  const editing = s.editor !== null
  const editLocked = s.clickOn || s.padOn || s.switching || s.hasTails
  const busy = s.clickOn || s.padOn || s.hasTails || s.testing
  const free = s.sel < 0 && !s.plannedEmpty
  const valid = isValidBpm(s.bpm)

  // showDouble()
  const pending = s.clickOn && s.doubled !== s.requestedDouble
  const actual = s.clickOn ? s.doubled : s.requestedDouble
  const compound = s.meter.endsWith('/8')
  const effective = valid
    ? 'Click ' +
      (actual ? 'dobrado ×2' : 'normal ×1') +
      ' · ' +
      (Number(s.bpm) * (actual ? 2 : 1)).toLocaleString('pt-BR') +
      ' BPM' +
      (compound ? ' (referência do pulso)' : '') +
      (pending ? ' → ×' + (s.requestedDouble ? 2 : 1) + ' no próximo compasso' : '')
    : 'Informe o BPM'

  return {
    free,
    valid,
    effective,
    currentTitle: s.sel >= 0 ? (s.songs[s.sel]?.name ?? '') : 'Click espontâneo',
    toneLabel: labelFor(s.key, s.scale),
    routingLabel: 'Pad: ' + (s.route === 'L' ? 'R — direita' : 'L — esquerda'),
    /** a música i está tocando agora */
    isPlaying: (i: number) => s.live === i && (s.clickOn || s.padOn),

    routeDisabled: busy,
    tempoDisabled: s.clickOn, // BPM, compasso e tap tempo
    selectSongDisabled: s.clickOn || s.switching || editing, // escolher música e "Espontâneo"
    playDisabled: s.switching || editing,
    manageDisabled: editLocked || editing, // adicionar, importar, mover e editar músicas
    clickPadDisabled: s.switching || editing,
    testDisabled: busy || editing, // testar click/pad e ouvir timbre
    plannedDisabled: s.clickOn || s.switching || editing,
    bothStartDisabled: s.plannedEmpty || !valid || s.switching || (s.clickOn && s.padOn),
  }
}
