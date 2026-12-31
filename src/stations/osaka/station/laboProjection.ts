import * as T from 'three'
import type { ExhibitCue } from '../../../core/exhibit.ts'
import type { BoardRequest } from '../../../core/runtime/boardQueue.ts'
import type { Pos } from '../../../core/world.ts'
import type { OsakaBoardFace } from '../workers/boards.worker.ts'
import { laboExhibit } from './laboExhibit.ts'
import { laboPainter, type LaboFrame, type LaboSample } from './laboProjectionPainter.ts'
import { buildingScreens } from './serviceScreens.ts'
import { laboTerminals, laboWallSpec as wall, umekitaLaboFrame as frame, UMEKITA_B1_Y } from './umekitaLaboLayout.ts'

const options = laboExhibit.options.map(({ id, color }) => ({ id, color }))
const horizontal = (v: number) => 0.5 - (v - wall.v) / wall.screenW

// Both five-panel banks and all six terminals share the same three textures.
export function laboProjection(boards: BoardRequest<OsakaBoardFace> | undefined = buildingScreens?.boards) {
  const local = laboPainter()
  function surface(screen: LaboFrame['screen'], name: string, kind: string, texts = ['JR WEST LABO']) {
    const map: T.Texture = boards ? new T.Texture() : new T.CanvasTexture(local.surface(screen))
    map.colorSpace = T.SRGBColorSpace
    map.generateMipmaps = false
    map.minFilter = T.LinearFilter
    map.anisotropy = 1
    const mat = new T.MeshBasicMaterial({ map, toneMapped: false, name })
    mat.userData.labo = kind
    mat.userData.reactive = 0.85
    mat.userData.signMeta = { role: 'umekita-labo-' + kind, texts }
    function draw(sample: LaboSample, distance: number, revision: string) {
      const data: LaboFrame = screen === 'panel'
        ? { kind: 'labo', screen, ...sample, options }
        : { kind: 'labo', screen, ...sample }
      function paint() {
        map.image = local.render(data)
        map.needsUpdate = true
      }
      if (boards) boards(map, data, distance, paint, 1, revision)
      else paint()
    }
    return { mat, draw }
  }
  const mural = surface('mural', 'JR WEST LABO 14m Water-City Wall', 'wall')
  const beam = surface('beam', 'JR WEST LABO panoramic ribbon', 'beam')
  const panel = surface('panel', 'Umekita LABO touchscreen SEASONS', 'panel', ['SEASONS', 'JR WEST LABO', '水景で遊ぼう'])
  mural.mat.addEventListener('dispose', local.dispose)
  let last = -1,
    lastPanel = -1,
    theme = 'idle'
  const cos = Math.cos(frame.yaw),
    sin = Math.sin(frame.yaw)
  const update = (time: number, p: Pos, cue?: ExhibitCue) => {
    if (Math.abs(p.y - UMEKITA_B1_Y) > 2) return
    const dx = p.x - frame.x,
      dz = p.z - frame.z
    const u = dx * cos - dz * sin,
      v = dx * sin + dz * cos
    const distance = Math.hypot(u - wall.u, v - wall.v)
    // The unpaid gate has a sightline at ~78 m. Give it a still, not a live feed.
    if (distance > 85) return
    const program = cue?.program ?? 'water'
    const revision = program + ':' + (cue?.since ?? 0) + ':' + (cue?.terminal ?? '')
    const changed = revision !== theme
    const tick = Math.floor(time * (cue ? 24 : distance < 17 ? 16 : distance < 38 ? 7 : 2))
    if (!changed && (distance > 75 || last === tick)) return
    last = tick
    theme = revision
    const site = program === 'photo' ? laboTerminals.find((a) => a.id === cue?.terminal) : undefined
    const sample = {
      time, program, since: cue?.since, photoX: horizontal(site?.v ?? v),
      bubbleX: u < wall.u + 3.93 && Math.abs(v - wall.v) < wall.screenW / 2 ? horizontal(v) : undefined,
    }
    mural.draw(sample, distance, revision)
    beam.draw(sample, distance, revision)
    const key = Math.floor(time * 2)
    if (changed || lastPanel !== key) {
      panel.draw(sample, distance, revision)
      lastPanel = key
    }
  }
  return { mural: mural.mat, beam: beam.mat, panel: panel.mat, update }
}
