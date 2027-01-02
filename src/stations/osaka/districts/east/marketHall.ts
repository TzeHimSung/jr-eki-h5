import * as T from 'three'
import { Batch, canvas, glow, label, random, steel, warm } from '../../../../core/art.ts'
import { oscRetailPbr } from '../oscSharedArt.ts'
import { jrPbr } from '../../station/jrPbrPalette.ts'
import { addWellCollar, archPlasterMat } from '../../station/plenumKit.ts'
import { markets, seats, tables, marketFlight } from '../umekita/ggoLayout.ts'

const black = 0x1d1c1a
const disk = new T.CylinderGeometry(0.5, 0.5, 1, 16)
const signDisk = new T.CylinderGeometry(1, 1, 1, 64)
const circle = new T.CircleGeometry(1, 64)
const half = Math.PI / 2

function marketSign() {
  const map = canvas(768, 768, (c) => {
    c.fillStyle = '#121311'
    c.fillRect(0, 0, 768, 768)
    label(c, 'Time Out', 377, 301, 129, '#fffdf0', 650, 'center', 551)
    label(c, 'M A R K E T', 380, 445, 81, '#fffdec', 670, 'center', 563)
    label(c, 'O S A K A', 384, 541, 37, '#faecd2', 510, 'center')
    for (const y of [368, 499]) c.fillRect(129, y, 510, 4)
  })
  return new T.MeshBasicMaterial({ map, color: new T.Color(1.62, 1.57, 1.44) })
}

function emblem(b: Batch, x: number, z: number, yaw: number, sign: T.Material) {
  b.block(x, -2.966, z, 0.884, 0.16, 0.884, black, steel, yaw, half, 0, signDisk)
  b.pipe(x, -2.716, z, x, -1.78, z, 0.05, black, steel)
  for (const d of [-1, 1]) {
    b.block(
      x + 0.083 * Math.sin(yaw) * d,
      -2.966,
      z + 0.083 * Math.cos(yaw) * d,
      0.882,
      0.882,
      1,
      0xffffff,
      sign,
      yaw + (d < 0 ? Math.PI : 0),
      0,
      0,
      circle,
    )
  }
}

// Shared long tables, alternating standard and high stools, exposed black
// ceiling services and the suspended oak strips of Time Out Market Osaka.
export function marketHall(parent: T.Object3D) {
  const b = new Batch(parent),
    near = new Batch(parent),
    rng = random(6353)
  const pbr = oscRetailPbr()
  const jp = jrPbr()
  const plaster = archPlasterMat()
  const sign = marketSign()
  for (const [x, z, a] of [
    [-26.05, -4.8, half],
    [-59.1, 5.96, 0],
    [-84, -5.03, half],
  ])
    emblem(b, x, z, a, sign)
  // Open the ceiling and terminate the slats at the same well on the
  // sloping west bank. The deepest timber return needs 2.5 m below it.
  const halfWell = marketFlight.half + 0.245
  const left = marketFlight.x - halfWell,
    right = marketFlight.x + halfWell
  const header = marketFlight.z + (marketFlight.end - marketFlight.z) * 0.18
  const north = -24.115,
    south = 15.795
  // Open-to-1F Sunken Garden east stair well (strictly outside subgrade [-21.67,-6.35] x [-3.50,1.60])
  const eastWellX0 = -21.72,
    eastWellX1 = -6.3,
    eastWellZ0 = -3.54,
    eastWellZ1 = 1.64
  function beam(
    x: number,
    h: number,
    w: number,
    H: number,
    start: number,
    end: number,
    ink: number,
    m: T.Material = plaster,
  ) {
    if (x + w / 2 > left && x - w / 2 < right) end = Math.min(end, header)
    b.block(x, h, (start + end) / 2, w, H, end - start, ink, m)
  }
  // Main Time Out Market dark acoustic plenum ceiling (y in [-1.999, -1.771], strictly below -1.70 soffits.json)
  // Split cleanly around both west escalator well & east Sunken Garden stair well.
  b.block((-99.43 + eastWellX0) / 2, -1.885, (north + header) / 2, eastWellX0 - -99.43, 0.228, header - north, 0x242320, plaster)
  b.block((eastWellX0 + -18.57) / 2, -1.885, (north + eastWellZ0) / 2, -18.57 - eastWellX0, 0.228, eastWellZ0 - north, 0x242320, plaster)
  b.block((eastWellX0 + -18.57) / 2, -1.885, (eastWellZ1 + header) / 2, -18.57 - eastWellX0, 0.228, header - eastWellZ1, 0x242320, plaster)
  for (const [x, X] of [
    [-99.43, left],
    [right, -18.57],
  ]) {
    b.block((X + x) / 2, -1.885, (header + south) / 2, X - x, 0.228, south - header, 0x242320, plaster)
  }
  for (const x of [left, right]) {
    b.block(x, -2.07, (header + south) / 2, 0.096, 0.587, south - header, 0x433732, steel)
    b.block(x, -2.362, (header + south) / 2, 0.063, 0.037, south - header, warm, glow)
  }
  b.block(marketFlight.x, -2.07, header, halfWell * 2, 0.587, 0.142, 0x483b33, steel)
  b.block(marketFlight.x, -2.351, header, halfWell * 2, 0.056, 0.069, warm, glow)

  // Seal west escalator interlayer plenum from ceiling top (-1.77) to 1F slab underside (-0.005)
  addWellCollar(b, {
    x0: left,
    x1: right,
    z0: header,
    z1: marketFlight.end + 0.05,
    yLo: -1.77,
    yHi: -0.005,
    wallColor: 0x353330,
    trimColor: 0x6b5848,
    wallMaterial: plaster,
    trimMaterial: steel,
  })

  // Complete East B1 corridor ceiling (u in [-18.57, 2.6], v in [-15.4, 15.8], clear of east stair well)
  // Sits at y in [-1.83, -1.73] (strictly below -1.70 soffits.json and clear above -1.84/-1.85 shops & -1.82 ggoLift)
  const eastEnd = 2.6
  b.block((-18.57 + eastEnd) / 2, -1.78, (-15.4 + eastWellZ0) / 2, eastEnd - -18.57, 0.1, eastWellZ0 - -15.4, 0x2a2926, plaster)
  b.block((-18.57 + eastEnd) / 2, -1.78, (eastWellZ1 + 15.8) / 2, eastEnd - -18.57, 0.1, 15.8 - eastWellZ1, 0x2a2926, plaster)
  b.block((eastWellX1 + eastEnd) / 2, -1.78, (eastWellZ0 + eastWellZ1) / 2, eastEnd - eastWellX1, 0.1, eastWellZ1 - eastWellZ0, 0x2a2926, plaster)
  // Warm oak cross-battens & linear coves across the East B1 corridor bays
  for (let u = -17.6; u <= 2.0; u += 1.6) {
    b.block(u, -1.94, -6.9, 0.11, 0.18, 6.0, 0xf6eadc, pbr.warmOak)
    b.block(u, -1.94, 5.55, 0.11, 0.18, 7.1, 0xf6eadc, pbr.warmOak)
    if (u >= eastWellX1 + 0.5) {
      b.block(u, -1.94, (eastWellZ0 + eastWellZ1) / 2, 0.11, 0.18, eastWellZ1 - eastWellZ0 - 0.1, 0xf6eadc, pbr.warmOak)
    }
  }
  for (const covZ of [-9.95, -3.72, 1.82, 9.15]) {
    b.block((-18.2 + eastEnd) / 2, -1.855, covZ, eastEnd - -18.2, 0.036, 0.075, 0xffdfb0, glow)
  }
  for (let u = -16.4; u <= 1.6; u += 4.5) {
    for (const lz of [-6.9, 5.55]) {
      b.pipe(u, -2.045, lz, u, -1.832, lz, 0.19, black, steel)
      b.pipe(u, -2.065, lz, u, -2.035, lz, 0.16, warm, glow)
    }
  }
  // Seal East Sunken Garden stair well interlayer from B1 corridor ceiling (-1.86) to 1F slab underside (-0.005)
  addWellCollar(b, {
    x0: eastWellX0,
    x1: eastWellX1,
    z0: eastWellZ0,
    z1: eastWellZ1,
    yLo: -1.86,
    yHi: -0.005,
    wallColor: 0x3b3834,
    trimColor: 0x9c8266,
    wallMaterial: plaster,
    trimMaterial: pbr.brushedBronze,
  })

  // 174 suspended oak/walnut ceiling slats (disjoint Y tiers: [-2.320,-2.002] & [-2.354,-2.322], 0 coplanar)
  for (let i = 0; i < 174; i++) {
    const x = -96.8 + i * 0.427
    const gap = i % 29
    if (gap < 6) {
      if (gap === 2) beam(x, -2.09, 0.49, 0.487, -22.55, 14.35, 0x323338, steel)
      if (gap === 4)
        b.pipe(x, -2.18, -21, x, -2.18, x > left && x < right ? header : 12, 0.125, 0x5d4331, steel)
      continue
    }
    const isLight = i % 3 === 0
    beam(x, -2.161, 0.102, 0.318, -23.835, 15.415, isLight ? 0xffffff : 0xe4ceb6, isLight ? pbr.warmOak : pbr.walnut)
    beam(x, -2.338, 0.107, 0.032, -23.855, 15.435, 0xf5e5d2, jp.architecturalWood)
  }
  for (let i = 0; i < 14; i++) {
    const x = -95.41 + i * 5.182
    for (let j = 0; j < 6; j++) {
      const z = -17.39 + j * 5.18
      b.pipe(x, -2.484, z, x, -2.212, z, 0.231, black, steel)
      b.pipe(x, -2.51, z, x, -2.47, z, 0.201, warm, glow)
    }
  }
  for (const { x, z, tenant, yaw } of markets) {
    if (!tenant) {
      b.block(x, -3.926, z - Math.cos(yaw) * 2, 7.25, 4.21, 3.913, 0x242320, plaster)
      for (let k = -12; k <= 12; k++) {
        b.block(x + k * 0.283, -4.147, z, 0.038, 3.676, 0.076, 0x666661, steel)
      }
    }
    b.block(x, -2.32, z, 7.31, 0.084, 0.109, 0xd8d6d2, pbr.darkCharcoalFrame)
    b.block(x, -3.211, z, 7.29, 0.032, 0.153, 0xe4b277, glow)
  }
  let seat = 0
  for (const { x, z, n, high } of tables) {
    const top = high ? 1.053 : 0.741
    b.block(x, top - 6.059, z, 6.16, 0.119, 0.929, 0xf8ede0, pbr.warmOak)
    b.block(x, top - 6.149, z, 5.96, 0.104, 0.731, 0xdcc4aa, pbr.walnut)
    for (const offset of [-2.65, 0, 2.65]) {
      b.block(x + offset, top * 0.5 - 6, z, 0.157, top - 0.12, 0.723, 0xe4ceb6, pbr.walnut)
      b.block(x + offset, -5.953, z, 0.213, 0.087, 0.817, black, steel)
    }
    for (const d of [-1, 1]) {
      b.block(x, top - 6.101, z + d * 0.475, 6.114, 0.043, 0.035, 0xe3ad76, glow)
      if (high)
        near.pipe(x - 2.71, -5.701, z + d * 0.39, x + 2.71, -5.701, z + d * 0.39, 0.044, 0xaca192, steel)
    }
    for (let i = 0; i < n * 2; i++) {
      const [u, v] = seats[seat++],
        h = top - 0.303,
        isOak = rng() > 0.45,
        seatTint = isOak ? 0xfaf0e2 : 0xe8d4be,
        seatMat = isOak ? pbr.warmOak : pbr.walnut
      b.block(u, h - 6, v, 0.451, 0.073, 0.409, seatTint, seatMat)
      for (const d of [-1, 1]) {
        b.block(u + 0.173 * d, h / 2 - 6, v, 0.043, h, 0.369, 0xdcc6b0, pbr.walnut)
        near.block(u, h * 0.315 - 6, v + 0.173 * d, 0.367, 0.052, 0.04, 0xd8d6d2, pbr.darkCharcoalFrame)
      }
      if (!high && i % 3 !== 0) {
        const side = i % 2 ? 1 : -1
        b.block(u, h + 0.326 - 6, v + side * 0.199, 0.445, 0.173, 0.045, seatTint, seatMat)
        for (const d of [-1, 1])
          near.block(u + d * 0.178, h + 0.14 - 6, v + 0.173 * side, 0.048, 0.334, 0.051, 0xe2ccb6, pbr.walnut)
      }
    }
    if (rng() < 0.71) {
      const a = x + rng() * 3.7 - 1.81
      near.block(a, top - 5.984, z, 0.481, 0.028, 0.337, 0xd8c2ac, pbr.walnut)
      near.block(a, top - 5.949, z, 0.241, 0.052, 0.241, 0xfaf4ea, pbr.champagneLimestone, 0, 0, 0, disk)
      near.block(a + 0.31, top - 5.893, z, 0.086, 0.205, 0.086, 0xe8d4bc, pbr.warmOak, 0, 0, 0, disk)
    }
  }
  b.finish(113)
  near.finish(44)
}
