import { FrontSide, Group, MathUtils, SphereGeometry, type Object3D } from 'three'
import { Batch, glass, glow, label, steel } from '../../../core/art.ts'
import type { Pos } from '../../../core/world.ts'
import { drawArrow, signMaterial } from '../signage/index.ts'
import { jrPbr } from './jrPbrPalette.ts'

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
  inset?: boolean
}

// These are closed boxes. Keep the normal-incidence transmission of the
// former two blended faces while drawing only the outward face on each side.
function doorPane(alpha: number) {
  const pane = glass.clone()
  pane.side = FrontSide
  pane.opacity = 1 - (1 - alpha) ** 2
  return pane
}

const clearPane = doorPane(0.14)
clearPane.metalness = 0.22
const frost = doorPane(0.76)
frost.roughness = 0.73
const detector = new SphereGeometry(0.5, 12, 6)
const gauge = 0.081

// signMaterial owns the five per-visit finishes. Batch.wall uses one shared
// plane; the moving labels stay in their leaves' local coordinate systems.
const switchSize = [0.059, 0.182] as const
const concourseSize = [0.324, 0.144] as const
const shopSize = [0.182, 0.094] as const

function switchLabel() {
  return signMaterial('station-touch-switch', ...switchSize, (c, w, h) => {
    c.fillStyle = '#17232a'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#62e3ad'
    c.fillRect(w * 0.17, h * 0.065, w * 0.66, h * 0.038)
    for (const [i, glyph] of [...'タッチ'].entries())
      label(c, glyph, w / 2, h * (0.27 + i * 0.269), w * 0.73, '#ffffff', 750, 'center')
  }, { minSide: 48, theme: 'jrDark', role: 'door-switch', texts: ['タッチ'] })
}

function threshold(b: Batch, x: number, y: number, z: number, width: number, tracks: number, legacy = false, inset = false) {
  const { matteRubber } = jrPbr()
  const lip = legacy ? 0.0256 : 0.0336
  const depth = (tracks - 1) * gauge + (legacy ? 0.19 : 0.148)
  // A dark bed below separate steel lands leaves a real groove under each
  // leaf. Both the sills and seals clear the lowest stile throughout travel.
  const bed = lip - 0.0045
  b.block(x, y + bed / 2 + 0.0023, z, width, bed - 0.0046, depth, 0x24282b, steel)
  let start = -depth / 2
  for (let i = 0; i <= tracks; i++) {
    const end = i === tracks ? depth / 2 : (i - (tracks - 1) / 2) * gauge - 0.009
    b.block(x, y + lip - 0.003, z + (start + end) / 2, width - 0.005, 0.006, end - start, 0xb3babc, steel)
    start = end + 0.018
  }
  if (inset) return
  const span = width - (legacy ? 0.283 : 0.082)
  // Rooms can have their own raised floors and inset walk-off mats.
  for (const s of legacy ? [-1, 1] : [1]) {
    const centre = z + s * (depth / 2 + 0.365)
    b.block(x, y + 0.007, centre, span, 0.0054, 0.68, 0xd6d8d6, matteRubber)
    for (let i = -8; i <= 8; i++)
      b.block(x, y + 0.0113, centre + i * 0.037, span - 0.055, 0.0036, 0.022, 0x44484a)
  }
}

function controls(b: Batch, x: number, y: number, z: number, width: number, level: number,
  sensorZ: number, plateZ: number, pocket?: number) {
  const touch = switchLabel()
  for (const s of [-1, 1]) {
    const u = x + (pocket ? -pocket : s) * (width / 2 + 0.062)
    b.block(u, y + 1.06, z + s * plateZ, 0.096, 0.242, 0.031, 0xbfc7c9, steel)
    b.wall(u, y + 1.06, z + s * (plateZ + 0.017), ...switchSize, s > 0 ? 0 : Math.PI, touch)
    b.block(x, y + level, z + s * sensorZ, 0.215, 0.062, 0.047, 0x202327, steel)
    b.block(x, y + level - 0.012, z + s * (sensorZ + 0.023), 0.118, 0.051, 0.044,
      0x131c27, steel, 0, 0, 0, detector)
    b.block(x + s * 0.083, y + level, z + s * (sensorZ + 0.025), 0.009, 0.007, 0.006, 0x3ce79a, glow)
  }
}

function autoLabel(right: boolean) {
  const arrow = right ? 'right' : 'left'
  return signMaterial('concourse-auto-' + arrow, ...concourseSize, (c, w, h) => {
    c.fillStyle = '#f9faf5'
    c.fillRect(0, 0, w, h)
    const x = w * (right ? 0.353 : 0.647)
    label(c, '自動', x, h * 0.349, h * 0.51, '#1e425a', 800, 'center')
    label(c, 'AUTO', x, h * 0.774, h * 0.257, '#1e425a', 700, 'center')
    drawArrow(c, w * (right ? 0.813 : 0.187), h / 2, h * 0.48, arrow, '#1e425a')
  }, { theme: 'jrWhite', role: 'sliding-door', texts: ['自動', 'AUTO'], arrows: [arrow], minSide: 80, lit: false })
}

function shopLabel(right: boolean) {
  return signMaterial('station-auto-' + (right ? 1 : -1), ...shopSize, (c, w, h) => {
    c.fillStyle = '#f9fbf4'
    c.fillRect(0, 0, w, h)
    label(c, right ? '自動 →' : '← 自動', w / 2, h * 0.343, h * 0.47, '#19518a', 780, 'center', w * 0.91)
    label(c, 'AUTOMATIC', w / 2, h * 0.788, h * 0.224, '#19518a', 600, 'center', w * 0.9)
  }, { role: 'sliding-door', theme: 'jrWhite', texts: ['自動', 'AUTOMATIC'] })
}

// These wide legacy leaves travel in world X, unlike the shop doors
// below. Their pockets, trigger sphere and surrounding walls stay put.
export function concourseDoors(parent: Object3D) {
  const frame = new Batch(parent)
  const left = autoLabel(false), right = autoLabel(true)
  const trim = 0x42484a, nickel = 0xadb4b5
  const doors = [
    [143, 6, -119.48],
    [143, 0, -119.48],
    [-216, 0, 51],
  ].map(([x, y, z]) => {
    const indicator = glow.clone()
    indicator.color.setHex(0xffac39)
    frame.block(x, y + 3.833, z, 5.25, 0.334, 0.374, trim, steel)
    frame.block(x, y + 3.671, z, 5.158, 0.044, 0.408, nickel, steel)
    threshold(frame, x, y, z, 5.206, 1, true)
    controls(frame, x, y, z, 5, 3.821, 0.279, 0.219)
    for (const side of [-1, 1]) {
      frame.block(x, y + 3.821, z + side * 0.218, 0.794, 0.114, 0.092, 0x171a1d, steel)
      frame.block(x + 0.284, y + 3.821, z + side * 0.271, 0.068, 0.032, 0.023, 0xffffff, indicator)
      for (const d of [-1, 1]) {
        // Separate front and rear stops leave a slot for each moving stile.
        frame.block(x + d * 2.553, y + 1.835, z + side * 0.134, 0.109, 3.67, 0.101, trim, steel)
        frame.block(x + d * 2.531, y + 1.84, z + side * 0.192, 0.034, 3.619, 0.029, nickel, steel)
      }
    }
    const leaves = [-1, 1].map(d => {
      const g = new Group(), leaf = new Batch(g)
      g.name = 'Concourse sliding leaf'
      g.position.set(x + d * 1.25, y, z)
      g.userData.slideClosedX = g.position.x
      g.userData.slideOpenX = x + d * 3.73
      parent.add(g)
      leaf.block(0, 1.843, 0, 2.348, 3.51, 0.018, 0xb8cbd1, clearPane)
      for (const side of [-1, 1]) {
        leaf.block(side * 1.1925, 1.843, 0, 0.065, 3.62, 0.077, nickel, steel)
        leaf.block(0, 1.843 + side * 1.7775, 0, 2.32, 0.065, 0.072, nickel, steel)
        leaf.wall(-d * 0.91, 1.2, side * 0.026, ...concourseSize, side > 0 ? 0 : Math.PI, d * side > 0 ? right : left)
      }
      for (const h of [1.05, 1.35])
        leaf.block(0, h, 0, 2.324, 0.067, 0.047, 0xf3f2e8, frost)
      leaf.block(-d * 1.2375, 1.842, 0, 0.025, 3.607, 0.079, 0xadaeb1, jrPbr().matteRubber)
      leaf.finish()
      return g
    })
    return { x, y, z, leaves, indicator }
  })
  frame.finish()
  return (p: Pos) => {
    for (const { leaves, x, y, z, indicator } of doors) {
      const t = 1 - MathUtils.smoothstep(Math.hypot(x - p.x, y - p.y, z - p.z), 2.8, 6)
      indicator.color.setHex(t > 0 ? 0x52ff9e : 0xffac39)
      for (const g of leaves)
        g.position.x = MathUtils.lerp(g.userData.slideClosedX, g.userData.slideOpenX, t)
    }
  }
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
  const sides = spec.pocket ? [spec.pocket] : [-1,1]
  const tracks = spec.telescopic ? Math.ceil(width / (1.75*sides.length)) : 1
  const casing = new Batch(root)
  casing.block(0, height + 0.071, 0, width + 0.12, 0.14, 0.171, trim, steel)
  controls(casing, 0, 0, 0, width, height + 0.055,
    spec.inset ? 0.055 : 0.104, spec.inset ? 0.064 : 0.105 + (tracks - 1) * gauge / 2, spec.pocket)
  threshold(casing, 0, 0, 0, width, tracks, false, spec.inset)
  casing.finish()

  // Wide entrances retract onto parallel tracks rather than sending a
  // four-metre leaf through the next window or into an adjacent doorway.
  const span = width / (tracks*sides.length)
  const left = shopLabel(false), right = shopLabel(true)
  const leaves = sides.flatMap(d => Array.from({ length: tracks }, (_, i) => {
    const leaf = new Group()
    const centre = d * (span * (i + 0.5) - (spec.pocket ? width/2 : 0))
    leaf.userData.slideClosedX = centre
    leaf.userData.slideOpenX = centre + d * ((tracks-i) * span + 0.008)
    leaf.position.set(centre, 0, ((tracks-1)/2-i)*gauge)
    root.add(leaf)
    const b = new Batch(leaf)
    b.block(0, height / 2, 0, span - 0.052, height - 0.111, 0.027, spec.opaque ?? 0xb8cbd1,
      spec.opaque === undefined ? clearPane : steel)
    for (const a of [-1, 1])
      b.block(a * (span / 2 - 0.021), height / 2 + 0.014, 0, 0.039, height - 0.046, 0.064, trim, steel)
    b.block(-d * (span / 2 - 0.0065), height / 2 + 0.014, 0,
      0.013, height - 0.052, 0.072, 0x96999b, jrPbr().matteRubber)
    for (const v of [0.081, height - 0.042])
      b.block(0, v, 0, span - 0.079, 0.078, 0.061, trim, steel)
    b.block(0, 1.035, 0, span - 0.078, 0.048, 0.032, stripe)
    b.block(0, 1.076, 0, span - 0.078, 0.012, 0.033, 0xf4f6f3)
    if (!i) for (const side of [-1, 1]) {
      b.wall(-d * (span / 2 - 0.152), 1.245, side * 0.023, ...shopSize,
        side < 0 ? Math.PI : 0, d * side > 0 ? right : left)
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
