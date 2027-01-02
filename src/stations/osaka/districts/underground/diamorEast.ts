import * as T from 'three'
import { Batch, canvas, glow, label, random, solid, steel, warm } from '../../../../core/art.ts'
import { localPoint, type Point } from '../../../../core/world.ts'
import { pi, print, Shop, side } from '../interiors/interiorArt.ts'
import {
  fashionableEnd,
  fashionableHalfWidth,
  fashionableStart,
  kokuminFootprint,
  pierreHermeFootprint,
  snowTreeU,
  venchiFootprint,
} from './diamorEastLayout.ts'
import { umedaHangingSign } from '../../signage/index.ts'
import { ramps } from '../../layout.ts'
import { addWellCollar, archPlasterMat } from '../../station/plenumKit.ts'
import { ARCH_GLASS_COLOR, archGlass } from '../../station/portalKit.ts'
import { oscRetailPbr } from '../oscSharedArt.ts'
import { jrPbr } from '../../station/jrPbrPalette.ts'

const limestone = 0xe8decb
const bronze = 0x7c6145
const gold = 0xc9a566

function ringCentroid(ring: Point[]): Point {
  let sx = 0,
    sz = 0
  for (const [x, z] of ring) {
    sx += x
    sz += z
  }
  return [sx / ring.length, sz / ring.length]
}

function insetRing(ring: Point[], d: number): Point[] {
  const [cx, cz] = ringCentroid(ring)
  return ring.map(([x, z]) => {
    const dx = cx - x,
      dz = cz - z
    const len = Math.hypot(dx, dz) || 1
    return [x + (dx / len) * d, z + (dz / len) * d]
  })
}

function slabGeo(ring: Point[], down = false) {
  const shape = new T.Shape(ring.map(([x, z]) => new T.Vector2(x, down ? z : -z)))
  return new T.ShapeGeometry(shape)
}

type CornerSpec = {
  ring: Point[]
  showcases: readonly number[]
  floorColor: number
  wallColor: number
  fasciaColor: number
  plinthColor: number
  mullionColor: number
  ceilingGlow: number
  sign: (w: number, h: number) => ReturnType<typeof print>
}

function buildCornerShell(b: Shop, spec: CornerSpec) {
  const { ring, showcases, floorColor, wallColor, fasciaColor, plinthColor, mullionColor, ceilingGlow, sign } = spec
  const [cx, cz] = ringCentroid(ring)
  const inner = insetRing(ring, 0.06)
  const plaster = archPlasterMat()
  const lowIron = archGlass()
  const { honedMarble } = jrPbr()
  const floor = slabGeo(inner, false)
  b.block(0, 0.025, 0, 1, 1, 1, floorColor, honedMarble, 0, -side, 0, floor)
  const ceil = slabGeo(inner, true)
  b.block(0, 3.96, 0, 1, 1, 1, ceilingGlow, glow, 0, side, 0, ceil)
  const roof = slabGeo(inner, false)
  b.block(0, 4.14, 0, 1, 1, 1, limestone, plaster, 0, -side, 0, roof)

  for (let i = 0; i < ring.length; i++) {
    const [ax, az] = ring[i]
    const [bx, bz] = ring[(i + 1) % ring.length]
    const len = Math.hypot(bx - ax, bz - az)
    const mx = (ax + bx) * 0.5,
      mz = (az + bz) * 0.5
    let nx = -(bz - az) / len,
      nz = (bx - ax) / len
    if ((mx - cx) * nx + (mz - cz) * nz < 0) {
      nx = -nx
      nz = -nz
    }
    const yaw = Math.atan2(nx, nz)
    const q = b.at({ x: mx, z: mz, yaw })
    const w = Math.max(0.4, len - 0.08)

    if (showcases.includes(i)) {
      // Floor-to-ceiling crystal-clear display glazing, recessed strictly inside the footprint edge.
      q.block(0, 0.13, -0.09, w, 0.26, 0.14, plinthColor, steel)
      q.block(0, 1.72, -0.08, w - 0.06, 2.94, 0.02, ARCH_GLASS_COLOR, lowIron)
      q.block(0, 3.19, -0.08, w - 0.04, 0.045, 0.06, warm, glow)
      q.block(0, 3.69, -0.1, w, 0.94, 0.16, fasciaColor, plaster)
      q.block(0, 3.22, -0.09, w, 0.055, 0.17, mullionColor, steel)
      q.block(0, 4.13, -0.09, w, 0.055, 0.17, mullionColor, steel)
      // Vertical mullions framing glass bays
      const bays = Math.max(2, Math.round(w / 2.2))
      for (let j = 0; j <= bays; j++) {
        const u = -w * 0.5 + (w * j) / bays
        q.block(u, 1.72, -0.08, 0.065, 2.96, 0.09, mullionColor, steel)
      }
      if (len >= 3.2) {
        const sw = Math.min(w - 0.36, 5.4)
        q.stamp(sign(sw, 0.72), 0, 3.69, -0.014, sw, 0.72)
      }
    } else {
      // Solid full-height architectural wall sealing party/rear edges
      q.block(0, 2.08, -0.11, w, 4.14, 0.18, wallColor, plaster)
      q.block(0, 0.13, -0.11, w, 0.26, 0.19, plinthColor, honedMarble)
      q.block(0, 3.74, -0.11, w, 0.82, 0.19, fasciaColor, plaster)
    }
  }
}

function buildPierreHerme(b: Shop) {
  const fasciaSign = print(768, 136, (c, w, h) => {
    c.fillStyle = '#faf5eb'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#c8a665'
    c.fillRect(0, h - 7, w, 7)
    label(c, 'PIERRE HERMÉ PARIS', w * 0.5, h * 0.36, 46, '#231f1d', 680, 'center', w * 0.9)
    label(c, 'Made in ピエール・エルメ  ·  DIAMOR OSAKA', w * 0.5, h * 0.75, 24, '#8b6d43', 600, 'center', w * 0.9)
  })
  buildCornerShell(b, {
    ring: pierreHermeFootprint,
    // Edges: 0=north(charles&keith), 1=NE bevel(rear), 2=east(market neighbor), 3=south(Market St), 4=SW bevel(Plaza), 5=west(North mouth)
    showcases: [3, 4, 5],
    floorColor: 0xf4ede0,
    wallColor: 0xf5efe3,
    fasciaColor: 0xf7f1e6,
    plinthColor: 0xb99d70,
    mullionColor: 0xc9a86c,
    ceilingGlow: 0xfff7e6,
    sign: () => fasciaSign,
  })

  // Interior macaron & pastry showcase along the south/Market & SW/Plaza view
  const macarons = [0xe85d75, 0x8fb86e, 0xf4d159, 0xb07aa1, 0x70422b, 0xf2b591, 0xf5e5c4]
  const q = b.at({ x: 11.4, z: 242.1, yaw: 0 })
  const { champagneLimestone } = oscRetailPbr()
  const lowIron = archGlass()
  // Refrigerated pastry vitrine
  q.block(0, 0.52, 0.65, 5.4, 1.02, 0.95, 0xffffff, champagneLimestone)
  q.block(0, 1.04, 0.65, 5.46, 0.05, 0.99, gold, steel)
  q.block(0, 1.32, 0.65, 5.36, 0.52, 0.91, ARCH_GLASS_COLOR, lowIron)
  q.block(0, 1.56, 0.65, 5.32, 0.03, 0.14, 0xfff2d2, glow)
  for (let i = 0; i < 16; i++) {
    const x = -2.35 + i * 0.312
    const c = macarons[i % macarons.length]
    q.block(x, 1.12, 0.82, 0.24, 0.08, 0.36, c)
    q.block(x, 1.24, 0.52, 0.24, 0.12, 0.3, macarons[(i + 3) % macarons.length])
  }
  // Angled Plaza showcase counter facing SW toward Circular Plaza
  const p = b.at({ x: 7.45, z: 241.35, yaw: -0.78 })
  p.block(0, 0.52, 0, 2.8, 1.02, 0.88, 0xffffff, champagneLimestone)
  p.block(0, 1.04, 0, 2.85, 0.05, 0.92, gold, steel)
  p.block(0, 1.32, 0, 2.75, 0.52, 0.84, ARCH_GLASS_COLOR, lowIron)
  for (let i = 0; i < 8; i++) {
    p.block(-1.05 + i * 0.3, 1.13, 0.15, 0.22, 0.11, 0.3, macarons[(i + 2) % macarons.length])
  }
  // Rear gift-box display wall & Parisian warm globe pendants
  q.block(-0.5, 1.75, -2.55, 6.2, 3.4, 0.42, 0xefe5d4)
  for (let row = 0; row < 4; row++) {
    const y = 0.85 + row * 0.56
    q.block(-0.5, y, -2.28, 5.8, 0.04, 0.36, 0xcba577)
    q.block(-0.5, y - 0.04, -2.24, 5.6, 0.025, 0.06, 0xffeec9, glow)
    for (let k = 0; k < 11; k++) {
      const col = [0xf7e6c4, 0xe8a0a8, 0xd4b678, 0xf6f0e4][(row + k) % 4]
      q.block(-3.0 + k * 0.5, y + 0.14, -2.26, 0.36, 0.24, 0.26, col)
    }
  }
  for (const [px, pz] of [
    [8.2, 241.2],
    [10.4, 242.5],
    [12.6, 242.5],
    [14.2, 242.5],
  ]) {
    b.block(px, 3.25, pz, 0.022, 1.35, 0.022, gold, steel)
    b.oval(px, 2.52, pz, 0.24, 0.24, 0.24, 0xffebc2, glow)
  }
}

function buildVenchi(b: Shop) {
  const fasciaSign = print(768, 136, (c, w, h) => {
    c.fillStyle = '#2d1911'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#d3a655'
    c.fillRect(0, 0, w, 6)
    c.fillRect(0, h - 6, w, 6)
    label(c, 'Venchi  1878', w * 0.5, h * 0.39, 50, '#f7e5be', 700, 'center', w * 0.88)
    label(c, 'CHOCOGELATERIA  ITALIANA  ·  DIAMOR OSAKA', w * 0.5, h * 0.77, 23, '#d7b36b', 620, 'center', w * 0.9)
  })
  buildCornerShell(b, {
    ring: venchiFootprint,
    // Edges: 0=north(Market St), 1=east(Krispy Kreme neighbor), 2=south(rear), 3=SW bevel(Variety mouth), 4=NW bevel(Plaza)
    showcases: [0, 3, 4],
    floorColor: 0xeadbc5,
    wallColor: 0x3b2318,
    fasciaColor: 0x2d1911,
    plinthColor: 0x45281a,
    mullionColor: 0xc99c52,
    ceilingGlow: 0xfff0d4,
    sign: () => fasciaSign,
  })

  // Iconic Pick & Mix jewel-toned chocolate cube wall visible through Market St glazing
  const foils = [0xe3b549, 0xb82d38, 0x1d7b54, 0x298ea8, 0x7b4a8c, 0xc76f3b]
  const pick = b.at({ x: 20.1, z: 259.6, yaw: 0 })
  pick.block(0, 1.85, 2.65, 5.8, 3.6, 0.45, 0x341e14)
  for (let row = 0; row < 5; row++) {
    const y = 0.85 + row * 0.44
    pick.block(0, y, 2.34, 5.4, 0.035, 0.34, gold, steel)
    for (let col = 0; col < 12; col++) {
      const c = foils[(row * 5 + col) % foils.length]
      pick.block(-2.42 + col * 0.44, y + 0.17, 2.34, 0.34, 0.28, 0.28, c)
    }
  }
  // Signature flowing chocolate waterfall feature panel inside the east rear wall
  b.block(23.25, 1.85, 259.2, 0.38, 3.5, 2.6, 0x26140d)
  for (let j = 0; j < 7; j++) {
    b.block(23.02, 1.85, 258.15 + j * 0.35, 0.09, 3.1, 0.24, j % 2 ? 0x572d19 : 0x432112, steel)
  }
  b.block(23.0, 3.45, 259.2, 0.12, 0.07, 2.4, 0xffdda0, glow)

  // Gelato pozzetti & waffle-cone counter facing Circular Plaza & Variety Street
  const { travertine, walnut } = oscRetailPbr()
  const lowIron = archGlass()
  const gel = b.at({ x: 16.9, z: 259.1, yaw: 0.55 })
  gel.block(0, 0.52, 0, 4.1, 1.02, 1.05, 0xffffff, walnut)
  gel.block(0, 1.05, 0, 4.16, 0.06, 1.1, 0xffffff, travertine)
  gel.block(0, 1.32, -0.34, 4.05, 0.48, 0.05, ARCH_GLASS_COLOR, lowIron)
  for (let i = 0; i < 8; i++) {
    gel.round(-1.55 + i * 0.44, 1.1, 0.14, 0.26, 0.05, 0xcfd3d6, steel)
  }
  for (const [gx, gz] of [
    [15.8, 258.5],
    [17.8, 258.3],
    [19.8, 258.3],
    [21.6, 258.3],
  ]) {
    b.block(gx, 3.22, gz, 0.022, 1.38, 0.022, gold, steel)
    b.oval(gx, 2.48, gz, 0.26, 0.26, 0.26, 0xffe2a8, glow)
  }
}

function buildKokumin(b: Shop) {
  const fasciaSign = print(896, 144, (c, w, h) => {
    c.fillStyle = '#124894'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#c82832'
    c.fillRect(0, h - 10, w, 10)
    // Green pharmacy TAX FREE badge on the right
    c.fillStyle = '#14824f'
    c.fillRect(w * 0.78, h * 0.14, w * 0.19, h * 0.66)
    label(c, '薬 · TAX FREE', w * 0.875, h * 0.47, 24, '#ffffff', 760, 'center', w * 0.17)
    label(c, 'コクミン   KoKuMiN', w * 0.4, h * 0.39, 52, '#ffffff', 800, 'center', w * 0.7)
    label(c, 'DRUG & COSMETICS  ·  DIAMOR OSAKA', w * 0.4, h * 0.75, 24, '#d9e9ff', 620, 'center', w * 0.7)
  })
  buildCornerShell(b, {
    ring: kokuminFootprint,
    // Edges: 0=north(Circular Plaza), 1=east(Variety St mouth), 2=south(rear), 3=west(facing Casual edge)
    showcases: [0, 1],
    floorColor: 0xf4f6f9,
    wallColor: 0xeae5db,
    fasciaColor: 0x124894,
    plinthColor: 0x26446b,
    mullionColor: 0xd6dce2,
    ceilingGlow: 0xf4fbff,
    sign: () => fasciaSign,
  })

  // Bright pharmacy & cosmetics gondola aisles visible through north & east glass
  const packs = [0xe85b6f, 0x3b8ec4, 0xf2cf5c, 0x56a878, 0xf7f7f7, 0xd888b2]
  for (let row = 0; row < 3; row++) {
    const z = 270.4 + row * 2.55
    const xLen = 6.8 + row * 0.8
    const cx = -1.6 + row * 0.45
    b.block(cx, 0.92, z, xLen, 1.82, 0.72, 0xf2f4f7)
    b.block(cx, 1.85, z, xLen, 0.07, 0.76, row === 0 ? 0xc82832 : 0x124894)
    for (let shelf = 0; shelf < 4; shelf++) {
      const sy = 0.36 + shelf * 0.37
      for (let k = 0; k < 14; k++) {
        const px = cx - xLen * 0.44 + (xLen * 0.88 * k) / 13
        const col = packs[(row * 7 + shelf * 3 + k) % packs.length]
        b.block(px, sy + 0.11, z - 0.38, 0.32, 0.2, 0.14, col)
        b.block(px, sy + 0.11, z + 0.38, 0.32, 0.2, 0.14, packs[(k + shelf) % packs.length])
      }
    }
  }
  // Illuminated beauty/cosmetics header strip inside the north front bay
  b.block(-1.9, 3.65, 270.0, 7.6, 0.06, 0.28, 0xf5fbff, glow)
  b.block(-1.1, 3.65, 273.5, 8.2, 0.06, 0.28, 0xf5fbff, glow)
}

export function eastCorners(g: T.Group) {
  const b = new Shop(g)
  buildPierreHerme(b)
  buildVenchi(b)
  buildKokumin(b)
  // Seal remaining DIAMOR B1→1F street stairwells (D-31 west & south Ekimae stairs) cleanly up to 0.00
  const { brushedBronze, travertine } = oscRetailPbr()
  const plaster = archPlasterMat()
  for (const r of ramps) {
    if (r.from.y !== -6 || r.to.y !== 0) continue
    const isD31 = Math.abs(r.from.x + 42.9) < 2 && Math.abs(r.from.z - 254.7) < 2
    const isSouthConnector =
      (Math.abs(r.from.x + 43.0) < 2 && Math.abs(r.from.z - 332.4) < 2) ||
      (Math.abs(r.from.x - 20.3) < 2 && Math.abs(r.from.z - 348.7) < 2)
    if (!isD31 && !isSouthConnector) continue
    const yaw = Math.atan2(r.dx, r.dz)
    addWellCollar(b, {
      x0: -(r.w + 0.1),
      x1: r.w + 0.1,
      z0: -0.72,
      z1: r.length + 0.32,
      yLo: 4.12,
      yHi: 5.995,
      outset: 0.02,
      thickness: 0.16,
      wallColor: 0xffffff,
      trimColor: 0xffffff,
      wallMaterial: travertine,
      trimMaterial: brushedBronze,
      origin: { x: r.from.x, z: r.from.z, yaw },
    })
    const spanW = 2 * (r.w + 0.13)
    const [nx, nz] = localPoint(r.from.x, r.from.z, yaw, 0, -0.4)
    b.block(nx, 5.955, nz, spanW, 0.05, 0.68, 0xf0e9dc, plaster, yaw)
    const [sx, sz] = localPoint(r.from.x, r.from.z, yaw, 0, r.length + 0.2)
    b.block(sx, 5.955, sz, spanW, 0.05, 0.28, 0xf0e9dc, plaster, yaw)
  }
  b.compile()
}

// Milanese Galleria mosaic floor medallion for Fashionable Street
export function galleriaMosaic() {
  const map = canvas(512, 512, (c) => {
    const rand = random(4219)
    c.fillStyle = '#ddd2bf'
    c.fillRect(0, 0, 512, 512)
    c.translate(256, 256)
    // Octagonal outer stone border
    const drawOct = (r: number, fill: string, stroke?: string, lw = 3) => {
      c.beginPath()
      for (let i = 0; i < 8; i++) {
        const a = (i * pi) / 4 + pi / 8
        const x = r * Math.cos(a),
          y = r * Math.sin(a)
        if (i === 0) c.moveTo(x, y)
        else c.lineTo(x, y)
      }
      c.closePath()
      c.fillStyle = fill
      c.fill()
      if (stroke) {
        c.strokeStyle = stroke
        c.lineWidth = lw
        c.stroke()
      }
    }
    drawOct(242, '#494742')
    drawOct(222, '#efe5d2')
    drawOct(202, '#a8674b')
    drawOct(186, '#f4ebd9')
    // Eight-point Milanese compass star
    for (let i = 0; i < 8; i++) {
      c.save()
      c.rotate((i * pi) / 4)
      c.fillStyle = i % 2 ? '#4a5d54' : '#9c5d42'
      c.beginPath()
      c.moveTo(0, -162)
      c.lineTo(24, -42)
      c.lineTo(0, -18)
      c.lineTo(-24, -42)
      c.closePath()
      c.fill()
      c.restore()
    }
    drawOct(56, '#c7a467')
    drawOct(36, '#f7f0e2')
    // Subtle mosaic tesserae grain
    for (let i = 0; i < 1800; i++) {
      c.fillStyle = i % 2 ? '#ffffff1a' : '#3a342c16'
      c.fillRect((rand() - 0.5) * 480, (rand() - 0.5) * 480, 4, 4)
    }
  })
  map.anisotropy = 8
  return new T.MeshStandardMaterial({ map, roughness: 0.36, metalness: 0.05 })
}

// Dusk-lit daylight skylight glass material (18:18 winter twilight overhead)
export function skylightGlass() {
  const map = canvas(512, 256, (c) => {
    const grad = c.createLinearGradient(0, 0, 0, 256)
    grad.addColorStop(0, '#c2dcf0')
    grad.addColorStop(0.45, '#9ec2df')
    grad.addColorStop(1, '#799ec2')
    c.fillStyle = grad
    c.fillRect(0, 0, 512, 256)
    // Delicate structural mullion grid
    c.strokeStyle = '#eef4f8'
    c.lineWidth = 4
    for (let x = 0; x <= 512; x += 64) {
      c.beginPath()
      c.moveTo(x, 0)
      c.lineTo(x, 256)
      c.stroke()
    }
    c.lineWidth = 3
    for (let y = 0; y <= 256; y += 64) {
      c.beginPath()
      c.moveTo(0, y)
      c.lineTo(512, y)
      c.stroke()
    }
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  return new T.MeshBasicMaterial({ map, toneMapped: false })
}

// Rebuilt Fashionable Street Daylight Skylight Gallery (采光廊, Milan Galleria motif).
export function fashionableGallery(g: T.Group) {
  const b = new Batch(g)
  const mosaicMat = galleriaMosaic()
  const skyMat = skylightGlass()
  const { brushedBronze, champagneLimestone, travertine } = oscRetailPbr()
  const { flamedGranite, honedMarble } = jrPbr()
  const mosaicGeo = new T.PlaneGeometry(3.6, 3.6)
  const span = fashionableEnd - fashionableStart
  const midU = (fashionableStart + fashionableEnd) * 0.5
  const hw = fashionableHalfWidth
  const springY = 4.16
  const riseY = 1.24

  // 1. Milanese floor runner borders & inlaid Galleria mosaic medallions
  for (const s of [-1, 1]) {
    b.block(midU, 0.015, s * 4.02, span, 0.018, 0.13, 0x766454, flamedGranite)
    b.block(midU, 0.017, s * 3.84, span, 0.018, 0.16, 0xc97e5a, honedMarble)
    b.block(midU, 0.016, s * 3.66, span, 0.018, 0.12, 0x3b594e, steel)
  }
  for (const u of [28, 44, 60, 76, 108, 124]) {
    b.block(u, 0.022, 0, 1, 1, 1, 0xffffff, mosaicMat, 0, -side, 0, mosaicGeo)
  }

  // 2. Continuous Italian travertine upper entablature cornices (above 4.14 m shopfront fascias), warm cove strips
  for (const s of [-1, 1]) {
    b.block(midU, 4.25, s * 4.55, span, 0.24, 0.86, 0xffffff, travertine)
    b.block(midU, 4.15, s * 4.2, span, 0.06, 0.18, 0xffffff, champagneLimestone)
    b.block(midU, 4.18, s * 4.12, span, 0.048, 0.07, 0xffecc6, glow)
  }

  // 3. Arched glass-and-steel Galleria skylight barrel vault (u = 14..142, y = 4.16..5.40)
  //    Segmented per 4.5 m bay so skylight glass mullions stay crisp with zero 128 m UV stretch.
  const segs = 8
  const bayPitch = 4.5
  const bays = Math.round(span / bayPitch)
  const segW = span / bays
  for (let k = 0; k < segs; k++) {
    const a0 = -side + (pi * k) / segs
    const a1 = -side + (pi * (k + 1)) / segs
    const z0 = hw * Math.sin(a0),
      y0 = springY + riseY * Math.cos(a0)
    // Longitudinal ivory-white steel purlin along segment seam
    if (k > 0) b.block(midU, y0, z0, span, 0.075, 0.075, 0xede7db, steel)
  }
  // Central apex skylight ridge beam
  b.block(midU, springY + riseY - 0.02, 0, span, 0.11, 0.14, 0xede7db, steel)

  // Transverse arched ivory-steel Galleria ribs & metric skylight glass bays + cornice downlights + pendant globe lanterns
  for (let i = 0; i <= bays; i++) {
    const u = fashionableStart + segW * i
    const um = u + segW * 0.5
    for (let k = 0; k < segs; k++) {
      const a0 = -side + (pi * k) / segs
      const a1 = -side + (pi * (k + 1)) / segs
      const z0 = hw * Math.sin(a0),
        y0 = springY + riseY * Math.cos(a0)
      const z1 = hw * Math.sin(a1),
        y1 = springY + riseY * Math.cos(a1)
      b.pipe(u, y0 - 0.03, z0, u, y1 - 0.03, z1, 0.09, 0xede7db, steel, true)
      if (i < bays) {
        const cz = (z0 + z1) * 0.5,
          cy = (y0 + y1) * 0.5
        const chord = Math.hypot(z1 - z0, y1 - y0)
        const tilt = -Math.atan2(y1 - y0, z1 - z0)
        b.block(um, cy + 0.04, cz, segW - 0.02, 0.04, chord + 0.02, 0xffffff, skyMat, 0, tilt, 0)
      }
    }
    if (i < bays) {
      for (const s of [-1, 1]) {
        b.dot(um, 4.12, s * 4.55, 0.16, 0.045, 0.16, 0xfff0ce, glow, true)
      }
      // Graceful Galleria pendant globe lanterns suspended from cornice (clear of shop fascias)
      if (i % 2 === 1 && (um < 75 || um > 103)) {
        for (const s of [-1, 1]) {
          b.pipe(um, 4.12, s * 4.16, um, 3.84, s * 4.16, 0.028, bronze, steel)
          b.dot(um, 3.74, s * 4.16, 0.21, 0.23, 0.21, 0xffe4b0, glow)
        }
      }
    }
  }

  // 4. Arched Italian travertine end gables & perimeter gallery-well plenum collar sealing B1→1F
  for (const endU of [fashionableStart, fashionableEnd]) {
    for (let k = 0; k < segs; k++) {
      const a = -side + (pi * (k + 0.5)) / segs
      const z = hw * Math.sin(a)
      const topY = springY + riseY * Math.cos(a)
      const h = Math.max(0.12, topY - 4.12)
      b.block(endU, 4.12 + h * 0.5, z, 0.14, h, (hw * 2) / segs + 0.06, 0xffffff, travertine)
    }
  }
  addWellCollar(b, {
    x0: fashionableStart,
    x1: fashionableEnd,
    z0: -hw,
    z1: hw,
    yLo: 4.24,
    yHi: 5.995,
    outset: 0.04,
    thickness: 0.14,
    wallColor: 0xffffff,
    trimColor: 0xffffff,
    wallMaterial: travertine,
    trimMaterial: brushedBronze,
  })

  // 5. Fashionable Street hanging directory sign (suspended cleanly from apex ridge beam)
  umedaHangingSign(b, {
    x: 23,
    y: 3.22,
    z: 0,
    w: 4.85,
    h: 0.8,
    rot: -side,
    ceilingY: springY + riseY - 0.02,
    theme: 'diamor',
    front: { jp: 'ファッショナブルストリート', en: 'Fashionable Street · DIAMOR OSAKA', arrow: 'up' },
    back: {
      jp: '円形広場・JR大阪駅',
      en: 'Circular Plaza / JR Osaka Sta.',
      badges: ['JR'],
      arrow: 'up',
    },
  })

  // 6. DIAMOR Snow Fantasy 2026 ("Wonder Christmas", 11.13–12.25) main tree & snowfall
  const tu = snowTreeU
  const cone = (rTop: number, rBot: number, h: number) => new T.CylinderGeometry(rTop, rBot, h, 16)
  // Tiered ivory marble, crimson velvet & brushed-gold podium inside the 1.44 m fixture ring
  b.dot(tu, 0.09, 0, 2.74, 0.18, 2.74, 0xf2eadb, solid, true)
  b.dot(tu, 0.19, 0, 2.78, 0.036, 2.78, gold, steel, true)
  b.dot(tu, 0.24, 0, 2.66, 0.032, 2.66, 0xffe8b0, glow, true)
  b.dot(tu, 0.34, 0, 2.48, 0.22, 2.48, 0x8c2435, solid, true)
  b.dot(tu, 0.46, 0, 2.54, 0.04, 2.54, 0xe8c474, steel, true)
  // Wrapped Wonder Christmas gift parcels & brass perimeter stanchions around the base
  const gifts: [number, number, number, number, number, number][] = [
    [-0.78, 0.56, 0.42, 0.36, 0.32, 0xb82e41],
    [-0.56, 0.72, -0.52, 0.44, 0.38, 0x1c5c43],
    [0.64, 0.68, 0.52, 0.38, 0.34, 0xd8b164],
    [0.74, 0.54, -0.44, 0.34, 0.3, 0xf4ece0],
    [0.12, 0.78, 0.74, 0.32, 0.28, 0x8c2435],
    [-0.18, 0.62, -0.78, 0.36, 0.3, 0x2a4f78],
  ]
  for (const [gx, gz, gw, gh, gd, col] of gifts) {
    b.block(tu + gx, 0.48 + gh * 0.5, gz, gw, gh, gd, col)
    b.block(tu + gx, 0.48 + gh * 0.5, gz, gw + 0.018, gh + 0.016, 0.045, 0xf2d58a, steel)
    b.block(tu + gx, 0.48 + gh * 0.5, gz, 0.045, gh + 0.016, gd + 0.018, 0xf2d58a, steel)
  }
  // Event plaque facing Circular Plaza (-u approach)
  const plaqueMat = new T.MeshBasicMaterial({
    toneMapped: false,
    map: canvas(512, 192, (c) => {
      c.fillStyle = '#183f32'
      c.fillRect(0, 0, 512, 192)
      c.strokeStyle = '#e8c474'
      c.lineWidth = 6
      c.strokeRect(8, 8, 496, 176)
      label(c, 'Diamor Snow Fantasy 2026', 256, 52, 34, '#f5d98e', 740, 'center', 460)
      label(c, 'Wonder Christmas   11.13 – 12.25', 256, 108, 26, '#fffaf0', 640, 'center', 460)
      label(c, 'ファッショナブルストリート · DIAMOR OSAKA', 256, 152, 20, '#d8e6dc', 580, 'center', 460)
    }),
  })
  b.block(tu - 1.29, 0.34, 0, 0.045, 0.34, 0.88, gold, steel)
  b.wall(tu - 1.32, 0.34, 0, 0.82, 0.3, -side, plaqueMat)
  b.block(tu + 1.29, 0.34, 0, 0.045, 0.34, 0.88, gold, steel)
  b.wall(tu + 1.32, 0.34, 0, 0.82, 0.3, side, plaqueMat)

  // Sculpted 9-tier spruce Christmas tree rising to y = 4.96 m under the 5.40 m skylight
  b.dot(tu, 0.82, 0, 0.34, 0.72, 0.34, 0x4b3424, solid, true)
  const rand = random(20261215)
  const ornaments = [0xd42d3f, 0xf3d47d, 0xfaf7ef, 0x288464, 0xe89c4a]
  for (let tier = 0; tier < 9; tier++) {
    const f = tier / 8
    const yBase = 0.92 + tier * 0.42
    const h = 0.66 - f * 0.14
    const rBot = 1.22 * (1 - f * 0.78)
    const rTop = Math.max(0.06, rBot * 0.32)
    const shade = tier % 2 ? 0x1a4b38 : 0x143d2d
    b.block(tu, yBase + h * 0.5, 0, 1, 1, 1, shade, solid, tier * 0.35, 0, 0, cone(rTop, rBot, h))
    // Subtle frosted snow highlight rim at the upper collar of each tier
    b.block(
      tu,
      yBase + h * 0.76,
      0,
      1,
      1,
      1,
      0xdce9f2,
      solid,
      tier * 0.35,
      0,
      0,
      cone(rTop * 1.02, rBot * 0.62, h * 0.24),
    )
    // Spiral warm golden fairy lights & jewel ornaments around each tier
    const ringCount = Math.max(6, Math.round(18 - tier * 1.3))
    for (let k = 0; k < ringCount; k++) {
      const a = (k * pi * 2) / ringCount + tier * 0.42
      const r = rBot * 0.88
      const oy = yBase + 0.12 + ((k % 3) * 0.09)
      const ox = tu + Math.cos(a) * r
      const oz = Math.sin(a) * r
      if (k % 2 === 0) {
        b.dot(ox, oy, oz, 0.058, 0.058, 0.058, 0xffeaa8, glow)
      } else {
        b.dot(ox, oy, oz, 0.095, 0.095, 0.095, ornaments[(tier * 3 + k) % ornaments.length], steel)
      }
    }
  }
  // Radiant golden star finial at apex (y = 4.96 m, clear of 5.40 m skylight apex)
  b.block(tu, 4.95, 0, 0.07, 0.42, 0.07, 0xfff0b2, glow)
  b.block(tu, 4.95, 0, 0.42, 0.07, 0.07, 0xfff0b2, glow)
  b.block(tu, 4.95, 0, 0.07, 0.07, 0.42, 0xfff0b2, glow)
  b.block(tu, 4.95, 0, 0.28, 0.28, 0.06, 0xffdc78, glow, 0, 0, pi * 0.25)
  b.block(tu, 4.95, 0, 0.06, 0.28, 0.28, 0xffdc78, glow, 0, pi * 0.25, 0)
  b.dot(tu, 4.95, 0, 0.22, 0.22, 0.22, 0xfff7d6, glow)

  b.finish()

  // Single-draw-call animated snowfall particles drifting gently under the skylight
  const flakeCount = 88
  const flakeGeo = new T.OctahedronGeometry(0.028, 0)
  const flakeMat = new T.MeshBasicMaterial({
    color: 0xf4fbff,
    transparent: true,
    opacity: 0.86,
    depthWrite: false,
    toneMapped: false,
  })
  const flakes = new T.InstancedMesh(flakeGeo, flakeMat, flakeCount)
  flakes.name = 'Snow Fantasy flakes'
  flakes.frustumCulled = false
  const seeds = Array.from({ length: flakeCount }, () => ({
    u: tu + (rand() - 0.5) * 14.5,
    z: (rand() - 0.5) * 6.4,
    phase: rand(),
    speed: 0.11 + rand() * 0.08,
    drift: (rand() - 0.5) * 0.45,
    scale: 0.65 + rand() * 0.75,
  }))
  const dummy = new T.Matrix4()
  const pos = new T.Vector3()
  const quat = new T.Quaternion()
  const scl = new T.Vector3()
  function updateSnow(time: number) {
    if (!g.visible) return
    for (let i = 0; i < flakeCount; i++) {
      const f = seeds[i]
      const cycle = (f.phase + time * f.speed) % 1
      const y = 5.08 - cycle * 4.92
      const sway = Math.sin(time * 0.9 + f.phase * 12) * 0.22
      const fade = cycle < 0.08 ? cycle / 0.08 : cycle > 0.9 ? (1 - cycle) / 0.1 : 1
      const s = f.scale * Math.max(0.05, fade)
      pos.set(f.u + sway * f.drift, y, f.z + Math.cos(time * 0.7 + f.phase * 10) * 0.18)
      scl.set(s, s, s)
      dummy.compose(pos, quat, scl)
      flakes.setMatrixAt(i, dummy)
    }
    flakes.instanceMatrix.needsUpdate = true
  }
  g.add(flakes)
  updateSnow(0)
  return updateSnow
}
