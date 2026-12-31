import { LinearFilter, MeshBasicMaterial, PlaneGeometry, Vector3, type Object3D } from 'three'
import { canvas, glass, type Batch } from '../../../core/art.ts'
import { boardPainter, type BoardRequest } from '../../../core/runtime/boardQueue.ts'
import { localPoint, type Pos } from '../../../core/world.ts'
import type { Site } from '../../../kit/floorplan.ts'
import type { OsakaBoardFace } from '../workers/boards.worker.ts'
import { Shop } from '../districts/interiors/interiorArt.ts'
import { localMinutes } from '../rail/rail.ts'
import { callSections, serviceFaces, type ScreenKind } from './serviceScreenFaces.ts'
import { paintServiceScreen, serviceFrame } from './serviceScreensPainter.ts'

type Panel = { parent: Object3D; centre: Vector3 }

// Instanced terminals of the same kind share pixels, not timers. The
// registration lasts only while this visit's scene is being assembled.
type Screens = { boards?: BoardRequest<OsakaBoardFace>; viewer?: Pos }
const construction = new WeakMap<Object3D, { screens: Screens; sheets: Map<ScreenKind, ReturnType<typeof sheet>> }>()

function registration(root: Object3D) {
  let entry = construction.get(root)
  if (!entry) construction.set(root, (entry = { screens: {}, sheets: new Map() }))
  return entry
}

// Some nested builders create their materials before attaching any meshes.
// Limit the implicit binding to synchronous construction. Each updater captures
// its own visit's handle, never a global request or the next visit's position.
export let buildingScreens: Screens | undefined
export function sceneScreens(scene: Object3D) {
  return registration(scene).screens
}
export function buildScreens<T>(screens: Screens, build: () => T) {
  const previous = buildingScreens
  buildingScreens = screens
  try {
    return build()
  } finally {
    buildingScreens = previous
  }
}

function sheet(kind: ScreenKind) {
  const face = serviceFaces[kind]
  const map = canvas(face.width, face.height, () => {})
  map.generateMipmaps = false
  map.minFilter = LinearFilter
  map.anisotropy = 1
  const paint = boardPainter(map, paintServiceScreen)
  const material = new MeshBasicMaterial({ map, toneMapped: false, name: 'JR service: ' + kind })
  material.userData.serviceScreen = kind
  const panels: Panel[] = []
  const range2 = face.range ** 2
  let last = -1
  function draw(t: number, boards?: BoardRequest<OsakaBoardFace>, p?: Pos) {
    const stamp = Math.floor(t / face.period)
    if (stamp === last) return
    const distance = p ? nearestVisible(panels, p, range2) : 0
    if (distance === Infinity) return
    last = stamp
    paint(serviceFrame(kind, face, stamp, localMinutes(t)), boards, distance)
  }
  draw(0)
  return { material, draw, panels }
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
  const { sheets } = registration(root)
  let display = sheets.get(kind)
  if (!display) sheets.set(kind, (display = sheet(kind)))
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

function nearestVisible(panels: Panel[], p: Pos, range2: number) {
  let best = Infinity
  for (const { centre: a, parent } of panels) {
    if (Math.abs(a.y - p.y - 1.4) > 2.32) continue
    const distance2 = (a.x - p.x) ** 2 + (a.z - p.z) ** 2
    if (distance2 > range2 || distance2 >= best) continue
    let node: Object3D | null = parent
    while (node?.visible) node = node.parent
    if (!node) best = distance2
  }
  return Math.sqrt(best)
}

export function serviceScreens(
  scene: Object3D,
  signal?: AbortSignal,
  boards?: BoardRequest<OsakaBoardFace>,
) {
  const entry = construction.get(scene)
  boards ??= entry?.screens.boards
  const displays = [...(entry?.sheets.values() ?? [])]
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
    for (const display of displays) display.draw(time, boards, p)
  }
}
