import type { StationExhibit } from '../../../core/exhibit.ts'
import { contains, localPoint } from '../../../core/world.ts'
import {
  laboBeamSpec,
  laboTerminals,
  laboWallSpec,
  umekitaLaboFrame as f,
  UMEKITA_B1_Y,
} from './umekitaLaboLayout.ts'

const programmes = [
  { id: 'winter', label: 'snow', color: '#94dbff' },
  { id: 'spring', label: 'blossoms', color: '#ffaec9' },
  { id: 'summer', label: 'fireworks', color: '#ffbe63' },
  { id: 'autumn', label: 'foliage', color: '#f1865c' },
  { id: 'photo', label: 'photoSpot', color: '#7ee4be', postmark: 'OSAKA  ·  UMEKITA' },
] as const

function point(u: number, v: number, height: number) {
  const [x, z] = localPoint(f.x, f.z, f.yaw, u, v)
  return { x, y: UMEKITA_B1_Y + height, z }
}

export const laboExhibit: StationExhibit = {
  title: 'JR WEST LABO',
  options: programmes,
  at(p) {
    if (p.y !== UMEKITA_B1_Y) return
    return laboTerminals.find((t) => contains(t.range, p.x, p.z))?.id
  },
  view(aspect, cue, visitor) {
    const centre = (laboBeamSpec.v0 + laboBeamSpec.v1) / 2
    const active = laboTerminals.find((t) => t.id === cue.terminal)
    if (cue.program === 'photo' && active) {
      // Each screen has an unobstructed lens, but the subject can stop
      // anywhere in its approach. Keep their actual position centred.
      return {
        eye: point(active.lens.u, active.lens.v, 1.256),
        target: { x: visitor.x, y: visitor.y + 0.935, z: visitor.z },
        faceCamera: true,
      }
    }
    // Keep the panoramic image large on phones; moving to the far end
    // of the concourse would put the queue between the camera and wall.
    const distance = Math.max(8.88, Math.min(12.43, 5.58 + 10.917 / aspect))
    return { eye: point(laboWallSpec.u + distance, centre, 1.972), target: point(laboWallSpec.u, centre, 1.71) }
  },
}
