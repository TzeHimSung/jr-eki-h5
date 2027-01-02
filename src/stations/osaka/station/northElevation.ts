import * as T from 'three'
import { Batch, canvas, glow, label, random, steel, warm } from '../../../core/art.ts'
import type { Pos } from '../../../core/world.ts'
import { channelLetters } from './fasciaLetters.ts'
import { jrPbr } from './jrPbrPalette.ts'
import { archPlasterMat } from './plenumKit.ts'
import { ARCH_GLASS_COLOR, archGlass } from './portalKit.ts'

const pi = Math.PI,
  ivory = 0xe4e0d9,
  nickel = 0x98999a,
  ink = 0x26282a

function litRooms(columns: number, floors: number, seed: number, shop = false) {
  const rng = random(seed)
  const map = canvas(columns * 68, floors * 115, (c) => {
    for (let j = 0; j < floors; j++) {
      const group = shop || rng() > 0.24
      let on = group
      for (let i = 0; i < columns; i++) {
        const x = i * 68,
          y = j * 115
        if (!shop && (i % 4 === 0 || rng() > 0.82)) on = group && rng() > 0.27
        const tint = shop ? (rng() > 0.6 ? '#ffe4a8' : '#ffeed3') : rng() > 0.5 ? '#eef9fa' : '#fef5d4'
        const grad = c.createLinearGradient(0, y, 0, y + 115)
        grad.addColorStop(0, on ? '#866f5f' : '#21384a')
        grad.addColorStop(0.23, on ? tint : '#294558')
        grad.addColorStop(1, on ? '#514742' : '#16232c')
        c.fillStyle = grad
        c.fillRect(x, y, 68, 115)
        c.fillStyle = on ? tint : '#354251'
        c.fillRect(x + 4, y + 11, 46, 4)
        c.fillRect(x + 19, y + 19, 46, 3)
        if (shop) {
          for (let k = 0; k < 5; k++) {
            const w = 6 + 5 * rng(),
              h = 22 + 58 * rng()
            c.fillStyle = ['#53332c', '#b4825a', '#52413a', '#8e3031', '#26383f', '#d4ac83'][
              Math.floor(rng() * 6)
            ]
            c.fillRect(x + 4 + 12 * k, y + 110 - h, w, h)
          }
        } else if (rng() > 0.81) {
          for (let k = 3; k < 89; k += 3) {
            c.fillStyle = on ? '#c7bcb5c7' : '#1e2534af'
            c.fillRect(x, y + k, 68, 2)
          }
        } else {
          for (let k = 0; k < 4; k++) {
            const h = 13 + 33 * rng()
            c.fillStyle = on ? '#2e343ac7' : '#141c28a3'
            c.fillRect(x + 3 + 16 * k, y + 114 - h, 14, h)
          }
        }
        c.fillStyle = '#171d23ab'
        c.fillRect(x, y + 86, 68, 3)
        c.fillRect(x, y, 2, 115)
        c.fillRect(x, y + 103, 68, 12)
      }
    }
  })
  return new T.MeshBasicMaterial({ map })
}

function outerName(s: string, small: string, color: string) {
  return new T.MeshBasicMaterial({
    transparent: true,
    depthWrite: false,
    map: canvas(1536, 284, (c) => {
      label(c, s, 768, small ? 85 : 142, small ? 142 : 188, color, 700, 'center', 1488)
      if (small) label(c, small, 768, 221, 66, '#fffbec', 550, 'center', 1392)
    }),
  })
}

function office(g: T.Group) {
  const porcelain = archPlasterMat()
  const { flamedGranite } = jrPbr()
  // PLATEAU bldg_a7a0f325, north wall 600, roof returns 58 and 76–84:
  // the office slab runs north-south beside the terrace, not across it.
  const b = new Batch(g),
    detail = new Batch(g)
  const floors = 16,
    y0 = 69.53,
    top = 144.21,
    height = top - y0
  const windows = litRooms(32, floors, 1463),
    ends = litRooms(16, floors, 117)
  b.block(-99.67, (top + y0) / 2, -82.86, 26.49, height, 57.97, 0x273742, steel)
  b.block(-104.87, y0 - 0.59, -82.8, 36.94, 1.18, 58.37, 0xb0b0ac, steel)
  for (const s of [-1, 1]) {
    const z = -82.86 + s * 29.044,
      x = -99.67 + s * 13.322
    b.wall(-99.67, (top + y0) / 2, z, 26.573, height, s === 1 ? 0 : pi, ends)
    b.wall(x, (top + y0) / 2, -82.86, 58.06, height, (s * pi) / 2, windows)
    for (let j = 0; j <= floors; j++) {
      const y = y0 + (j * height) / floors - 0.125
      b.block(-99.67, y, z, 26.75, 0.331, 0.338, 0xb1b4b0, steel)
      b.block(x, y, -82.86, 0.337, 0.351, 58.07, nickel, steel)
      detail.block(x + s * 0.084, y + 0.238, -82.86, 0.218, 0.079, 58.03, ivory, steel)
    }
    for (let j = 0; j <= 32; j++)
      b.block(x, (top + y0) / 2, -111.87 + j * 1.811, 0.221, height, 0.079, nickel, steel)
    for (let j = 0; j <= 16; j++)
      b.block(-112.97 + j * 1.665, (top + y0) / 2, z, 0.081, height, 0.213, nickel, steel)
  }
  // Opaque western core and the recessed mechanical crown.
  b.block(-118.23, 110.87, -82.77, 10.45, 82.78, 29.79, 0xcabbac, porcelain)
  b.block(-104.11, 147.73, -83.3, 18.1, 7.06, 24.62, 0xa8a49b, porcelain)
  b.block(-103.68, 152.11, -83.36, 18.67, 1.97, 26.16, 0x969797, steel)
  for (const x of [-122.27, -114.06]) {
    b.block(x, 111.46, -82.77, 2.112, 83.22, 30.06, ivory, porcelain)
    for (const z of [-97.84, -67.63]) b.block(x, 110.81, z, 0.266, 82.46, 0.21, 0x494f50, steel)
  }
  for (let j = 0; j < 11; j++)
    b.block(-119 + j * 0.383, 111.13, -97.778, 0.101, 81.92, 0.251, 0x686466, steel)
  for (let i = 0; i < 28; i++) detail.block(-123.476, 70 + i * 2.96, -82.77, 0.046, 0.034, 29.75, 0x9c9289, steel)
  b.block(-99.64, 144.2, -82.86, 26.88, 0.183, 58.179, ivory, steel)
  for (const x of [-112.15, -86.99]) {
    b.pipe(x, 144.379, -110.84, x, 146.48, -110.84, 0.072, nickel, steel)
    b.block(x, 146.52, -110.84, 0.177, 0.217, 0.177, 0xff311d, glow)
  }
  // Open braced storey above the enclosed lifts and service rooms.
  b.block(-117.2, 62.04, -82.73, 12.5, 13.91, 29.75, ivory, porcelain)
  b.block(-99.7, 62.097, -83.78, 18.79, 12.86, 25.83, 0x363b3d, steel)
  for (const x of [-111.66, -87.45]) {
    b.block(x, 62.077, -83.03, 1.306, 13.112, 1.546, ivory, flamedGranite)
    for (const z of [-110.98, -96.96, -82.95, -68.94]) {
      b.pipe(x, 55.64, z, x, 68.53, z + 7.007, 0.837, ivory, steel, true)
      b.pipe(x, 68.53, z + 7.007, x, 55.64, z + 14.01, 0.837, ivory, steel, true)
    }
  }
  for (const z of [-110.837, -55.35]) {
    for (const x of [-111.68, -99.67]) {
      b.pipe(x, 55.56, z, x + 6.01, 68.63, z, 0.866, ivory, steel, true)
      b.pipe(x + 6.01, 68.63, z, x + 12.02, 55.56, z, 0.866, ivory, steel, true)
    }
  }
  b.finish()
  detail.finish(270)
}

function ribLight() {
  // Repeated asymmetric wallwashing from recessed heads above a bank of
  // closely spaced vertical fins. A single luminous strip is reused by bay.
  const map = canvas(1024, 304, (c) => {
    c.fillStyle = '#262733'
    c.fillRect(0, 0, 1024, 304)
    for (let y = 0; y < 304; y += 2) {
      const falloff = Math.pow(1 - y / 304, 2.27)
      const g = c.createLinearGradient(0, 0, 256, 0)
      for (let i = 0; i <= 18; i++) {
        const s = i / 18,
          x = (s - 0.5) * 256
        const energy = falloff * Math.exp(-Math.pow(x / (29 + y * 0.61), 2))
        g.addColorStop(s, 'rgba(255,253,235,' + energy + ')')
      }
      c.fillStyle = g
      c.fillRect(0, y, 256, 2)
    }
    for (let i = 1; i < 4; i++) c.drawImage(c.canvas, 0, 0, 256, 304, 256 * i, 0, 256, 304)
    for (let k = 0; k < 64; k++) {
      c.fillStyle = '#0e1124aa'
      c.fillRect(16 * k, 0, 6, 304)
      c.fillStyle = '#beb6a451'
      c.fillRect(16 * k + 6, 0, 2, 304)
    }
  })
  return new T.MeshBasicMaterial({ map })
}

function westWall(g: T.Group) {
  const porcelain = archPlasterMat()
  const { flamedGranite } = jrPbr()
  const b = new Batch(g),
    close = new Batch(g)
  const lamps = ribLight(),
    stores = litRooms(14, 1, 7361, true)
  const z = -116.38
  // Retain the setback below the wind garden and the cut at its east
  // escalator. This volume starts above the 2F Umekita approach.
  b.block(-72.34, 24.97, -109.96, 102.61, 27.71, 12.43, 0x393940, flamedGranite)
  b.block(-79.27, 41.82, -110.29, 88.38, 6.032, 12.01, 0x4f5154, flamedGranite)
  b.block(-118.13, 33.45, -109.87, 10.81, 44.88, 12.92, 0xc3beb6, porcelain)
  b.block(-27.18, 41.75, z + 0.933, 14, 6.1, 1.775, 0x746d61, flamedGranite)
  for (let i = 0; i < 14; i++) {
    const x = -34.18 + i * 1.036
    b.block(x, 41.842, -114.469, 1.015, 5.99, 0.082, 0xc6c7c0, porcelain)
    for (const h of [39.113, 41.061, 43.023]) b.block(x, h, -114.413, 1.04, 0.019, 0.06, nickel, steel)
    if (i % 2 === 1) b.block(x, 43.975, -114.409, 0.483, 0.195, 0.044, 0xf4e6c8, glow)
  }
  for (const x of [-122.11, -23.92]) {
    b.block(x, 30.94, z + 0.151, 4.811, 40.261, 0.538, 0xe5dfcd, porcelain)
    for (const k of [-1.531, 0, 1.531]) b.block(x + k, 31, z - 0.136, 0.028, 40.148, 0.043, nickel, steel)
    close.block(x - 0.15, 31, z - 0.157, 0.184, 40.191, 0.073, ink, steel)
  }
  const x0 = -119.67,
    x1 = -26.42
  b.block((x0 + x1) / 2, 11.61, z, x1 - x0, 1.57, 0.663, ivory, porcelain)
  b.block((x0 + x1) / 2, 44.56, z, x1 - x0, 1.014, 0.617, ivory, porcelain)
  const step = (x1 - x0) / 7
  for (let j = 0; j < 7; j++) {
    const u = x0 + (j + 0.5) * step
    for (let k = 0; k < 7; k++) {
      const h = 12.67 + k * 4.42
      b.block(u, h, z, step - 0.021, 0.332, 0.569, 0x635e58, steel)
      b.wall(
        u,
        h + 2.19,
        z - 0.034,
        step - 0.048,
        3.986,
        pi,
        j % 2 === 0 ? lamps : stores,
        j % 2 ? [0xf8eddf, 0x688195, 0xe8ecdc, 0x9b988c][(k + j) % 4] : 0xcdd4ff,
      )
      if (j % 2 === 0)
        for (let n = 0; n < 4; n++) {
          const X = u + ((n + 0.5) / 4 - 0.5) * step
          b.block(X, h + 4.115, z - 0.241, 0.286, 0.123, 0.191, 0xeaf5ff, glow)
          close.block(X, h + 4.211, z - 0.224, 0.567, 0.116, 0.239, ink, steel)
        }
    }
    for (let i = 0; i < 35; i++) {
      const x = u + (i / 35 - 0.5) * step
      b.block(x, 27.896, z - 0.139, i % 5 === 0 ? 0.092 : 0.039, 30.633, 0.225, 0x514d4b, steel)
    }
  }
  for (let k = 0; k < 38; k++) {
    const x = x0 + 1.24 + ((x1 - x0 - 2.48) * k) / 37
    b.block(x, 10.9, z + 0.391, 0.455, 0.139, 0.491, 0xfff4ca, glow)
    b.block(x, 11.025, -110.24, 0.071, 0.162, 11.94, nickel, steel)
  }
  for (const Z of [-106.18, -114.22]) b.block(-72.9, 10.952, Z, 93.71, 0.071, 0.097, warm, glow)
  b.block(-111.83, 14.153, z - 0.317, 11.54, 1.907, 0.236, 0x453b40, steel)
  channelLetters(b, 'LUCUA 1100', -111.83, 14.153, z - 0.435, 10.98, 1.349, pi, 0xffdae9)
  b.finish(554)
  close.finish(178)
}

// The high return faces a brightly lit department store. Frosted spandrels,
// deep ceiling rails and visible display cases break up the window rows.
function carillonWindows() {
  const rng = random(840)
  const map = canvas(2400, 1680, (c) => {
    const racks = ['#322c2e', '#844630', '#e3d5be', '#48565e', '#c6905b', '#55403c', '#d9b097']
    for (let storey = 0; storey < 7; storey++) {
      c.save()
      c.translate(0, 240 * storey)
      for (let store = 0; store < 5; store++) {
        c.save()
        c.translate(store * 480, 0)
        const cool = rng() < 0.22
        const room = c.createLinearGradient(0, 0, 0, 240)
        room.addColorStop(0, '#152128')
        room.addColorStop(0.267, cool ? '#8f9899' : '#c7b092')
        room.addColorStop(0.7, cool ? '#455458' : '#977960')
        room.addColorStop(1, '#3f4a4a')
        c.fillStyle = room
        c.fillRect(0, 0, 480, 240)
        c.fillStyle = cool ? '#e7ece8' : '#ffeed0'
        c.fillRect(12, 31, 466, 3)
        for (let k = 0; k < 14; k++) c.fillRect(5 + 34 * k, 50 + rng() * 16, 8, 3)
        for (let rack = 0; rack < 4; rack++) {
          const x = 4 + rack * 119
          if (rng() < 0.46) {
            c.fillStyle = '#51463c'
            c.fillRect(x, 72, 113, 112)
            for (let j = 0; j < 4; j++) {
              const y = 97 + j * 25
              c.fillStyle = '#e3c292'
              c.fillRect(x + 5, y, 104, 2)
              for (let k = 0; k < 8; k++) {
                const h = 6 + 10 * rng()
                c.fillStyle = racks[Math.floor(rng() * racks.length)]
                c.fillRect(x + 9 + k * 12, y - h - 1, 8, h)
              }
            }
          } else {
            c.fillStyle = '#383733'
            c.fillRect(x + 7, 105, 102, 2)
            c.fillRect(x + 7, 105, 2, 79)
            c.fillRect(x + 107, 105, 2, 79)
            for (let j = 0; j < 5; j++) {
              const u = x + 16 + 16 * j,
                y = 109 + 6 * rng(),
                h = 30 + 30 * rng()
              c.fillStyle = racks[Math.floor(rng() * racks.length)]
              c.fillRect(u, y, 12, h)
              c.fillRect(u - 2, y + 4, 16, h * 0.43)
            }
          }
          c.fillStyle = cool ? '#344245' : '#53473b'
          c.fillRect(x - 4, 175, 124, 53)
        }
        const pane = c.createLinearGradient(0, 0, 489, 173)
        pane.addColorStop(0, '#1b2a397e')
        pane.addColorStop(0.466, '#2e46545d')
        pane.addColorStop(0.485, '#9ab5c553')
        pane.addColorStop(0.721, '#9ebacc4a')
        pane.addColorStop(0.75, '#5479864e')
        pane.addColorStop(1, '#34425387')
        c.fillStyle = pane
        c.fillRect(0, 0, 480, 240)
        c.fillStyle = '#a9c0bf7a'
        c.fillRect(0, 168, 480, 72)
        c.fillStyle = '#c7d9cf'
        c.fillRect(0, 166, 480, 3)
        c.fillStyle = '#223139'
        c.fillRect(0, 223, 480, 16)
        c.restore()
      }
      c.restore()
    }
  })
  return new T.MeshBasicMaterial({ map, name: 'Carillon retail windows' })
}

function eastWall(g: T.Group) {
  const porcelain = archPlasterMat()
  const { flamedGranite } = jrPbr()
  const b = new Batch(g),
    detail = new Batch(g)
  const shops = litRooms(18, 7, 161, true)
  b.block(35.51, 24.71, -110.43, 10.17, 28.07, 11.79, 0xc6bca9, porcelain)
  b.block(35.51, 49.78, -111.38, 10.17, 22.193, 10.24, ivory, porcelain)
  b.block(24.91, 24.71, -109.16, 10.38, 28.12, 10.95, 0x948d83, steel)
  b.block(30.49, 41.61, -111.034, 2.342, 5.622, 10.641, ivory, porcelain)
  b.block(35.77, 57.586, -111.29, 9.87, 6.296, 9.93, 0xc5b9a8, porcelain)
  b.wall(25.24, 24.686, -114.705, 10.33, 27.91, pi, shops)
  b.wall(82.97, 24.768, -85.592, 83.16, 27.53, pi, shops)
  b.block(82.97, 25.01, -84.215, 83.57, 28.061, 2.213, 0xbaa88c, flamedGranite)
  // Split south of z=-54.6 so the 3F East Sky Corridor arcade (y∈[12,17.78])
  // passes cleanly beneath the 4F-9F LUCUA southeast curtain wall without
  // altering any glazed retail frontage north of z=-54.6.
  // Also carve a clean 3F–9F elevator shaft & lobby pocket (y∈[11.25, 38.60],
  // z∈[-79.70, -71.40], x<=124.55) AND extend the core carving up to y=43.30
  // across z∈[-79.70, -60.38] for the bright 10F carillonLift hall
  // (x∈[116.16, 124.12], z∈[-75.7, -60.6], y∈[39, 43.2]).
  // Cap the 10F Carillon shaft/hall east exterior cleanly at x1=124.12
  // (clad 0xb4ab9f) so it encloses Car #3 (x1=124.021) while staying 0.12 m
  // west of the exterior pink LUCUA sign (x=124.247, y=40.244).
  const cutZ = -54.6
  const upperY = 17.78
  const pocketY0 = 11.25
  const pocketY1 = 38.6
  const hall10Y1 = 43.3
  const pocketZ0 = -79.7
  const pocketZ1 = -71.4
  const hall10Z1 = -60.38
  // Core massing x∈[116.405, 123.765]:
  //   - Upper roof/parapet y∈[43.30, 50.09] (11F+) solid across z∈[-85.495, -54.6]
  //   - North flank z∈[-85.495, -79.70] solid across y∈[11.25, 43.30]
  //   - 3F–9F south flank z∈[-71.40, -54.6] solid across y∈[11.25, 38.60]
  //   - 10F south flank z∈[-60.38, -54.6] solid across y∈[38.60, 43.30]
  //   - Arcade over-pass south of cutZ z∈[-54.6, -49.45] solid across y∈[17.78, 50.09]
  b.block(120.085, (hall10Y1 + 50.09) / 2, (-85.495 + cutZ) / 2, 7.36, 50.09 - hall10Y1, cutZ - -85.495, 0xb4ab9f, porcelain)
  b.block(120.085, (pocketY0 + hall10Y1) / 2, (-85.495 + pocketZ0) / 2, 7.36, hall10Y1 - pocketY0, pocketZ0 - -85.495, 0xb4ab9f, porcelain)
  b.block(120.085, (pocketY0 + pocketY1) / 2, (pocketZ1 + cutZ) / 2, 7.36, pocketY1 - pocketY0, cutZ - pocketZ1, 0xb4ab9f, porcelain)
  b.block(120.085, (pocketY1 + hall10Y1) / 2, (hall10Z1 + cutZ) / 2, 7.36, hall10Y1 - pocketY1, cutZ - hall10Z1, 0xb4ab9f, porcelain)
  b.block(120.085, (upperY + 50.09) / 2, (cutZ + -49.45) / 2, 7.36, 50.09 - upperY, -49.45 - cutZ, 0xb4ab9f, porcelain)
  // 10F setback exterior enclosure cap (x1=124.12, clad 0xb4ab9f) enclosing Car #3 (x1=124.021)
  // and the 10F Carillon hall while staying strictly 0.12 m west of the pink LUCUA sign (x=124.247).
  b.block((124.03 + 124.12) / 2, (pocketY1 + hall10Y1) / 2, (pocketZ0 + hall10Z1) / 2, 0.09, hall10Y1 - pocketY1, hall10Z1 - pocketZ0, 0xb4ab9f, porcelain)
  b.block((123.765 + 124.03) / 2, (39.243 + hall10Y1) / 2, (pocketZ0 + -79.6) / 2, 124.03 - 123.765, hall10Y1 - 39.243, -79.6 - pocketZ0, 0xb4ab9f, porcelain)
  b.block((123.765 + 124.03) / 2, (39.243 + hall10Y1) / 2, (-60.48 + hall10Z1) / 2, 124.03 - 123.765, hall10Y1 - 39.243, hall10Z1 - -60.48, 0xb4ab9f, porcelain)
  b.block((123.765 + 124.03) / 2, (43.2 + hall10Y1) / 2, (-79.6 + -60.48) / 2, 124.03 - 123.765, hall10Y1 - 43.2, -60.48 - -79.6, 0xb4ab9f, porcelain)
  // At the Carillon corner the retail windows turn back over the 2F doors.
  // Keep the translucent spandrels separate from the lit rooms, instead of
  // making every shop floor a single luminous strip.
  const court = carillonWindows()
  const glaze = archGlass()
  const northD = cutZ - -85.237
  const northCz = (-85.237 + cutZ) / 2
  const southD = -49.447 - cutZ
  const southCz = (cutZ + -49.447) / 2
  const upperH = 39.243 - upperY
  const upperCy = (upperY + 39.243) / 2
  // Curtain-wall backing x∈[123.622, 126.950]:
  //   - 3F–9F (y∈[11.115, 38.60]): thinned to x∈[124.55, 126.95] across carillonLift pocket z∈[-79.70, -71.40]
  //   - 10F curb band (y∈[38.60, 39.243]): thinned to x∈[124.12, 126.95] across z∈[-79.70, -60.38]
  //     so nothing protrudes west of x=124.12 into the 10F Carillon hall floor or Car #3 shaft.
  b.block(125.286, (11.115 + 39.243) / 2, (-85.237 + pocketZ0) / 2, 3.328, 39.243 - 11.115, pocketZ0 - -85.237, 0x6d7474, porcelain)
  b.block(125.286, (11.115 + pocketY1) / 2, (pocketZ1 + cutZ) / 2, 3.328, pocketY1 - 11.115, cutZ - pocketZ1, 0x6d7474, porcelain)
  b.block((124.55 + 126.95) / 2, (11.115 + pocketY1) / 2, (pocketZ0 + pocketZ1) / 2, 126.95 - 124.55, pocketY1 - 11.115, pocketZ1 - pocketZ0, 0x6d7474, porcelain)
  b.block((124.12 + 126.95) / 2, (pocketY1 + 39.243) / 2, (pocketZ0 + hall10Z1) / 2, 126.95 - 124.12, 39.243 - pocketY1, hall10Z1 - pocketZ0, 0x6d7474, porcelain)
  b.block(125.286, (pocketY1 + 39.243) / 2, (hall10Z1 + cutZ) / 2, 3.328, 39.243 - pocketY1, cutZ - hall10Z1, 0x6d7474, porcelain)
  b.block(125.286, upperCy, southCz, 3.328, upperH, southD, 0x6d7474, porcelain)
  b.wall(126.965, 25.126, northCz, northD - 0.08, 27.979, pi / 2, court, 0xeef3f5)
  b.block(127.012, 25.136, northCz, 0.035, 27.89, northD - 0.08, ARCH_GLASS_COLOR, glaze)
  b.wall(126.965, upperCy, southCz, southD - 0.04, upperH - 0.1, pi / 2, litRooms(2, 5, 840, true), 0xeef3f5)
  b.block(127.012, upperCy, southCz, 0.035, upperH - 0.12, southD - 0.04, ARCH_GLASS_COLOR, glaze)
  b.wall(125.261, 25.136, -85.266, 3.31, 27.91, pi, litRooms(3, 7, 484, true), 0x85929e)
  b.wall(125.261, upperCy, -49.42, 3.31, upperH - 0.12, 0, litRooms(3, 5, 479, true), 0x9ba6ad)
  for (let i = 0; i < 7; i++) {
    const h = 11.14 + 3.996 * i
    b.block(82.94, h, -85.51, 83.212, 0.816, 0.547, 0x908783, steel)
    b.block(25.41, h, -114.635, 10.687, 0.434, 0.882, ivory, steel)
    const spanLen = h < upperY ? northD : 35.781
    const spanCz = h < upperY ? northCz : -67.363
    b.block(127.136, h, spanCz, 0.356, 0.64, spanLen, 0x485055, steel)
    b.block(127.191, h + 0.244, spanCz, 0.385, 0.076, spanLen - 0.01, 0xb6b5ae, steel)
    for (const z of [-81.26, -73.54, -65.61, -57.76])
      if (h >= upperY || z + 3.47 <= cutZ)
        detail.block(127.223, h + 0.386, z, 0.105, 0.037, 6.934, 0xffefdb, glow)
  }
  for (let j = 0; j <= 25; j++) {
    const z = -85.154 + j * 1.425
    const overArcade = z > cutZ
    const my = overArcade ? upperCy : 25.063
    const mh = overArcade ? upperH : 28.317
    b.block(127.116, my, z, 0.171, mh, 0.079, 0x34414a, steel)
    if (j % 5 === 0) b.block(127.276, overArcade ? upperCy : 25.16, z, 0.434, overArcade ? upperH : 28.148, 0.273, 0x9a9d9a, steel)
  }
  b.block(127.276, 25.16, cutZ, 0.434, 28.148, 0.273, 0x9a9d9a, steel)
  for (let i = 0; i <= 61; i++)
    b.block(41.55 + i * 1.347, 24.85, -85.69, 0.081, 27.576, 0.264, 0x383738, steel)
  for (let j = 0; j < 6; j++) {
    const y = 12.39 + j * 4.187
    b.block(35.52, y, -116.59, 10.335, 0.075, 0.145, 0x928e89, steel)
    for (let i = 0; i < 8; i++)
      detail.block(30.61 + i * 1.416, y + 2.031, -116.583, 0.034, 4.162, 0.13, 0xb4b0ac, steel)
  }
  b.wall(35.61, 16.5, -116.741, 8.73, 1.983, pi, outerName('LUCUA', '', '#fc79af'))
  b.wall(124.247, 48.14, -64.41, 24.633, 4.798, pi / 2, outerName('NORTH GATE BLDG.', '', '#f3fbff'))
  b.wall(124.247, 40.244, -71.26, 10.129, 1.863, pi / 2, outerName('LUCUA', '', '#ff69aa'))
  b.finish(670)
  detail.finish(145)
}

function frame(g: T.Group) {
  const porcelain = archPlasterMat()
  const b = new Batch(g)
  // Stone portal in front of the atrium. The underside follows the
  // measured mouth of the 10F garden instead of ending at the 2F rail.
  b.block(4.526, 37.93, -108.61, 51.043, 1.91, 12.289, ivory, porcelain)
  b.block(4.526, 36.305, -108.619, 51.051, 1.347, 12.304, 0xbeb39d, porcelain)
  b.block(4.52, 36.219, -114.8, 50.866, 0.243, 0.316, 0x424340, steel)
  for (let i = 0; i < 31; i++)
    b.block(-20.4 + i * 1.66, 36.981, -114.796, 0.025, 3.536, 0.071, 0x938b82, steel)
  for (const x of [-20.55, 29.63]) {
    b.block(x, 23.546, -113.483, 1.492, 26.544, 2.575, 0xd0c8bb, porcelain)
    b.block(x, 10.349, -113.62, 1.694, 0.231, 2.661, warm, glow)
  }
  for (let j = 0; j < 18; j++) {
    const z = -103.13 - j * 0.647
    b.block(4.613, 35.605, z, 50.688, 0.063, 0.067, nickel, steel)
    if (j % 4 === 1)
      for (let i = 0; i < 18; i++) b.block(-19.42 + i * 2.808, 35.555, z, 0.205, 0.067, 0.211, 0xfff4da, glow)
  }
  for (let i = -6; i <= 6; i++)
    b.block(4.52 + i * 1.66, 37.408, -114.819, 0.09, 1.083, 0.213, nickel, steel)
  channelLetters(b, 'OSAKA STATION CITY', 4.52, 37.408, -114.918, 21.87, 1.462, pi, 0xfcf6d7)
  b.finish(538)
}
export function northElevation(scene: T.Scene) {
  const tower = new T.Group(),
    lower = new T.Group()
  tower.name = 'North Gate office'
  lower.name = 'North Gate exterior'
  scene.add(tower, lower)
  office(tower)
  westWall(lower)
  eastWall(lower)
  frame(lower)
  return (p: Pos) => {
    const dist = Math.hypot(p.x + 5, p.z + 87)
    tower.visible = p.y > -1 && dist < 1128
    lower.visible = p.y > -1 && dist < 732
  }
}
