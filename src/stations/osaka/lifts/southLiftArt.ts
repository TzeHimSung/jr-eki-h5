import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { Batch, canvas, glow, label, random, steel } from '../../../core/art.ts'
import { cabinLayer, type LiftRide } from '../../../core/lift.ts'
import type { Pos } from '../../../core/world.ts'
import { oscRetailPbr } from '../districts/oscSharedArt.ts'
import { jrPbr } from '../station/jrPbrPalette.ts'
import { archPlasterMat } from '../station/plenumKit.ts'
import { Shop, pi, print } from '../districts/interiors/interiorArt.ts'
import { southExpress as bank } from '../districts/south/sunLayout.ts'

type Ride = Pick<LiftRide, 'car' | 'from' | 'to' | 'y' | 'open' | 'floor'>
type Ink = CanvasRenderingContext2D
const black = 0x141417,
  chrome = 0xc2bfb7,
  ivory = 0xecdcc6,
  brass = 0xc69e6c
const sides = [-1, 1]

function burst(c: Ink, x: number, y: number, r: number, color: string) {
  c.fillStyle = color
  c.beginPath()
  for (let i = 0; i < 20; i++) {
    const a = (i * pi) / 10,
      d = i % 2 ? r * 0.61 : r
    c.lineTo(x + d * Math.sin(a), y - d * Math.cos(a))
  }
  c.closePath()
  c.fill()
}

// The two 1F wraps bend in opposite directions. Only the ribbon paths
// mirror; the type reads across the joint on each pair of door leaves.
function diningDoors() {
  const map = canvas(1728, 1440, (c) => {
    const ink = '#f6f4ed'
    for (const car of sides) {
      c.save()
      c.translate(car < 0 ? 0 : 864, 0)
      const sheen = c.createLinearGradient(0, 0, 864, 122)
      ;['#100f13', '#20212a', '#131317', '#21232b', '#0e0e11'].forEach((color, i) =>
        sheen.addColorStop(i / 4, color),
      )
      c.fillStyle = sheen
      c.fillRect(0, 0, 864, 1440)
      c.save()
      c.beginPath()
      c.rect(0, 0, 864, 1440)
      c.clip()
      if (car > 0) {
        c.translate(864, 0)
        c.scale(-1, 1)
      }
      c.fillStyle = ink
      for (const [x, y, w] of [
        [353, 199, 43],
        [576, 80, 62],
        [729, 741, 51],
      ]) {
        for (const dy of [0, 23]) {
          c.beginPath()
          c.moveTo(x - 58, y + dy + 30)
          c.lineTo(x, y + dy)
          c.lineTo(x + 58, y + dy + 30)
          c.lineTo(x + 58, y + dy + 45)
          c.lineTo(x, y + dy + 16)
          c.lineTo(x - 58, y + dy + 45)
          c.fill()
        }
        c.beginPath()
        c.moveTo(x - w * 0.33, y + 39)
        c.lineTo(x + w * 0.33, y + 39)
        if (y > 700) {
          c.bezierCurveTo(748, 953, 761, 1196, 567, 1440)
          c.lineTo(372, 1440)
          c.bezierCurveTo(629, 1101, 685, 987, 712, 780)
        } else {
          c.lineTo(x + w * 0.54, 381)
          c.lineTo(x - w * 0.54, 377)
        }
        c.fill()
      }
      for (const [x, y, w, u] of [
        [238, 648, 88, -152],
        [474, 661, 101, 263],
      ]) {
        c.beginPath()
        c.moveTo(x, y)
        c.lineTo(x + w, y + 11)
        c.bezierCurveTo(x + w - 92, 918, u + 242, 1090, u + 218, 1440)
        c.lineTo(u, 1440)
        c.bezierCurveTo(u + 66, 1119, x - 107, 894, x, y)
        c.fill()
      }
      c.restore()
      label(c, 'LUCUA', 263, 463, 51, ink, 650, 'center', 260)
      label(c, 'SOUTH', 263, 504, 29, ink, 700, 'center', 210)
      label(c, 'DINING', 603, 463, 51, ink, 450, 'center', 277)
      label(c, '14F', 322, 574, 71, ink, 630, 'center')
      label(c, '16F', 548, 574, 71, ink, 630, 'center')
      c.fillStyle = ink
      for (const x of [165, 403, 644]) c.fillRect(x, 574, 56, 3)
      c.fillStyle = '#08080a'
      for (const x of [0, 428, 856]) c.fillRect(x, 0, 8, 1440)
      c.restore()
    }
  })
  return new T.MeshBasicMaterial({ map, toneMapped: false })
}

function brushedSteel() {
  const map = canvas(512, 1024, (c) => {
    const sheen = c.createLinearGradient(0, 0, 512, 0)
    ;['#55514f', '#a09a94', '#ebe7df', '#c0bdb8', '#f6f0df', '#a7a39e', '#787572'].forEach((s, i) =>
      sheen.addColorStop(i / 6, s),
    )
    c.fillStyle = sheen
    c.fillRect(0, 0, 512, 1024)
    const r = random(336)
    for (let i = 0; i < 4800; i++) {
      c.fillStyle = i % 2 ? '#0300000d' : '#fffdf412'
      c.fillRect(r() * 512, r() * 1220 - 196, 0.3 + r(), 10 + r() * 186)
    }
    const shade = c.createLinearGradient(0, 0, 0, 1024)
    shade.addColorStop(0, '#1a100b6b')
    shade.addColorStop(0.16, '#fff5da25')
    shade.addColorStop(0.74, '#fffaf000')
    shade.addColorStop(1, '#19161765')
    c.fillStyle = shade
    c.fillRect(0, 0, 512, 1024)
    c.fillStyle = '#111316'
    for (const x of [0, 509]) c.fillRect(x, 0, 3, 1024)
  })
  return new T.MeshStandardMaterial({
    map,
    roughness: 0.37,
    metalness: 0.29,
    emissiveMap: map,
    emissive: 0x766f66,
  })
}

function masonry() {
  const map = canvas(768, 128, (c) => {
    const r = random(939)
    c.fillStyle = '#f5efe9'
    c.fillRect(0, 0, 768, 128)
    for (let i = 0; i < 7800; i++) {
      c.fillStyle = i % 3 ? '#886d522a' : '#fffdfa98'
      c.fillRect(r() * 768, r() * 128, 0.4 + r() * 3, 0.6 + r() * 2)
    }
    for (let j = 0; j < 8; j++) {
      c.strokeStyle = '#83664a40'
      c.beginPath()
      let x = r() * 768
      for (let y = -4; y < 134; y += 5) c.lineTo((x += r() * 10 - 3.9), y)
      c.stroke()
    }
    c.fillStyle = '#fffcf5'
    c.fillRect(0, 0, 768, 3)
    c.fillStyle = '#b1a69d'
    c.fillRect(0, 125, 768, 3)
  })
  return new T.MeshStandardMaterial({ map, roughness: 0.56, emissiveMap: map, emissive: 0x635644 })
}

function finishes() {
  const metal = brushedSteel(),
    bronze = metal.clone()
  bronze.color.set(0x635b56)
  bronze.emissive.set(0x28231f)
  const strip = new T.MeshBasicMaterial({
    toneMapped: false,
    map: canvas(176, 860, (c) => {
      c.fillStyle = '#0a0a0f'
      c.fillRect(0, 0, 176, 860)
      for (const [i, n] of [...bank.numbers].reverse().entries()) {
        const h = 193 + i * 271
        c.strokeStyle = '#b89862'
        c.lineWidth = 2
        c.beginPath()
        c.roundRect(23, h - 78, 130, 124, 30)
        c.stroke()
        label(c, n + 'F', 88, h - 28, 38, '#fff1c7', 640, 'center')
        label(c, n === 1 ? '大阪駅' : 'ダイニング', 88, h + 16, 19, '#fff1c7', 500, 'center', 117)
      }
    }),
  })
  return { metal, bronze, strip, wrap: diningDoors() }
}

function readout() {
  const map = canvas(324, 108, () => {})
  const c = map.image.getContext('2d')!
  const material = new T.MeshBasicMaterial({ map, toneMapped: false })
  material.userData.reactive = 0.8
  let previous = 0,
    arrow = 0
  const show = (floor: number, direction: number) => {
    if (floor === previous && direction === arrow) return
    previous = floor
    arrow = direction
    c.fillStyle = '#0a0a0d'
    c.fillRect(0, 0, 324, 108)
    c.fillStyle = '#ff9c37'
    for (let i = 0; i < 8; i++) {
      const w = 8 * (i < 5 ? 1 + 2 * i : 1),
        y = 16 + i * 9
      c.fillRect(60 - w / 2, direction < 0 ? 100 - y : y, w, 8)
    }
    label(c, String(floor), 204, 55, 92, '#ffbb55', 650, 'center', 144)
    c.fillStyle = '#160b0c88'
    for (let y = 0; y < 108; y += 4) c.fillRect(0, y, 324, 0.94)
    map.needsUpdate = true
  }
  return { material, show }
}

function doors(g: T.Group, x: number, material: T.Material, inside = false, wrap = 0) {
  const notice =
    inside &&
    new T.MeshBasicMaterial({
      toneMapped: false,
      map: canvas(300, 76, (c) => {
        c.fillStyle = '#f6e8c6'
        c.fillRect(0, 0, 300, 76)
        c.fillStyle = '#dea221'
        c.beginPath()
        c.moveTo(38, 6)
        c.lineTo(72, 66)
        c.lineTo(4, 66)
        c.fill()
        label(c, '!', 38, 47, 44, '#262222', 800, 'center')
        label(c, 'ドアにご注意', 184, 39, 31, '#262222', 650, 'center')
      }),
    })
  const leaves = sides.map((side) => {
    const geo = new T.BoxGeometry(0.75, 2.4, 0.044)
    if (wrap) {
      const uv = geo.getAttribute('uv'),
        normal = geo.getAttribute('normal')
      const offset = (wrap > 0 ? 2 : 0) + (side > 0 ? 1 : 0)
      for (let i = 0; i < uv.count; i++) uv.setX(i, normal.getZ(i) > 0 ? (offset + uv.getX(i)) * 0.25 : 0)
    }
    const panel = new T.Mesh(geo, material)
    panel.position.set(x + side * 0.375, 1.221, inside ? -0.14 : -0.054)
    if (notice) {
      const b = new Batch(panel)
      b.wall(-side * 0.207, 0.034, -0.024, 0.193, 0.049, pi, notice)
      b.finish()
    }
    g.add(panel)
    return panel
  })
  return (fraction: number) => {
    const gap = 0.375 + 0.732 * fraction
    leaves[0].position.x = x - gap
    leaves[1].position.x = x + gap
  }
}

function landing(
  scene: T.Scene,
  y: number,
  floor: number,
  materials: ReturnType<typeof finishes>,
  indicators: ReturnType<typeof readout>[],
) {
  const g = new T.Group(),
    b = new Shop(g)
  g.name = 'South lift ' + floor + 'F'
  g.position.set(bank.x, y, bank.z)
  scene.add(g)
  const { wrap, metal, bronze, strip } = materials
  const pbr = oscRetailPbr()
  const ground = floor === 1,
    height = floor === 14 ? 3.96 : 4.26
  const stone = ground ? ivory : 0x393637,
    frame = ground ? chrome : brass
  const cladding = ground ? masonry() : pbr.darkCharcoalFrame
  const casingMat = ground ? pbr.champagneLimestone : pbr.darkCharcoalFrame
  b.block(0, height / 2, -3.003, 6.596, height, 0.144, stone, casingMat)
  b.block(0, height - 0.078, -1.51, 6.58, 0.156, 3.05, black, pbr.darkCharcoalFrame)
  b.block(0, height / 2 + 1.2, -0.037, 6.58, height - 2.4, 0.102, stone, casingMat)
  const pier = (x: number, w: number) => {
    b.block(x, 1.203, -0.006, w, 2.406, 0.036, ground ? 0x9c8e7f : black, casingMat)
    for (let i = 0; i < 10; i++) b.block(x, 0.13 + i * 0.26, 0.018, w - 0.008, 0.251, 0.032, stone, cladding)
    b.block(x, 0.041, 0.033, w, 0.077, 0.018, frame, steel)
  }
  pier(0, 1.78)
  const slide = sides.map((car, i) => {
    const x = car * bank.offset,
      u = car * 0.493
    b.block(car * 3.223, height / 2, -1.527, 0.15, height, 3.066, stone, casingMat)
    pier(car * 2.84, 0.9)
    b.block(car * 3.112, 1.304, 0.042, 0.167, 2.575, 0.027, black, steel)
    if (ground) {
      for (let i = 0; i < 4; i++)
        b.block(car * 3.112, 0.34 + i * 0.635, 0.059, 0.114, 0.612, 0.013, 0xffdb95, glow)
    } else b.block(car * 3.112, 1.31, 0.06, 0.037, 2.507, 0.013, brass, steel)
    for (const d of sides) {
      b.block(x + d * 0.752, 1.202, 0.008, 0.084, 2.404, 0.102, frame, metal)
      b.block(x + d * 0.79, 1.218, 0.056, 0.024, 2.436, 0.025, black, steel)
    }
    b.block(x, 2.444, 0.011, 1.61, 0.087, 0.1, frame, steel)
    b.block(x, 0.011, -0.017, 1.525, 0.021, 0.199, chrome, steel)
    for (const z of [-0.071, -0.022, 0.024, 0.07]) b.block(x, 0.022, z, 1.51, 0.004, 0.01, black, pbr.darkCharcoalFrame)
    b.block(u, 1.657, 0.043, 0.307, 1.444, 0.026, chrome, metal)
    b.block(u, 1.727, 0.059, 0.245, 1.244, 0.012, black, pbr.darkCharcoalFrame)
    b.wall(u, 1.621, 0.067, 0.226, 1.02, 0, strip)
    b.wall(u, 2.281, 0.068, 0.222, 0.074, 0, indicators[i].material)
    b.stamp(
      print(288, 56, (c) => {
        c.fillStyle = '#111116'
        c.fillRect(0, 0, 288, 56)
        label(c, '北東', 46, 29, 21, '#d3ccc8', 500, 'center')
        label(c, String(11 + i), 144, 29, 43, 'white', 650, 'center')
        label(c, '号機', 243, 29, 21, '#d3ccc8', 500, 'center')
      }),
      u,
      2.432,
      0.055,
      0.317,
      0.062,
    )
    b.soft(u, 1.012, 0.067, 0.068, 0.068, 0.023, black)
    b.soft(u, 1.012, 0.081, 0.045, 0.045, 0.008, 0xffb24a, glow)
    return doors(g, x, ground ? wrap : bronze, false, ground ? car : 0)
  })
  b.block(0, 2.694, -0.014, 6.49, 0.204, 0.167, black, steel)
  b.block(0, 2.808, 0.032, 6.444, 0.019, 0.039, 0xffedcc, glow)
  if (ground) {
    b.stamp(
      print(2000, 174, (c) => {
        c.fillStyle = '#262423'
        c.fillRect(0, 0, 2000, 174)
        for (let i = 0; i < 32; i++)
          for (let j = 0; j < 3; j++) {
            const x = i * 65 + (j % 2) * 32,
              y = 21 + j * 65
            if (i % 3 === 1) burst(c, x, y, 34, j === 0 ? '#f45423' : '#ebece8')
            else
              for (let a = 0; a < 12; a++) {
                c.save()
                c.translate(x, y)
                c.rotate((a * pi) / 6)
                c.fillStyle = '#f1eee9'
                c.beginPath()
                c.ellipse(0, 19, 3, 13, 0, 0, pi * 2)
                c.fill()
                c.restore()
              }
          }
      }),
      0,
      3.098,
      0.034,
      6.44,
      0.56,
    )
    const accents = new T.MeshBasicMaterial({
      alphaTest: 0.32,
      toneMapped: false,
      map: canvas(312, 950, (c) => {
        burst(c, 156, 127, 110, '#ef5214')
        burst(c, 156, 383, 110, '#ff871b')
        burst(c, 156, 743, 153, '#dd490e')
        label(c, 'レストラン', 156, 107, 21, 'white', 700, 'center')
        label(c, '直通', 156, 145, 32, 'white', 700, 'center')
        label(c, '14F・16F', 156, 381, 27, 'white', 700, 'center')
      }),
    })
    b.wall(0, 1.38, 0.047, 0.622, 1.891, 0, accents)
  } else {
    b.stamp(
      print(260, 256, (c) => {
        label(c, floor + 'F', 130, 95, 110, '#f5e2b0', 550, 'center')
        label(c, 'LUCUA SOUTH', 130, 181, 26, '#f5e2b0', 550, 'center')
        label(c, 'DINING', 130, 219, 23, '#f5e2b0', 550, 'center')
      }),
      0,
      1.702,
      0.043,
      0.574,
      0.56,
    )
  }
  const detail = b.compile()
  return { g, detail, slide, y }
}

function lining(b: Shop, width: number, metal: T.Material) {
  const pbr = oscRetailPbr()
  const plaster = archPlasterMat()
  b.block(0, 0.134, 0.009, width, 0.219, 0.018, chrome, metal)
  b.block(0, 0.239, 0.022, width, 0.014, 0.018, black, pbr.darkCharcoalFrame)
  b.block(0, 2.556, 0.022, width, 0.148, 0.044, chrome, metal)
  b.block(0, 2.504, 0.047, width, 0.024, 0.014, 0xffe7bc, glow)
  for (let i = -1; i <= 1; i++) {
    const x = (i * width) / 3
    b.block(x, 1.363, 0.014, width / 3 - 0.025, 2.21, 0.028, ivory, plaster)
    b.light(x, 2.062, 0.032, width / 3 - 0.04, 0.832)
    if (i === 0) continue
    b.block(x * 0.5, 1.363, 0.021, 0.018, 2.217, 0.024, brass, steel)
    for (const offset of [0.44, 0.16]) {
      const u = i * offset * width
      b.pipe(u, 0.88, 0.028, u, 0.88, 0.093, 0.035, chrome, steel)
      b.pipe(u, 0.88, 0.028, u, 0.88, 0.042, 0.072, chrome, steel)
    }
  }
  const end = width / 2 - 0.112
  b.pipe(-end, 0.88, 0.098, end, 0.88, 0.098, 0.047, chrome, steel)
  for (const d of sides) b.oval(d * end, 0.88, 0.098, 0.052, 0.047, 0.047, chrome, steel)
}

function controls(b: Shop, indicator: T.Material, metal: T.Material) {
  const panel = b.at({ x: -0.975, z: -0.239, yaw: pi })
  panel.soft(0, 1.43, 0.013, 0.331, 1.57, 0.026, black)
  panel.wall(0, 1.93, 0.028, 0.265, 0.088, 0, indicator)
  panel.stamp(
    print(260, 104, (c) => {
      c.fillStyle = '#a19c95'
      for (let i = 0; i < 21; i++)
        for (let j = 0; j < 7; j++) {
          c.beginPath()
          c.arc(10 + i * 12, 12 + j * 12, 3, 0, pi * 2)
          c.fill()
        }
    }),
    0,
    2.09,
    0.028,
    0.24,
    0.096,
  )
  panel.soft(0.029, 1.676, 0.031, 0.105, 0.08, 0.016, 0xe4b141)
  panel.stamp(
    print(112, 72, (c) => label(c, '非常', 56, 37, 40, '#1a1612', 700, 'center')),
    0.029,
    1.676,
    0.041,
    0.082,
    0.054,
  )
  const key = (x: number, h: number, s: string, background: number) => {
    panel.soft(x, h, 0.032, 0.116, 0.086, 0.014, chrome, steel)
    panel.soft(x, h, 0.04, 0.099, 0.071, 0.012, background)
    panel.stamp(
      print(128, 88, (c) => label(c, s, 64, 45, 62, '#fff8ec', 630, 'center')),
      x,
      h,
      0.048,
      0.092,
      0.064,
    )
  }
  key(-0.069, 0.911, '開', 0x116452)
  key(0.069, 0.911, '閉', 0x1d2024)
  const selected = new T.Group(),
    lamp = new Batch(selected)
  b.parent.add(selected)
  lamp.block(0, 0, 0, 0.133, 0.098, 0.006, 0xffae39, glow)
  lamp.finish()
  const buttonY = (i: number) => 1.132 + i * 0.14
  for (const [i, floor] of bank.numbers.entries()) {
    const y = buttonY(i)
    key(0.029, y, String(floor), 0x1a1918)
    for (let j = 0; j < i + 1; j++)
      panel.oval(-0.08 + j * 0.009, y, 0.029, 0.006, 0.006, 0.006, chrome, steel)
  }
  const guide = b.at({ x: 0.975, z: -0.239, yaw: pi })
  guide.block(0, 1.63, 0.01, 0.339, 0.772, 0.02, chrome, metal)
  guide.stamp(
    print(292, 674, (c) => {
      c.fillStyle = '#302b29'
      c.fillRect(0, 0, 292, 674)
      label(c, 'LUCUA SOUTH', 146, 63, 31, '#fff4e2', 580, 'center')
      label(c, 'レストラン直通', 146, 111, 24, '#f4d4ab', 520, 'center')
      for (const [i, n] of [...bank.numbers].reverse().entries()) {
        const y = 179 + i * 147
        c.fillStyle = '#c5a981'
        c.fillRect(22, y, 248, 2)
        label(c, n + 'F', 28, y + 52, 47, '#fffaf2', 520)
        label(
          c,
          n === 1 ? 'JR 大阪駅' : 'ルクア サウス ダイニング',
          28,
          y + 105,
          23,
          '#fee6c4',
          500,
          'left',
          240,
        )
      }
    }),
    0,
    1.63,
    0.022,
    0.312,
    0.74,
  )
  return (y: number, to: number) => {
    selected.position.set(-1.004, buttonY(bank.levels.indexOf(to)), -0.269)
    selected.visible = y !== to
  }
}

function cabin(scene: T.Scene, metal: T.Material, indicator: T.Material) {
  const g = new T.Group(),
    b = new Shop(g)
  g.name = 'South express cabin'
  g.visible = false
  scene.add(g)
  const pbr = oscRetailPbr()
  const floorStone = jrPbr().flamedGranite
  const plaster = archPlasterMat()
  const slide = doors(g, 0, metal, true)
  const select = controls(b, indicator, metal)
  b.block(0, 1.32, -2.893, 2.576, 2.64, 0.092, ivory, plaster)
  lining(b.at({ x: 0, z: -2.847, yaw: 0 }), 2.49, metal)
  b.block(0, 1.712, -2.806, 1.386, 1.34, 0.032, 0x7a6450, steel)
  const mirror = new Reflector(new T.PlaneGeometry(1.351, 1.309), {
    textureWidth: 1920,
    textureHeight: 1080,
    multisample: 2,
    clipBias: 0.001,
    color: 0xa4a4a4,
  })
  mirror.name = 'Cabin mirror'
  mirror.getRenderTarget().texture.generateMipmaps = true
  mirror.getRenderTarget().texture.minFilter = T.LinearMipmapLinearFilter
  mirror.position.set(0, 1.712, -2.777)
  g.add(mirror)
  b.block(0, -0.053, -1.48, 2.602, 0.133, 2.766, 0x9b8774, floorStone)
  b.block(0, 0.016, -0.198, 2.489, 0.016, 0.212, chrome, steel)
  for (const z of [-0.14, -0.171, -0.205, -0.237]) b.block(0, 0.024, z, 1.51, 0.004, 0.009, black, pbr.darkCharcoalFrame)
  b.block(0, 2.674, -1.48, 2.602, 0.088, 2.766, ivory, plaster)
  b.block(0, 2.604, -1.5, 2.188, 0.068, 2.218, black, pbr.darkCharcoalFrame)
  for (let i = -1; i <= 1; i++) {
    b.block(0.704 * i, 0.017, -1.541, 0.7, 0.012, 2.198, 0xbdaf9e, pbr.champagneLimestone)
    for (let j = -1; j <= 1; j++)
      b.block(0.715 * i, 2.572, -1.5 + 0.717 * j, 0.698, 0.019, 0.701, 0xffefd1, glow)
  }
  b.block(0, 2.516, -0.201, 2.606, 0.232, 0.078, chrome, metal)
  b.block(0, 2.514, -0.244, 0.68, 0.194, 0.023, black, pbr.darkCharcoalFrame)
  b.wall(0, 2.514, -0.259, 0.498, 0.166, pi, indicator)
  for (const d of sides) {
    b.block(d * 1.284, 1.32, -1.526, 0.072, 2.64, 2.664, ivory, plaster)
    lining(b.at({ x: d * 1.248, z: -1.526, yaw: (-d * pi) / 2 }), 2.642, metal)
    b.block(d * 1.097, 1.205, -0.2, 0.772, 2.41, 0.068, chrome, metal)
    b.block(d * 0.735, 1.204, -0.234, 0.041, 2.4, 0.019, black, pbr.darkCharcoalFrame)
    b.block(d * 0.755, 1.204, -0.246, 0.013, 2.4, 0.009, brass, steel)
    b.block(d * 1.188, 0.019, -1.529, 0.018, 0.01, 2.506, brass, steel)
  }
  b.compile()
  g.traverse((o) => o.layers.set(cabinLayer))
  return { g, slide, select }
}

export function southLiftArt(scene: T.Scene) {
  const materials = finishes()
  const indicators = sides.map(() => readout()),
    display = readout()
  for (const o of indicators) o.show(1, 1)
  const levels = bank.levels.map((y, i) => landing(scene, y, bank.numbers[i], materials, indicators))
  const car = cabin(scene, materials.metal, display.material)
  return (_time: number, p: Pos, state?: Ride) => {
    const distance = Math.hypot(p.x - bank.x, p.z - bank.z)
    const docked = state && (state.y === state.from || state.y === state.to)
    const open = docked ? state.open : 0
    for (const { g, y, detail, slide } of levels) {
      g.visible = distance < 140 && Math.abs(p.y - y) < 4.8
      detail.visible = distance < 32
      for (const [i, d] of sides.entries()) slide[i](state?.car === d && state.y === y ? open : 0)
    }
    car.g.visible = !!state
    if (!state) return
    car.g.position.set(bank.x + state.car * bank.offset, state.y, bank.z)
    car.slide(open)
    car.select(state.y, state.to)
    const direction = Math.sign(state.to - state.from)
    display.show(state.floor, direction)
    indicators[state.car < 0 ? 0 : 1].show(state.floor, direction)
  }
}
