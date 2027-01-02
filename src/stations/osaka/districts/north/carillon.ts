import * as T from 'three'
import { Batch, canvas, label, steel, steelGray, contact, glow, warm } from '../../../../core/art.ts'
import { drawArrow, umedaFaceMaterial } from '../../signage/index.ts'
import { jrPbr } from '../../station/jrPbrPalette.ts'
import { archPlasterMat } from '../../station/plenumKit.ts'
import { ARCH_GLASS_COLOR, archGlass } from '../../station/portalKit.ts'
import { stationLeases } from '../../station/stationLeases.ts'
import { localPoint, type Pos } from '../../../../core/world.ts'
import { cafePatio, carillonClock, eastJambs, eventEdge, midoBank, teaDoor } from './carillonLayout.ts'
import { greeneryKit } from '../umekita/parkFlora.ts'
import { planter } from '../interiors/planter.ts'

const pi = Math.PI,
  iron = 0x353539,
  bronze = 0x7b695a,
  ash = 0xbda88e,
  ivory = 0xe1dfd8
const top = new T.CylinderGeometry(0.5, 0.5, 1, 28)
const seat = new T.CylinderGeometry(0.5, 0.469, 1, 18)
seat.name = 'Carillon cafe seat'

function terrace(g: T.Group) {
  const b = new Batch(g)
  for (const { x, z } of cafePatio) {
    b.block(x, 6.716, z, 0.621, 0.049, 0.621, 0x514c48, steel, 0, 0, 0, top)
    b.block(x, 6.743, z, 0.594, 0.017, 0.594, 0x767776, undefined, 0, 0, 0, top)
    b.block(x, 6.374, z, 0.069, 0.664, 0.069, iron, steel, 0, 0, 0, top)
    b.block(x, 6.035, z, 0.436, 0.067, 0.436, iron, steel, 0, 0, 0, top)
    for (const a of [0, pi * 0.5, pi]) {
      const [X, Z] = localPoint(x, z, a, 0, 0.528)
      b.block(X, 6.442, Z, 0.419, 0.072, 0.41, 0x3e3630, undefined, a, 0, 0, seat)
      for (const s of [-1, 1])
        for (const d of [-1, 1]) {
          const [u, v] = localPoint(X, Z, a, s * 0.189, d * 0.185)
          const [U, V] = localPoint(X, Z, a, s * 0.129, d * 0.117)
          b.pipe(u, 6.009, v, U, 6.425, V, 0.024, iron, steel)
        }
      // Narrow woven backs are visible against the illuminated glazing.
      for (let j = -8; j <= 8; j++) {
        const t = j * 0.173
        const [u, v] = localPoint(X, Z, a, 0.192 * Math.sin(t), 0.197 * Math.cos(t))
        const [U, V] = localPoint(X, Z, a, 0.219 * Math.sin(t), 0.222 * Math.cos(t))
        const y = 6.802 + 0.041 * Math.cos(t)
        b.pipe(u, 6.427, v, U, y, V, j % 2 ? 0.013 : 0.016, j % 2 ? 0x51433b : 0x241e1b)
        if (j < 8) {
          const [A, C] = localPoint(X, Z, a, 0.219 * Math.sin(t + 0.173), 0.222 * Math.cos(t + 0.173))
          b.pipe(U, y, V, A, 6.802 + 0.041 * Math.cos(t + 0.173), C, 0.033, iron, steel)
        }
      }
    }
    contact(b, x, 6, z, 1.86, 1.83)
  }
  b.finish()
}

function liftFaces(b: Batch) {
  const plaster = archPlasterMat()
  const { x0, x1, z0, z1 } = midoBank
  const w = x1 - x0,
    d = z1 - z0,
    x = (x0 + x1) / 2,
    z = (z0 + z1) / 2
  const rideX = x0 + (w * 2.5) / 4
  const doorLo = rideX - 0.86
  const doorHi = rideX + 0.86
  b.block((x0 + 0.04 + doorLo) / 2, 8.596, z - 0.152, doorLo - x0 - 0.04, 5.178, d - 0.358, 0xcfc9bd, plaster)
  b.block((doorHi + x1 - 0.04) / 2, 8.596, z - 0.152, x1 - 0.04 - doorHi, 5.178, d - 0.358, 0xcfc9bd, plaster)
  b.block(rideX, (8.4 + 11.185) / 2, z - 0.152, doorHi - doorLo, 11.185 - 8.4, d - 0.358, 0xcfc9bd, plaster)
  const panel = new T.MeshBasicMaterial({
    map: canvas(144, 79, (c) => {
      c.fillStyle = '#201e1a'
      c.fillRect(0, 0, 144, 79)
      label(c, '2', 73, 39, 59, '#ffc975', 510, 'center')
    }),
  })
  panel.name = 'Midosuji lift indicator'
  for (let i = 0; i < 4; i++) {
    const X = x0 + (w * (i + 0.5)) / 4
    if (i !== 2) {
      b.block(X, 7.398, z1 - 0.201, 2.159, 2.801, 0.241, 0x514e4d, steel)
      b.block(X, 7.207, z1 - 0.158, 1.749, 2.419, 0.157, iron)
    } else {
      for (const side of [-1, 1]) b.block(X + side * 0.96, 7.2, z1 - 0.14, 0.22, 2.4, 0.18, 0x514e4d, steel)
      b.block(X, 8.6, z1 - 0.14, 2.159, 0.4, 0.18, 0x514e4d, steel)
    }
    for (const side of [-1, 1]) {
      if (i !== 2) b.block(X + side * 0.418, 7.172, z1 - 0.062, 0.829, 2.306, 0.041, 0xb6b6af, steel)
      b.block(X + side * 0.844, 7.208, z1 - 0.061, 0.048, 2.388, 0.046, 0x777775, steel)
      b.block(X + side * (w / 8 - 0.154), 7.405, z1 - 0.174, 0.307, 2.81, 0.342, ivory, plaster)
    }
    b.block(X, 6.024, z1 - 0.053, 1.661, 0.039, 0.081, 0x8c857b, steel)
    b.wall(X, 8.616, z1 - 0.075, 0.314, 0.166, 0, panel)
    b.block(X + 0.965, 7.193, z1 - 0.043, 0.124, 0.419, 0.066, iron, steel)
    for (const off of [-0.087, 0.087])
      b.block(X + 0.965, 7.194 + off, z1 - 0.007, 0.08, 0.074, 0.014, 0xf1e8ce, steel)
    b.block(X, 9.949, z1 - 0.175, w / 4 - 0.012, 2.098, 0.33, 0xd6d4cc, plaster)
  }
  b.block(x, 9.207, z1 - 0.065, 5.749, 0.594, 0.103, iron, steel)
  b.wall(
    x,
    9.205,
    z1 - 0.007,
    5.541,
    0.568,
    0,
    umedaFaceMaterial(
      { jp: '御堂筋側 エレベーター', en: 'Midosuji-side Elevators', icons: ['elevator'], align: 'left' },
      5.541,
      0.568,
      'osc',
      'Midosuji-side Elevators',
    ),
  )
  b.block(x, 10.89, z1 - 0.023, w - 0.136, 0.069, 0.042, warm, glow)
  // Fluted side cheeks and a matching public arcade return.
  for (const X of [x0 + 0.084, x1 - 0.084]) {
    b.block(X, 8.566, z, 0.151, 5.141, d - 0.072, 0xbbac99, steel)
    for (let i = 0; i < 40; i++)
      b.block(X, 8.573, z0 + (d * (i + 0.5)) / 40, 0.168, 5.11, 0.042, 0x837764, steel)
  }
  for (let i = 0; i < 29; i++) {
    b.block(x0 + (w * (i + 0.5)) / 29, 8.51, z0 + 0.051, 0.322, 4.996, 0.203, 0x908576, steel)
  }
}

function front(g: T.Group) {
  const b = new Batch(g)
  liftFaces(b)
  const lip = 126.92,
    upper = 11.12
  // Four outer mullions bookend the shop and the entrance into LUCUA.
  for (const z of eastJambs) {
    b.block(lip - 0.059, 8.576, z, 0.241, 5.144, 0.232, ivory, steel)
    b.block(lip + 0.022, 6.216, z, 0.156, 0.432, 0.241, bronze, steel)
    b.block(lip + 0.078, 8.747, z, 0.022, 4.597, 0.043, 0xffedce, glow)
  }
  const plaster = archPlasterMat()
  b.block(117.046, 11.128, -71.031, 19.548, 0.139, 21.949, 0xc7bfae, plaster)
  for (let j = 0; j < 6; j++) {
    const x = 108.81 + j * 3.117
    for (const z of [-71.289, -74.62]) {
      b.block(x, 11.036, z, 0.231, 0.075, 0.231, bronze, steel, 0, 0, 0, top)
      b.block(x, 10.991, z, 0.151, 0.027, 0.151, warm, glow, 0, 0, 0, top)
    }
  }
  b.block(117.04, 11.016, -72.94, 19.366, 0.06, 0.176, 0xffefde, glow)
  const word = canvas(1088, 168, (c) => {
    c.fillStyle = '#f9f8f5'
    c.fillRect(0, 0, 1088, 168)
    label(c, 'LUCUA', 544, 80, 111, '#b20d4c', 680, 'center', 681)
  })
  const sign = new T.MeshBasicMaterial({ map: word, toneMapped: false })
  sign.name = 'LUCUA east sign'
  const z = -73.085
  b.block(lip, 9.183, z, 0.279, 0.752, 5.239, 0x493e3a, steel)
  b.wall(lip + 0.148, 9.182, z, 5.157, 0.695, pi / 2, sign)
  b.wall(
    lip - 0.148,
    9.182,
    z,
    5.157,
    0.695,
    -pi / 2,
    umedaFaceMaterial({ jp: 'カリヨン広場', en: 'Carillon Plaza', align: 'center' }, 5.157, 0.695, 'osc', 'Carillon Plaza'),
  )
  // Upper glazed transom (y=9.56..11.10) upgraded to low-iron archGlass with bronze rails
  b.block(lip, 10.33, z, 0.028, 1.50, 5.14, ARCH_GLASS_COLOR, archGlass())
  b.block(lip, 9.585, z, 0.14, 0.05, 5.18, 0x493e3a, steel)
  b.block(lip, 11.08, z, 0.14, 0.06, 5.18, 0x493e3a, steel)
  for (const s of [-1, 1]) {
    b.block(lip, 10.33, z + 1.269 * s, 0.11, 1.50, 0.052, 0x64594e, steel)
    // Inner architectural reveal jambs cleanly nested between automaticDoor casing (|dz|<=2.49)
    // and outer eastJambs ivory mullions (|dz|>=2.583); touch switches (v=±0.1455) sit proud of ±0.125.
    b.block(lip, 7.403, z + 2.5375 * s, 0.25, 2.806, 0.085, 0x493e3a, steel)
    b.block(lip, 6.09, z + 2.5375 * s, 0.268, 0.18, 0.095, iron, steel)
    for (const dx of [-0.128, 0.128]) {
      b.block(lip + dx, 7.45, z + 2.5375 * s, 0.012, 2.54, 0.024, ash, steel)
    }
    // Warm doorway soffit wash strips tucked on outer/inner fascia rims clear of door casing (|dx|<=0.086)
    b.block(lip + s * 0.112, 8.803, z, 0.032, 0.012, 4.76, 0xffefda, glow)
  }
  // Interior (west, -X) flush stainless threshold apron + recessed walk-off mat complementing
  // automaticDoor's grooved track sill (x∈[126.805,127.035]) and east Carillon Plaza mat (x∈[127.06,127.74]).
  const { matteRubber } = jrPbr()
  b.block(lip - 0.16, 6.008, z, 0.08, 0.008, 4.86, 0xa8acad, steel)
  b.block(lip - 0.53, 6.005, z, 0.64, 0.006, 4.74, 0x35383d, matteRubber)
  b.block(lip - 0.88, 6.008, z, 0.05, 0.008, 4.86, 0xa8acad, steel)
  // Double-height glazing and the slim suspended canopy over the tea shop.
  const teaZ = teaDoor.z,
    canopy = 10.498
  b.block(lip + 0.66, canopy, teaZ, 1.631, 0.082, 3.799, ARCH_GLASS_COLOR, archGlass())
  for (const end of [-1, 1]) {
    const v = teaZ + end * 1.841
    b.block(lip + 0.678, canopy - 0.032, v, 1.617, 0.067, 0.058, steelGray, steel)
    b.pipe(lip + 0.074, upper - 0.161, v, lip + 1.414, canopy - 0.002, v, 0.028, steelGray, steel)
    b.pipe(lip + 0.074, upper - 0.284, v, lip + 0.542, canopy - 0.002, v, 0.018, steelGray, steel)
  }
  b.block(lip + 1.45, canopy - 0.039, teaZ, 0.093, 0.131, 3.751, steelGray, steel)
  b.block(lip + 1.432, canopy - 0.108, teaZ, 0.079, 0.02, 3.612, warm, glow)
  b.block(lip + 0.166, 11.117, -71.032, 0.534, 0.237, 21.901, 0xcac3b6, steel)
  for (let i = 0; i < 14; i++) {
    const v = -81.204 + i * 1.535
    b.block(lip + 0.279, 11.123, v, 0.412, 0.206, 0.093, 0x595c5e, steel)
  }
  // The long service side runs parallel to the exit aisle.
  const start = teaDoor.x - teaDoor.depth
  const run = teaDoor.x - start
  for (let i = 0; i < 24; i++) {
    const X = start + (run * (i + 0.5)) / 24
    b.block(X, 8.488, -70.181, run / 24 - 0.012, 4.919, 0.079, i % 3 ? 0xc5b69f : 0xd2c3ae, plaster)
    b.block(X, 6.202, -70.207, run / 24 - 0.012, 0.318, 0.092, 0x625950, steel)
  }
  for (let j = 0; j < 16; j++)
    b.block(start + 0.021, 8.557, -68.122 - j * 0.128, 0.061, 4.882, 0.076, bronze, steel)
  b.block(start + run * 0.5, 10.834, -70.223, run, 0.117, 0.076, bronze, steel)
  b.block(start + run * 0.5, 10.734, -70.214, run, 0.067, 0.069, 0xffeed7, glow)
  b.block(122.628, 8.05, -70.213, 6.148, 1.695, 0.072, 0x665341, steel)
  b.wall(122.628, 8.05, -70.254, 6.042, 1.596, pi, directory())
  b.wall(start - 0.021, 7.894, -69.106, 1.66, 2.542, -pi * 0.5, directoryStrip())
  b.finish()
}

function directoryStrip() {
  const map = canvas(477, 728, (c) => {
    c.fillStyle = '#224443'
    c.fillRect(0, 0, 477, 728)
    label(c, 'LUCUA', 45, 73, 46, '#fffaf5', 580)
    label(c, '2F', 43, 203, 154, '#f8f3e1', 480)
    for (const [i, [s, t]] of [
      ['カリヨン広場', 'Carillon Plaza'],
      ['阪急電車', 'Hankyu Railway'],
      ['ヨドバシ梅田', 'Yodobashi Umeda'],
    ].entries()) {
      const y = 359 + 128 * i
      c.fillStyle = '#607e74'
      c.fillRect(27, y - 52, 424, 2)
      drawArrow(c, 74, y + 18, 48, 'left', '#fffdf6')
      label(c, s, 129, y, 38, 'white', 600, 'left', 286)
      label(c, t, 129, y + 48, 25, '#f4efe1')
    }
  })
  return new T.MeshBasicMaterial({ map, toneMapped: false })
}
function directory() {
  const map = canvas(1632, 432, (c) => {
    c.fillStyle = '#f6f4f1'
    c.fillRect(0, 0, 1632, 432)
    label(c, '2F', 37, 75, 79, '#242328', 660)
    label(c, 'LUCUA', 173, 74, 40, '#9c1844', 620)
    label(c, 'フロアガイド', 378, 74, 32, '#27282b')
    label(c, 'Floor Guide', 594, 79, 22, '#27282b')
    c.fillStyle = '#adacac'
    c.fillRect(172, 233, 1276, 63)
    const north = stationLeases.lucuaFacing.stores.map((t) => t[0]).reverse()
    const south = [...stationLeases.northEast.stores.map((t) => t[0]), 'STARBUCKS'].reverse()
    for (const names of [north, south])
      for (const [j, name] of names.entries()) {
        const w = 1241 / names.length,
          y = names === south ? 146 : 297,
          x = 193 + j * w
        c.fillStyle = name === 'STARBUCKS' ? '#2e5350' : j % 2 ? '#e4d4cb' : '#d4d8da'
        c.fillRect(x, y, w - 3, 86)
        label(
          c,
          name,
          x + w / 2,
          y + 43,
          21,
          name === 'STARBUCKS' ? 'white' : '#262726',
          560,
          'center',
          w - 15,
        )
      }
    label(c, 'カリヨン広場', 88, 264, 21, '#222326', 590, 'center', 156)
    label(c, 'アトリウム広場', 1538, 264, 21, '#222326', 590, 'center', 156)
    c.fillStyle = '#bb2548'
    c.beginPath()
    c.arc(246, 244, 13, 0, Math.PI * 2)
    c.fill()
    label(c, '現在地', 277, 270, 25, '#8a183d')
  })
  return new T.MeshBasicMaterial({ map, toneMapped: false })
}

function seats(g: T.Group, scene: T.Scene) {
  const b = new Batch(g),
    kit = greeneryKit(scene)
  const { architecturalWood } = jrPbr()
  for (const { x, z, seat, depth } of eventEdge) {
    if (!seat) {
      planter(b, kit, x, 6, z, 0.78, depth, 0, Math.round(8 * z + 912), 0)
      continue
    }
    for (const d of [-0.508, 0.508]) {
      b.block(x, 6.203, z + d, 0.61, 0.403, 0.081, iron, steel)
      b.block(x, 6.403, z + d, 0.732, 0.075, 0.097, iron, steel)
    }
    for (let j = -3; j <= 3; j++) b.block(x + j * 0.096, 6.472, z, 0.087, 0.078, depth, ash, architecturalWood)
    b.block(x, 6.337, z, 0.099, 0.074, 1.181, bronze, steel)
    contact(b, x, 6, z, 1.428, 1.919)
  }
  b.finish()
}

export function carillonArt(scene: T.Scene) {
  const entrance = new T.Group(),
    terraceGroup = new T.Group(),
    garden = new T.Group()
  entrance.name = 'LUCUA east entrance'
  terraceGroup.name = 'Carillon cafe terrace'
  garden.name = 'Carillon planting'
  scene.add(entrance, terraceGroup, garden)
  terrace(terraceGroup)
  front(entrance)
  seats(garden, scene)
  return (p: Pos) => {
    const d = Math.hypot(p.x - carillonClock.x, p.z - carillonClock.z)
    entrance.visible = p.y > -1 && d < 179
    terraceGroup.visible = p.y >= 0 && p.y < 19 && d < 103
    garden.visible = p.y >= 0 && p.y < 26 && d < 127
  }
}
