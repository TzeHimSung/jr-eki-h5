import * as T from 'three'
import { drawingSurface, context2D } from '../../../core/canvas.ts'
import { canvas, steel } from '../../../core/art.ts'
import { undergroundBoardXs } from './railProfiles.ts'
import { jrSuspension } from '../signage/hardware.ts'
import { departureClock } from '../signage/jrWaymarks.ts'
import { jrPbr } from '../station/jrPbrPalette.ts'
import { loopClock, loopRack } from './loopSigns.ts'
import { displayEnglish, platformRows } from './platformDepartures.ts'
import { clockText, platformAt, tracks, type Platform, type Track } from './rail.ts'
import type { BoardRequest } from '../../../core/runtime/boardQueue.ts'
import { boardSize, paintPlatform, type BoardFace } from './platformPainter.ts'
import type { Bay } from './platformRoof.ts'

const casing = 0x222428,
  hanger = 0x52595a

// Keep the B2 corner radius independent of the much narrower bevel around
// the two LED faces. Both displays sit just proud of the 226 mm enclosure.
function cabinet(w: number, h: number, r: number) {
  const x = w / 2 - 0.009, y = h / 2 - 0.009
  const outline = new T.Shape()
  outline.moveTo(-x + r, -y)
  outline.lineTo(x - r, -y)
  outline.quadraticCurveTo(x, -y, x, -y + r)
  outline.lineTo(x, y - r)
  outline.quadraticCurveTo(x, y, x - r, y)
  outline.lineTo(-x + r, y)
  outline.quadraticCurveTo(-x, y, -x, y - r)
  outline.lineTo(-x, -y + r)
  outline.quadraticCurveTo(-x, -y, -x + r, -y)
  const frame = new T.ExtrudeGeometry(outline, {
    depth: 0.208, bevelThickness: 0.009, bevelSize: 0.009, bevelSegments: 1, curveSegments: 5,
  }).translate(0, 0, -0.104)
  return { w, h, frame }
}
const elevatedCase = cabinet(3.568, 1.377, 0.019)
const subwayCase = cabinet(2.128, 1.164, 0.103)

function panel(n: number, face: number) {
  const { w, h, underground } = boardSize(n)
  const map: T.Texture<ReturnType<typeof drawingSurface> | ImageBitmap> = canvas(w, h, () => {})
  const material = new T.MeshBasicMaterial({ map, toneMapped: false, alphaTest: underground ? 0.41 : 0 })
  material.name = 'Platform display ' + n + ' ' + face
  material.userData.reactive = 0.8
  function paint(time: number, distance: number, request?: BoardRequest<BoardFace>) {
    const frame = { track: n, face, time }
    function local() {
      // Release the initial canvas once the worker takes over. A fallback
      // after a worker error can recreate it from the same layout.
      const surface = 'getContext' in map.image ? map.image : drawingSurface(w, h)
      paintPlatform(context2D(surface), frame)
      map.image = surface
      map.needsUpdate = true
    }
    if (request) request(map, frame, distance, local)
    else local()
  }
  return { material, paint }
}

function display(t: Track) {
  const n = t.number
  const faces = [-1, 1].map((d) => ({ d, ...panel(n, d) }))
  let last = '',
    sample = -1
  function update(time: number, distance = 0, request?: BoardRequest<BoardFace>) {
    const stamp = Math.floor(time * 4)
    if (sample === stamp) return
    sample = stamp
    const en = displayEnglish(n, time)
    const rows = platformRows(n, time)
    const key = [
      en,
      n === 22 || n === 23 ? clockText(time) : '',
      ...rows.map((r) => r.track.number + ':' + r.trip.id + ':' + r.departure + ':' + r.state),
    ].join('|')
    if (key === last) return
    last = key
    for (const face of faces) face.paint(time, distance, request)
  }
  update(0)
  return { track: t, faces, update }
}

export function platformBoards(b: Bay, p: Platform) {
  const underground = p.y < 0
  const loop = p.number === 1
  const double = underground || loop
  const panels = tracks
    .filter((t) => t.number === p.number || (double && t.number === p.number + 1))
    .map(display)
  // The eastern positions straddle different stair and lift banks;
  // leave standing room on *both* sides of the display.
  const east = loop ? [50.114, 81.2] : [57.636, p.number === 11 ? 95.12 : 115.68]
  const positions = underground
    ? undergroundBoardXs(p.number)
    : [-198.87, -150.7, loop ? -91.5 : -80.5, -54.56, -7.72, 7.88, ...east]
  const { w, h, frame } = underground ? subwayCase : elevatedCase
  const y = 3.346
  const split = 0.046
  const dial = loop ? loopClock() : !underground ? departureClock() : null
  if (dial) dial.material.name = 'Platform clock'
  for (const x of positions) {
    if (x < p.from + 4 || x > p.to - 4) continue
    b.origin = platformAt(p, x)
    const bridge = x > -12 && x < 34
    if (loop && dial) {
      loopRack(b, bridge, panels, dial.material)
      continue
    }
    // Underside of the support channel: its upper lip seats into the tunnel
    // soffit, bridge cassettes or the continuous canopy spine respectively.
    const roof = underground ? 4.48 : bridge ? 4.977 : 4.456
    const top = y + h / 2
    const length = underground ? 2 * w + split : w + (dial ? 0.65 : 0)
    const middle = dial ? 0.325 : 0
    b.block(0, roof + 0.062, middle, 0.158, 0.124, length, hanger, steel)
    for (const [i, board] of panels.entries()) {
      const z = underground ? (i ? -0.5 : 0.5) * (w + split) : 0
      b.block(0, y, z, 1, 1, 1, 0x353d42, jrPbr().paintedSteel, Math.PI / 2, 0, 0, frame)
      const offset = w * 0.342
      jrSuspension(b, { x: 0, z, rot: Math.PI / 2, top, ceiling: roof, offsets: [-offset, offset] })
      for (const s of [-1, 1]) {
        const position = z + s * offset
        b.block(0, top + 0.035, position, 0.174, 0.079, 0.22, casing, steel)
        b.block(0, y - h / 2 - 0.01, position, 0.194, 0.068, 0.148, hanger, steel)
        for (let j = -4; j <= 4; j++)
          b.block(0, y + j * 0.054, z + s * w * 0.501, 0.139, 0.019, 0.018, 0x121619)
      }
      for (const { material, d } of board.faces)
        b.wall(d * 0.116, y, z, w - 0.047, h - 0.06, (d * Math.PI) / 2, material)
    }
    if (dial) {
      const z = w / 2 + 0.326
      b.block(0, y, z, 0.205, 0.609, 0.619, 0x272b2c)
      b.block(0, (roof + y + 0.3) / 2, z, 0.047, roof - y - 0.3, 0.064, hanger)
      for (const d of [-1, 1]) b.wall(0.104 * d, y, z, 0.565, 0.565, (d * Math.PI) / 2, dial.material)
    }
  }
  return (time: number, distance: number, request?: BoardRequest<BoardFace>) => {
    for (const board of panels) board.update(time, distance, request)
    dial?.update(time)
  }
}
