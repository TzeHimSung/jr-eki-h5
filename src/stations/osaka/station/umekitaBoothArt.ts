import * as T from 'three'
import { Batch, canvas, glow, label, steel } from '../../../core/art.ts'
import type { Pos } from '../../../core/world.ts'
import { wood } from '../districts/interiors/interiorArt.ts'
import { servicePanel } from './serviceScreens.ts'
import { smartLocker, workBooths, workDoor, type WorkBooth } from './umekitaServiceLayout.ts'

const dark = 0x171a20
const innerGlass = new T.MeshStandardMaterial({
  name: 'Booth glass inside', side: T.BackSide, color: 0xa4b7cc,
  transparent: true, opacity: 0.32, roughness: 0.21, metalness: 0.18, depthWrite: false,
})
const pi = Math.PI

// The glass splits into four shallow arcs that nest in the pockets beside
// the reader. Keep the engine's closed/open transforms for camera sweeps.
function curvedDoor(parent: T.Group, pod: WorkBooth) {
  const radius = 2.32
  const arc = Math.asin(pod.opening / (2 * radius)) / 2
  const leaves = [-2, -1, 0, 1].map((i) => {
    const s = i < 0 ? -1 : 1
    const group = new T.Group()
    parent.add(group)
    group.userData.slideClosedX = 0
    group.userData.slideOpenX = s * (pod.opening / 2 + 0.016) - Math.sin((s > 0 ? i : i + 1) * arc) * radius
    const map = canvas(128, 640, (c) => {
      const w = 128, h = 640
      c.fillStyle = '#252d3468'
      c.fillRect(0, 0, w, h)
      c.translate(-i * w, 0)
      label(c, String(pod.number), 0, h * 0.48, 222, '#ffffffaa', 650, 'center')
      label(c, 'STATION', 0, h * 0.874, 42, '#ffffff', 750, 'center')
      label(c, 'BOOTH', 0, h * 0.941, 42, '#ffffff', 730, 'center')
      c.fillStyle = '#eef3f388'
      c.fillRect(-2*w, h*0.69, 4*w, 3)
    })
    const panel = new T.Mesh(
      new T.CylinderGeometry(radius, radius, 2.25, 8, 1, true, i * arc, arc),
      new T.MeshStandardMaterial({ name: 'Booth glass ' + pod.number, map, color: 0xe2f2f7,
        transparent: true, depthWrite: false, metalness: 0.12, roughness: 0.19 }),
    )
    panel.position.set(0, 1.221, -radius)
    const interior = new T.Mesh(panel.geometry, innerGlass)
    interior.position.copy(panel.position)
    group.add(panel, interior)
    const rim = new Batch(group)
    const angle = (i + 0.5) * arc
    for (const y of [0.098, 2.348])
      rim.block(radius * Math.sin(angle), y, radius * (Math.cos(angle) - 1), 0.439, 0.044, 0.034, dark, steel, angle)
    const edge = s > 0 ? i : i + 1
    rim.block(radius * Math.sin(edge * arc) + s * 0.009, 1.215, radius * (Math.cos(edge * arc) - 1),
      0.015, 2.223, 0.018, 0x42484c, steel, edge * arc)
    rim.finish()
    return group
  })
  return (p: Pos) => {
    const open = workDoor(pod, p)
    for (const l of leaves) l.position.x = l.userData.slideOpenX * open
  }
}

export function workRooms(parent: T.Group, b: Batch, lockerFace: T.Material, branding: T.Material) {
  const lk = smartLocker
  b.block(lk.u, lk.h / 2, lk.v, lk.w, lk.h, lk.d, 0x3b4048, steel)
  b.wall(lk.u + lk.w / 2 + 0.024, lk.h / 2, lk.v, lk.d - 0.08, lk.h - 0.08, pi / 2, lockerFace)
  servicePanel(b,'parcel',lk.u+lk.w/2+0.031,lk.h/2+(lk.h-.08)*.17,lk.v+(lk.d-.08)*.2,.414,.259,pi/2)
  const animate = workBooths.map((booth) => {
    const { back, front, half, v, opening, seat, desk } = booth
    const group = new T.Group()
    group.name = 'STATION BOOTH ' + booth.number
    group.position.set(front, 0, v)
    group.rotation.y = pi / 2
    parent.add(group)
    const body = new Batch(group)
    const depth = front - back
    body.block(0, 1.232, -depth + 0.065, 2 * half, 2.46, 0.124, dark, steel)
    body.block(0, 1.24, -depth + 0.156, 2 * half - 0.31, 2.38, 0.041, 0xa69d8a)
    body.block(0, 2.485, -depth/2, 2 * half + 0.025, 0.148, depth, dark, steel)
    body.block(0, 0.021, -depth/2, 2 * half - 0.12, 0.028, depth, 0x575b5c)
    body.block(0, 2.366, -depth*0.57, 1.48, 0.061, 0.237, 0xfff1de, glow)
    for (const d of [-1, 1]) {
      const x = d * (half - 0.073)
      body.block(x, 1.212, -depth / 2 - 0.066, 0.14, 2.41, depth - 0.14, dark, steel)
      body.block(x - d*0.079, 1.235, -depth/2 - 0.148, 0.022, 2.27, depth - 0.642, 0x7a8080)
      body.wall(x + d * 0.076, 1.236, -0.644, 0.68, 1.92, d*pi/2, branding)
      const span = half - opening / 2
      body.block(d * (half - span/2), 1.219, -0.137, span - 0.012, 2.4, 0.286, 0x13161b, steel)
    }
    body.block(0, 2.376, -0.147, opening + 0.04, 0.079, 0.317, dark, steel)
    body.block(-1.106, 1.356, 0.022, 0.311, 0.89, 0.053, 0x30353a, steel)
    body.block(-1.106, 1.577, 0.06, 0.244, 0.14, 0.035, 0x56cd9b, glow)
    body.block(-1.106, 1.289, 0.063, 0.217, 0.238, 0.031, 0xe2ded0)
    body.block(-1.106, 1.289, 0.087, 0.144, 0.158, 0.03, 0x151923, steel)
    body.block(-1.106, 1.02, 0.054, 0.244, 0.055, 0.021, 0xd9b238, glow)
    body.block(0, 0.797, desk.u - front, desk.d, 0.067, desk.w, 0xc29966, wood)
    body.block(0, 1.403, -depth + 0.226, 1.004, 0.634, 0.087, dark, steel)
    body.block(0, 1.403, -depth + 0.275, 0.93, 0.555, 0.023, 0x293e51, steel)
    servicePanel(body,'work',0,1.403,-depth+.292,.911,.545)
    body.block(0, 0.988, -depth + 0.222, 0.122, 0.3, 0.073, dark)
    body.block(-0.862, 1.068, -depth + 0.192, 0.274, 0.17, 0.039, 0xede9d9, steel)
    for (const dx of [-0.044, 0.044])
      body.block(-0.862 + dx, 1.068, -depth + 0.214, 0.018, 0.077, 0.017, dark)
    const x = v - seat.v, z = seat.u - front
    body.block(x, 0.098, z, 0.57, 0.047, 0.488, 0x616770, steel)
    body.block(x, 0.258, z, 0.082, 0.33, 0.082, 0xb5b7ba, steel)
    body.block(x, 0.468, z, seat.d, 0.114, seat.w - 0.075, 0x46505c)
    body.block(x, 0.828, z + 0.29, seat.d - 0.026, 0.667, 0.077, 0x30343f)
    body.finish()
    return curvedDoor(group, booth)
  })
  return (p: Pos) => { for (const move of animate) move(p) }
}
