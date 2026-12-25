import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { Batch, canvas, steel } from '../../../core/art.ts'
import type { BoardRequest } from '../../../core/runtime/boardQueue.ts'
import type { Pos } from '../../../core/world.ts'
import {
  paintTokyoBoard,
  platforms,
  tokyoBoardSize,
  type TokyoBoardFace,
  type TokyoBoardKind,
} from '../rail/rail.ts'
import { buildJrEastSigns } from './jrEastSigns.ts'
import { buildShinkansenSigns } from './shinkansenSigns.ts'

export {
  paintTokyoBoard,
  tokyoBoardSize,
  type TokyoBoardFace,
  type TokyoBoardKind,
} from '../rail/rail.ts'
export type BoardFace = TokyoBoardFace
export * from './jrEastSigns.ts'
export * from './shinkansenSigns.ts'

type DynamicBoardSpec = {
  readonly id: string
  readonly kind: TokyoBoardKind
  readonly tracks: readonly number[]
  readonly x: number
  readonly y: number
  readonly z: number
  readonly w: number
  readonly h: number
  readonly rot: number
  readonly ceilingY: number
  readonly floor: '1F' | 'elevated'
  readonly stagger: number
}

type DynamicBoardRuntime = {
  readonly spec: DynamicBoardSpec
  readonly map: T.CanvasTexture
  readonly ctx: CanvasRenderingContext2D
  readonly mesh: T.Group
  lastBucket: number
}

function buildDynamicBoard(
  parent: T.Group,
  housingBatch: Batch,
  spec: DynamicBoardSpec,
): DynamicBoardRuntime {
  const { w: cw, h: ch } = tokyoBoardSize(spec.kind)
  const map = canvas(cw, ch, () => {})
  const ctx = map.image.getContext('2d') as CanvasRenderingContext2D
  const mat = new T.MeshBasicMaterial({ map, toneMapped: false })
  mat.name = `tokyo-led-board-${spec.id}`

  const depth = 0.2
  const trim = 0.045
  const u = Math.sin(spec.rot)
  const v = Math.cos(spec.rot)
  // Sleek matte-dark extruded aluminum cabinet + twin ceiling suspension rods (batched!)
  housingBatch.block(spec.x, spec.y, spec.z, spec.w + trim * 2, spec.h + trim * 2, depth, 0x1b2028, steel, spec.rot)
  const topY = spec.y + spec.h / 2 + trim
  const rodTop = Math.max(topY + 0.12, spec.ceilingY)
  for (const s of [-0.36, 0.36]) {
    const rx = spec.x + v * (spec.w * s)
    const rz = spec.z - u * (spec.w * s)
    housingBatch.pipe(rx, topY, rz, rx, rodTop, rz, 0.04, 0x454d58, steel)
  }

  // Double-sided emissive LED faces merged into ONE draw call per board!
  const faceOff = depth / 2 + 0.008
  const frontGeo = new T.PlaneGeometry(spec.w, spec.h)
    .rotateY(spec.rot)
    .translate(spec.x + u * faceOff, spec.y, spec.z + v * faceOff)
  const backGeo = new T.PlaneGeometry(spec.w, spec.h)
    .rotateY(spec.rot + Math.PI)
    .translate(spec.x - u * faceOff, spec.y, spec.z - v * faceOff)
  const mesh = new T.Group()
  mesh.name = `board-face-${spec.id}`
  mesh.add(new T.Mesh(mergeGeometries([frontGeo, backGeo]), mat))
  parent.add(mesh)

  const initialFace: TokyoBoardFace = {
    id: spec.id,
    kind: spec.kind,
    tracks: spec.tracks,
    face: 1,
    time: 0,
  }
  try {
    paintTokyoBoard(ctx, initialFace)
    map.needsUpdate = true
  } catch {
    // Safe fallback under headless clearance mock canvas contexts.
  }

  return { spec, map, ctx, mesh, lastBucket: 0 }
}

// Master Tokyo Station signage & dynamic LED departure board controller.
// Combines JR East conventional signage, JR East / JR Central Shinkansen signage,
// and asynchronous OffscreenCanvas-powered electronic departure boards.
export function tokyoSignage(
  scene: T.Scene,
  boards?: BoardRequest<TokyoBoardFace>,
): (time: number, pos: Pos) => void {
  const jrEast = buildJrEastSigns(scene)
  const shinkansen = buildShinkansenSigns(scene)

  const dynamic1F = new T.Group()
  dynamic1F.name = 'boards-dynamic-1f'
  const dynamicElev = new T.Group()
  dynamicElev.name = 'boards-dynamic-elevated'
  scene.add(dynamic1F, dynamicElev)

  const house1F = new Batch(dynamic1F)
  const houseElev = new Batch(dynamicElev)

  const specs: DynamicBoardSpec[] = [
    // 1F Grand Concourse Departure Boards (Central Passage & Shinkansen Transfer Hall)
    // Bottom >= 3.10 m above 1F floor to stay 100% clear of third-person camera sightlines.
    {
      id: 'concourse-conv',
      kind: 'concourse-conv',
      tracks: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
      x: 34,
      y: 3.72,
      z: 0,
      w: 3.4,
      h: 1.15,
      rot: -Math.PI / 2,
      ceilingY: 4.6,
      floor: '1F',
      stagger: 0.1,
    },
    {
      id: 'concourse-shk',
      kind: 'concourse-shk',
      tracks: [14, 15, 16, 17, 18, 19, 20, 21, 22, 23],
      x: 104,
      y: 3.72,
      z: 0,
      w: 3.4,
      h: 1.15,
      rot: -Math.PI / 2,
      ceilingY: 4.6,
      floor: '1F',
      stagger: 0.5,
    },
  ]

  // Elevated platform LED departure boards on all 10 islands (bottom >= p.y + 3.00 m,
  // positioned cleanly past the Central-North stair head in full view of platform cameras).
  for (const [idx, p] of platforms.entries()) {
    const kind: TokyoBoardKind = !p.shinkansen
      ? 'jreast-island'
      : p.number >= 20
        ? 'shinkansen-east'
        : 'shinkansen-central'
    const isShk = p.shinkansen
    specs.push({
      id: `island-${p.tracks[0]}-${p.tracks[1]}`,
      kind,
      tracks: [p.tracks[0], p.tracks[1]],
      x: p.x,
      y: p.y + (isShk ? 3.88 : 3.68),
      z: p.y === 10 ? -34.0 : -26.0,
      w: isShk ? 4.2 : 3.45,
      h: isShk ? 1.48 : 1.24,
      rot: 0,
      ceilingY: p.y === 10 ? p.y + 5.05 : isShk ? 11.45 : p.y + 4.82,
      floor: 'elevated',
      stagger: (idx + 1) * 0.27,
    })
  }

  const activeBoards = specs.map((spec) =>
    buildDynamicBoard(spec.floor === '1F' ? dynamic1F : dynamicElev, spec.floor === '1F' ? house1F : houseElev, spec),
  )

  house1F.finish()
  houseElev.finish()

  for (const grp of [dynamic1F, dynamicElev]) {
    grp.traverse((o) => {
      if (o instanceof T.Mesh) o.castShadow = false
    })
  }

  return (time: number, pos: Pos) => {
    // Floor-level & wing-level visibility culling keeps visible signage draw calls ultra-lean
    const showB1 = pos.y < -1.5
    const show1F = pos.y > -5.5 && pos.y < 5.5
    const showElev = pos.y > 1.5

    jrEast.b1.visible = showB1
    jrEast.f1.visible = show1F && pos.x > -22 && pos.x < 126
    jrEast.elevated.visible = showElev && pos.x < 98
    shinkansen.f1.visible = show1F && pos.x > 60
    shinkansen.elevated.visible = showElev && pos.x > 88
    dynamic1F.visible = show1F && pos.x > -12
    dynamicElev.visible = showElev

    for (const item of activeBoards) {
      const { spec } = item
      const floorVisible = spec.floor === '1F' ? show1F : showElev
      if (!floorVisible) {
        item.mesh.visible = false
        continue
      }
      const dist = Math.hypot(pos.x - spec.x, pos.z - spec.z, (pos.y - spec.y) * 2)
      const visible = dist < 44
      item.mesh.visible = visible
      if (!visible) continue

      // Refresh every 3 seconds (staggered across boards) for smooth JP/EN cycling & live clock
      const bucket = Math.floor((time + spec.stagger) / 3)
      if (bucket === item.lastBucket) continue
      item.lastBucket = bucket

      const face: TokyoBoardFace = {
        id: spec.id,
        kind: spec.kind,
        tracks: spec.tracks,
        face: pos.z >= spec.z ? 1 : -1,
        time,
      }
      const paintLocal = () => {
        try {
          paintTokyoBoard(item.ctx, face)
          item.map.needsUpdate = true
        } catch {
          // Ignore mock canvas failures in offline audits
        }
      }
      if (boards) boards(item.map, face, dist, paintLocal)
      else paintLocal()
    }
  }
}
