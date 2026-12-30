import type { MessageKey } from '../i18n/index.ts'
import type { Pos } from './world.ts'

export interface ExhibitCue {
  readonly terminal: string
  readonly program: string
  readonly since: number
}

type ExhibitView = { eye: Pos; target: Pos; faceCamera?: boolean }
export type ExhibitFrame = ExhibitCue & ExhibitView

export interface StationExhibit {
  readonly title: string
  readonly options: readonly { id: string; label: MessageKey; color: string; postmark?: string }[]
  at(p: Pos): string | undefined
  view(aspect: number, cue: ExhibitCue, visitor: Pos): ExhibitView
}

// The simulation owns the choice; workers receive a complete snapshot, not
// a one-time command that can disappear when several inputs share a frame.
export function exhibitSession(spec: StationExhibit, signal: AbortSignal) {
  let active: { cue: ExhibitCue; visitor: Pos } | undefined
  const close = () => {
    active = undefined
  }
  signal.addEventListener('abort', close, { once: true })
  return {
    open(p: Pos, time: number) {
      const terminal = spec.at(p),
        initial = spec.options[0]
      if (!terminal || !initial || signal.aborted) return false
      active = { cue: { terminal, program: initial.id, since: time }, visitor: { x: p.x, y: p.y, z: p.z } }
      return true
    },
    select(index: number, time: number) {
      const option = spec.options[index]
      if (!active || !option) return false
      active.cue = { ...active.cue, program: option.id, since: time }
      return true
    },
    frame(aspect: number): ExhibitFrame | undefined {
      if (active) return { ...active.cue, ...spec.view(aspect, active.cue, active.visitor) }
    },
    close,
  }
}
