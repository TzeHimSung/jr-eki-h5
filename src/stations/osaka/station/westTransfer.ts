import * as T from 'three'
import { Batch, moduleCanvas, contact, glow, label, random, steel } from '../../../core/art.ts'
import { jrPbr } from './jrPbrPalette.ts'
import { umekitaLight } from './jrOptics.ts'
import { landing } from '../../../core/lift.ts'
import { rampPoint, type Pos } from '../../../core/world.ts'
import { tactile } from '../districts/underground/metroTactile.ts'
import { hydrantCabinetFace, linkWayfinding } from '../signage/westTransferSigns.ts'
import { drawArrow } from '../signage/index.ts'
import {
  linkHall,
  linkPiers,
  liftWall,
  shaftReturns,
  transferLifts,
  transferJunction,
  transferBanks,
  transferPiers,
  type TransferBank,
  umekitaBank,
  westBank,
} from './westTransferLayout.ts'

const { x0: left, x1: right, y: floor, z0: north, z1: south } = linkHall
const ceiling = floor + 4.19
const southEnd = westBank.from.z
const pi = Math.PI
const dark = 0x34363a,
  nickel = 0xa8a9a6

// The folded light lines modulate the panels on both sides of each joint.
// Their reflected wash is baked into one material per finish, not point lights.
function enamel(name: string, gradient: string[], horizontal = false) {
  const map = moduleCanvas(512, 512, (c) => {
    const rng = random(932)
    const g = c.createLinearGradient(0, 0, horizontal ? 0 : 512, horizontal ? 512 : 0)
    for (const [i, color] of gradient.entries()) g.addColorStop(i / (gradient.length - 1), color)
    c.fillStyle = g
    c.fillRect(0, 0, 512, 512)
    const shade = c.createLinearGradient(0, 0, horizontal ? 512 : 0, horizontal ? 0 : 512)
    for (const [i, tone] of ['#19223635', '#fffcf30b', '#fff9f317', '#16202904', '#18263230'].entries())
      shade.addColorStop(i / 4, tone)
    c.fillStyle = shade
    c.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 512; i++) {
      c.fillStyle = rng() < 0.55 ? '#fcfdff08' : '#22161d08'
      c.fillRect(0, i, rng() * 512, 0.86)
    }
    c.fillStyle = '#393b41'
    c.fillRect(0, 0, 512, 1.8)
    c.fillRect(0, 0, 1.6, 512)
    c.fillStyle = '#ffffff85'
    c.fillRect(0, 2, 512, 2)
    c.fillRect(2, 0, 1.1, 512)
  })
  return new T.MeshStandardMaterial({ name, map, roughness: 0.373, metalness: 0.36, side: T.FrontSide })
}
const alloy = enamel('Transfer alloy', ['#dadce0', '#c5c7c9', '#999da2', '#b3b6b8', '#d7d8dc'], true)
const wall = enamel('Transfer wall', ['#f9f9f8', '#d4d9de', '#c7cace', '#d8dcde', '#f8f9f6'])
const grey = enamel('Transfer door', ['#9fa6aa', '#ced2d4', '#b9bfc5', '#d4d5d7', '#acb0b5'])
const luminous = umekitaLight.clone()
luminous.name = 'Transfer light seam'
const opal = new T.MeshBasicMaterial({
  name: 'Transfer opal',
  map: moduleCanvas(256, 1024, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 1024)
    for (const [i, tone] of [
      [0, '#fffee6'],
      [0.08, '#fff9d8'],
      [0.4, '#e2e3cd'],
      [0.55, '#d3d4c5'],
      [0.9, '#fff9dc'],
      [1, '#fffef5'],
    ] as const)
      g.addColorStop(i, tone)
    c.fillStyle = g
    c.fillRect(0, 0, 256, 1024)
    const edge = c.createLinearGradient(0, 0, 256, 0)
    edge.addColorStop(0, '#29191576')
    edge.addColorStop(0.11, '#27273402')
    edge.addColorStop(0.85, '#282a3903')
    edge.addColorStop(1, '#282b316a')
    c.fillStyle = edge
    c.fillRect(0, 0, 256, 1024)
  }),
  color: new T.Color(1.48, 1.46, 1.38),
  toneMapped: false,
})

function lightPosts(b: Batch) {
  for (const { x, z, w, d } of linkPiers) {
    contact(b, x, floor, z, w + 2.1, d + 1.75)
    b.block(x, floor + 2.08, z, w - 0.04, 4.156, d - 0.04, dark, jrPbr().paintedSteel)
    for (const side of [-1, 1]) {
      const a = side < 0 ? pi : 0
      b.wall(x, floor + 2.143, z + side * (d / 2 - 0.017), w - 0.112, 3.79, a, opal)
      b.wall(x + side * (w / 2 - 0.017), floor + 2.143, z, d - 0.11, 3.79, (side * pi) / 2, opal)
      for (const s of [-1, 1]) {
        b.block(
          x + (w / 2 - 0.031) * s,
          floor + 2.087,
          z + side * (d / 2 - 0.03),
          0.058,
          4.162,
          0.061,
          nickel,
          steel,
        )
        for (const y of [0.126, 4.112])
          b.block(
            x + (w / 2 - 0.103) * s,
            floor + y,
            z + side * (d / 2 + 0.005),
            0.027,
            0.024,
            0.018,
            dark,
            steel,
          )
      }
    }
    for (const h of [0.245, 4.046]) b.block(x, floor + h, z, w - 0.045, 0.03, d - 0.01, 0xe1d8c7, steel)
    for (const [v, h] of [
      [0.114, 0.228],
      [4.12, 0.148],
    ]) {
      b.block(x, floor + v, z, w - 0.009, h, d - 0.01, 0xafada4, steel)
      b.block(x, floor + v + 0.037, z, w, 0.012, d, 0x75766e, steel)
    }
  }
}

function ceilingBay(b: Batch, x0: number, x1: number, z0: number, z1: number) {
  const w = x1 - x0,
    d = z1 - z0,
    z = (z0 + z1) / 2,
    n = Math.round(w / 1.98)
  b.block((x0 + x1) / 2, ceiling + 0.119, z, w, 0.11, d, dark, jrPbr().paintedSteel)
  for (let j = 0; j < n; j++) {
    const x = x0 + ((j + 0.5) * w) / n
    b.block(x, ceiling + 0.043, z, w / n - 0.009, 0.087, d - 0.008, 0xfcfcfa, alloy)
    b.block(x - w / n / 2, ceiling + 0.002, z, 0.017, 0.019, d, 0x606366, steel)
    if (j === 0 || j === n - 1) {
      b.block(x, ceiling - 0.012, z + 0.59, 0.798, 0.045, 0.505, 0x777c7b, steel)
      for (let k = -3; k <= 3; k++)
        b.block(x, ceiling - 0.039, z + 0.59 + 0.067 * k, 0.788, 0.026, 0.037, nickel, steel)
    }
  }
}

function wallRun(b: Batch, x: number, z0: number, z1: number, side: number) {
  const n = Math.ceil((z1 - z0) / 1.98),
    depth = (z1 - z0) / n
  for (let i = 0; i < n; i++) {
    const z = z0 + depth * (i + 0.5)
    b.block(x - side * 0.059, floor + 2.08, z, 0.141, 4.27, depth, 0xf6f6f4, wall)
    b.block(x + side * 0.011, floor + 2.11, z + depth / 2, 0.022, 4.11, 0.011, 0x6b6c6c, steel)
  }
  b.block(x + side * 0.021, floor + 0.086, (z0 + z1) / 2, 0.072, 0.171, z1 - z0, nickel, steel)
  b.block(x + side * 0.017, ceiling - 0.049, (z0 + z1) / 2, 0.036, 0.094, z1 - z0, 0x494b4c, steel)
}

function strip(b: Batch, x0: number, x1: number, z: number) {
  const x = (x0 + x1) / 2,
    w = x1 - x0
  b.block(x, ceiling - 0.03, z, w, 0.072, 0.151, 0x858993, steel)
  b.block(x, ceiling - 0.069, z, w - 0.118, 0.018, 0.089, 0xf9fbff, luminous)
  for (const side of [-1, 1]) {
    const u = x + side * (w / 2 - 0.042)
    b.block(u, floor + 2.131, z, 0.072, 3.96, 0.154, 0x889095, steel)
    b.block(u - side * 0.036, floor + 2.142, z, 0.017, 3.93, 0.096, 0xf7faff, luminous)
    b.block(u, floor + 0.177, z, 0.078, 0.168, 0.175, 0x999c9f, steel)
  }
}

function serviceDoor(b: Batch, x: number, z: number, yaw: number) {
  const cx = Math.cos(yaw),
    sz = Math.sin(yaw)
  b.block(x, floor + 1.18, z, 1.354, 2.362, 0.063, 0x676969, steel, yaw)
  b.block(x + sz * 0.027, floor + 1.152, z + cx * 0.027, 1.276, 2.294, 0.052, 0xebece8, grey, yaw)
  b.block(
    x + sz * 0.063 + cx * 0.494,
    floor + 1.023,
    z + cx * 0.063 - sz * 0.494,
    0.126,
    0.233,
    0.029,
    0x606465,
    steel,
    yaw,
  )
  b.block(
    x + sz * 0.109 + cx * 0.414,
    floor + 1.047,
    z + cx * 0.109 - sz * 0.414,
    0.217,
    0.035,
    0.068,
    0xb6b8b5,
    steel,
    yaw,
  )
  for (const side of [-1, 1])
    b.block(
      x + cx * side * 0.666,
      floor + 1.206,
      z - sz * side * 0.666,
      0.042,
      2.421,
      0.093,
      nickel,
      steel,
      yaw,
    )
}

function chamber(b: Batch) {
  wallRun(b, left, north, south, 1)
  wallRun(b, right, north, southEnd, -1)
  wallRun(b, liftWall, southEnd, south, -1)
  const lid = (x0: number, x1: number, z0: number, z1: number) => {
    const span = z1 - z0
    b.block((x0 + x1) * 0.5, ceiling + 0.01, (z0 + z1) / 2, x1 - x0, 0.09, span, 0xc5cbd1, alloy)
  }
  // Irregular intervals between the folded light seams, clear of service doors.
  const joints = [-120, -116, -113.1, -108, -105.2, -100, -96.6, -92, -87.25, -84, -80]
  lid(left, right, north, joints[0])
  for (const [i, z] of joints.entries()) {
    if (i) ceilingBay(b, left, right, joints[i - 1], z)
    strip(b, left, right, z)
  }
  lid(left, right, joints.at(-1)!, southEnd)
  const n = 6
  for (let i = 0; i < n; i++) {
    const dz = (south - southEnd) / n,
      z = southEnd + i * dz
    ceilingBay(b, left, liftWall, z, z + dz)
    if (i) strip(b, left, liftWall, z)
  }
  b.block((left + liftWall) / 2, floor + 2.1, south, liftWall - left, 4.238, 0.095, 0xe5e7e8, wall)
  // Return panels close the two mouths on either side of the moving lanes.
  for (const r of transferBanks) {
    const { x, z } = r.from
    for (const side of [-1, 1]) {
      const outer = side < 0 ? (r === westBank ? liftWall : left) : right
      const edge = x + side * r.w,
        width = Math.abs(outer - edge)
      const u = (outer + edge) * 0.5
      b.block(u, floor + 2.106, z, width, 4.28, 0.117, 0xdde1e4, wall)
      b.block(u, floor + 0.087, z - r.dz * 0.065, width, 0.176, 0.032, nickel, steel)
      if (side === 1) serviceDoor(b, u, z - r.dz * 0.072, r.dz === 1 ? pi : 0)
    }
  }
  for (const z of [-89.16, -109.25]) serviceDoor(b, right - 0.046, z, -pi / 2)
  for (const { x, z, w, d } of shaftReturns) {
    b.block(x, floor + 2.08, z, w, 4.2, d, 0xf3f5f2, wall)
    b.block(x, floor + 0.086, z, w, 0.172, d + 0.024, nickel, steel)
    for (const side of [-1, 1])
      b.block(x + side * (w / 2 - 0.021), floor + 2.112, z, 0.04, 4.15, d + 0.03, nickel, steel)
  }
  for (const { x, z, shaft } of transferLifts)
    b.block(x, ceiling - 0.08, z, shaft.width + 0.04, 0.171, shaft.depth + 0.04, 0x898f8f, steel)
  lightPosts(b)
}

// Wrap the two isolated stair volumes, including the long rise from B2
// directly to 1F. No flat shaft wall runs across a landing or the treads.
function flight(b: Batch, r: TransferBank) {
  const { x, y, z } = r.from,
    h = r.to.y - y,
    length = r.length,
    d = r.dz
  const w = r.w,
    slope = Math.atan(h / length),
    centerZ = z + (d * length) / 2
  const head = 4.052,
    centerY = y + h / 2 + head
  const n = Math.ceil(length / 1.84)
  for (const side of [-1, 1]) {
    const u = x + side * (w - 0.006)
    for (let i = 0; i < n; i++) {
      const v = z + (d * (i + 0.5) * length) / n
      const rise = (h * (i + 1)) / n
      // Tuck the enclosure inside the two continuous upper guardrails.
      b.block(u, y + (rise + head) / 2, v, 0.103, rise + head, length / n + 0.006, 0xeeeeed, wall)
      b.block(
        u - side * 0.053,
        y + (rise + head) / 2,
        v - (d * length) / n / 2,
        0.015,
        rise + head,
        0.019,
        nickel,
        steel,
      )
      b.block(
        u - side * 0.06,
        y + rise - h / n / 2 + 2.86,
        v,
        0.023,
        0.041,
        length / n / Math.cos(slope),
        nickel,
        steel,
        0,
        -d * slope,
      )
    }
    const rail = x + side * (w - 0.119)
    b.block(
      rail,
      y + h / 2 + 0.622,
      centerZ,
      0.071,
      0.536,
      length / Math.cos(slope),
      0x8a9390,
      steel,
      0,
      -d * slope,
    )
    b.block(
      rail,
      y + h / 2 + 0.911,
      centerZ,
      0.074,
      0.02,
      length / Math.cos(slope),
      0xf9fdff,
      glow,
      0,
      -d * slope,
    )
  }
  const bays = Math.ceil(length / 3.54),
    pitch = length / bays
  for (let i = 0; i < bays; i++) {
    const v = z + d * (i + 0.5) * pitch,
      l = pitch / Math.cos(slope)
    const level = centerY + h * ((i + 0.5) / bays - 0.5)
    b.block(x, level, v, 2 * w, 0.128, l + 0.012, 0xdbdfe4, alloy, 0, -d * slope)
    b.block(x, level - 0.082, v, 2 * w - 0.114, 0.065, 0.173, nickel, steel, 0, -d * slope)
    b.block(x, level - 0.117, v, 2 * w - 0.261, 0.025, 0.098, 0xf6fcff, luminous, 0, -d * slope)
    for (const s of [-1, 0, 1])
      b.block(x + s * w * 0.53, level - 0.07, v, 0.022, 0.016, l, 0x5a6166, steel, 0, -d * slope)
  }
  // Mask the void above the bottom landing when viewed from the upper deck.
  b.block(x, y + (h + head + 4.11) / 2, z, 2 * w, h + head - 4.11, 0.112, 0xced2d4, alloy)
  b.block(x, r.to.y + head, centerZ, w * 2, 0.104, length, 0xc3c7c5, grey)
  for (const s of [-1, 1])
    b.block(x + s * (w - 0.005), r.to.y + head / 2, centerZ, 0.066, head, length, 0xe0e3e7, wall)
}

const auto = new T.MeshBasicMaterial({
  map: moduleCanvas(141, 322, (c) => {
    c.fillStyle = '#ffce25'
    c.fillRect(0, 0, 141, 322)
    c.fillStyle = '#183d88'
    c.fillRect(0, 0, 141, 145)
    drawArrow(c, 70, 48, 56, 'down', '#ffffff')
    label(c, 'AUTO', 72, 112, 36, 'white', 650, 'center')
    for (const [i, v] of [...'自動運転'].entries())
      label(c, v, 71, 171 + 41 * i, 34, '#121415', 680, 'center')
  }),
})
function control(b: Batch, r: TransferBank, top: boolean) {
  const p = top ? r.to : r.from
  const dir = top ? -1 : 1
  const q = rampPoint(top ? r.down : r.up, top ? r.length + 0.31 : -0.31)
  const dz = r.dz * dir,
    y = p.y
  // The two black newels already occupy the handrail line, so attach
  // the AUTO plates to their posts, not to a bollard out in the aisle.
  for (const u of [-1, 1]) {
    const x = q.x + u * r.w * 0.25
    b.block(x, y + 0.545, q.z - dz * 0.095, 0.125, 1.061, 0.141, nickel, steel)
    b.wall(x, y + 0.767, q.z - dz * 0.171, 0.118, 0.271, dz > 0 ? pi : 0, auto)
    // Flush emergency-stop button bezel ("非常停止") below the AUTO plate
    b.block(x, y + 0.49, q.z - dz * 0.171, 0.084, 0.11, 0.014, 0xe6b822, steel)
    b.block(x, y + 0.49, q.z - dz * 0.18, 0.038, 0.038, 0.012, 0xc8231e, steel)
    b.block(x, y + 1.082, q.z - dz * 0.095, 0.134, 0.028, 0.163, 0xe3e5df, steel)
  }
  const z = p.z - dz * 1.23
  b.block(q.x, y + 0.027, z, r.w * 0.445, 0.02, 0.516, 0xffffff, jrPbr().tactilePbr)
  for (let i = -7; i <= 7; i++)
    for (let j = -2; j <= 2; j++)
      b.block(q.x + i * r.w * 0.028, y + 0.045, z + j * 0.09, 0.041, 0.02, 0.044, 0xffffff, jrPbr().tactilePbr)
  for (let i = -4; i <= 4; i++)
    for (const side of [-1, 1])
      b.block(r.steps.from.x + i * 0.124, y + 0.043, z + side * 0.09, 0.041, 0.018, 0.041, 0xffffff, jrPbr().tactilePbr)
  b.block(r.steps.from.x, y + 0.022, z, 1.217, 0.022, 0.41, 0xffffff, jrPbr().tactilePbr)
}

function guidance(b: Batch) {
  const tx = -186.55
  const sw = westBank.from.z - 3.021,
    nw = landing(transferLifts[1], floor).z
  tactile(b, tx, sw, tx, nw, floor)
  for (const [i, r] of transferBanks.entries()) {
    const z = i ? nw : sw
    const low = landing(transferLifts[i], floor)
    const high = landing(transferLifts[i], r.to.y)
    const end = transferJunction(i === 0 ? 0 : 1).z
    tactile(b, tx, z, r.steps.from.x, z, floor)
    tactile(b, low.x, z, tx, z, floor)
    if (low.z !== z) tactile(b, low.x, z, low.x, low.z, floor)
    tactile(b, r.steps.from.x, z, r.steps.from.x, r.from.z - r.dz * 1.438, floor)
    tactile(b, high.x, high.z, high.x, end, r.to.y)
    tactile(b, high.x, end, r.steps.to.x, end, r.to.y)
    tactile(b, r.steps.to.x, end, r.steps.to.x, r.to.z + r.dz * 1.441, r.to.y)
    control(b, r, false)
    control(b, r, true)
  }
}

const cctvCollar = new T.CylinderGeometry(0.5, 0.5, 1, 18)
const cctvDome = new T.SphereGeometry(0.5, 18, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2)
const alarmDome = new T.SphereGeometry(0.5, 14, 10)
const charcoal = 0x24272c

function safetyCabinets(b: Batch) {
  const face = hydrantCabinetFace()
  const cabY = floor + 1.16
  const lampY = floor + 2.08
  const placements: readonly [xWall: number, z: number, inward: -1 | 1][] = [
    // East wall (clear of light seams & service doors at -89.16 and -109.25)
    [right, -82.0, -1],
    [right, -102.6, -1],
    [right, -118.0, -1],
    // West wall (clear of light seams & Lift AB/AC returns)
    [left, -65.77, 1],
    [left, -85.62, 1],
    [left, -102.6, 1],
  ]
  for (const [xWall, z, inward] of placements) {
    const rot = inward > 0 ? pi / 2 : -pi / 2
    // Slim recessed stainless steel surround strictly flush against the finished wall
    b.block(xWall + inward * 0.028, cabY, z, 0.028, 1.64, 0.94, 0xbcc0c4, steel)
    b.block(xWall + inward * 0.042, cabY + 0.825, z, 0.016, 0.018, 0.95, 0x62676e, steel)
    b.block(xWall + inward * 0.042, cabY - 0.825, z, 0.016, 0.018, 0.95, 0x62676e, steel)
    b.wall(xWall + inward * 0.05, cabY, z, 0.86, 1.54, rot, face)
    // Recessed chrome door handle accent
    const latchZ = z + (inward > 0 ? -0.34 : 0.34)
    b.block(xWall + inward * 0.058, floor + 0.96, latchZ, 0.014, 0.14, 0.018, 0xd8dcde, steel)
    // Top crimson fire-alarm beacon lamp ("表示灯")
    b.block(xWall + inward * 0.028, lampY, z, 0.024, 0.11, 0.11, 0xbcc0c4, steel)
    b.block(xWall + inward * 0.048, lampY, z, 0.058, 0.076, 0.076, 0xb81c16, glow, 0, 0, 0, alarmDome)
  }
}

function cctvDomes(b: Batch) {
  // Ceiling-mounted compact security dome CCTV cameras (bottom at y=-7.926 -> 4.07 m clear above B2 floor).
  const spots: readonly [x: number, z: number][] = [
    // West lift aisle centerline (x=-188.88, clear of seams & AB/AC hanging signs)
    [transferLifts[0].x, -61.8],
    [transferLifts[0].x, -73.6],
    [transferLifts[0].x, -89.6],
    [transferLifts[0].x, -106.6],
    [transferLifts[1].x, -117.6],
    // Main central-east corridor (clear of seams, vent grilles & overhead directory blades)
    [-179.5, -82.0],
    [-178.5, -94.3],
    [-178.5, -106.6],
    [-179.5, -118.0],
  ]
  for (const [x, z] of spots) {
    b.block(x, ceiling - 0.013, z, 0.18, 0.026, 0.18, 0xd6d8dc, steel, 0, 0, 0, cctvCollar)
    b.block(x, ceiling - 0.04, z, 0.145, 0.048, 0.145, 0x2b2e34, steel, 0, 0, 0, cctvCollar)
    b.block(x, ceiling - 0.058, z, 0.125, 0.115, 0.125, 0x161a22, steel, 0, 0, 0, cctvDome)
    b.block(x + 0.052, ceiling - 0.052, z, 0.012, 0.012, 0.012, 0x38d868, glow)
  }
}

// Frame the B1 Umekita-side umekitaBank escalator throat with a sleek charcoal
// metallic portal, vertical glowing trim, and corner wayfinding cladding along
// both outer flanks of the headhouse (strictly inside the non-walkable headhouse footprint).
function umekitaPortal(b: Batch) {
  const { x, y, z } = umekitaBank.to // (-183, -6, -134)
  const w = umekitaBank.w // 3.10
  const soffitY = y + 4.31 // -1.69 (seats watertight into B1 soffit at -1.716)
  const portalH = soffitY - y // 4.31
  const portalZ = z - 0.02 // -134.02 (d=0.32 -> north face -134.18, south face -133.86, clear of sloped ribs)

  // Left & Right charcoal metallic portal jamb columns + vertical glowing architectural trims
  for (const s of [-1, 1]) {
    const jx = x + s * (w + 0.08) // -186.18 / -179.82 (inner face at ±3.06, outer at ±3.30)
    b.block(jx, y + portalH * 0.5, portalZ, 0.24, portalH, 0.32, charcoal, steel)
    // Brushed stainless base plinth & top soffit collar
    b.block(jx, y + 0.09, portalZ, 0.256, 0.18, 0.336, 0x4c5056, steel)
    b.block(jx, soffitY - 0.045, portalZ, 0.256, 0.09, 0.336, 0x3a3e44, steel)
    // Vertical glowing LED architectural trim along inner edge of north face + inner reveal
    b.block(jx - s * 0.086, y + 1.94, z - 0.184, 0.026, 3.3, 0.018, 0xffffff, luminous)
    b.block(jx - s * 0.124, y + 1.94, portalZ, 0.016, 3.3, 0.036, 0xfff6e6, glow)
  }

  // Full-width charcoal metallic header bulkhead spanning jamb-to-jamb up to B1 soffit
  const headY0 = y + 3.6 // -2.40 (3.60 m headroom, above cameraCeiling -2.44 & z=-135.51 blade)
  const headH = soffitY - headY0 // 0.71
  const headCy = (headY0 + soffitY) * 0.5
  const fullW = 2 * (w + 0.2) // 6.60
  b.block(x, headCy, portalZ, fullW, headH, 0.32, charcoal, steel)
  // Crisp satin aluminum top & bottom fascia moldings
  b.block(x, headY0 + 0.016, portalZ, fullW + 0.02, 0.032, 0.34, 0x5c616a, steel)
  b.block(x, soffitY - 0.02, portalZ, fullW + 0.02, 0.04, 0.34, 0x444850, steel)
  // Warm underside linear downlight recessed along the portal soffit
  b.block(x, headY0 - 0.012, portalZ, 2 * w - 0.24, 0.018, 0.072, 0xfff6e5, glow)

  // Architectural charcoal flank cladding along both B1 headhouse side walls
  // (backing the West & East corner wayfinding walls without protruding into walkable lanes).
  const flanks: readonly [side: -1 | 1, zStart: number, zEnd: number, signZ: number, signW: number][] = [
    // West flank: runs south to z=-122.05 beside the Lift AC aisle (strictly inside B1 paid wall)
    [-1, z + 0.14, umekitaBank.from.z - 0.05, z + 2.8, 3.8],
    // East flank: stops at z=-125.10 safely inside the oblique B1 v=40 boundary wall
    [1, z + 0.14, -125.1, z + 2.6, 3.6],
  ]
  for (const [side, zStart, zEnd, signZ, signW] of flanks) {
    const len = zEnd - zStart
    const midZ = (zStart + zEnd) * 0.5
    const fx = x + side * (w + 0.07) // -186.17 / -179.83 (outer face ±3.20, inside headhouse footprint)
    b.block(fx, y + portalH * 0.5, midZ, 0.06, portalH, len, charcoal, steel)
    // Stainless skirting, ceiling reveal & subtle vertical panel joints
    b.block(fx + side * 0.012, y + 0.085, midZ, 0.068, 0.17, len, 0x545960, steel)
    b.block(fx + side * 0.012, soffitY - 0.045, midZ, 0.068, 0.09, len, 0x3b3f46, steel)
    const joints = Math.max(2, Math.round(len / 2.2))
    for (let i = 1; i < joints; i++) {
      const jz = zStart + (len * i) / joints
      b.block(fx + side * 0.032, y + portalH * 0.5, jz, 0.012, portalH - 0.26, 0.014, 0x454a52, steel)
    }
    // Thin brushed aluminum frame backing the corner wayfinding wall panel (outer face ±3.236, sign face ±3.25)
    b.block(fx + side * 0.048, y + 1.85, signZ, 0.036, 1.71, signW + 0.08, 0x353940, steel)
    b.block(fx + side * 0.052, y + 1.85 + 0.865, signZ, 0.042, 0.02, signW + 0.1, 0x808690, steel)
    b.block(fx + side * 0.052, y + 1.85 - 0.865, signZ, 0.042, 0.02, signW + 0.1, 0x808690, steel)
    // Cool return on the flank, behind the portal jamb.
    b.block(fx + side * 0.036, y + 1.94, zStart + 0.06, 0.016, 3.3, 0.026, 0xffffff, luminous)
  }
}

export function westTransfer(scene: T.Scene) {
  const gallery = new T.Group()
  gallery.name = 'JR West transfer'
  scene.add(gallery)
  const b = new Batch(gallery)
  chamber(b)
  for (const { x, y, z, face, height } of transferPiers) {
    b.block(x, y + height / 2, z, 0.44, height, 0.4, 0xcdd3ce, alloy)
    b.block(x, y + 0.09, z, 0.46, 0.18, 0.42, nickel, steel)
    b.wall(x, y + height / 2 + 0.045, z + face * 0.21, 0.392, height - 0.34, face > 0 ? 0 : pi, opal)
    for (const d of [-1, 1])
      b.block(x + d * 0.211, y + height / 2, z, 0.03, height, 0.44, nickel, steel)
  }
  for (const r of transferBanks) flight(b, r)
  guidance(b)
  safetyCabinets(b)
  cctvDomes(b)
  umekitaPortal(b)
  linkWayfinding(b, ceiling)
  b.finish()
  return (p: Pos) => {
    gallery.visible = p.y < 6.01 && Math.abs(p.x - westBank.from.x) < 97 && p.z > -226 && p.z < 46
  }
}
