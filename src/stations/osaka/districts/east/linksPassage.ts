import * as T from 'three'
import { glow, label, steel } from '../../../../core/art.ts'
import { localPoint, type Pos } from '../../../../core/world.ts'
import { cPiers, linksC, linksEdges, shopLine } from './linksLayout.ts'
import { Shop, downlight, pi, print, side } from '../interiors/interiorArt.ts'
import { linksChannel } from './linksMedia.ts'
import { linksNorth } from './linksNorth.ts'
import { drawArrow, drawOperatorBadge } from '../../signage/index.ts'
import { addPlenumBulkhead, addWellCollar, archPlasterMat } from '../../station/plenumKit.ts'
import { jrPbr } from '../../station/jrPbrPalette.ts'
import { oscRetailPbr } from '../oscSharedArt.ts'

const ebony = 0x282627
const warm = 0xffedc8
const trim = 0xb4ad9f
const white = 0xf4efe7

const jr = print(904, 163, (c, w, h) => {
  c.fillStyle = '#fffdf9'
  c.fillRect(0, 0, w, h)
  drawArrow(c, 46, 82, 68, 'up', '#1b1d20')
  drawOperatorBadge(c, 134, 82, 92, 'JR')
  drawOperatorBadge(c, 348, 82, 92, 'M16')
  label(c, 'JR線', 194, 67, 36, '#252323', 680, 'left', 95)
  label(c, 'JR Lines', 194, 108, 22, '#282425', 560, 'left', 99)
  label(c, '御堂筋線', 407, 64, 33, '#272423', 670, 'left', 134)
  label(c, 'Midosuji Line', 407, 107, 21, '#272423', 520, 'left', 136)
  label(c, 'ヨドバシカメラ', 566, 51, 39, '#b62725', 830, 'left', 303)
  label(c, 'オイシイもの横丁', 566, 109, 34, '#272423', 710, 'left', 300)
})
const north = print(912, 154, (c, w, h) => {
  c.fillStyle = '#fffef9'
  c.fillRect(0, 0, w, h)
  drawArrow(c, 50, 77, 68, 'up', '#1b1d20')
  label(c, 'ホテル阪急レスパイア大阪', 106, 53, 49, '#242320', 650, 'left', 760)
  label(c, 'Hotel Hankyu RESPIRE OSAKA', 106, 113, 31, '#262729', 570, 'left', 746)
})
const winter = print(216, 332, (c, w, h) => {
  c.fillStyle = '#581c18'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#b94b32'
  c.beginPath()
  c.arc(109, 177, 99, 0, pi * 2)
  c.fill()
  label(c, '冬のごちそう', 108, 40, 32, '#fff9ce', 730, 'center', 187)
  for (let k = 0; k < 8; k++) {
    c.fillStyle = k % 3 ? '#ddae73' : '#678558'
    c.beginPath()
    c.ellipse(100 + 58 * Math.cos(0.7 * k), 174 + 61 * Math.sin(0.77 * k), 32, 15, k * 0.8, 0, pi * 2)
    c.fill()
  }
  label(c, 'LINKS  B1F', 108, 300, 27, '#fff5e3', 780, 'center')
})

function columns(b: Shop, y: number, ad: T.Material) {
  const pbr = oscRetailPbr()
  const { flamedGranite } = jrPbr()
  for (const { u, v, sides, y: level } of cPiers) {
    if (level !== y) continue
    const p = b.at({ x: u, z: v, yaw: 0 })
    p.block(0, 1.936, 0, 1.419, 3.676, 1.326, 0x9a9690, flamedGranite)
    for (const d of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const h = 0.917 + i * 1.134
        p.block(0, h, d * 0.651, 1.387, 1.123, 0.071, 0xd8d6d2, flamedGranite)
        p.block(d * 0.692, h, 0, 0.066, 1.117, 1.276, 0xd8d6d2, flamedGranite)
      }
      p.block(d * 0.663, 2.073, 0.674, 0.026, 3.184, 0.068, 0xffffff, pbr.darkCharcoalFrame)
    }
    for (const d of sides) {
      const panel = p.at({ x: 0, z: 0, yaw: d * side })
      panel.block(0, 1.665, 0.756, 0.788, 2.307, 0.106, 0xffffff, pbr.darkCharcoalFrame)
      panel.block(0, 1.665, 0.808, 0.681, 2.201, 0.044, 0xffffff, pbr.darkCharcoalFrame)
      panel.wall(0, 1.665, 0.831, 0.6058, 2 * 1.0756, 0, ad)
      panel.block(0, 1.665, 0.835, 0.611, 0.009, 0.01, 0x232323, steel)
    }
    p.block(0, 0.203, 0, 1.726, 0.388, 1.529, 0xc6c2bc, flamedGranite)
    for (const h of [0.106, 0.336, 0.393])
      p.block(
        0,
        h,
        0,
        1.742,
        0.038,
        1.537,
        0xffffff,
        h === 0.106 ? pbr.darkCharcoalFrame : pbr.brushedAluminum,
      )
    p.block(0, 0.433, 0, 1.677, 0.047, 1.501, 0xd4d0ca, flamedGranite)
    p.stamp(winter, 0.078, 1.537, 0.692, 0.464, 0.696)
    p.block(-0.496, 2.421, 0.728, 0.207, 0.626, 0.065, 0xffffff, pbr.darkCharcoalFrame)
    p.block(-0.496, 2.423, 0.765, 0.178, 0.574, 0.036, warm, glow)
    for (let j = -2; j <= 2; j++) p.block(-0.496 + 0.035 * j, 2.423, 0.793, 0.01, 0.587, 0.018, ebony, steel)
    for (const h of [2.16, 2.706]) p.block(-0.496, h, 0.791, 0.173, 0.016, 0.014, ebony, steel)
  }
}

function passageCeiling(b: Shop, y: number) {
  // Single clean architectural matte-plaster coffered ceiling with strictly disjoint Y/Z
  // tiers (zero duplicate overlapping soffits) and well collars sealing each recessed coffer.
  const pbr = oscRetailPbr()
  const plaster = archPlasterMat()
  const span = 90
  const xStart = -3.6
  const xEnd = xStart + span
  const x = xStart + span * 0.5

  // 1. Recessed coffer ceiling slab [3.89 .. 4.05] spanning cleanly between edge channels
  b.block(x, 3.97, 3.08, span, 0.16, 5.88, 0xf6f2ea, plaster)

  // 2. North & South dropped perimeter soffits [3.50 .. 3.884] (strictly disjoint below top slab!)
  b.block(x, 3.692, 1.03, span, 0.384, 1.78, white, plaster) // v ∈ [0.14 .. 1.92]
  b.block(x, 3.692, 5.55, span, 0.384, 0.94, white, plaster) // v ∈ [5.08 .. 6.02]

  // 3. Outer brushed-aluminum perimeter edge trims strictly outside soffits & top slab
  b.block(x, 3.775, 0.07, span, 0.55, 0.13, 0xeae6de, pbr.brushedAluminum) // v ∈ [0.005 .. 0.135]
  b.block(x, 3.775, 6.09, span, 0.55, 0.13, 0xeae6de, pbr.brushedAluminum) // v ∈ [6.025 .. 6.155]

  // 4. Vertical ceiling-step plenum bulkhead sealing the south edge up to the main 1F/2F ceiling (5.36)
  //    Sits at v = 6.08 (v ∈ [6.03 .. 6.13], strictly clear of linksNorth.ts wall return at v >= 6.165!)
  addPlenumBulkhead(b, {
    x0: xStart,
    z0: 6.08,
    x1: xEnd,
    z1: 6.08,
    yLo: 4.054,
    yHi: 5.355,
    thickness: 0.1,
    color: 0xeee8dc,
    trimColor: 0x45494e,
    material: plaster,
  })

  // 5. 12 cross-ribs strictly between N/S dropped soffits (v ∈ [1.926 .. 5.074]) + proud soffit caps
  const bayPitch = span / 12 // 7.5 m
  const ribW = 1.68
  for (let j = 0; j < 12; j++) {
    const u = xStart + (j + 0.5) * bayPitch
    b.block(u, 3.692, 3.5, ribW, 0.384, 3.148, white, plaster)
    // Proud bottom reveal cap strictly disjoint below cross-rib [3.445 .. 3.495]
    b.block(u, 3.47, 3.5, ribW + 0.06, 0.05, 3.1, 0xf2ebe0, plaster)
    for (const d of [-1, 1]) {
      b.block(u, 3.432, 3.5 + d * 1.188, 1.44, 0.02, 0.068, 0xffffff, pbr.darkCharcoalFrame)
      downlight(b, u + d * 0.527, 3.438, 3.53, 0.149)
      for (const v of [0.582, 5.519]) downlight(b, u + d * 1.51, 3.483, v, 0.176)
    }
    if (j === 1 || j === 5 || j === 9) {
      b.block(u, 2.97, 3.59, 0.127, 0.623, 3.221, 0xffffff, pbr.darkCharcoalFrame)
      b.stamp(jr, u - 0.069, 2.969, 3.59, 3.19, 0.588, -side)
      b.stamp(north, u + 0.069, 2.969, 3.59, 3.19, 0.588, side)
      for (const v of [2.237, 4.931]) b.block(u, 3.397, v, 0.038, 0.263, 0.034, trim, steel)
    }

    // 6. Seal each recessed rectangular light well cleanly with addWellCollar + warm indirect coves
    if (j < 11) {
      const wellX0 = u + ribW * 0.5 + 0.08
      const wellX1 = u + bayPitch - ribW * 0.5 - 0.08
      const wellZ0 = 1.98
      const wellZ1 = 5.02
      addWellCollar(b, {
        x0: wellX0,
        x1: wellX1,
        z0: wellZ0,
        z1: wellZ1,
        yLo: 3.505,
        yHi: 3.884,
        thickness: 0.048,
        outset: 0.016,
        wallColor: 0xeee8dc,
        trimColor: 0xc2bab0,
        wallMaterial: plaster,
        trimMaterial: pbr.brushedAluminum,
      })
      const wellCx = (wellX0 + wellX1) * 0.5
      const wellSpan = wellX1 - wellX0 - 0.12
      for (const d of [-1, 1]) {
        b.block(wellCx, 3.79, 3.5 + d * 1.44, wellSpan, 0.034, 0.09, 0xffcc87, glow)
        b.block(wellCx + d * (wellSpan * 0.5 - 0.02), 3.79, 3.5, 0.08, 0.028, 2.78, 0xffcf89, glow)
      }
    }
  }
  // Add the fine square bars over glazing only, never over a portal.
  for (const f of linksEdges) {
    if (f.y !== y || f.open || Math.abs(f.yaw - (Math.PI + linksC.yaw)) > 0.001) continue
    const [u] = localPoint(0, 0, -linksC.yaw, f.x - linksC.x, f.z - linksC.z)
    const n = Math.ceil(f.length / 1.73)
    for (let i = 0; i < n; i++) {
      const x = u + (i / n - 0.5) * f.length
      for (const d of [0.028, 0.141]) b.block(x + d, 1.779, 0.113, 0.022, 3.432, 0.021, 0xffffff, pbr.darkCharcoalFrame)
    }
    for (const h of [0.422, 0.55, 3.04, 3.124]) b.block(u, h, 0.123, f.length, 0.021, 0.027, 0xffffff, pbr.darkCharcoalFrame)
  }
}

export function linksPassage(scene: T.Scene) {
  const channel = linksChannel(true)
  const rooms = [0, 6].map((y) => {
    const g = new T.Group()
    g.name = 'C passage ' + y
    scene.add(g)
    g.position.set(linksC.x, y, linksC.z)
    g.rotation.y = linksC.yaw
    const b = new Shop(g)
    passageCeiling(b, y)
    columns(b, y, channel.material)
    linksNorth(scene, b, y)
    const small = b.compile()
    return { g, small, y }
  })
  const [x, z] = localPoint(linksC.x, linksC.z, linksC.yaw, 39, 0.5 * shopLine)
  return (time: number, p: Pos) => {
    const d = Math.hypot(p.x - x, p.z - z)
    for (const { g, small, y } of rooms) {
      g.visible = p.y > -3 && Math.abs(p.y - y) < 8.21 && d < 138
      small.visible = Math.abs(p.y - y) < 4.84 && d < 82
    }
    if (rooms.some((r) => r.g.visible)) channel.show(time)
  }
}
