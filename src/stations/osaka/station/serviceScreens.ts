import { LinearFilter, MeshBasicMaterial, PlaneGeometry, Vector3, type Object3D } from 'three'
import { canvas, glass, type Batch } from '../../../core/art.ts'
import { context2D } from '../../../core/canvas.ts'
import { localPoint, type Pos } from '../../../core/world.ts'
import type { Site } from '../../../kit/floorplan.ts'
import { Shop } from '../districts/interiors/interiorArt.ts'
import { localMinutes } from '../rail/rail.ts'
import { callSections, serviceFaces, type ScreenKind } from './serviceScreenFaces.ts'

type Panel = { parent: Object3D; centre: Vector3 }

// Instanced terminals of the same kind share pixels, not timers. The
// registration lasts only while this visit's scene is being assembled.
const construction = new WeakMap<Object3D, Map<ScreenKind, ReturnType<typeof sheet>>>()

function sheet(kind: ScreenKind) {
  const face = serviceFaces[kind]
  const map = canvas(face.width, face.height, () => {})
  map.generateMipmaps = false
  map.minFilter = LinearFilter
  map.anisotropy = 1
  const c = context2D(map.image)
  const material = new MeshBasicMaterial({ map, toneMapped: false, name: 'JR service: ' + kind })
  material.userData.serviceScreen = kind
  let last = -1
  function draw(t: number) {
    const stamp = Math.floor(t / face.period)
    if (stamp === last) return
    last = stamp
    const minute = localMinutes(t)
    c.clearRect(0, 0, face.width, face.height)
    c.save()
    face.paint(c, face.width, face.height, stamp, minute)
    c.restore()
    map.needsUpdate = true
  }
  draw(0)
  return { material, draw, panels: [] as Panel[], range: face.range }
}

const inclined = new PlaneGeometry()
// Inset by half a texel so linear filtering never samples the neighbouring LCD.
const callTiles = callSections.map((_, i) => {
  const tile = new PlaneGeometry()
  const uv = tile.getAttribute('uv')
  const inset = 0.5 / serviceFaces.queue.width
  for (let j = 0; j < uv.count; j++) {
    const u = uv.getX(j)
    uv.setX(j, (i + u) / callSections.length + (1 - 2 * u) * inset)
  }
  return tile
})
export function servicePanel(
  b: Batch & { origin?: Site },
  kind: ScreenKind,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  yaw = 0,
  pitch = 0,
  section = 0,
) {
  let root = b.parent
  while (root.parent) root = root.parent
  let boards = construction.get(root)
  if (!boards) construction.set(root, (boards = new Map()))
  let display = boards.get(kind)
  if (!display) boards.set(kind, (display = sheet(kind)))
  // Bay bakes the platform origin into the instance, not its parent.
  const o = b.origin
  const [u, v] = b instanceof Shop ? b.point(x, z) : o ? localPoint(o.x, o.z, o.yaw, x, z) : [x, z]
  display.panels.push({ parent: b.parent, centre: new Vector3(u, y, v) })
  if (pitch || kind === 'queue')
    b.block(x, y, z, w, h, 1, 0xffffff, display.material, yaw, pitch, 0, kind === 'queue' ? callTiles[section] : inclined)
  else b.wall(x, y, z, w, h, yaw, display.material)
  // Put the protective cover proud of the lit face, not behind its
  // housing. Outer labels and coin slots are separate static pieces.
  const reach = 0.009 * Math.cos(pitch)
  b.block(
    x + reach * Math.sin(yaw),
    y - 0.009 * Math.sin(pitch),
    z + reach * Math.cos(yaw),
    w + 0.003,
    h + 0.003,
    0.006,
    0xd1e5ed,
    glass,
    yaw,
    pitch,
  )
}

function visible(item: Panel, p: Pos, range2: number) {
  const a = item.centre
  if (Math.abs(a.y - p.y - 1.4) > 2.32 || (a.x - p.x) ** 2 + (a.z - p.z) ** 2 > range2) return false
  for (let o: Object3D | null = item.parent; o; o = o.parent) if (!o.visible) return false
  return true
}

export function serviceScreens(scene: Object3D, signal?: AbortSignal) {
  const displays = [...(construction.get(scene)?.values() ?? [])]
  construction.delete(scene)
  // Gate-local, shop-local and world-space batches all have a fixed
  // placement by now. No per-frame scene traversal is necessary.
  for (const display of displays) for (const panel of display.panels) panel.parent.localToWorld(panel.centre)
  const release = () => {
    displays.length = 0
  }
  if (signal?.aborted) release()
  else signal?.addEventListener('abort', release, { once: true })
  return (time: number, p: Pos) => {
    for (const d of displays) {
      for (const unit of d.panels) {
        if (!visible(unit, p, d.range * d.range)) continue
        d.draw(time)
        break
      }
    }
  }
}
