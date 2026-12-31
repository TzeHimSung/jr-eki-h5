import * as T from 'three'
import { Batch, canvas, glow, random, solid, steel } from '../../../core/art.ts'
import { jrPbr } from './jrPbrPalette.ts'
import { glaze, wood } from '../districts/interiors/interiorArt.ts'
import { drawPictogram, signMaterial, umedaFaceMaterial } from '../signage/index.ts'
import { drawCareBasins, drawCareMirror, drawCareUrinals, rounded } from './careFixtures.ts'
import { careBasins, careCounters, careDoors, careWalls as walls, westCare } from './westCareLayout.ts'

const { x0, x1, z0, z1, z, h } = westCare
const side = Math.PI / 2
const black = 0x25272d, chrome = 0xc5cace, white = 0xfafaf4

function guide(b: Batch) {
  // Ribbed runs between square warning tiles. The terminal bar is at the
  // tactile map; there is no painted shortcut under either wash counter.
  const warning = (x: number, pz: number, n = 6) => {
    b.block(x, 0.017, pz, 0.45, 0.006, n * 0.07 + 0.04, black)
    b.block(x, 0.025, pz, 0.42, 0.013, n * 0.07, 0xf4ec29, jrPbr().tactilePbr)
    for (let i = 0; i < 6; i++) for (let j = 0; j < n; j++) {
      const u = x + (i - 2.5) * 0.07, v = pz + (j - (n - 1) / 2) * 0.07
      b.pipe(u, 0.031, v, u, 0.043, v, 0.033, 0xffff50, jrPbr().tactilePbr)
    }
  }
  const bars = (x: number, pz: number, span: number, alongX = false) => {
    const yaw = alongX ? side : 0
    b.block(x, 0.017, pz, 0.4, 0.006, span, black, solid, yaw)
    b.block(x, 0.025, pz, 0.352, 0.013, span, 0xf4ec29, jrPbr().tactilePbr, yaw)
    for (let i = -2; i <= 2; i++)
      b.block(x + (alongX ? 0 : i * 0.065), 0.037, pz + (alongX ? i * 0.065 : 0),
        0.026, 0.012, span, 0xffff50, jrPbr().tactilePbr, yaw)
  }
  bars(-187.235, z, 0.53, true)
  for (const x of [-186.76, -185.56]) {
    warning(x, z)
    bars(x, z + 0.65, 0.88)
    warning(x, z + 1.3)
  }
  bars(-186.16, z + 1.3, 0.78, true)
  bars(-185.06, z, 0.58, true)
  warning(x0 - 0.56, z, 14)
}

function tileFinish(brick = false) {
  const rng = random(brick ? 140 : 2450)
  const map = canvas(256, 256, (c) => {
    c.fillStyle = '#888888'
    c.fillRect(0, 0, 256, 256)
    const pitch = brick ? 32 : 8
    for (let row = 0; row < 32; row++) {
      for (let x = brick && row % 2 ? -16 : 0; x < 256; x += pitch) {
        const shade = Math.round(175 + rng() * 80)
        c.fillStyle = 'rgb(' + [shade, shade, shade].join(',') + ')'
        c.fillRect(x, row * 8, pitch - 1, 7)
        c.fillStyle = 'rgba(255,255,255,0.42)'
        c.fillRect(x, row * 8, pitch - 1, 1)
      }
    }
  })
  return new T.MeshStandardMaterial({ map, roughness: brick ? 0.5 : 0.2, metalness: 0.1 })
}

function plaque(jp: string, en: string, w: number, height: number) {
  return umedaFaceMaterial({ jp, en, align: 'center' }, w, height, 'jrDark', 'West care · ' + en)
}

function gallery(b: Batch) {
  const tiles = tileFinish()
  const wx = walls.accessible.x0
  const wheelchair = signMaterial('west-care-accessible', 0.8, 0.8, (c, w, h) => {
    c.clearRect(0, 0, w, h)
    drawPictogram(c, w / 2, h / 2, w, 'wheelchair', '#375b48')
  }, { transparent: true, name: 'West Gate accessible sliding door', role: 'jr-restroom-sign' })
  for (const [i, door] of careDoors.entries()) {
    const north = i === 0, dir = north ? -1 : 1
    const color = north ? 0x4f80be : 0xd67562
    const band = north ? 0x214999 : 0xbf2938
    const jamb = north ? walls.returnN : walls.returnS
    const outer = north ? walls.screenN : walls.accessible
    const pz = north ? jamb.z1 : jamb.z0
    const yaw = north ? 0 : Math.PI
    const ex = (jamb.x1 + outer.x0) / 2
    const width = outer.x0 - jamb.x1
    b.block(ex, h - 0.26, pz + dir * 0.07, width, 0.52, 0.15, black)
    b.wall(ex, h - 0.26, pz - dir * 0.016, width, 0.52, yaw, tiles, color)
    b.wall(ex - width / 2 - 0.84, 2, pz - dir * 0.014, 1.68, 1.9, yaw, tiles, color)
    for (const frame of [jamb.x1, outer.x0]) {
      b.block(frame, 1.22, pz + dir * 0.076, 0.046, 2.43, 0.174, 0x313943, steel)
      b.block(frame, 1.23, pz - dir * 0.021, 0.047, 2.4, 0.024, 0xb0c2c7, glaze)
    }
    b.wall(ex, h - 0.28, pz - dir * 0.028, 1.26, 0.29, yaw,
      north ? plaque('男性トイレ', 'Men', 1.26, 0.29) : plaque('女性トイレ', 'Women', 1.26, 0.29))
    const stripe = z + dir * 3.32
    b.wall(wx - 0.012, 2, stripe, 1.28, 1.9, -side, tiles, color)
    b.block(wx - 0.022, 1.52, stripe, 0.025, 2.84, 0.35, band, glaze)
    const icon = signMaterial('west-care-' + door.side, 0.33, 0.54, (c, w, h) => {
      drawPictogram(c, w / 2, h / 2, h * 0.86, north ? 'restroomM' : 'restroomF', '#ffffff')
    }, { transparent: true, name: 'West washroom ' + door.side, role: 'jr-restroom-sign' })
    b.wall(wx - 0.042, 2.16, stripe, 0.33, 0.54, -side, icon)

    // The green leaves are mirrored: push button outside, frosted slit
    // and low ventilation grille on the opposite edge of the door.
    const p = door.wc
    b.wall(wx - 0.012, 1.52, p, 1.82, 2.84, -side, tiles, 0x619c75)
    b.block(wx - 0.028, 1.17, p, 0.035, 2.32, 1.32, chrome, steel)
    b.block(wx - 0.05, 1.18, p, 0.022, 2.23, 1.23, 0xc9dfb4, glaze)
    b.wall(wx - 0.07, 0.72, p - dir * 0.12, 0.8, 0.8, -side, wheelchair)
    b.wall(wx - 0.022, 2.57, p, 1.53, 0.3, -side, plaque('バリアフリートイレ', 'Accessible Restroom', 1.53, 0.3))
    b.block(wx - 0.068, 1.78, p + dir * 0.43, 0.018, 0.69, 0.17, 0xe7d4c0, glaze)
    for (let j = 0; j < 14; j++) b.block(wx - 0.067, 0.25 + 0.052 * j, p + dir * 0.43, 0.015, 0.023, 0.18, 0x788875)
    b.block(wx - 0.041, 1.04, p + dir * 0.78, 0.046, 0.47, 0.17, chrome, steel)
    b.block(wx - 0.07, 1.06, p + dir * 0.78, 0.02, 0.09, 0.09, 0x448757)
  }
  b.block(wx - 0.018, 1.15, z, 0.03, 2.27, 0.86, 0x9c9e9b, glaze)
  b.block(wx - 0.042, 1.03, z + 0.31, 0.04, 0.14, 0.052, chrome, steel)
  b.wall(wx - 0.05, 1.62, z, 0.6, 0.16, -side, plaque('関係者以外立入禁止', 'Staff Only', 0.6, 0.16))

  const { jambN, jambS } = walls
  const ax = jambN.x1
  b.block(ax - 0.08, h - 0.32, z, 0.16, 0.64, jambS.z0 - jambN.z1, 0xedd9d3)
  b.wall(ax + 0.012, h - 0.32, z, 1.68, 0.64, side, tiles, 0xffc8ce)
  for (const wall of [jambN, jambS])
    b.wall(ax + 0.012, 1.52, (wall.z0 + wall.z1) / 2, wall.z1 - wall.z0, 2.84, side, tiles, 0xffc8ce)
  b.wall(ax + 0.022, 2.59, z, 1.5, 0.34, side, plaque('ベビーケアルーム', 'Baby Care Room', 1.5, 0.34))
}

function nursery(b: Batch) {
  const ax = walls.nursing.x1
  b.block(ax + 0.012, 1.52, z, 0.02, 2.84, walls.nurseryS.z0 - walls.nurseryN.z1, 0xf5e8dd, wood)
  for (const pz of [walls.nurseryN.z1 + 0.012, walls.nurseryS.z0 - 0.012]) {
    b.block((ax + walls.jambN.x0) / 2, 1.52, pz, walls.jambN.x0 - ax, 2.84, 0.02, 0xfaeee5, wood)
  }
  for (const [i, door] of careDoors.entries()) {
    const pz = door.nursing
    b.block(ax + 0.034, 1.15, pz, 0.032, 2.29, 1.02, 0xad9285, wood)
    b.block(ax + 0.054, 1.15, pz, 0.02, 2.22, 0.94, 0xf4d9d3, glaze)
    b.wall(ax + 0.075, 1.67, pz, 0.71, 0.23, side, plaque('授乳室', 'Nursing Room', 0.71, 0.23))
    const handle = pz + (i === 0 ? 0.35 : -0.35)
    b.pipe(ax + 0.12, 0.84, handle, ax + 0.12, 1.21, handle, 0.036, chrome, steel)
    for (const y of [0.84, 1.21]) b.pipe(ax + 0.06, y, handle, ax + 0.12, y, handle, 0.035, chrome, steel)
    b.block(ax + 0.075, 1.34, handle, 0.022, 0.075, 0.052, black)
    b.block(ax + 0.09, 1.35, handle, 0.012, 0.023, 0.036, 0xeec784)
  }
  const table = careCounters.changing
  const tx = (table.x0 + table.x1) / 2, tz = (table.z0 + table.z1) / 2
  const span = (table.x1 - table.x0 - 0.44) / 2
  for (const x of [table.x0 + span / 2, table.x1 - span / 2]) {
    b.block(x, 0.44, tz + 0.29, span, 0.83, 0.035, 0x6d503a, wood)
    for (const y of [0.086, 0.43, 0.814]) b.block(x, y, tz, span, 0.055, 0.64, 0xcfa57e, wood)
    b.block(x, 0.88, tz, span, 0.09, 0.65, white, glaze, 0, 0, 0, rounded)
    for (const end of [-1, 1]) {
      b.block(x + end * (span / 2 - 0.028), 0.428, tz, 0.056, 0.824, 0.65, 0xbc916c, wood)
      b.block(x + end * (span / 2 - 0.056), 0.96, tz, 0.112, 0.14, 0.64, white, glaze, 0, 0, 0, rounded)
    }
    b.block(x, 0.928, tz, 0.056, 0.012, 0.61, 0xa09b96)
    b.block(x, 0.94, tz - 0.084, 0.066, 0.018, 0.082, 0x5e6269)
  }
  b.block(tx, 0.49, tz, 0.43, 0.95, 0.66, 0xe6e4df, glaze)
  b.block(tx, 0.97, tz, 0.31, 0.02, 0.23, 0x726d66)
  b.wall(tx, 1.61, table.z1 - 0.03, 1.04, 0.26, Math.PI, plaque('おむつ交換台', 'Changing Tables', 1.04, 0.26))
}

function washrooms(b: Batch) {
  const bricks = tileFinish(true)
  drawCareBasins(b, careBasins, bricks, h)
  for (const [counter, count, yaw] of [
    [careCounters.stylingN, 2, Math.PI], [careCounters.stylingS, 4, side],
  ] as const) {
    const { x0, x1, z0, z1 } = counter
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2
    const span = Math.max(x1 - x0, z1 - z0)
    const sx = Math.sin(yaw), sz = Math.cos(yaw)
    b.block(cx, 0.49, cz, span, 0.94, 0.275, black, solid, yaw)
    b.block(cx, 0.948, cz, span, 0.042, 0.29, 0x40434a, steel, yaw)
    b.wall(cx - sx * 0.13, 1.95, cz - sz * 0.13, span, 1.98, yaw, bricks, 0x9a9ea2)
    for (let i = 0; i < count; i++) {
      const offset = span * ((i + 0.5) / count - 0.5)
      drawCareMirror(b, cx + sz * offset - sx * 0.09, cz - sx * offset - sz * 0.09, yaw, 0.42)
    }
  }
  drawCareUrinals(b, careCounters.urinals, 4, bricks, h)
  for (let i = 0; i < 6; i++)
    b.block(-178.18 + i * 0.4, 0.018, -30.25, 0.079, 0.006, 0.66, 0x8d8b81)
}

function rearDoors(b: Batch) {
  const rear = walls.rear, inner = walls.accessible
  for (const [face, start, end, n, direction] of [
    [rear.x0, walls.outerN.z1, walls.divider.z0, 5, -1],
    [rear.x0, walls.divider.z1, walls.outerS.z0, 5, -1],
    [inner.x1, inner.z0, inner.z0 + 1.2, 1, 1],
    [inner.x1, inner.z1 - 3.48, inner.z1, 3, 1],
  ]) {
    const span = (end - start) / n
    b.block(face + direction * 0.016, 1.5, (start + end) / 2, 0.024, 2.88, end - start, black)
    for (let i = 0; i < n; i++) {
      const door = start + span * (i + 0.5)
      b.block(face + direction * 0.032, 1.097, door, 0.02, 2.09, 0.83, 0xf3eee7, glaze)
      b.block(face + direction * 0.061, 1.06, door + 0.33, 0.057, 0.2, 0.046, chrome, steel)
      b.block(face + direction * 0.121, 2.11, door + 0.48, 0.19, 0.14, 0.035, 0x235086)
      b.block(face + direction * 0.126, 2.11, door + 0.48, 0.096, 0.036, 0.04, white)
    }
  }
  // The movable partition has no player-operated opening.
  const divider = walls.divider
  b.block((divider.x0 + divider.x1) / 2, h - 0.023, z, divider.x1 - divider.x0 + 0.02, 0.06, 0.3, chrome, steel)
}

export function drawWestCare(b: Batch, marble: T.Material, stone: T.Material) {
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2
  for (const wall of Object.values(walls)) {
    const x = (wall.x0 + wall.x1) / 2, pz = (wall.z0 + wall.z1) / 2
    const w = wall.x1 - wall.x0, d = wall.z1 - wall.z0
    const front = wall === walls.nursing || wall === walls.frontN || wall === walls.frontS
    const dark = wall === walls.rear || wall === walls.outerN || wall === walls.outerS
    b.block(x, h / 2, pz, w, h, d, dark ? 0x777984 : 0xffffff, front ? marble : stone)
    b.block(x, 0.06, pz, w + 0.012, 0.1, d + 0.012, black, steel)
  }
  // Raised white porcelain finish under both approaches; the main aisle is
  // outside this carpet and its guide ends at (-187.5, -25.5).
  b.block(cx - 1.75, 0.007, cz, x1 - x0 + 3.5, 0.014, z1 - z0, 0xf5f3ed, glaze)
  b.block(cx, h + 0.48, cz, x1 - x0, 0.96, z1 - z0, 0xf8f7ed, glaze)
  const detail = new Batch(b.parent)
  const north = walls.frontN
  detail.block(north.x1 + 0.012, 1.52, (north.z0 + walls.returnN.z0) / 2,
    0.02, 2.84, walls.returnN.z0 - north.z0, 0x747680, stone)
  guide(detail)
  gallery(detail)
  nursery(detail)
  washrooms(detail)
  rearDoors(detail)
  for (const pz of [-28.51, -22.49]) {
    for (const x of [-186, -184, -182, -180])
      detail.block(x, 0.018, pz, 0.23, 0.006, 0.23, 0x35373c, solid, Math.PI / 4)
  }
  // Recess the grid into the soffit; its top must not coincide with the
  // wall crowns, which are batched separately from the near-field trim.
  for (let x = x0 + 0.37; x < x1; x += 0.74)
    detail.block(x, h - 0.001, cz, 0.009, 0.012, z1 - z0 - 0.04, 0x817f77)
  for (let pz = z0 + 0.37; pz < z1; pz += 0.74)
    detail.block(cx, h - 0.002, pz, x1 - x0 - 0.04, 0.012, 0.009, 0x817f77)
  for (const pz of [-30.42, -28.5, -25.5, -22.5, -20.5]) {
    for (const x of [-183, -181.15, -179.24, -177.34, -175.36]) {
      if (Math.abs(pz - z) < 4 && x > -179 && x < -176) continue
      detail.pipe(x, h, pz, x, h - 0.025, pz, 0.2, chrome, steel)
      detail.pipe(x, h - 0.024, pz, x, h - 0.034, pz, 0.15, 0xfff7e8, glow)
    }
  }
  detail.finish(35)
}
