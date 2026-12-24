import { visibleNear } from '../../../core/runtime/textureStream.ts'
import * as T from 'three'
import {
  Batch,
  glow,
  steel,
  glass,
  steelGray,
  dark,
  solid,
  canvas,
  label,
  contact,
} from '../../../core/art.ts'
import { umedaHangingSign } from '../signage/index.ts'
import { areas, gates, ramps, onRamp, boundary, enclosure, type Pos } from '../world.ts'
import { contains, localPoint, type Point } from '../../../core/world.ts'
import { westWaiting } from './jrWestHall.ts'
import { jrPassages, liner } from './jrPassages.ts'
import { bridgeCafe } from './bridgeCafe.ts'
import { deliCafe } from './deliCafe.ts'
import { deli } from './eastCourtLayout.ts'
import { eastCourtArt } from './eastCourt.ts'
import { eastCurb, wallEast } from './midoStreetLayout.ts'
import { midoBeltArt } from './midoBelts.ts'
import { midoLandingArt } from './midoLanding.ts'
import { midoLanding } from './midoLandingLayout.ts'
import { midoExits } from './midoExits.ts'
import { jrStands } from './jrStands.ts'
import { jrMedia } from '../signage/jrMedia.ts'
import { jrPanels, lightIslands, stairLids, mezzanineLights } from './jrSoffits.ts'
import { jrTurnstiles, jrIcLanes } from './jrTurnstiles.ts'
import { jrTicketing } from './jrTicketing.ts'
import { gateCeiling, jrWaymarks, type TicketLine } from '../signage/jrWaymarks.ts'
import { westTransfer } from './westTransfer.ts'
import { linkHall } from './westTransferLayout.ts'
import { concourseFacilities } from './concourseFacilities.ts'
import { centralServiceHall } from './centralServiceHall.ts'
import { centralCourtArcades } from './centralCourtArcades.ts'
import { westGateDetail } from './westGateDetail.ts'
import { umestWestArt } from './umestWestArt.ts'
import { midoSouthDetailsArt } from './midoSouthDetailsArt.ts'
import { umekitaLaboArt } from './umekitaLaboArt.ts'
import { m2AmenitiesArt } from './m2AmenitiesArt.ts'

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
  const { y, sign, x, z, name } = g
  const plate = new T.PlaneGeometry()
  const width = 1.62
  for (let n = -4; n <= 4; n++) contact(b, 0, y, n * width, 2.12, 0.736)
  const lanes = jrIcLanes(g)
  const side = lanes.includes(width * 3.5) && !lanes.includes(width * -3.5) ? -1 : 1
  const near = side * width * 3.5
  for (const d of [-1, 1]) {
    b.block(d * 0.946, y + 0.009, 0, 0.105, 0.017, 13.194, 0x373938)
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
    b.block(a, y + 0.022, near, 0.533, 0.026, 0.674, 0xe2af28)
    for (let i = -3; i <= 3; i++)
      for (let j = -4; j <= 4; j++)
        b.block(a + 0.071 * i, y + 0.042, near + 0.071 * j, 0.025, 0.014, 0.025, 0xffd349)
  }
  const aisle =
    y === 12
      ? 8
      : y < 0
        ? 8.62
        : x === -17
          ? 14
          : x === 108
            ? 12
            : x === -201
              ? 10.76
              : x === -48
                ? 8
                : 52 - z
  tactile(b, y, sign * (lanes.length === 8 ? 2.763 : 1.602), near, sign * aisle, near)
  if (y === -6) tactile(b, y, sign * aisle, -3.27, sign * aisle, near)
  if (name === '南口' || name === '桜橋口') tactile(b, y, aisle, near, aisle, -4.54)
}

function partition(b: Batch, g: TicketLine) {
  const { name, y, min, max, sign } = g
  const low = name === '桜橋口'
  const umekita = y === -6
  const bridge = y === 12
  const finish = name === 'エキマルシェ大阪口' ? 0x886846 : umekita ? 0x939999 : bridge ? 0xbac0bc : 0xe0dbce
  const cap = gateCeiling(g)
  const hub = umekita ? new T.CylinderGeometry(0.5, 0.5, 1, 32) : undefined
  for (const side of [-1, 1]) {
    const v = side * 7.27
    b.block(
      0,
      y + cap / 2,
      v,
      umekita ? 1.196 : 1.451,
      cap,
      1.197,
      finish,
      umekita ? steel : solid,
      0,
      0,
      0,
      hub,
    )
    b.block(0, y + 0.128, v, umekita ? 1.25 : 1.479, 0.256, 1.236, 0x454542, steel, 0, 0, 0, hub)
    for (const seam of [0.276, 1.209, 2.143, cap - 0.141]) {
      b.block(0, y + seam, v, umekita ? 1.208 : 1.462, 0.017, 1.212, 0x686d6c, steel, 0, 0, 0, hub)
    }
    if (name === 'エキマルシェ大阪口') {
      b.block(sign * 0.728, y + 1.986, v, 0.024, 3.412, 1.012, 0xbfd6d3, glow)
      for (let j = -6; j <= 6; j++)
        b.block(sign * 0.746, y + 1.985, v + j * 0.082, 0.026, 3.414, 0.015, 0x9f9580, steel)
      for (let j = -20; j <= 20; j++)
        b.block(sign * 0.746, y + 1.985 + j * 0.083, v, 0.026, 0.016, 1.028, 0x9f9580, steel)
    }
    contact(b, 0, y, v, 2.36, 1.94)
    const half = (cap - 2.174) / 2
    b.block(0, y + 2.174 + half, side * 11.162, 0.396, half * 2, 6.572, finish)
    for (let j = -2; j <= 2; j++)
      b.block(
        sign * 0.205,
        y + 2.174 + half,
        side * 11.162 + j * 1.277,
        0.023,
        half * 2,
        0.014,
        0x666a67,
        steel,
      )
    const extent = side > 0 ? max : -min
    const length = extent - 14.44,
      mid = side * (14.44 + length / 2)
    const belowM2 = low || (name === 'エキマルシェ大阪口' && side > 0)
    const height = bridge ? 1.453 : belowM2 ? 2.74 : umekita ? 3.99 : 3.88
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
      panelSkin ? glass : solid,
    )
    for (let i = 0; i <= modules; i++) {
      const h = side * (14.44 + ((length - 0.07) * i) / modules)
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
      open(u, v)
      if (boards.length) signs.clock.update(time)
      for (const board of boards) board.update(time)
    }
  }
}

function tactile(b: Batch, y: number, x: number, z: number, X: number, Z: number) {
  const length = Math.hypot(X - x, Z - z),
    a = Math.atan2(X - x, Z - z)
  b.block((x + X) / 2, y + 0.019, (z + Z) / 2, 0.352, 0.024, length, 0xe1a629, solid, a)
  for (const n of [-2, -1, 0, 1, 2]) {
    b.block(
      (x + X) / 2 + n * 0.065 * Math.cos(a),
      y + 0.037,
      (z + Z) / 2 - n * 0.065 * Math.sin(a),
      0.026,
      0.012,
      length,
      0xfeda56,
      solid,
      a,
    )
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
    b.block(x, 0.036, z, 0.597, 0.018, 0.597, 0xe3aa31)
    for (let i = -3; i <= 3; i++)
      for (let j = -3; j <= 3; j++)
        b.block(x + i * 0.079, 0.051, z + j * 0.079, 0.031, 0.012, 0.031, 0xffdd66)
  }
}

export function halls(scene: T.Scene, ticketing = jrTicketing()) {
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
    passages = jrPassages(scene, ticketing.legend),
    facilities = concourseFacilities(scene),
    serviceCore = centralServiceHall(scene, ticketing),
    courtArcades = centralCourtArcades(scene),
    westDetail = westGateDetail(scene),
    umestWest = umestWestArt(scene),
    midoSouth = midoSouthDetailsArt(scene),
    umekitaLabo = umekitaLaboArt(scene),
    m2Amenities = m2AmenitiesArt(scene),
    undercroft = mezzanineLights(scene),
    panel = jrPanels()
  const groups: { group: T.Group; x: number; y: number; z: number; r: number }[] = []
  const mezzanine = areas.filter((a) => a.y === 3 && a.paid)
  for (const a of areas) {
    if (a === linkHall || !['paid', 'hall', 'underground'].includes(a.style)) continue
    const { y } = a,
      cx = (a.x0 + a.x1) / 2,
      cz = (a.z0 + a.z1) / 2,
      w = a.x1 - a.x0,
      d = a.z1 - a.z0
    const g = new T.Group(),
      b = new Batch(g)
    groups.push({ group: g, x: cx, y, z: cz, r: Math.hypot(w, d) / 2 })
    scene.add(g)
    const H = enclosure(a)!.height
    const top = y + H
    boundary(a, (x, z, X, Z, angle) => {
      const length = Math.hypot(x - X, z - Z),
        midX = (x + X) / 2,
        midZ = (z + Z) / 2
      if (y === 3 && a.z0 >= -58) {
        liner(b, midX, midZ, length, angle)
        return
      }
      b.block(
        midX,
        y + H / 2,
        midZ,
        length,
        H,
        0.14,
        y < 0 ? 0xe9e4d6 : 0x8cbdca,
        y < 0 ? solid : glass,
        angle,
      )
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
    g.add(roof)
    const lights = new Batch(roof)
    roof.position.set(cx, 0, cz)
    const [first, next, other] = a.ring ?? []
    const width = a.ring ? Math.hypot(next[0] - first[0], next[1] - first[1]) : w
    const depth = a.ring ? Math.hypot(other[0] - next[0], other[1] - next[1]) : d
    if (a.ring) roof.rotation.y = Math.atan2(first[1] - next[1], next[0] - first[0])
    const nx = Math.ceil(width / 3),
      nz = Math.ceil(depth / 4),
      sx = width / nx,
      sz = depth / nz
    if (!enclosure(a)!.atrium && !midoLanding.areas.includes(a))
      for (let i = 0; i < nx; i++)
        for (let j = 0; j < nz; j++) {
          const x = -width / 2 + (i + 0.5) * sx,
            z = -depth / 2 + (j + 0.5) * sz
          const [u, v] = localPoint(cx, cz, roof.rotation.y, x, z)
          if (ramps.some((r) => r.from.y <= y && r.to.y > y && onRamp(r, u, v, 2.02))) continue
          if (y === 0 && u > deli.x && u < deli.x + deli.depth && Math.abs(v - deli.z) < deli.width / 2)
            continue
          if (y === 0 && mezzanine.some((a) => contains(a, u, v, 2.1))) continue
          if (y === 0 && Math.abs(u + 3.75) < 21 && v < -56) continue
          if (panel(lights, a, x, z, u, v, i, j, sx, sz, top)) continue
          lights.block(x, top, z, sx - 0.012, 0.106, sz - 0.016, y < 0 ? 0xe9e5d8 : 0xd4d5ce)
          for (let k = 0; k < 3; k++)
            lights.block(x + sx * (k / 3 - 0.5), top - 0.073, z, 0.028, 0.048, sz, 0x717576, steel)
          if (i % 2 === 0) {
            lights.block(x, top - 0.114, z, 0.51, 0.122, sz - 0.16, 0x384249, steel)
            for (const o of [-0.123, 0.123])
              lights.block(x + o, top - 0.188, z, 0.156, 0.03, sz - 0.41, y < 0 ? 0xfff3de : 0xf6faff, glow)
          } else if (j % 3 === 1) {
            lights.block(x, top - 0.083, z, 1.21, 0.048, 0.69, 0x64676b)
            for (let k = 0; k < 10; k++)
              lights.block(x, top - 0.11, z - 0.288 + k * 0.065, 1.17, 0.038, 0.022, 0xb7bdbd, steel)
            lights.dot(x, top - 0.11, z + 1, 0.17, 0.12, 0.17, 0xfaf8e8)
          }
        }
    lights.finish(54)
    if (a.style === 'hall' && w >= 15 && d >= 40) {
      const px =
        a.x0 === -17
          ? -3
          : a.x0 === 108
            ? 120
            : a.x0 === -82
              ? -56
              : a.x0 === -150
                ? -132
                : a.x0 === -232
                  ? -211.76
                  : cx + 1.8
      tactile(b, y, px, a.z0, px, a.z1)
    }
    b.finish()
  }
  const b = new Batch(scene)
  stairLids(b)
  tactile(b, 3, -38, -53.14, -38, 39.7)
  tactile(b, 3, -106, -53.1, -106, 26.305)
  tactile(b, 3, -106, 26.06, -38, 26.06)
  for (const z of [-35.8, -16.5, 2.48, 19.91, 39.78]) {
    tactile(b, 3, -38, z, -34.36, z)
    if (z < 25) tactile(b, 3, -106, z, -101.29, z)
  }
  tactile(b, 12, -2, -44, -2, 45)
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
    y: -2.25,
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
    ceilingY: -1.68,
    name: 'Central south B1 link',
  })
  b.finish(92)
  return (time: number, p: Pos) => {
    tick(time, p)
    west(p)
    link(p)
    stalls(p)
    court(p)
    cafe(p)
    express(p)
    exits(p)
    midLevel(p)
    eastWells(p)
    islands(p)
    undercroft(p)
    media(time, p)
    passages(time, p)
    facilities(p)
    serviceCore(p)
    courtArcades(p)
    westDetail(p)
    umestWest(p)
    midoSouth(p)
    umekitaLabo(time, p)
    m2Amenities(time, p)
    for (const { group, x, y, z, r } of groups)
      group.visible = p.y >= y - 7 && p.y <= y + 5.95 && Math.hypot(p.x - x, p.z - z) < r + 85
  }
}
