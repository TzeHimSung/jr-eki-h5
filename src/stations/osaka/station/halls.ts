import { visibleNear } from '../../../core/runtime/textureStream.ts'
import { jrPbr } from './jrPbrPalette.ts'
import { archPlasterMat } from './plenumKit.ts'
import { ARCH_GLASS_COLOR, archGlass, drawArchitecturalGlassWall } from './portalKit.ts'
import * as T from 'three'
import {
  Batch,
  glow,
  steel,
  glass,
  steelGray,
  dark,
  canvas,
  label,
  contact,
} from '../../../core/art.ts'
import { umedaHangingSign, umedaFaceMaterial, signMaterial } from '../signage/index.ts'
import { areas, gates, ramps, onRamp, boundary, enclosure, paid, type Pos } from '../world.ts'
import { along, across, beltCenter, beltDirections, contains, rampPoint, localPoint, runAtRise, type Point, type Ramp } from '../../../core/world.ts'
import { westWaiting, westHallBacking } from './jrWestHall.ts'
import { jrPassages, liner } from './jrPassages.ts'
import { bridgeCafe } from './bridgeCafe.ts'
import { deliCafe } from './deliCafe.ts'
import { deli } from './eastCourtLayout.ts'
import { eastCourtArt } from './eastCourt.ts'
import { eastCurb, wallEast } from './midoStreetLayout.ts'
import { midoBeltArt } from './midoBelts.ts'
import { ekiGuidance } from '../districts/station/ekiMarchePublic.ts'
import { groundServicesArt } from './groundServicesArt.ts'
import { midoLandingArt } from './midoLanding.ts'
import { midoLanding, bankOf } from './midoLandingLayout.ts'
import { midoExits } from './midoExits.ts'
import { jrStands } from './jrStands.ts'
import { jrMedia } from '../signage/jrMedia.ts'
import { jrPanels, lightIslands, stairLids, mezzanineLights } from './jrSoffits.ts'
import { jrTurnstiles, jrIcLanes } from './jrTurnstiles.ts'
import { jrTicketing } from './jrTicketing.ts'
import { gateCeiling, jrWaymarks, type TicketLine } from '../signage/jrWaymarks.ts'
import { westTransfer } from './westTransfer.ts'
import { linkHall, westBank, seesWestHall } from './westTransferLayout.ts'
import { concourseFacilities } from './concourseFacilities.ts'
import { centralServiceHall } from './centralServiceHall.ts'
import { centralIslandsArt } from './centralIslandsArt.ts'
import { islandBounds } from './centralIslandsLayout.ts'
import { lostProperty } from './lostPropertyArt.ts'
import { busTicketCenterArt } from './busTicketCenterArt.ts'
import { northConcourseArt } from './northConcourseArt.ts'
import { centralCourtArcades } from './centralCourtArcades.ts'
import { westGateDetail } from './westGateDetail.ts'
import { sakuraSpine } from './perimeter1fLayout.ts'
import { umestWestArt } from './umestWestArt.ts'
import { midoSouthDetailsArt } from './midoSouthDetailsArt.ts'
import { tabidachiArt } from './tabidachiArt.ts'
import { akatsukiArt } from './akatsukiArt.ts'
import { umekitaLaboArt } from './umekitaLaboArt.ts'
import { umekitaExitArt } from './umekitaExitArt.ts'
import type { ExhibitCue } from '../../../core/exhibit.ts'
import { m2AmenitiesArt } from './m2AmenitiesArt.ts'
import { crostEntrances, sakuraLanding } from '../districts/underground/crostLayout.ts'
import { atriumWell, bridgeGuidance, transferGuidance } from './skyCorridorLayout.ts'
import { bridgeAisle, centralBanks, westAisle, westBanks } from './platformAccess.ts'
import { centralHall, loopArm, m2Guidance, mezzanineY, mezzanine as jrMezzanine, sakuraHall } from './jrMezzanine.ts'

function cardDecal() {
  const map = canvas(384, 464, (c) => {
    c.fillStyle = '#4eabd6'
    c.fillRect(0, 0, 384, 464)
    c.fillStyle = '#f6f7ed'
    c.fillRect(11, 11, 362, 332)
    c.fillStyle = '#202629'
    c.beginPath()
    c.roundRect(102, 60, 169, 133, 24)
    c.fill()
    c.save()
    c.translate(175, 116)
    c.rotate(0.29)
    c.fillStyle = '#ed5836'
    c.fillRect(-60, -33, 127, 77)
    label(c, 'IC', 7, 4, 58, 'white', 720, 'center')
    c.restore()
    label(c, '専用通路', 192, 270, 74, '#152326', 700, 'center')
    label(c, 'IC Card Only', 192, 399, 48, 'white', 660, 'center')
  })
  const material = new T.MeshBasicMaterial({ map, toneMapped: false })
  material.name = 'IC lane'
  return material
}

function thresholds(b: Batch, g: TicketLine, card: T.Material) {
  const { y, sign, x, z, id } = g
  const plate = new T.PlaneGeometry()
  for (const v of g.cabinets) contact(b, 0, y, v, 2.12, 0.736)
  const lanes = jrIcLanes(g)
  const near = g.guidance.v
  for (const d of [-1, 1]) {
    b.block(d * 0.946, y + 0.009, 0, 0.105, 0.017, g.pierV * 2 - 1.346, 0x373938, jrPbr().flamedGranite)
    for (const v of lanes) {
      b.block(
        d * (Math.abs(v - near) < 0.1 ? 2.19 : 1.711),
        y + 0.015,
        v,
        0.882,
        1.102,
        1,
        0xffffff,
        card,
        (d * Math.PI) / 2,
        -Math.PI / 2,
        0,
        plate,
      )
    }
    const a = d * 1.319
    // Raised warning studs stop in front of a passage, never at a stile.
    b.block(a, y + 0.022, near, 0.533, 0.026, 0.674, 0xeeed28, jrPbr().tactilePbr)
    for (let i = -3; i <= 3; i++)
      for (let j = -4; j <= 4; j++)
        b.block(a + 0.071 * i, y + 0.042, near + 0.071 * j, 0.025, 0.014, 0.025, 0xffff49, jrPbr().tactilePbr)
  }
  const start = sign * (g.guidance.ic ? 2.763 : 1.602)
  if (id === 'central') {
    // Swing south of the north advertising pillar before joining the spine.
    guidance(b, y, [[[start, near], [5, near], [5, -9], [14, -9]]])
    return
  }
  if (id === 'sakurabashi') {
    // Lead the public side around the opening, not over the exit-only up belt.
    const lip = sakuraLanding.steps.to
    const turn = lip.x + 1.53
    guidance(b, y, [
      [[start, near], [5.1, near], [5.1, x - turn], [lip.z - z, x - turn], [lip.z - z, x - lip.x - 0.64]],
    ])
    return
  }
  if (id === 'umekita') return // Both runs are in the rotated local hall frame.
  const aisle = sign * (id === 'midosuji' ? 12 : id === 'west' ? 10.76 : id === 'south' ? 52 - z : 8)
  tactile(b, y, start, near, aisle, near)
  if (id === 'south') tactile(b, y, aisle, near, aisle, -4.54)
}

function partition(b: Batch, g: TicketLine) {
  const { name, y, min, max, sign } = g
  const low = name === '桜橋口'
  const umekita = y === -6
  const bridge = y === 12
  const eki = g.id === 'ekiMarche'
  const finish = eki ? 0xb5b6bb : umekita ? 0x939999 : bridge ? 0xbac0bc : 0xe0dbce
  const { architecturalWood, honedMarble, paintedSteel } = jrPbr()
  const cladding = eki ? architecturalWood : umekita || bridge ? paintedSteel : honedMarble
  const hub = umekita ? new T.CylinderGeometry(0.5, 0.5, 1, 32) : undefined
  for (const { v, width } of g.barriers) {
    b.block(0, y + 0.14, v, 0.31, 0.26, width, 0x57554f, steel)
    b.block(0, y + 0.72, v, 0.07, 0.94, width, 0xb1c6ca, glass)
    b.block(0, y + 1.2, v, 0.16, 0.07, width, 0xb4b4ae, steel)
    const bays = Math.ceil(width / 1.34)
    for (let i = 0; i <= bays; ++i)
      b.block(0, y + 0.71, v + (width - 0.068) * (i / bays - 0.5), 0.13, 0.96, 0.058, 0x949694, steel)
    if (eki) {
      for (const d of [-1, 1])
        for (let k = 0; k < 3; ++k)
          b.block(d * 0.042, y + 0.69 + k * 0.076, v, 0.009, 0.023, width, 0xcfd0c6, architecturalWood)
    }
  }
  for (const side of [-1, 1]) {
    const underCrossing = eki && side > 0
    const cap = underCrossing ? 2.808 : gateCeiling(g)
    const v = side * g.pierV
    b.block(
      0,
      y + cap / 2,
      v,
      umekita ? 1.196 : 1.451,
      cap,
      1.197,
      finish,
      cladding,
      0,
      0,
      0,
      hub,
    )
    b.block(0, y + 0.128, v, umekita ? 1.25 : 1.479, 0.256, 1.236, 0x454542, steel, 0, 0, 0, hub)
    for (const seam of [0.276, 1.209, 2.143, cap - 0.141]) {
      b.block(0, y + seam, v, umekita ? 1.208 : 1.462, 0.017, 1.212, 0x686d6c, steel, 0, 0, 0, hub)
    }
    if (eki) {
      const height = cap - 0.594
      const mid = y + 0.28 + height / 2
      b.block(sign * 0.728, mid, v, 0.024, height, 1.012, 0xbfd6d3, glow)
      for (let j = -6; j <= 6; j++)
        b.block(sign * 0.746, mid, v + j * 0.082, 0.026, height, 0.015, 0x9f9580, steel)
      const count = Math.floor(height / 0.083)
      for (let j = 0; j < count; j++)
        b.block(sign * 0.746, mid + (j - count / 2 + 0.5) * 0.083, v, 0.026, 0.016, 1.028, 0x9f9580, steel)
    }
    contact(b, 0, y, v, 2.36, 1.94)
    const half = (cap - 2.174) / 2
    b.block(0, y + 2.174 + half, side * g.counterV, 0.396, half * 2, 6.572, finish, cladding)
    for (let j = -2; j <= 2; j++)
      b.block(
        sign * 0.205,
        y + 2.174 + half,
        side * g.counterV + j * 1.277,
        0.023,
        half * 2,
        0.014,
        0x666a67,
        steel,
      )
    const extent = side > 0 ? max : -min
    const length = extent - g.endV,
      mid = side * (g.endV + length / 2)
    const belowM2 = low || underCrossing
    const height = bridge ? 1.453 : belowM2 ? 2.74 : umekita ? 3.99 : 3.88
    if (length < 0.1) continue
    const modules = Math.ceil(length / 1.815)
    const panelSkin = bridge || (!low && !umekita)
    b.block(
      0,
      y + height * 0.5,
      mid,
      0.141,
      height,
      length,
      panelSkin ? 0x9eafb1 : 0xc8c9c4,
      panelSkin ? glass : paintedSteel,
    )
    for (let i = 0; i <= modules; i++) {
      const h = side * (g.endV + ((length - 0.07) * i) / modules)
      b.block(0, y + height / 2, h, 0.158, height - 0.032, 0.062, 0x6f7474, steel)
    }
    b.block(0, y + 0.12, mid, 0.233, 0.234, length, 0x636561, steel)
    b.block(0, y + height - 0.059, mid, 0.174, 0.118, length, 0x5a6569, steel)
    b.block(0, y + 1.221, mid, 0.176, 0.074, length, 0x9ca5a5, steel)
  }
}

function ticketGates(scene: T.Scene, ticketing: ReturnType<typeof jrTicketing>) {
  const cards = cardDecal(),
    signs = jrWaymarks()
  const groups = gates.map((gate) => {
    const g = new T.Group(),
      b = new Batch(g)
    g.name = 'JR ' + gate.en
    g.position.set(gate.x, 0, gate.z)
    g.rotation.y = gate.yaw
    scene.add(g)
    thresholds(b, gate, cards)
    const open = jrTurnstiles(b, gate)
    partition(b, gate)
    const boards = signs.place(b, gate)
    ticketing.place(b, gate)
    b.finish()
    const show = visibleNear(
      g,
      (p) => Math.abs(gate.y - p.y) < 8 && Math.hypot(p.x - gate.x, p.z - gate.z) < 118,
    )
    return { gate, g, open, boards, show }
  })
  return (time: number, p: Pos) => {
    for (const { gate, g, open, boards, show } of groups) {
      const { x, z, yaw } = gate
      show(p)
      if (!g.visible) continue
      const [u, v] = localPoint(0, 0, -yaw, p.x - x, p.z - z)
      open(Math.abs(gate.y - p.y) < 0.5 ? u : 4, v)
      if (boards.length) signs.clock.update(time)
      for (const board of boards) board.update(time)
    }
  }
}

function tactile(b: Batch, y: number, x: number, z: number, X: number, Z: number) {
  // The map supplies the yellow pigment. Use light tints so the raised
  // bars stay brighter than the bed instead of turning both layers orange.
  const { tactilePbr } = jrPbr()
  const y0 = y === 3 ? mezzanineY(x, z) : y
  const y1 = y === 3 ? mezzanineY(X, Z) : y
  const mid = (y0 + y1) / 2
  const pitch = -Math.atan2(y1 - y0, Math.hypot(X - x, Z - z))
  const length = Math.hypot(X - x, Z - z, y1 - y0),
    a = Math.atan2(X - x, Z - z)
  b.block((x + X) / 2, mid + 0.019, (z + Z) / 2, 0.352, 0.024, length, 0xede129, tactilePbr, a, pitch)
  for (const n of [-2, -1, 0, 1, 2]) {
    b.block(
      (x + X) / 2 + n * 0.065 * Math.cos(a),
      mid + 0.037,
      (z + Z) / 2 - n * 0.065 * Math.sin(a),
      0.026,
      0.012,
      length,
      0xffff56,
      tactilePbr,
      a,
      pitch,
    )
  }
}
function warningTiles(b: Batch) {
  for (const r of [...centralBanks.values(), ...[...westBanks.values()].flat()]) {
    const yaw = Math.atan2(r.dx, r.dz)
    const width = (r.paired ? r.w - (r.divider ?? 0) : 2 * r.w) - 0.16
    const offsets = r.moving ? beltDirections(r).map((d) => beltCenter(r, d)) : [0]
    for (const off of offsets) {
      const q = rampPoint(r, -1.04, off)
      b.block(q.x, 0.034, q.z, width, 0.016, 0.36, 0xf1f62a, jrPbr().tactilePbr, yaw)
      const count = Math.floor((width - 0.08) / 0.104)
      for (let i = 0; i <= count; ++i) {
        const tile = rampPoint(r, -1.04, off + (i - count / 2) * 0.104)
        b.block(tile.x, 0.049, tile.z, 0.038, 0.017, 0.292, 0xffff45, jrPbr().tactilePbr, yaw)
      }
    }
  }
}

function guidance(b: Batch, y: number, runs: Point[][]) {
  for (const run of runs) {
    for (let i = 1; i < run.length; i++) {
      const [x, z] = run[i - 1],
        [X, Z] = run[i]
      tactile(b, y, x, z, X, Z)
    }
  }
}

function northGuidance(b: Batch) {
  // Join the existing ribs in the local frame of the viaduct, not
  // at its northern wall corner (the kerb is offset on a skew).
  const { x, z, yaw, length } = wallEast
  const end = localPoint(x, z, yaw, length * 0.5, 3.434 * Math.sin(yaw))
  const bus: Point = [eastCurb(-50.34), -50.34]
  guidance(b, 0, [
    [
      [120.181, -44.85],
      [142.8, -44.85],
      [143.7, -81.2],
      [159.32, -80.713],
    ],
    [
      [120.181, -59.6],
      [143.16, -59.6],
    ],
    [
      [130.85, -59.6],
      [130.85, -64],
      [131.85, -64],
    ],
    [
      [140.17, -76.31],
      [143.58, -76.31],
    ],
    [[143.06, -55.42], [168.55, -55.42], [168.55, -50.34], bus],
    [
      [151, -55.42],
      [151, -58.84],
    ],
    [end, [179.7, -61.9]],
  ])
  for (const [x, z] of [
    [120, -44.85],
    [120, -59.6],
    [130.85, -59.6],
    [143.16, -59.6],
    [143.58, -76.31],
    [143.06, -55.42],
    [151, -55.42],
    bus,
  ]) {
    b.block(x, 0.036, z, 0.597, 0.018, 0.597, 0xefe731, jrPbr().tactilePbr)
    for (let i = -3; i <= 3; i++)
      for (let j = -3; j <= 3; j++)
        b.block(x + i * 0.079, 0.051, z + j * 0.079, 0.031, 0.012, 0.031, 0xffff66, jrPbr().tactilePbr)
  }
}


type TileBox = { x0: number; x1: number; z0: number; z1: number }
type ObliqueCut = { r: Ramp; t0: number; t1: number; hw: number }

function subtractBox(box: TileBox, cut: TileBox): TileBox[] {
  if (box.x1 <= cut.x0 + 0.01 || box.x0 >= cut.x1 - 0.01 || box.z1 <= cut.z0 + 0.01 || box.z0 >= cut.z1 - 0.01) {
    return [box]
  }
  const out: TileBox[] = []
  if (box.x0 < cut.x0 - 0.01) out.push({ x0: box.x0, x1: cut.x0, z0: box.z0, z1: box.z1 })
  if (box.x1 > cut.x1 + 0.01) out.push({ x0: cut.x1, x1: box.x1, z0: box.z0, z1: box.z1 })
  const mx0 = Math.max(box.x0, cut.x0)
  const mx1 = Math.min(box.x1, cut.x1)
  if (mx1 - mx0 > 0.02) {
    if (box.z0 < cut.z0 - 0.01) out.push({ x0: mx0, x1: mx1, z0: box.z0, z1: cut.z0 })
    if (box.z1 > cut.z1 + 0.01) out.push({ x0: mx0, x1: mx1, z0: cut.z1, z1: box.z1 })
  }
  return out
}

function inObliqueCut(cut: ObliqueCut, u: number, v: number) {
  const t = along(cut.r, u, v)
  return t >= cut.t0 && t <= cut.t1 && Math.abs(across(cut.r, u, v)) <= cut.hw
}

function clipOblique(
  pieces: TileBox[],
  cuts: readonly ObliqueCut[],
  cx: number,
  cz: number,
  rot: number,
): TileBox[] {
  if (!cuts.length) return pieces
  const out: TileBox[] = []
  const visit = (box: TileBox) => {
    const w = box.x1 - box.x0
    const d = box.z1 - box.z0
    if (w < 0.04 || d < 0.04) return
    const mx = (box.x0 + box.x1) * 0.5
    const mz = (box.z0 + box.z1) * 0.5
    const pts = [
      localPoint(cx, cz, rot, box.x0, box.z0),
      localPoint(cx, cz, rot, box.x1, box.z0),
      localPoint(cx, cz, rot, box.x1, box.z1),
      localPoint(cx, cz, rot, box.x0, box.z1),
      localPoint(cx, cz, rot, mx, mz),
    ]
    let anyHit = false
    let allHit = true
    for (const [u, v] of pts) {
      const hit = cuts.some((c) => inObliqueCut(c, u, v))
      if (hit) anyHit = true
      else allHit = false
    }
    if (!anyHit) {
      out.push(box)
      return
    }
    if (allHit || (w <= 0.34 && d <= 0.34)) return
    if (w >= d) {
      visit({ x0: box.x0, x1: mx, z0: box.z0, z1: box.z1 })
      visit({ x0: mx, x1: box.x1, z0: box.z0, z1: box.z1 })
    } else {
      visit({ x0: box.x0, x1: box.x1, z0: box.z0, z1: mz })
      visit({ x0: box.x0, x1: box.x1, z0: mz, z1: box.z1 })
    }
  }
  for (const p of pieces) visit(p)
  return out
}

type B1HallZone = 'sakuraWest' | 'sakuraY11' | 'midoExit8'

function b1PosterMaterial(key: string, titleJp: string, titleEn: string, subEn: string, bgA: string, bgB: string, accent: string) {
  return signMaterial(
    key,
    2.56,
    1.44,
    (c, w, h) => {
      const grad = c.createLinearGradient(0, 0, w, h)
      grad.addColorStop(0, bgA)
      grad.addColorStop(1, bgB)
      c.fillStyle = grad
      c.fillRect(0, 0, w, h)
      c.fillStyle = accent
      c.fillRect(0, 0, w, 10)
      c.fillRect(0, h - 10, w, 10)
      c.strokeStyle = accent + '88'
      c.lineWidth = 3
      c.strokeRect(18, 22, w - 36, h - 44)
      c.fillStyle = accent + '26'
      c.beginPath()
      c.arc(w * 0.84, h * 0.48, h * 0.36, 0, Math.PI * 2)
      c.fill()
      label(c, 'OSAKA STATION CITY · UMEDA B1', 40, h * 0.24, h * 0.1, accent, 720, 'left', w - 80)
      label(c, titleJp, 40, h * 0.52, h * 0.2, '#ffffff', 820, 'left', w - 90)
      label(c, titleEn, 40, h * 0.74, h * 0.115, '#e8edf5', 660, 'left', w - 90)
      label(c, subEn, 40, h * 0.88, h * 0.082, '#c8d2e0', 540, 'left', w - 90)
    },
    {
      pxPerMeter: 200,
      maxW: 512,
      maxH: 288,
      lit: true,
      name: `B1 transfer poster ${key}`,
      theme: 'osc',
      texts: [titleJp, titleEn],
      role: 'b1-transfer-poster',
    },
  )
}

function b1TransferMaterials(zone: B1HallZone): T.Material[] {
  const posterA = b1PosterMaterial(
    'b1-transfer-osc-winter',
    '大阪ステーションシティ 地下連絡通路',
    'OSAKA STATION CITY · UMEDA UNDERGROUND',
    'JR OSAKA STA. · KITTE OSAKA · NISHI-UMEDA · UMEDA',
    '#1b2638',
    '#2d4363',
    '#e3bd74',
  )
  const posterB = b1PosterMaterial(
    'b1-transfer-kansai-rail',
    'JR西日本 · 関西エリア広域アクセス',
    'JR-WEST REGIONAL & AIRPORT EXPRESS',
    'KYOTO · KOBE · NARA · KANSAI AIRPORT (HARUKA)',
    '#182e3b',
    '#285168',
    '#6cc6e8',
  )
  if (zone === 'sakuraWest') {
    const way = umedaFaceMaterial(
      {
        jp: '桜橋口 · CROST大阪 · KITTE大阪 · 西梅田',
        en: 'JR Sakurabashi Gate · CROST · KITTE Osaka · Nishi-Umeda',
        badges: ['JR', 'Y11'],
        floor: 'B1',
        align: 'center',
      },
      2.56,
      1.44,
      'umedaTransit',
      'B1 Sakurabashi-West wayfinding bay',
    )
    return [way, posterA, way, posterB]
  }
  if (zone === 'sakuraY11') {
    const way = umedaFaceMaterial(
      {
        jp: '四つ橋線 西梅田駅 · ハービス · JR大阪駅',
        en: 'Yotsubashi Line Nishi-Umeda · HERBIS · JR Osaka Sta.',
        badges: ['Y11', 'JR'],
        floor: 'B1',
        align: 'center',
      },
      2.56,
      1.44,
      'umedaTransit',
      'B1 Sakurabashi-Y11 wayfinding bay',
    )
    return [way, posterB, way, posterA]
  }
  const way = umedaFaceMaterial(
    {
      jp: '御堂筋線 梅田駅 · 8号出口 · JR御堂筋南口',
      en: 'Midosuji Line Umeda · Exit 8 · JR Midosuji South / Bus',
      badges: ['M16', 'JR', 'BUS'],
      floor: 'B1',
      align: 'center',
    },
    2.56,
    1.44,
    'umedaTransit',
    'B1 Midosuji Exit 8 wayfinding bay',
  )
  return [way, posterA]
}

function b1TransferWall(
  b: Batch,
  y: number,
  H: number,
  x: number,
  z: number,
  X: number,
  Z: number,
  angle: number,
  mats: readonly T.Material[],
) {
  const length = Math.hypot(X - x, Z - z)
  if (length < 0.25) return
  const midX = (x + X) * 0.5
  const midZ = (z + Z) * 0.5
  const nx = -Math.sin(angle)
  const nz = -Math.cos(angle)
  const { honedMarble, flamedGranite, paintedSteel, architecturalWood } = jrPbr()

  // Layered stone wall: dark flamed-granite dado + stainless chair-rail + honed-marble upper + charcoal cove fascia
  b.block(midX, y + 2.5, midZ, length, 2.8, 0.14, 0xe6e0d4, honedMarble, angle)
  b.block(midX, y + 0.535, midZ, length, 1.05, 0.152, 0x5a5856, flamedGranite, angle)
  b.block(midX, y + 0.08, midZ, length, 0.16, 0.164, 0x2d3035, steel, angle)
  b.block(midX, y + 1.075, midZ, length, 0.05, 0.168, 0x8c877c, steel, angle)
  b.block(midX, y + H - 0.21, midZ, length, 0.42, 0.156, 0x3a3d42, paintedSteel, angle)
  b.block(midX + nx * 0.082, y + H - 0.44, midZ + nz * 0.082, Math.max(0.1, length - 0.08), 0.04, 0.024, 0xfff1d6, glow, angle)

  const usable = length - 0.48
  if (usable < 0.2) return
  const bays = Math.max(1, Math.round(usable / 6))
  const step = usable / bays
  const ux = (X - x) / length
  const uz = (Z - z) / length
  for (let i = 0; i <= bays; i++) {
    const alongPos = 0.24 + i * step
    const px = x + ux * alongPos
    const pz = z + uz * alongPos
    // Rhythmic stone pilasters with warm oak vertical inlay strictly inset within [0, length] and flush (<= 0.114 m inward)
    b.block(px + nx * 0.088, y + H * 0.5, pz + nz * 0.088, 0.42, H - 0.04, 0.036, 0xd8d1c5, honedMarble, angle)
    b.block(px + nx * 0.09, y + 0.535, pz + nz * 0.09, 0.46, 1.05, 0.04, 0x454442, flamedGranite, angle)
    b.block(px + nx * 0.11, y + 2.48, pz + nz * 0.11, 0.14, 2.66, 0.008, 0xb68d5d, architecturalWood, angle)
    if (i === bays || step < 4.4 || length < 5.4) continue
    // Backlit transit wayfinding / poster lightbox centered inside each wide architectural bay
    const bx = x + ux * (alongPos + 0.5 * step)
    const bz = z + uz * (alongPos + 0.5 * step)
    const by = y + 2.34
    b.block(bx + nx * 0.086, by, bz + nz * 0.086, 2.68, 1.56, 0.032, 0x25282e, steel, angle)
    for (const sy of [-0.79, 0.79])
      b.block(bx + nx * 0.098, by + sy, bz + nz * 0.098, 2.64, 0.022, 0.012, 0xffefd2, glow, angle)
    b.wall(bx + nx * 0.108, by, bz + nz * 0.108, 2.56, 1.44, angle + Math.PI, mats[i % mats.length])
  }
}

// Use the exposed run only: the two ends open onto INOGATE and KITTE.
function westColonnade(b: Batch, edge: number, z0: number, z1: number, top: number) {
  const { flamedGranite, honedMarble, paintedSteel } = jrPbr()
  const balustradeGlass = archGlass()
  const x = edge - 0.05, span = z1 - z0, mid = (z0 + z1) / 2
  const bays = Math.max(1, Math.round(span / 14))
  const step = (span - 1.36) / bays
  b.block(x, top - 0.16, mid, 0.84, 0.32, span, 0x303336, steel)
  b.block(x + 0.26, top - 0.334, mid, 0.086, 0.052, span - 0.08, 0xffe6bf, glow)
  for (let i = 0; i <= bays; i++) {
    const z = z0 + 0.68 + i * step
    b.block(x, top / 2, z, 0.54, top, 1.06, 0x494747, honedMarble)
    b.block(x, 0.21, z, 0.66, 0.42, 1.22, 0x313033, flamedGranite)
    b.block(x, 0.437, z, 0.604, 0.04, 1.16, 0x938c7e, steel)
    b.block(x, top - 0.465, z, 0.76, 0.32, 1.32, 0x383a3e, steel)
    for (const side of [-1, 1])
      b.block(x + 0.27, (top - 0.16) / 2, z + side * 0.434, 0.054, top - 0.98, 0.065, 0x292c30, steel)
    if (i === bays) continue
    // Folded warm reflector between the capitals; leave the view out
    // below the fascia and above the glazed handrail completely open.
    b.block(x + 0.558, top - 0.166, z + step / 2, 0.38, 0.059, step - 1.34, 0xe6c39b, paintedSteel, 0, 0, 0.53)
    b.block(x + 0.432, top - 0.291, z + step / 2, 0.071, 0.038, step - 1.42, 0xffd498, glow)
    const clear = step - 1.06, panels = Math.max(1, Math.ceil(clear / 2.4))
    const pitch = clear / panels
    b.block(x, 0.09, z + step / 2, 0.29, 0.18, step - 1.2, 0x555253, flamedGranite)
    b.pipe(x, 1.15, z + 0.53, x, 1.15, z + step - 0.53, 0.063, steelGray, steel)
    for (let j = 0; j < panels; j++) {
      const start = z + 0.53 + j * pitch
      if (j) b.block(x, 0.66, start, 0.084, 0.98, 0.054, steelGray, steel)
      b.block(x, 0.615, start + pitch / 2, 0.024, 0.87, pitch - 0.056, ARCH_GLASS_COLOR, balustradeGlass)
    }
  }
}

export function halls(scene: T.Scene, ticketing = jrTicketing()) {
  const { paintedSteel, perforatedMetal } = jrPbr()
  const tick = ticketGates(scene, ticketing),
    west = westWaiting(scene),
    link = westTransfer(scene),
    islands = lightIslands(scene),
    media = jrMedia(scene),
    stalls = jrStands(scene),
    court = eastCourtArt(scene),
    cafe = deliCafe(scene),
    express = bridgeCafe(scene),
    exits = midoExits(scene),
    midLevel = midoLandingArt(scene),
    eastWells = midoBeltArt(scene),
    groundBanks = groundServicesArt(scene),
    passages = jrPassages(scene, ticketing.legend),
    facilities = concourseFacilities(scene),
    serviceCore = centralServiceHall(scene, ticketing),
    lost = lostProperty(scene),
    busTicketCenter = busTicketCenterArt(scene),
    northConcourse = northConcourseArt(scene),
    islandsCentral = centralIslandsArt(scene),
    courtArcades = centralCourtArcades(scene),
    westDetail = westGateDetail(scene),
    umestWest = umestWestArt(scene),
    midoSouth = midoSouthDetailsArt(scene),
    departureBell = tabidachiArt(scene),
    dawn = akatsukiArt(scene),
    umekitaLabo = umekitaLaboArt(scene),
    umekitaStreet = umekitaExitArt(scene),
    m2Amenities = m2AmenitiesArt(scene),
    undercroft = mezzanineLights(scene),
    panel = jrPanels(scene)
  const groups: { group: T.Group; x: number; y: number; z: number; r: number; west: boolean }[] = []
  const mezzanine = areas.filter((a) => a.y === 3 && a.paid)
  const m2OwnedCeilings = [sakuraHall, centralHall, loopArm]
  const b1WallMats: Record<B1HallZone, T.Material[]> = {
    sakuraWest: b1TransferMaterials('sakuraWest'),
    sakuraY11: b1TransferMaterials('sakuraY11'),
    midoExit8: b1TransferMaterials('midoExit8'),
  }
  for (const a of areas) {
    if (a === linkHall || !['paid', 'hall', 'underground'].includes(a.style)) continue
    const { y } = a,
      cx = (a.x0 + a.x1) / 2,
      cz = (a.z0 + a.z1) / 2,
      w = a.x1 - a.x0,
      d = a.z1 - a.z0
    const g = new T.Group(),
      b = new Batch(g)
    const west = y === 0 && !!a.paid && contains(a, westBank.to.x, westBank.to.z)
    const westPlaza = y === 0 && a.x0 === -232 && a.z0 === -60
    const sakuraHall1f = y === 0 && a.x1 === -122 && a.z0 === -60
    const b1Zone: B1HallZone | undefined =
      y !== -6
        ? undefined
        : a.x0 === -189 && a.x1 === -91 && a.z0 === 96 && a.z1 === 118
          ? 'sakuraWest'
          : a.x0 === -115 && a.x1 === -91 && a.z0 === 100 && a.z1 === 256
            ? 'sakuraY11'
            : a.x0 === 124 && a.x1 === 167 && a.z0 === 43 && a.z1 === 60
              ? 'midoExit8'
              : undefined
    if (westPlaza) g.name = 'West Gate plaza'
    if (sakuraHall1f) g.name = 'Sakurabashi outer hall'
    groups.push({ group: g, x: cx, y, z: cz, west, r: Math.hypot(w, d) / 2 })
    scene.add(g)
    const H = enclosure(a)!.height
    const top = y + H
    if (west) westHallBacking(g, a, top)
    boundary(a, (x, z, X, Z, angle) => {
      const length = Math.hypot(x - X, z - Z),
        midX = (x + X) / 2,
        midZ = (z + Z) / 2
      if (y === 0 && Math.abs(midX + 232) < 0.25 && midZ > -60.5 && midZ < 46.5 && x === X) {
        westColonnade(b, midX, Math.min(z, Z), Math.max(z, Z), top)
        return
      }
      // Open-air 1F street / bus curb edges must stay open rather than erecting 4 m glass barriers:
      // - Sakurabashi / Yotsubashi-suji south (z=62, x<-65) & NW (z=-76, x<-120)
      // - Midosuji South open-air city bus curb (z=62, x>95; east edge x=148, z>54)
      // - Carillon 1F open-air walkway (east edge x=148, z<-60; north edge z=-76, x>120)
      if (
        y === 0 &&
        ((z === Z &&
          ((Math.abs(midZ - 62) < 0.25 && (midX < -65 || midX > 95)) ||
            (Math.abs(midZ + 76) < 0.25 && (midX < -120 || midX > 120)))) ||
          (x === X && Math.abs(midX - 148) < 0.25 && (midZ > 54 || midZ < -60)))
      ) {
        return
      }
      if (y === 3 && a.z0 >= -58) {
        liner(b, midX, midZ, length, angle)
        return
      }
      if (b1Zone) {
        // Deduplicate the shared x=-91 wall on z∈[100,118] already owned by B1 Sakurabashi-West.
        if (b1Zone === 'sakuraY11' && Math.abs(midX + 91) < 0.25 && x === X) {
          const zLo = Math.max(Math.min(z, Z), 118)
          const zHi = Math.max(z, Z)
          if (zHi - zLo > 0.25) b1TransferWall(b, y, H, x, zLo, X, zHi, angle, b1WallMats[b1Zone])
          return
        }
        b1TransferWall(b, y, H, x, z, X, Z, angle, b1WallMats[b1Zone])
        return
      }
      if (y >= 0) {
        drawArchitecturalGlassWall(b, { x: midX, y, z: midZ, yaw: angle, length, height: H })
        return
      }
      b.block(midX, y + H / 2, midZ, length, H, 0.14, 0xe9e4d6, archPlasterMat(), angle)
      for (const off of [0.11, 1.26, H - 0.15])
        b.block(midX, y + off, midZ, length * 0.999, 0.13, 0.19, steelGray, steel, angle)
      for (let j = 0; j < length; j += 2.4)
        b.block(
          x + ((X - x) * j) / length,
          y + H / 2,
          z + ((Z - z) * j) / length,
          0.09,
          H - 0.02,
          0.16,
          dark,
          steel,
          angle,
        )
    })
    // Modular soffit leaves the headroom over every flight completely open.
    const roof = new T.Group()
    if (westPlaza) roof.name = 'West Gate plaza soffit'
    g.add(roof)
    const lights = new Batch(roof)
    roof.position.set(cx, 0, cz)
    const [first, next, other] = a.ring ?? []
    const width = a.ring ? Math.hypot(next[0] - first[0], next[1] - first[1]) : w
    const depth = a.ring ? Math.hypot(other[0] - next[0], other[1] - next[1]) : d
    if (a.ring) roof.rotation.y = Math.atan2(first[1] - next[1], next[0] - first[0])
    const rot = roof.rotation.y
    const nx = Math.ceil(width / 3),
      nz = Math.ceil(depth / 4),
      sx = width / nx,
      sz = depth / nz
    const hasOwnM2Ceiling =
      y === 3 &&
      m2OwnedCeilings.some((m) => m.x0 === a.x0 && m.x1 === a.x1 && m.z0 === a.z0 && m.z1 === a.z1)
    if (!enclosure(a)!.atrium && !midoLanding.areas.includes(a) && !hasOwnM2Ceiling) {
      const axisCuts: TileBox[] = []
      const obliqueCuts: ObliqueCut[] = []
      const hasAtriumWell =
        y === 0 &&
        !a.ring &&
        a.x1 > atriumWell.x0 &&
        a.x0 < atriumWell.x1 &&
        a.z1 > atriumWell.z0 &&
        a.z0 < atriumWell.z1
      // Crisp aluminum drip-edge fascia framing the Sakurabashi open canopy overhang at x=-140 & z=62.
      if (y === 0 && !a.ring && a.x0 === -180 && a.z0 === 46 && a.z1 === 62) {
        lights.block(-140.06 - cx, top + 0.02, 54 - cz, 0.1, 0.24, 16.08, 0xd8dad6, paintedSteel)
        lights.block(-140.06 - cx, top - 0.11, 54 - cz, 0.12, 0.036, 16.1, 0x45494d, steel)
        lights.block(-110.5 - cx, top + 0.02, 62.06 - cz, 59.0, 0.24, 0.1, 0xd8dad6, paintedSteel)
        lights.block(-110.5 - cx, top - 0.11, 62.06 - cz, 59.04, 0.036, 0.12, 0x45494d, steel)
      }
      if (y === 0 && !a.ring && a.z0 < -60 && a.z1 > -76 && a.x0 < -146.1 && a.x1 > -169.0) {
        // Cut North Hall ceiling tiles flush at the Yotsubashi-suji roadway opening (-169.0 .. -146.1).
        axisCuts.push({
          x0: -169.0 - cx,
          x1: -146.1 - cx,
          z0: -76 - cz,
          z1: -60 - cz,
        })
      }
      if (hasAtriumWell) {
        axisCuts.push({
          x0: atriumWell.x0 - cx,
          x1: atriumWell.x1 - cx,
          z0: atriumWell.z0 - cz,
          z1: atriumWell.z1 - cz,
        })
        // Crisp perimeter bulkhead sealing the 1F->2F plenum around the exact atriumWell edge
        const wellZ0 = Math.max(a.z0, atriumWell.z0)
        const wellZ1 = Math.min(a.z1, atriumWell.z1)
        const wellD = wellZ1 - wellZ0
        const wellZ = (wellZ0 + wellZ1) * 0.5 - cz
        const wellX = (atriumWell.x0 + atriumWell.x1) * 0.5 - cx
        const wellW = atriumWell.x1 - atriumWell.x0
        const bhH = 5.96 - (top - 0.06)
        const bhY = (top - 0.06 + 5.96) * 0.5
        if (wellD > 0.1) {
          for (const side of [-1, 1]) {
            const bx = (side < 0 ? atriumWell.x0 - 0.04 : atriumWell.x1 + 0.04) - cx
            lights.block(bx, bhY, wellZ, 0.08, bhH, wellD + 0.08, 0xeae5db, paintedSteel)
            lights.block(bx, top - 0.03, wellZ, 0.12, 0.08, wellD + 0.12, 0x57544f, steel)
          }
        }
        if (atriumWell.z1 <= a.z1 + 0.01 && atriumWell.z1 >= a.z0 - 0.01) {
          const bz = atriumWell.z1 + 0.04 - cz
          lights.block(wellX, bhY, bz, wellW + 0.16, bhH, 0.08, 0xeae5db, paintedSteel)
          lights.block(wellX, top - 0.03, bz, wellW + 0.2, 0.08, 0.12, 0x57544f, steel)
        }
      }
      for (const r of ramps) {
        if (r.from.y > y || r.to.y <= y) continue
        if ((y === 0 || y === -6) && paid(r.from) !== !!a.paid) continue
        const rx0 = Math.min(r.from.x, r.to.x) - r.w - 0.2
        const rx1 = Math.max(r.from.x, r.to.x) + r.w + 0.2
        const rz0 = Math.min(r.from.z, r.to.z) - r.w - 0.2
        const rz1 = Math.max(r.from.z, r.to.z) + r.w + 0.2
        if (rx1 < a.x0 || rx0 > a.x1 || rz1 < a.z0 || rz0 > a.z1) continue
        const fullWell = r.from.y === 0 && r.to.y === 3 && bankOf.has(r)
        const t0 = fullWell ? -0.05 : runAtRise(r, Math.max(0, top - 2.35 - r.from.y))
        const t1 = r.length + 0.05
        if (t0 >= t1) continue
        const hw = r.w + 0.06
        const [ldx, ldz] = localPoint(0, 0, -rot, r.dx, r.dz)
        if (Math.abs(ldx) < 0.02 || Math.abs(ldz) < 0.02) {
          const corners = [
            rampPoint(r, t0, -hw),
            rampPoint(r, t0, hw),
            rampPoint(r, t1, -hw),
            rampPoint(r, t1, hw),
          ].map((p) => localPoint(0, 0, -rot, p.x - cx, p.z - cz))
          axisCuts.push({
            x0: Math.min(...corners.map((c) => c[0])),
            x1: Math.max(...corners.map((c) => c[0])),
            z0: Math.min(...corners.map((c) => c[1])),
            z1: Math.max(...corners.map((c) => c[1])),
          })
        } else {
          obliqueCuts.push({ r, t0, t1, hw })
        }
      }
      for (let i = 0; i < nx; i++)
        for (let j = 0; j < nz; j++) {
          const x = -width / 2 + (i + 0.5) * sx,
            z = -depth / 2 + (j + 0.5) * sz
          const [u, v] = localPoint(cx, cz, rot, x, z)
          if (y === 0 && u > deli.x && u < deli.x + deli.depth && Math.abs(v - deli.z) < deli.width / 2)
            continue
          if (y === 0 && mezzanine.some((m) => contains(m, u, v, 2.1))) continue
          // The bottom few treads of the M2 returns share the 1F
          // ceiling envelope before rising clear of the light trays.
          if (
            y === 0 &&
            jrMezzanine.ramps.some(
              (r) => r.from.y === 3 && onRamp(r, u, v, 2.02) && Math.abs(u - r.from.x) < 4.05,
            )
          )
            continue
          let pieces: TileBox[] = [{ x0: x - sx / 2, x1: x + sx / 2, z0: z - sz / 2, z1: z + sz / 2 }]
          for (const cut of axisCuts) pieces = pieces.flatMap((p) => subtractBox(p, cut))
          pieces = clipOblique(pieces, obliqueCuts, cx, cz, rot)
          for (const p of pieces) {
            const pw = p.x1 - p.x0
            const pd = p.z1 - p.z0
            if (pw < 0.04 || pd < 0.04) continue
            const lx = (p.x0 + p.x1) * 0.5
            const lz = (p.z0 + p.z1) * 0.5
            const [pu, pv] = localPoint(cx, cz, rot, lx, lz)
            const clipped = pw < sx - 0.05 || pd < sz - 0.05
            const pi = clipped && pd < 2.2 && (3 * i + j) % 7 === 0 ? i + 2 : i
            if (panel(lights, a, lx, lz, pu, pv, pi, j, pw, pd, top)) continue
            lights.block(
              lx,
              top,
              lz,
              Math.max(0.02, pw - 0.012),
              0.106,
              Math.max(0.02, pd - 0.016),
              y < 0 ? 0xedeae0 : 0xe4e2da,
              archPlasterMat(),
            )
            if (pw >= 0.4) {
              for (let k = 0; k < 3; k++)
                lights.block(lx + pw * (k / 3 - 0.5), top - 0.062, lz, 0.024, 0.026, pd, 0xa8aca9, steel)
            }
            if (i % 2 === 0 && pw >= 0.7 && pd >= 0.6) {
              lights.block(lx, top - 0.068, lz, 0.22, 0.036, Math.max(0.16, pd - 0.24), 0x4b5056, paintedSteel)
              lights.block(
                lx,
                top - 0.09,
                lz,
                0.13,
                0.018,
                Math.max(0.1, pd - 0.36),
                y < 0 ? 0xfff3de : 0xfff8ec,
                glow,
              )
            } else if (j % 3 === 1 && pw >= 1.4 && pd >= 2.4) {
              lights.block(lx, top - 0.064, lz, 0.52, 0.024, 0.46, 0xc2c5c3, perforatedMetal)
            }
          }
        }
    }
    lights.finish(54)
    if (a.style === 'hall' && w >= 15 && d >= 40) {
      const px =
        a.x0 === -17
          ? -3
          : a.x0 === 108
            ? 120
            : sakuraHall1f
              ? sakuraSpine
              : westPlaza
                ? -211.76
                : cx + 1.8
      if (a.x0 === -17 && y === 0) {
        const west = crostEntrances.find((e) => e.ref === 67)!.flights[0].to
        const east = crostEntrances.find((e) => e.ref === 69)!.flights[0].to
        guidance(b, y, [
          [[px, a.z0], [px, islandBounds.north.z0-2.6], [2.6,islandBounds.north.z0-2.6],
            [2.6,islandBounds.north.z1+2.6],[px,islandBounds.north.z1+2.6],
            [px,islandBounds.south.z0-2.6],[2.6,islandBounds.south.z0-2.6],
            [2.6, islandBounds.south.z1+2.6], [px,islandBounds.south.z1+2.6],
            [px, west.z - 2.1], [west.x, west.z - 2.1], [west.x, west.z - 0.62]],
          [[49.5, east.z - 2.4], [east.x, east.z - 2.4], [east.x, east.z - 0.62]],
        ])
      } else if (a.x0===-82 && y===0) guidance(b,y,[ekiGuidance])
      else tactile(b, y, px, a.z0, px, a.z1)
    }
    b.finish()
  }
  const b = new Batch(scene)
  stairLids(b)
  const sakura = crostEntrances.find((e) => e.ref === 68)!.flights[0].to
  guidance(b, 0, [[
    [sakuraLanding.steps.to.x + 1.53, 42.1], [sakura.x, 42.1], [sakura.x, sakura.z - 0.62],
  ]])
  warningTiles(b)
  guidance(b, 0, westAisle)
  guidance(b, 3, m2Guidance)
  guidance(b, 12, bridgeGuidance)
  guidance(b, 12, bridgeAisle)
  guidance(b, 6, transferGuidance)
  northGuidance(b)
  // The south branch jogs around the entrance post and joins the covered bus walk.
  tactile(b, 0, 120.182, 40.38, 156.43, 40.38)
  tactile(b, 0, 138.853, 40.571, 138.853, 43.803)
  tactile(b, 0, 138.853, 43.803, 133.498, 45.692)
  tactile(b, 0, 133.498, 45.692, 128.4, 45.692)
  tactile(b, 0, 128.4, 45.695, 128.4, 46.614)
  tactile(b, 0, 157.086, 40.156, 159.514, 36.451)
  // The tactile route to Hankyu passes north of the tower. A branch
  // runs along the open event apron to the entrance beside the tea shop.
  tactile(b, 6, -94, -87, 22, -87)
  guidance(b, 6, [
    [
      [22, -87],
      [41.1, -82.9],
      [115.4, -84.1],
      [133.8, -83.2],
      [142.9, -83.3],
      [159.5, -80.3],
      [182, -73],
      [239, -53.3],
      [271, -40.1],
    ],
    [
      [133.8, -83.2],
      [133.43, -71.4],
      [126.942, -71.5],
    ],
    [
      [133.43, -71.4],
      [133.3, -65.7],
      [137, -64],
      [142.4, -61.2],
      [143.7, -58.6],
    ],
  ])
  // Mount at the approaches to the two banks. The central stair has no
  // ceiling to hang a board from: it is under the open oval on 5F.
  // Authentic Osaka Station City bronze-charcoal slim double-sided lightboxes
  // with diagonal vector arrows (zero visual clash with 2F/3F Atrium signs).
  for (const x of [-12.76, 7.27])
    umedaHangingSign(b, {
      x,
      y: 15.38,
      z: -65.72,
      w: 3.84,
      h: 0.76,
      rot: Math.PI,
      theme: 'osc',
      front: {
        jp: '連絡橋口 ・ 時空の広場',
        en: 'Bridge Gate / Toki-no-Hiroba',
        arrow: x < 0 ? 'upLeft' : 'upRight',
        arrowSide: x < 0 ? 'left' : 'right',
        floor: '3F',
        badges: ['JR'],
      },
      back: {
        jp: '中央北口・アトリウム広場',
        en: 'Central North Gate / Atrium',
        arrow: x < 0 ? 'upLeft' : 'upRight',
        arrowSide: x < 0 ? 'left' : 'right',
        floor: '2F',
      },
      ceilingY: 16.85,
      name: 'Atrium 3F bridge sign',
    })
  umedaHangingSign(b, {
    x: -3,
    y: -3.02,
    z: 102,
    w: 5.2,
    h: 0.88,
    rot: Math.PI,
    theme: 'umedaTransit',
    front: {
      jp: '阪神電車 ・ 地下街',
      en: 'Hanshin Railway / DIAMOR',
      arrow: 'up',
      badges: ['HS'],
    },
    back: {
      jp: 'JR 大阪駅 ・ 中央南口',
      en: 'JR Osaka Station / Central South Gate',
      arrow: 'up',
      badges: ['JR'],
    },
    ceilingY: -2.26,
    name: 'Central south B1 link',
  })
  b.finish(92)
  return (time: number, p: Pos, exhibit?:ExhibitCue) => {
    tick(time, p)
    west(p)
    link(p)
    stalls(p,time)
    court(p)
    cafe(p)
    express(p)
    exits(p)
    midLevel(p,time)
    eastWells(p)
    islands(p)
    undercroft(p)
    media(time, p)
    passages(time, p)
    facilities(p)
    serviceCore(p, time)
    lost(p)
    busTicketCenter(time, p)
    northConcourse(p)
    islandsCentral(p,time)
    courtArcades(p,time)
    westDetail(p)
    umestWest(p,time)
    midoSouth(p)
    departureBell(time, p)
    dawn(p, time)
    groundBanks(p)
    umekitaLabo(time, p, exhibit)
    umekitaStreet(p)
    m2Amenities(time, p)
    for (const { group, x, y, z, r, west } of groups)
      group.visible = (p.y >= y - 7 || (west && seesWestHall(p))) && p.y <= y + 5.95 && Math.hypot(p.x - x, p.z - z) < r + 85
  }
}
