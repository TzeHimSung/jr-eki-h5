import { printedAtlas } from '../../../../core/printedTexture.ts'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import {
  Batch,
  canvas,
  contact,
  cube,
  glass,
  glow,
  label,
  moduleCanvas,
  random,
  solid,
  steel,
  type Color,
} from '../../../../core/art.ts'
import { localPoint } from '../../../../core/world.ts'
import { archPlasterMat } from '../../station/plenumKit.ts'
import { ARCH_GLASS_COLOR, archGlass } from '../../station/portalKit.ts'
import type { Room } from './interiorLayout.ts'

export const pi = Math.PI,
  side = pi / 2
const disk = new T.CylinderGeometry(0.5, 0.5, 1, 20)
const ball = new T.SphereGeometry(0.5, 12, 8)
const chamfer = new RoundedBoxGeometry(1, 1, 1, 1, 0.085)
export const glaze = new T.MeshStandardMaterial({ roughness: 0.2, metalness: 0.09 })
export const windowGlass = glass.clone()
windowGlass.color.set(ARCH_GLASS_COLOR)
windowGlass.opacity = 0.145
windowGlass.metalness = 0.42
windowGlass.side = T.FrontSide

const grain = moduleCanvas(512, 512, (c) => {
  const rng = random(1911)
  c.fillStyle = '#fffaf0'
  c.fillRect(0, 0, 512, 512)
  for (let i = -2; i <= 514; i++) {
    c.strokeStyle = 'rgba(102,55,14,' + (0.02 + rng() ** 3 * 0.195) + ')'
    c.beginPath()
    for (let j = 0; j <= 32; j++) {
      const x = i + 2 * Math.sin(j * 0.24 + i * 0.045) + 0.41 * rng()
      c.lineTo(x, j * 16)
    }
    c.stroke()
  }
})
export const wood = new T.MeshStandardMaterial({ map: grain, roughness: 0.47 })

const wash = new T.MeshBasicMaterial({
  map: moduleCanvas(192, 128, (c) => {
    const g = c.createRadialGradient(96, -26, 1, 96, -26, 140)
    g.addColorStop(0, '#fff9dbba')
    g.addColorStop(0.38, '#ffd79851')
    g.addColorStop(1, '#ffde9700')
    c.fillStyle = g
    c.fillRect(0, 0, 192, 128)
  }),
  blending: T.AdditiveBlending,
  transparent: true,
  depthWrite: false,
  opacity: 0.46,
})

type Draw = (c: CanvasRenderingContext2D, w: number, h: number) => void
export const print = (w: number, h: number, draw: Draw) => ({ w, h, draw })
export type Print = ReturnType<typeof print>

export function plaque(title: string, sub = '', bg = '', ink = '#fffaf1', width = 512, height = 120) {
  return print(width, height, (c, w, h) => {
    if (bg) {
      c.fillStyle = bg
      c.fillRect(0, 0, w, h)
    }
    label(c, title, w * 0.5, h * (sub ? 0.354 : 0.51), h * (sub ? 0.47 : 0.666), ink, 700, 'center', w * 0.91)
    if (sub) label(c, sub, w * 0.5, h * 0.783, h * 0.231, ink, 500, 'center', w * 0.89)
  })
}

const smallProp = 0.89
type Copies = { corners: number[]; small: boolean }[]
type Panel = { p: Print; copies: Copies; x: number; y: number; w: number; h: number }
type Page = { width: number; height: number; panels: Panel[] }

function packPrints(layouts: [Print, Copies][], width: number, gutter: number, density = 1) {
  const limit = width === 2048 ? 2048 : 2016 // leave headroom below 32 MiB including mipmaps
  let page: Page = { width, height: 0, panels: [] }
  const pages = [page]
  let x = gutter, y = gutter
  for (const [p, copies] of layouts) {
    const scale = Math.min(density, (width - 2 * gutter) / p.w, (limit - 2 * gutter) / p.h)
    const w = Math.max(1, Math.floor(p.w * scale)), h = Math.max(1, Math.floor(p.h * scale))
    if (x + w + gutter > width) {
      x = gutter
      y = page.height + gutter
    }
    if (y + h + gutter > limit) {
      page = { width, height: 0, panels: [] }
      pages.push(page)
      x = y = gutter
    }
    page.panels.push({ p, copies, x, y, w, h })
    x += w + 2 * gutter
    page.height = Math.max(page.height, y + h + gutter)
  }
  return pages
}

// Printed matter shares a texture per page and one submission per detail tier.
// A design is packed once even when placed on hundreds of books or tea tins.
class Press {
  copies = new Map<Print, Copies>()
  stamp(p: Print, corners: number[], small: boolean) {
    if (!this.copies.has(p)) this.copies.set(p, [])
    this.copies.get(p)!.push({ corners, small })
  }
  finish(b: Batch, close: Batch) {
    if (!this.copies.size) return
    const layouts = [...this.copies].sort(([a], [b]) => b.h - a.h)
    let pages = packPrints(layouts, 2048, 6)
    if (pages.length === 2) {
      // Prefer a wider shelf over a nearly empty second page. Single-tier
      // counter halls share one sheet for all names and product cards.
      let wide = packPrints(layouts, 3072, 4)
      if (wide.length > 1 && b === close) wide = packPrints(layouts, 3072, 4, 0.875)
      if (wide.length === 1) pages = wide
    }
    for (const page of pages) this.page(b, close, page)
    this.copies.clear()
  }
  private page(b: Batch, close: Batch, { width, height, panels }: Page) {
    const tiers = [b, close].map((batch) => ({
      batch,
      pos: [] as number[],
      uv: [] as number[],
      ix: [] as number[],
    }))
    const map = printedAtlas(width, height, panels, (c, { p, x, y, w, h }) => {
      c.save()
      c.translate(x, y)
      if (w !== p.w || h !== p.h) c.scale(w / p.w, h / p.h)
      c.beginPath()
      c.rect(0, 0, p.w, p.h)
      c.clip()
      p.draw(c, p.w, p.h)
      c.restore()
    })
    for (const { p, copies, x, y, w, h } of panels) {
      const u = (x + w / p.w) / width,
        v = 1 - (y + h - h / p.h) / height
      const U = (x + w - w / p.w) / width,
        V = 1 - (y + h / p.h) / height
      for (const { corners, small } of copies) {
        const { pos, uv, ix } = tiers[Number(small)]
        const i = pos.length / 3
        pos.push(...corners)
        uv.push(u, v, U, v, U, V, u, V)
        ix.push(i, i + 1, i + 2, i + 2, i + 3, i)
      }
    }
    const material = new T.MeshBasicMaterial({ map, toneMapped: false, alphaTest: 0.32 })
    for (const { batch, pos, uv, ix } of tiers) {
      if (!pos.length) continue
      const geo = new T.BufferGeometry()
      geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
      geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
      geo.setIndex(ix)
      batch.block(0, 0, 0, 1, 1, 1, 0xffffff, material, 0, 0, 0, geo)
    }
  }
}

// Nested display frames (stall, shelf, product) flatten directly into the
// room batch, not a scene-graph node or draw call per piece of merchandise.
export class Shop extends Batch {
  x = 0
  z = 0
  yaw = 0
  press = new Press()
  ticks: ((time: number) => void)[] = []
  at({ x, z, yaw }: { x: number; z: number; yaw: number }) {
    const b = new Shop(this.parent)
    ;[b.x, b.z] = this.point(x, z)
    b.yaw = this.yaw + yaw
    b.batches = this.batches
    b.press = this.press
    b.ticks = this.ticks
    return b
  }
  point(x: number, z: number) {
    return localPoint(this.x, this.z, this.yaw, x, z)
  }
  override block(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: Color,
    m: T.Material = solid,
    yaw = 0,
    pitch = 0,
    roll = 0,
    g: T.BufferGeometry = cube,
  ) {
    const [u, v] = this.point(x, z)
    super.block(u, y, v, w, h, d, color, m, yaw + this.yaw, pitch, roll, g)
  }
  override pipe(
    x: number,
    y: number,
    z: number,
    X: number,
    Y: number,
    Z: number,
    d: number,
    color: Color,
    m: T.Material = solid,
    rect = false,
  ) {
    const [u, v] = this.point(x, z),
      [U, V] = this.point(X, Z)
    super.pipe(u, y, v, U, Y, V, d, color, m, rect)
  }
  round(x: number, y: number, z: number, diameter: number, h: number, color: Color, m: T.Material = solid) {
    this.block(x, y, z, diameter, h, diameter, color, m, 0, 0, 0, disk)
  }
  oval(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: Color,
    m: T.Material = solid,
    angle = 0,
  ) {
    this.block(x, y, z, w, h, d, color, m, angle, 0, 0, ball)
  }
  soft(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: Color,
    m: T.Material = solid,
    angle = 0,
    pitch = 0,
  ) {
    this.block(x, y, z, w, h, d, color, m, angle, pitch, 0, chamfer)
  }
  stamp(p: Print, x: number, y: number, z: number, w: number, h: number, yaw = 0, pitch = 0) {
    const corners: number[] = []
    for (const [a, c] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      const [u, v] = this.point(...localPoint(x, z, yaw, (a * w) / 2, ((c * h) / 2) * Math.sin(pitch)))
      corners.push(u, y + ((c * h) / 2) * Math.cos(pitch), v)
    }
    this.press.stamp(p, corners, Math.max(w, h) < smallProp)
  }
  light(x: number, y: number, z: number, w: number, h: number, yaw = 0) {
    this.wall(x, y, z, w, h, yaw, wash)
  }
  // Screens share their playback cadence and material across a room. No
  // uploads while their shop is culled or until the next programme change.
  screen(w: number, h: number, seconds: number, paint: (c: CanvasRenderingContext2D, frame: number) => void) {
    const map = canvas(w, h, () => {})
    const c = map.image.getContext('2d')!
    let frame = -1
    const tick = (t: number) => {
      const next = Math.floor(t / seconds)
      if (frame === next) return
      frame = next
      c.save()
      paint(c, frame)
      c.restore()
      map.needsUpdate = true
    }
    tick(0)
    this.ticks.push(tick)
    const mat = new T.MeshBasicMaterial({ map, toneMapped: false })
    mat.userData.reactive = 0.8
    return mat
  }
  compile() {
    // Batch the sub-metre stock independently of the shell. Tiny fittings
    // don't need shadow-map passes or submissions from the next district.
    const detail = new T.Group(),
      close = new Batch(detail)
    this.parent.add(detail)
    for (const [key, set] of this.batches) {
      const { geo, mat, matrices, colors } = set
      if (mat === glow) continue
      const small = { geo, mat, matrices: [] as T.Matrix4[], colors: [] as T.Color[] }
      let kept = 0
      for (let i = 0; i < matrices.length; i++) {
        if (matrices[i].getMaxScaleOnAxis() < smallProp) {
          small.matrices.push(matrices[i])
          small.colors.push(colors[i])
        } else {
          matrices[kept] = matrices[i]
          colors[kept++] = colors[i]
        }
      }
      matrices.length = colors.length = kept
      if (!kept) this.batches.delete(key)
      if (small.matrices.length) close.batches.set(key, small)
    }
    this.press.finish(this, close)
    super.finish()
    close.finish()
    for (const m of detail.children) m.castShadow = false
    return detail
  }
}

export function shell(b: Shop, room: Room, wall: number, ceiling: number, frame: number, lintel: number) {
  const { w, h, d, radius } = room
  const plaster = archPlasterMat()
  const pane = archGlass()
  // Raise Apple Umeda & MUJI 2F roof thickness up to y = 5.235 (world 11.235, strictly inside
  // the 5.25 envelope) so it meets grandFront.ts 2F plenum bulkheads (11.240..11.55/11.57)
  // seamlessly and eliminates the 0.39 m ceiling gap!
  const isGfo2f = room.id === 'appleUmeda' || room.id === 'muji'
  const roofDepth = isGfo2f ? 5.235 - (h - 0.163) : 0.16
  if (radius) {
    const shape = new T.Shape(),
      x = w / 2 - 0.14 - radius,
      depth = radius + 0.18
    shape.moveTo(-x, 0.18)
    shape.lineTo(x, 0.18)
    shape.absarc(x, depth, radius, -side, 0, false)
    shape.lineTo(x + radius, d)
    shape.lineTo(-x - radius, d)
    shape.lineTo(-x - radius, depth)
    shape.absarc(-x, depth, radius, pi, pi + side, false)
    const roof = new T.ExtrudeGeometry(shape, { depth: roofDepth, bevelEnabled: false }).rotateX(-side)
    b.block(0, h - 0.163, 0, 1, 1, 1, ceiling, plaster, 0, 0, 0, roof)
  } else b.block(0, h - 0.163 + roofDepth / 2, -d / 2, w - 0.064, roofDepth, d - 0.032, ceiling, plaster)
  for (const f of room.walls) {
    const p = b.at(f)
    p.block(0, h / 2, 0, f.w, h - 0.01, f.d, wall, plaster)
    p.block(0, 0.084, 0.108, f.w, 0.161, 0.016, frame, steel)
  }
  for (const f of room.windows) {
    const p = b.at(f),
      n = Math.ceil(f.w / 2.87)
    p.block(0, h / 2, 0, f.w, h - 0.12, 0.04, ARCH_GLASS_COLOR, pane)
    for (const y of [0.052, h - 0.22]) p.block(0, y, 0, f.w, 0.095, 0.102, frame, steel)
    if (f.w < 1) continue
    for (let i = 0; i <= n; i++) {
      const x = f.w * (i / n - 0.5)
      p.block(x, h / 2, 0, 0.05, h - 0.066, 0.11, frame, steel)
      for (const h of [0.24, 2.71]) p.block(x, h, 0.062, 0.122, 0.056, 0.019, 0xbecac7, steel)
    }
  }
  for (const f of room.doors) {
    const p = b.at(f)
    for (const s of [-1, 1]) {
      const x = s * (f.w * 0.5 + 0.055)
      p.block(x, h / 2, 0, 0.11, h - 0.02, 0.18, frame, steel)
      p.block(x + s * 0.13, 1.07, 0.146, 0.038, 0.78, 0.038, 0xd1c7b4, steel)
      for (const Y of [0.78, 1.37]) p.block(x + s * 0.13, Y, 0.096, 0.035, 0.033, 0.09, frame, steel)
    }
    p.block(0, 0.015, -0.003, f.w, 0.017, 0.32, frame, steel)
    p.block(0, lintel, 0, f.w, 0.067, 0.13, frame, steel)
    p.block(0, lintel - 0.034, 0, f.w - 0.13, 0.032, 0.06, 0xffedcd, glow)
  }
}

export function downlight(b: Shop, x: number, y: number, z: number, diameter = 0.21) {
  b.round(x, y, z, diameter, 0.066, 0x423c36, steel)
  b.round(x, y - 0.034, z, diameter * 0.74, 0.021, 0xfff1ce, glow)
}

export function terminal(b: Shop, x: number, y: number, z: number, face: Print) {
  b.soft(x, y + 0.023, z, 0.29, 0.035, 0.23, 0x2d2928, steel)
  b.block(x, y + 0.116, z - 0.028, 0.063, 0.19, 0.062, 0x464446, steel)
  b.soft(x, y + 0.247, z, 0.365, 0.234, 0.052, 0x231f22, steel)
  b.stamp(face, x, y + 0.247, z + 0.028, 0.331, 0.198)
  b.block(x + 0.325, y + 0.061, z, 0.158, 0.122, 0.21, 0xc6c2b9, glaze)
  b.block(x + 0.325, y + 0.122, z + 0.007, 0.112, 0.008, 0.02, 0x393636)
  b.block(x + 0.325, y + 0.151, z + 0.012, 0.088, 0.064, 0.005, 0xfff9e6, solid, 0, -0.14)
  contact(b, x, y - 0.018, z, 0.61, 0.41)
}

export function ledge(b: Shop, x: number, y: number, z: number, w: number, d: number, color: Color) {
  b.block(x, y - 0.04, z, w, 0.08, d, color, wood)
  b.block(x, y - 0.083, z + d * 0.36, w - 0.12, 0.017, 0.047, 0xffe1ac, glow)
}
