import * as T from 'three'
import { Batch, contact, glow, onResetArt, solid, steel, warm } from '../../../../core/art.ts'
import { umedaFaceMaterial, umedaHangingSign } from '../../signage/index.ts'
import { ARCH_GLASS_COLOR, archGlass, drawPortalThreshold } from '../../station/portalKit.ts'
import { addWellCollar, archPlasterMat } from '../../station/plenumKit.ts'
import { jrPbr } from '../../station/jrPbrPalette.ts'
import { oscRetailPbr } from '../oscSharedArt.ts'
import { inRing, localPoint, type Point, type Pos } from '../../../../core/world.ts'
import { foodAlley } from '../south/oishii.ts'
import {
  oishii,
  linksEdges,
  linksPlan,
  groundOutline,
  linksRows,
  hotelDoor,
  atriumPosts,
  visionSite,
  curveSite,
  roundScreen,
  hoshi,
} from './linksLayout.ts'
import { hotel, shoppingPodium } from './linksTower.ts'
import { LINKS_2F_CEIL_CUTS, LINKS_MID_RAMPS } from './linksUpperCore.ts'
import { showcases } from '../interiors/showcases.ts'
import { linksPassage } from './linksPassage.ts'
import { shelter } from './linksDeck.ts'
import { linksAccess } from './linksAccess.ts'
import { linksVision } from './linksVision.ts'
import { aLanding } from './linksMedia.ts'
import { electronics } from './electronics.ts'

const pi = Math.PI,
  frame = 0x323b42,
  grey = 0x969c99
const drum = new T.CylinderGeometry(0.5, 0.5, 1, 32)
const ownedGeos: T.BufferGeometry[] = []
onResetArt(() => {
  for (const geo of ownedGeos) geo.dispose()
  ownedGeos.length = 0
})

function makeDownCeilingGeo(ring: readonly Point[], holes: readonly (readonly Point[])[]): T.ShapeGeometry {
  const shape = new T.Shape(ring.map(([x, z]) => new T.Vector2(x, z)))
  for (const h of holes) {
    shape.holes.push(new T.Path(h.map(([x, z]) => new T.Vector2(x, z))))
  }
  const geo = new T.ShapeGeometry(shape)
  ownedGeos.push(geo)
  return geo
}

function facade(g: T.Group) {
  const b = new Batch(g),
    trim = new Batch(g)
  const pbr = oscRetailPbr()
  const jr = jrPbr()
  const plaster = archPlasterMat()
  const pane = archGlass()
  for (const { x, y, z, yaw, length: w, open } of linksEdges) {
    const element = (
      u: number,
      h: number,
      d: number,
      W: number,
      H: number,
      D: number,
      tint: number,
      m: T.Material = solid,
      batch = b,
    ) => {
      const [a, c] = localPoint(x, z, yaw, u, d)
      batch.block(a, y + h, c, W, H, D, tint, m, yaw)
    }
    if (y < 0) {
      if (!open) {
        element(0, 2.135, 0, w, 4.27, 0.143, 0xeee7dc, plaster)
        for (const h of [0.117, 1.111, 3.92]) element(0, h, 0, w, 0.147, 0.166, 0xffffff, pbr.darkCharcoalFrame)
        for (const h of [1.278, 3.79])
          element(0, h, 0, w, 0.056, 0.167, h < 2 ? 0xb51724 : 0xffefda, h < 2 ? jr.paintedSteel : glow)
        const n = Math.ceil(w / 2.527)
        for (let i = 0; i < n; i++) element((i / n - 0.5) * w, 2.131, 0, 0.048, 4.257, 0.196, 0xd8dcde, pbr.brushedAluminum)
        if (w > 14) {
          const b1Sign = umedaFaceMaterial(
            { jp: 'ヨドバシカメラ・LINKS UMEDA', en: 'MULTIMEDIA UMEDA', floor: 'B1' },
            5.54,
            1.082,
            'links',
            'LINKS B1 wall fascia',
          )
          for (const side of [-1, 1]) {
            const [a, c] = localPoint(x, z, yaw, 0, 0.099 * side)
            b.wall(a, -3.56, c, 5.54, 1.082, yaw + (side === 1 ? 0 : pi), b1Sign)
          }
        }
      } else {
        element(0, 3.87, 0, w, 0.8, 0.18, 0xffffff, pbr.darkCharcoalFrame)
        element(0, 3.46, 0, w - 0.03, 0.062, 0.226, warm, glow)
        // Two angled B1 openings at x=179.15 & x=184.15 meet at a wall-less open corner (182.1, -120.5).
        const b1Jambs = x > 175 && x < 182 ? [-1] : x > 182 && x < 188 ? [1] : [-1, 1]
        drawPortalThreshold(b, {
          x,
          y,
          z,
          yaw,
          width: w,
          doorHeight: 2.74,
          topHeight: 3.42,
          depth: 0.28,
          frameColor: 0x26292e,
          accentColor: 0xb6bbc0,
          doors: 'open-in',
          jambs: b1Jambs,
          transom: true,
          mat: true,
          downlight: true,
        })
      }
      continue
    }
    element(0, 5.72, 0, w + 0.19, 0.571, 0.731, metal, steel)
    element(0, 5.39, 0.111, w + 0.069, 0.116, 0.574, 0xffffff, pbr.darkCharcoalFrame)
    element(0, 5.36, 0.348, w + 0.053, 0.061, 0.052, warm, glow)
    if (open) {
      // Upper clerestory glazing & mullions (h = 3.58..5.33) aligned to the portal below
      const jambW = Math.min(0.14, w * 0.05)
      const clearW = w - jambW * 2
      const clH = 1.75
      const clMid = 3.58 + clH / 2
      element(0, clMid, 0, Math.max(0.2, clearW - 0.01), clH - 0.02, 0.026, ARCH_GLASS_COLOR, pane)
      for (const s of [-1, 1]) {
        element(s * (w / 2 - jambW / 2), clMid, 0, jambW, clH, 0.28, 0xffffff, pbr.darkCharcoalFrame)
      }
      const clBays = Math.max(2, Math.ceil(clearW / 1.68))
      for (let i = 1; i < clBays; i++) {
        const mu = -clearW / 2 + (clearW * i) / clBays
        element(mu, clMid, 0, 0.056, clH, 0.14, 0xffffff, pbr.darkCharcoalFrame)
      }
      element(0, 5.29, 0, clearW + 0.02, 0.08, 0.24, 0xffffff, pbr.darkCharcoalFrame)
      element(0, 3.461, 0, w + 0.18, 0.23, 0.782, 0xffffff, pbr.darkCharcoalFrame)
      element(0, 3.313, 0, w - 0.12, 0.042, 0.416, white, glow)
      // Skip parked doors/mat on interactive concourseDoors (143, 0/6, -119.48) if ever opened,
      // and on 1F Umeda Exit 4 subway stair mouth (173.3, 0, -119.5) occupied by streetFour().
      const hasConcourseDoor = (y === 0 || y === 6) && Math.abs(x - 143) < 4 && Math.abs(z + 119.48) < 1.5
      const isExitFourStair = y === 0 && Math.abs(x - 173.3) < 0.8 && Math.abs(z + 119.5) < 0.8
      if (!hasConcourseDoor && !isExitFourStair) {
        // 2F West (Bridge B) & 2F East have entryBoards() illuminated lintel boxes at h = 2.30..3.38.
        const hasDeckEntryBoard = y === 6 && z >= -145
        drawPortalThreshold(b, {
          x,
          y,
          z,
          yaw,
          width: w,
          doorHeight: hasDeckEntryBoard ? 2.15 : 2.74,
          topHeight: hasDeckEntryBoard ? undefined : 3.29,
          depth: hasDeckEntryBoard ? 0.28 : 0.3,
          frameColor: 0x26292e,
          accentColor: 0xb6bbc0,
          doors: 'open-in',
          transom: !hasDeckEntryBoard,
          mat: true,
          downlight: true,
        })
      }
      continue
    }
    element(0, 2.69, 0, w, 5.43, 0.059, ARCH_GLASS_COLOR, pane)
    for (const h of [0.12, 3.5, 4.82]) element(0, h, 0, w, 0.147, 0.17, 0xffffff, pbr.darkCharcoalFrame)
    const n = Math.ceil(w / 1.672)
    for (let j = 0; j < n; j++) {
      const u = w * (j / n - 0.5)
      element(u, 2.711, 0, j % 6 === 0 ? 0.172 : 0.083, 5.423, 0.177, 0xffffff, pbr.darkCharcoalFrame)
      element(u, 2.71, 0.079, 0.037, 5.43, 0.063, 0xd8dcde, pbr.brushedAluminum, trim)
      if (j % 6 === 1) element(u + 0.69, 5.15, 0.031, 1.271, 0.034, 0.117, 0xffd798, glow, trim)
    }
  }

  // 1F main architectural plaster ceiling at y = 5.36 (FrontSide facing down), cleanly cut around
  // the 3 indoor 1F->2F escalator wells and the East LINKS Vision atrium opening, plus interlayer collars.
  const ramps1F = linksPlan.ramps.filter(
    (r) => r.from.y === 0 && r.to.y === 6 && inRing(groundOutline, (r.from.x + r.to.x) * 0.5, (r.from.z + r.to.z) * 0.5),
  )
  const cuts1F: Point[][] = ramps1F.map((r) => {
    const minX = Math.min(r.from.x, r.to.x) - r.w - 0.3
    const maxX = Math.max(r.from.x, r.to.x) + r.w + 0.3
    const minZ = Math.min(r.from.z, r.to.z) - 0.55
    const maxZ = Math.max(r.from.z, r.to.z) + 0.55
    return [
      [minX, minZ],
      [maxX, minZ],
      [maxX, maxZ],
      [minX, maxZ],
    ]
  })
  const visionAtriumCut: Point[] = (
    [
      [-5.75, -14.95],
      [5.75, -14.95],
      [5.75, 1.45],
      [-5.75, 1.45],
    ] as const
  ).map(([u, v]) => localPoint(visionSite.x, visionSite.z, visionSite.yaw, u, v))
  b.block(0, 5.36, 0, 1, 1, 1, 0xf4f0e8, plaster, 0, pi / 2, 0, makeDownCeilingGeo(groundOutline, [...cuts1F, visionAtriumCut]))

  // Seal all 3 indoor 1F->2F escalator plenums (5.34..5.98) and the East atrium rim strictly outside cutouts
  for (const r of ramps1F) {
    addWellCollar(b, {
      x0: Math.min(r.from.x, r.to.x) - r.w - 0.3,
      x1: Math.max(r.from.x, r.to.x) + r.w + 0.3,
      z0: Math.min(r.from.z, r.to.z) - 0.55,
      z1: Math.max(r.from.z, r.to.z) + 0.55,
      yLo: 5.34,
      yHi: 5.98,
      wallColor: 0xebe6dc,
      trimColor: 0x45494e,
      wallMaterial: plaster,
      trimMaterial: pbr.darkCharcoalFrame,
    })
  }
  addWellCollar(b, {
    x0: -5.75,
    x1: 5.75,
    z0: -14.95,
    z1: 1.45,
    yLo: 5.34,
    yHi: 5.98,
    origin: visionSite,
    wallColor: 0xebe6dc,
    trimColor: 0x45494e,
    wallMaterial: plaster,
    trimMaterial: pbr.darkCharcoalFrame,
  })

  // Seal the two B1->1F Yodobashi/LINKS escalator plenums (-1.72..-0.02) aligned to B1 soffits.json holes
  for (const [x0, x1, z0, z1] of [
    [111.15, 116.85, -202.84, -188.15],
    [182.87, 187.13, -181.14, -168.25],
  ] as const) {
    addWellCollar(b, {
      x0,
      x1,
      z0,
      z1,
      yLo: -1.72,
      yHi: -0.02,
      outset: 0.03,
      wallColor: 0xeae5dc,
      trimColor: 0x45494e,
      wallMaterial: plaster,
      trimMaterial: pbr.darkCharcoalFrame,
    })
  }

  // Keep 2F flat ceiling slab at y = 11.36 (FrontSide facing down): cleanly below all 3F->4F escalator
  // underframes (minY = 11.451) and strictly above 2F timber slats (top 11.293) and light rails (top 11.284).
  b.block(0, 11.36, 0, 1, 1, 1, 0xf4f0e8, plaster, 0, pi / 2, 0, makeDownCeilingGeo(groundOutline, LINKS_2F_CEIL_CUTS))

  // Seal the 0.64 m slab plenum around each 2F->3F escalator well (11.34..11.98) strictly outside
  // the cut polygon with pure-Batch FrontSide well collars (zero corner overlap).
  for (const r of LINKS_MID_RAMPS.filter((spec) => spec.fromY === 6)) {
    const dx = r.x1 - r.x0
    const dz = r.z1 - r.z0
    const len = Math.hypot(dx, dz)
    addWellCollar(b, {
      x0: -(len * 0.5 + 0.55),
      x1: len * 0.5 + 0.55,
      z0: -(r.w + 0.3),
      z1: r.w + 0.3,
      yLo: 11.34,
      yHi: 11.98,
      origin: { x: (r.x0 + r.x1) * 0.5, z: (r.z0 + r.z1) * 0.5, yaw: Math.atan2(-dz, dx) },
      wallColor: 0xebe6dc,
      trimColor: 0x45494e,
      wallMaterial: plaster,
      trimMaterial: pbr.darkCharcoalFrame,
    })
  }

  const in2FCeilCut = (x: number, z: number) => {
    for (const dx of [-1.8, 0, 1.8]) {
      for (const dz of [-1.6, 0, 1.6]) {
        const [sx, sz] = localPoint(x, z, -0.124, dx, dz)
        if (LINKS_2F_CEIL_CUTS.some((cut) => inRing(cut as Point[], sx, sz))) return true
      }
    }
    return false
  }
  for (const y of [0, 6])
    for (let j = 0; j < 28; j++) {
      const x = 86.23 + j * 3.2
      // Keep south perimeter light bars cleanly south of electronics.ts ceiling beams (z <= -125.6)
      b.block(x, 5.138 + y, -122.8, 0.074, 0.053, 5.0, 0xffe9cd, glow)
      for (let k = -1; k <= 1; k++) {
        const z = -183.61 - k * 2.72 + (x - 139) * 0.124
        if (x > 109 && x < 125 && y === 0) continue
        if (y === 6 && in2FCeilCut(x, z)) continue
        b.block(x, y + 5.23, z, 3.197, 0.126, 2.683, k === 0 ? 0xffffff : 0xefe2d0, pbr.warmOak, -0.124)
        b.block(x, y + 5.14, z - 1.29, 3.197, 0.058, 0.076, warm, glow, -0.124)
      }
    }
  for (const y of [0, 6]) {
    const door = (
      u: number,
      h: number,
      d: number,
      W: number,
      H: number,
      D: number,
      ink: number,
      m: T.Material = solid,
    ) => {
      const [x, z] = localPoint(hotelDoor.x, hotelDoor.z, hotelDoor.yaw, u, d)
      b.block(x, y + h, z, W, H, D, ink, m, hotelDoor.yaw)
    }
    // Split facade around the 4.40 m open RESPIRE hotel entrance passage (u ∈ [-2.2, +2.2])
    // with 3.37 m clear headroom under the lintel transom and non-coplanar joint depths.
    for (const s of [-1, 1]) door(s * 4.115, 2.693, 0, 3.83, 5.386, 0.219, 0xffffff, pbr.darkCharcoalFrame)
    door(0, 4.38, 0, 4.42, 2.02, 0.211, 0xffffff, pbr.darkCharcoalFrame)
    for (const s of [-1, 1]) door(s * 2.26, 1.685, 0.145, 0.08, 3.37, 0.06, 0xffffff, pbr.brushedBronze)
    door(0, 3.41, 0.145, 4.6, 0.07, 0.06, 0xffffff, pbr.brushedBronze)
    drawPortalThreshold(b, {
      x: hotelDoor.x,
      y,
      z: hotelDoor.z,
      yaw: hotelDoor.yaw,
      width: 4.4,
      doorHeight: 2.74,
      topHeight: 3.36,
      depth: 0.26,
      frameColor: 0x3b3128,
      accentColor: 0xb99c6e,
      doors: 'open-in',
      transom: true,
      mat: true,
      downlight: true,
    })
    for (let j = 3; j <= 6; j++)
      for (const d of [-1, 1]) {
        door(d * (j * 0.801 + 0.243), 1.79, 0.167, 0.032, 3.57, 0.146, 0xffffff, pbr.warmOak)
        door(d * (j * 0.801 + 0.243), 1.79, -0.155, 0.032, 3.57, 0.076, 0xffffff, pbr.warmOak)
      }
    door(0, 3.62, 0.2, 11.7, 0.08, 0.18, 0xffdf97, glow)
    const [x, z] = localPoint(hotelDoor.x, hotelDoor.z, hotelDoor.yaw, 0, 0.142)
    b.wall(
      x,
      y + 4.31,
      z,
      9.29,
      1.175,
      hotelDoor.yaw,
      umedaFaceMaterial(
        {
          jp: 'ホテル阪急レスパイア大阪',
          en: 'Hotel Hankyu RESPIRE OSAKA / 9F Lobby',
          align: 'center',
        },
        9.29,
        1.175,
        'hankyuDept',
        'Hotel Hankyu Respire entrance',
      ),
    )
  }
  umedaHangingSign(b, {
    x: 89.31,
    y: 9.257,
    z: -135.91,
    w: 4.73,
    h: 0.82,
    rot: -pi / 2,
    ceilingY: 11.16,
    theme: 'links',
    front: { jp: 'カメラ・時計', en: 'Cameras / Watches', arrow: 'up' },
    back: { jp: 'ヨドバシカメラ・JR大阪駅', en: 'Yodobashi / JR Osaka Station', badges: ['JR'], arrow: 'up' },
    name: 'Yodobashi 2F cameras',
  })
  umedaHangingSign(b, {
    x: 143.12,
    y: 9.206,
    z: -126.91,
    w: 5.16,
    h: 0.84,
    rot: 0,
    ceilingY: 11.16,
    theme: 'links',
    front: { jp: 'ヨドバシカメラ', en: 'MULTIMEDIA UMEDA', floor: '2F', arrow: 'up' },
    back: { jp: 'JR大阪駅・グランフロント大阪', en: 'JR Osaka Station / Grand Front', badges: ['JR'], arrow: 'up' },
    name: 'Yodobashi 2F entry',
  })
  umedaHangingSign(b, {
    x: 142.96,
    y: 9.311,
    z: -172.28,
    w: 5.53,
    h: 0.84,
    rot: 0,
    ceilingY: 11.16,
    theme: 'links',
    front: { jp: 'LINKS UMEDA', en: 'ユニクロ・ホテル阪急レスパイア大阪', arrow: 'up' },
    back: { jp: 'ヨドバシカメラ・JR大阪駅', en: 'Yodobashi / JR Osaka Station', badges: ['JR'], arrow: 'up' },
    name: 'LINKS 2F north',
  })
  umedaHangingSign(b, {
    x: 125.43,
    y: 3.689,
    z: -157.53,
    w: 4.15,
    h: 0.78,
    rot: pi / 2,
    ceilingY: 5.16,
    theme: 'links',
    front: { jp: 'スマートフォン・携帯電話', en: 'Mobile Phones', floor: '1F', align: 'center' },
    back: { jp: 'スマートフォン・携帯電話', en: 'Mobile Phones', floor: '1F', align: 'center' },
    name: 'Yodobashi 1F mobile',
  })
  umedaHangingSign(b, {
    x: 132.3,
    y: -2.976,
    z: -131.9,
    w: 4.93,
    h: 0.82,
    rot: 0,
    ceilingY: -1.94,
    theme: 'links',
    front: { jp: 'ヨドバシカメラ', en: 'PC / Apple Shop', floor: 'B1', arrow: 'up' },
    back: {
      jp: '地下鉄 梅田駅・JR大阪駅',
      en: 'Osaka Metro Umeda / JR Osaka',
      badges: ['M16', 'JR'],
      arrow: 'up',
      theme: 'umedaTransit',
    },
    name: 'Yodobashi B1 PC',
  })
  umedaHangingSign(b, {
    x: oishii.x - 3.78,
    y: -2.927,
    z: oishii.z + 12.368,
    w: 4.21,
    h: 0.78,
    rot: oishii.yaw,
    ceilingY: -1.94,
    theme: 'links',
    front: { jp: 'オイシイもの横丁', en: 'LINKS UMEDA', floor: 'B1', arrow: 'up' },
    back: {
      jp: '地下鉄 梅田駅・ヨドバシ梅田',
      en: 'Osaka Metro Umeda / Yodobashi',
      badges: ['M16'],
      arrow: 'up',
      theme: 'umedaTransit',
    },
    name: 'LINKS B1 Oishii Mono Yokocho',
  })
  b.finish(227)
  trim.finish(106)
}

const metal = 0x676a6a,
  white = 0xfffaec
function displays(g: T.Group) {
  const b = new Batch(g)
  const video = linksVision()
  const light = new T.MeshBasicMaterial({ color: 0xfff2dc })
  const screen = (
    material: T.Material,
    name: string,
    x: number,
    y: number,
    z: number,
    geometry: T.BufferGeometry,
  ) => {
    const m = new T.Mesh(geometry, material)
    m.name = name
    m.position.set(x, y, z)
    g.add(m)
    return m
  }
  const at = (u: number, v: number) => localPoint(visionSite.x, visionSite.z, visionSite.yaw, u, v)
  const yaw = visionSite.yaw
  const [X, Z] = at(0, -14.58)
  b.block(X, 3.982, Z, 11.21, 3.169, 0.33, frame, steel, yaw)
  const [sx, sz] = at(0, -14.39)
  const main = screen(video.atrium, '1F LINKS Vision', sx, 3.99, sz, new T.PlaneGeometry(11, 3))
  main.rotation.y = yaw
  const plate = new T.PlaneGeometry(0.9603, 1.6824)
  for (const [i, [u, v, count]] of atriumPosts.entries()) {
    const [x, z] = at(u, v)
    b.block(x, -0.428, z, 1.164, 10.992, 1.164, frame, steel, yaw)
    const dirs = [(-Math.sign(u) * pi) / 2, 0, pi]
    for (let j = 0; j < count; j++) {
      const a = yaw + dirs[j]
      const [U, V] = localPoint(x, z, a, 0, 0.59)
      const panel = new T.Mesh(plate, video.portrait)
      panel.rotation.y = a
      panel.position.set(U, -4.331, V)
      panel.name = 'B1 portrait'
      g.add(panel)
    }
    if (i < 2) b.block(x, -1.34, z, 1.19, 0.059, 1.2, 0xecdcbf, glow, yaw)
    contact(b, x, -6, z, 2.91, 2.91)
  }
  const pbr = oscRetailPbr()
  const atriumGlass = archGlass()
  for (const d of [-1, 1]) {
    const [x, z] = at(5.56 * d, -6.09)
    b.block(x, -0.793, z, 0.163, 1.712, 14.92, 0xffffff, pbr.darkCharcoalFrame, yaw)
    b.block(x, 0.541, z, 0.051, 1.049, 14.92, ARCH_GLASS_COLOR, atriumGlass, yaw)
    b.block(x, 1.11, z, 0.123, 0.117, 14.93, 0xffffff, pbr.brushedAluminum, yaw)
    b.block(x, -0.096, z, 0.19, 0.052, 14.92, warm, glow, yaw)
    for (let k = 0; k <= 10; k++) {
      const [A, C] = at(5.56 * d, -13.55 + k * 1.492)
      b.block(A, 0.539, C, 0.101, 1.117, 0.051, 0xffffff, pbr.darkCharcoalFrame, yaw)
    }
  }
  const [a, c] = at(0, 1.37)
  b.block(a, -0.781, c, 11.28, 1.694, 0.162, 0xffffff, pbr.darkCharcoalFrame, yaw)
  b.block(a, 0.546, c, 11.28, 1.117, 0.046, ARCH_GLASS_COLOR, atriumGlass, yaw)
  b.block(a, 1.111, c, 11.33, 0.107, 0.127, 0xffffff, pbr.brushedAluminum, yaw)
  for (let k = -4; k <= 4; k++) {
    const [x, z] = at(k * 1.239, 1.37)
    b.block(x, 0.54, z, 0.084, 1.08, 0.101, 0xffffff, pbr.brushedAluminum, yaw)
  }
  const { x, z } = roundScreen
  const r = 6 / (2 * pi)
  b.block(x, -3.858, z, 1.896, 4.271, 1.896, 0xb5b5ae, steel, 0, 0, 0, drum)
  screen(
    video.column,
    'B1 LINKS column',
    x,
    -3.895,
    z,
    new T.CylinderGeometry(r, r, 3.06, 60, 1, true, -pi, 2 * pi),
  )
  const angle = 9.36 / 8.92
  const arc = (x: number, z: number) => localPoint(curveSite.x, curveSite.z, curveSite.yaw, x, z)
  const [bx, bz] = arc(0, -1.45)
  b.block(bx, -3.89, bz, 10.321, 4.208, 0.23, 0x343637, steel, curveSite.yaw)
  const curve = new T.CylinderGeometry(8.92, 8.92, 2.64, 32, 1, true, -angle / 2, angle)
  const [cx, cz] = arc(0, -8.92)
  const curved = screen(video.curve, 'B1 LINKS curved entrance', cx, -3.976, cz, curve)
  curved.rotation.y = curveSite.yaw
  const [ux, uz] = arc(0, 0.079)
  b.wall(
    ux,
    -2.304,
    uz,
    6.144,
    0.653,
    curveSite.yaw,
    umedaFaceMaterial(
      {
        jp: 'JR大阪駅・梅田駅',
        en: 'JR Osaka Station / Umeda Station',
        badges: ['JR', 'M16'],
        arrow: 'down',
      },
      6.144,
      0.653,
      'umedaTransit',
      'B1 LINKS curved portal transit header',
    ),
  )
  const back = new T.Mesh(curve, light)
  const [ex, ez] = arc(0, -8.981)
  back.position.set(ex, -3.976, ez)
  back.rotation.y = curveSite.yaw
  light.side = T.BackSide
  g.add(back)
  b.finish(131)
  return video.update
}

export function linksDistrict(scene: T.Scene) {
  const group = (name: string) => {
    const g = new T.Group()
    g.name = name
    scene.add(g)
    return g
  }
  const podium = group('Yodobashi Umeda'),
    tower = group('Hotel Hankyu Respire Osaka')
  tower.position.set(hoshi.x, 0, hoshi.z)
  tower.rotation.y = hoshi.yaw
  shoppingPodium(podium)
  hotel(tower)
  const shop = showcases(scene, linksRows, 'LINKS')
  const glasshouse = group('Yodobashi entrances'),
    walk = group('Yodobashi decks')
  shelter(walk)
  facade(glasshouse)
  const screens = group('LINKS Vision')
  const video = displays(screens)
  linksAccess(screens)
  const landing = aLanding(scene)
  const passage = linksPassage(scene)
  const alley = group('Oishii Mono Yokocho')
  alley.position.set(oishii.x, -6, oishii.z)
  alley.rotation.y = oishii.yaw
  foodAlley(alley)
  const counters = [-6, 0, 6].map((y) => {
    const g = group('Multimedia Umeda ' + y)
    electronics(g, y)
    return { g, y }
  })
  return (time: number, p: Pos) => {
    const distance = Math.hypot(p.x - 140, p.z + 167)
    const above = p.y >= -2.79
    podium.visible = above && distance < 619
    tower.visible = above && distance < 734
    glasshouse.visible = p.y >= -6.2 && distance < 222
    walk.visible = above && distance < 221
    screens.visible = p.y >= -6.2 && p.y < 10.1 && distance < 111
    if (screens.visible) video(time)
    landing(time, p)
    passage(time, p)
    alley.visible = p.y >= -7 && p.y < -0.21 && distance < 152
    shop(p)
    for (const { g, y } of counters)
      g.visible = distance < 122 && (y === -6 ? p.y <= 0.1 : above) && Math.abs(y - p.y) < 6.04
  }
}
