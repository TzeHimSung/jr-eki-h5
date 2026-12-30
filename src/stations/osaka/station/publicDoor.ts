import { Group, MathUtils, type Object3D } from 'three'
import { Batch, glass, label, steel } from '../../../core/art.ts'
import type { Pos } from '../../../core/world.ts'
import { signMaterial } from '../signage/index.ts'

export type PublicDoor = Pos & {
  id: string
  yaw: number
  width: number
  height?: number
  trim?: number
  stripe?: number
  opaque?: number
  inner?: number
  outer?: number
  pocket?: 1 | -1
  telescopic?: boolean
}

// +Z faces the passage. Model the operable width, not the whole glazed
// frontage. Inner and outer reaches can stop before an opposite partition.
export function automaticDoor(parent: Object3D, spec: PublicDoor) {
  const { x, y, z, yaw, width, height = 2.37, trim = 0xafb6b6, stripe = 0x2873ae } = spec
  const root = new Group()
  root.name = spec.id + ' automatic door'
  root.position.set(x, y, z)
  root.rotation.y = yaw
  parent.add(root)
  const c = Math.cos(yaw), s = Math.sin(yaw)
  const casing = new Batch(root)
  casing.block(0, height + 0.071, 0, width + 0.12, 0.14, 0.171, trim, steel)
  casing.block(0, height + 0.035, 0, 0.271, 0.057, 0.201, 0x1e2627)
  casing.block(0, 0.029, 0, width, 0.012, 0.148, 0x909b9f, steel)
  casing.finish()

  // Wide entrances retract onto parallel tracks rather than sending a
  // four-metre leaf through the next window or into an adjacent doorway.
  const sides = spec.pocket ? [spec.pocket] : [-1,1]
  const tracks = spec.telescopic ? Math.ceil(width / (1.75*sides.length)) : 1
  const span = width / (tracks*sides.length)
  const leaves = sides.flatMap(d => Array.from({ length: tracks }, (_, i) => {
    const leaf = new Group()
    const centre = d * (span * (i + 0.5) - (spec.pocket ? width/2 : 0))
    leaf.userData.slideClosedX = centre
    leaf.userData.slideOpenX = centre + d * ((tracks-i) * span + 0.008)
    leaf.position.set(centre, 0, ((tracks-1)/2-i)*0.081)
    root.add(leaf)
    const b = new Batch(leaf)
    b.block(0, height / 2, 0, span - 0.052, height - 0.111, 0.027, spec.opaque ?? 0xd2e7eb,
      spec.opaque === undefined ? glass : steel)
    for (const a of [-1, 1])
      b.block(a * (span / 2 - 0.021), height / 2 + 0.014, 0, 0.039, height - 0.046, 0.064, trim, steel)
    for (const v of [0.081, height - 0.042])
      b.block(0, v, 0, span - 0.079, 0.078, 0.061, trim, steel)
    b.block(0, 1.035, 0, span - 0.078, 0.048, 0.032, stripe)
    b.block(0, 1.076, 0, span - 0.078, 0.012, 0.033, 0xf4f6f3)
    if (!i) for (const side of [-1, 1]) {
      const sticker = signMaterial('station-auto-' + d*side, 0.182, 0.094, (ctx, w, h) => {
        ctx.fillStyle = '#f9fbf4'
        ctx.fillRect(0,0,w,h)
        label(ctx, d*side > 0 ? '自動 →' : '← 自動', w/2, h*0.343, h*0.47, '#19518a', 780, 'center', w*0.91)
        label(ctx, 'AUTOMATIC', w/2, h*0.788, h*0.224, '#19518a', 600, 'center', w*0.9)
      }, { role: 'sliding-door', theme: 'jrWhite', texts: ['自動', 'AUTOMATIC'] })
      b.wall(-d * (span / 2 - 0.152), 1.245, side * 0.023, 0.182, 0.094, side < 0 ? Math.PI : 0, sticker)
    }
    b.finish()
    return leaf
  }))

  let last = 0
  return (p: Pos) => {
    const dx = p.x - x, dz = p.z - z
    root.visible = Math.abs(p.y - y) < 11 && dx*dx + dz*dz < 130*130
    const u = Math.abs(dx * c - dz * s), v = dx * s + dz * c
    const reach = v < 0 ? spec.inner ?? 1.65 : spec.outer ?? 2.15
    const open = Math.abs(p.y - y) > 0.65 || u >= width/2 || Math.abs(v) >= reach ? 0 :
      (1 - MathUtils.smoothstep(u, width/2 - 0.16, width/2)) *
      (1 - MathUtils.smoothstep(Math.abs(v), Math.min(reach * 0.7, 0.83), reach))
    if (last === open) return
    last = open
    for (const leaf of leaves)
      leaf.position.x = MathUtils.lerp(leaf.userData.slideClosedX, leaf.userData.slideOpenX, open)
  }
}
