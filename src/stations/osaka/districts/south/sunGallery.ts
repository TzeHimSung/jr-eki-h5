import * as T from 'three'
import { glow, label, random, solid, steel, warm } from '../../../../core/art.ts'
import { archPlasterMat } from '../../station/plenumKit.ts'
import { ARCH_GLASS_COLOR, archGlass } from '../../station/portalKit.ts'
import { oscRetailPbr } from '../oscSharedArt.ts'
import { pi, side, Shop, print, wood } from '../interiors/interiorArt.ts'
import { showCabinets, restSeat, wallFlowers } from './sunLayout.ts'
import { greeneryKit } from '../umekita/parkFlora.ts'
import type { Pos } from '../../../../core/world.ts'

const onyx = 0x181719,
  ember = 0xed591e,
  silver = 0xccc7ba,
  cream = 0xffeee0
const mirrored = new T.MeshStandardMaterial({ metalness: 0.88, roughness: 0.098, emissive: 0x262323 })
const crystal = new T.IcosahedronGeometry(0.5, 0)
const ring = new T.TorusGeometry(0.5, 0.043, 6, 24)
function burst(c: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, flower = false) {
  c.save()
  c.translate(x, y)
  c.fillStyle = color
  c.beginPath()
  for (let j = 0; j < 24; j++) {
    if (flower) {
      if (j % 2 === 0) {
        c.moveTo(0, 0)
        c.ellipse(0, 0.578 * r, 0.124 * r, 0.466 * r, 0, 0, pi * 2)
      }
    } else c.lineTo(0, r * (j % 2 ? 0.64 : 1))
    c.rotate(pi / 12)
  }
  c.closePath()
  c.fill()
  c.restore()
}
const star = print(256, 256, (c) => {
  c.fillStyle = '#171619'
  c.fillRect(0, 0, 256, 256)
  burst(c, 128, 128, 117, '#fbdfb8')
  burst(c, 128, 128, 101, '#fffcea')
})
const decals = [0, 1, 2].map((i) =>
  print(197, 197, (c) => {
    burst(c, 98.5, 98.5, 93, i === 0 ? '#ffdd34' : '#fffdf8', i === 1)
  }),
)
const wrap = print(1733, 692, (c) => {
  c.fillStyle = '#19181b'
  c.fillRect(0, 0, 1733, 692)
  for (let i = 0; i < 3; i++) {
    c.strokeStyle = ['#ff8514', '#fff9ea', '#e5500f'][i]
    c.lineWidth = 23 + i * 9
    c.beginPath()
    c.moveTo(0, 131 + i * 54)
    c.bezierCurveTo(607, 108 + i * 208, 1091, 894 - i * 399, 1750, 321 + i * 68)
    c.stroke()
  }
  for (let j = 0; j < 11; j++) {
    const x = 82 + 156 * j,
      y = 342 + 182 * Math.cos((j + 1) * 2.117)
    burst(c, x, y, 73 + 51 * Math.sin(j), ['#e55313', '#ffc534', '#fffaf0'][j % 3], j % 2 === 1)
  }
})
// All LED artwork and miniature exhibits are original abstract forms.
function projection(b: Shop, portrait: boolean) {
  const w = portrait ? 442 : 896,
    h = portrait ? 736 : 626
  return b.screen(w, h, 1 / 15, (c, frame) => {
    const a = frame / 15
    c.fillStyle = '#fff9e9'
    c.fillRect(0, 0, w, h)
    const start = 64 + 32 * Math.cos(a * 1.4)
    for (let i = 0; i < 3; i++) {
      c.beginPath()
      c.lineWidth = 129 - i * 16
      c.strokeStyle = ['#ffdb32', '#ffa516', '#ef5217'][i]
      c.moveTo(w * 0.13, h + start + 110)
      c.bezierCurveTo(w * 0.31, h - 33, w * 0.896, h + 26 + i * 57, w + 76 + i * 51, start)
      c.stroke()
    }
    for (let i = 0; i < 6; i++) {
      const r = 43 + Math.sin(i * 3.4 + a * 1.5) * 21
      const x = (i % 2 ? 0.91 : 0.09) * w,
        y = h * 0.028 + i * h * 0.169 + 69 * Math.cos(i + a)
      burst(c, x, y, r, ['#ff8112', '#ed4c19', '#ffcd21'][i % 3], i % 2 !== 0)
    }
    c.save()
    c.translate(w * 0.5, h * 0.299)
    c.rotate(0.49 * a)
    burst(c, 0, 0, 64 + Math.cos(a * 2.9) * 11, '#f7501b')
    c.restore()
    c.fillStyle = '#eb4711'
    c.fillRect(w / 2 - 4, h * 0.307, 8, h * 0.176)
    label(c, 'LUCUA', w / 2, h * 0.579, portrait ? 46 : 61, '#43211b', 650, 'center', w * 0.61)
    label(c, 'SOUTH', w / 2, h * 0.674, portrait ? 43 : 56, '#ed501d', 700, 'center', w * 0.56)
    label(c, 'DINING', w / 2, h * 0.758, portrait ? 23 : 29, '#39221d', 600, 'center', w * 0.48)
  })
}
function miniature(b: Shop, x: number, h: number, v: number, scale: number, i: number) {
  const ink = [ember, 0xffd343, 0x94d4d6, 0xfcf2df, 0x358882][i % 5]
  b.round(x, h - 0.165 * scale, v, 0.249 * scale, 0.055 * scale, cream, steel)
  b.block(
    x,
    h + 0.015 * scale,
    v,
    0.208 * scale,
    0.32 * scale,
    0.208 * scale,
    ink,
    solid,
    i,
    0.311 * i,
    0,
    crystal,
  )
  b.block(
    x,
    h + 0.009 * scale,
    v,
    0.308 * scale,
    0.32 * scale,
    0.285 * scale,
    0xf4ba43,
    steel,
    0.105 * i,
    0.62 * i,
    0,
    ring,
  )
  b.oval(
    x + 0.054 * scale,
    h + 0.09 * scale,
    v + 0.087 * scale,
    0.076 * scale,
    0.076 * scale,
    0.076 * scale,
    cream,
  )
}

function restArea(hall: Shop) {
  const b = hall.at({ ...restSeat, yaw: 0 })
  const rng = random(322)
  const r = restSeat.r
  for (let i = 0; i < 8; i++) {
    const a = (pi * i) / 4
    b.round(Math.sin(a) * 1.47, 0.181, Math.cos(a) * 1.47, 0.125, 0.362, onyx, steel)
  }
  b.round(0, 0.414, 0, 2 * r, 0.167, 0xb4723a, wood)
  b.round(0, 0.349, 0, 2 * r - 0.145, 0.117, 0x814728, wood)
  b.block(
    0,
    0.722,
    0,
    2.632,
    0.489,
    2.632,
    0xbf793b,
    wood,
    0,
    0,
    0,
    new T.CylinderGeometry(0.462, 0.5, 1, 36),
  )
  b.round(0, 0.982, 0, 2.424, 0.049, 0x482d21)
  for (let i = 0; i < 20; i++) {
    const a = (pi * i) / 10
    b.block(Math.sin(a) * 1.593, 0.498, Math.cos(a) * 1.593, 0.022, 0.009, 0.7, 0x7e4b22, wood, a)
    b.block(Math.sin(a) * 1.275, 0.73, Math.cos(a) * 1.275, 0.202, 0.17, 0.016, 0xed681d, solid, a, -0.14)
    b.block(Math.sin(a) * 1.287, 0.731, Math.cos(a) * 1.287, 0.14, 0.03, 0.009, cream, glow, a, -0.14)
  }
  function crown(s: Shop, x: number, h: number, z: number, r: number, n: number) {
    for (let j = 0; j < n; j++) {
      const a = (j * pi * 2) / n,
        d = r * (0.27 + 0.39 * rng())
      s.block(
        x + Math.sin(a) * d,
        h + d * 0.013,
        z + Math.cos(a) * d,
        r * 0.167,
        r * 0.076,
        r * (0.97 + rng() * 0.69),
        [0x627a35, 0x3e733f, 0x33634a, 0x7eab55][j % 4],
        solid,
        a,
        0.983 * rng() - 0.326,
        0,
        crystal,
      )
    }
  }
  for (let j = 0; j < 14; j++) {
    const a = (pi * 2 * j) / 14
    const x = 0.773 * Math.sin(a),
      z = 0.773 * Math.cos(a)
    crown(b, x, 1.197, z, 0.332, 15)
    if (j % 2) continue
    const u = x * 0.764,
      v = z * 0.762,
      h = 1.96 + rng() * 1.024
    b.pipe(x * 0.5, 0.962, z * 0.5, u, h, v, 0.043, 0x7a5433)
    crown(b, u, h, v, 0.494, 23)
  }
  const pbr = oscRetailPbr()
  for (const z of wallFlowers) {
    const s = hall.at({ x: 50.83, z, yaw: -side })
    s.block(0, 0.427, 0, 3.934, 0.843, 0.584, 0xead9b6, pbr.champagneLimestone)
    s.block(0, 0.273, 0.291, 3.918, 0.044, 0.018, warm, glow)
    for (let i = 0; i < 5; i++) {
      const x = 1.561 - i * 0.782,
        h = 1.746 + 0.238 * Math.sin(2.78 * i)
      s.block(x, h, -0.014, 0.739, 0.217, 0.425, 0xe2d1b7, pbr.champagneLimestone)
      s.block(x, h - 0.156, -0.021, 0.581, 0.042, 0.308, 0xffebba, glow)
      for (const y of [1.013, h + 0.181]) {
        crown(s, x, y, 0, 0.286, 14)
        for (let j = 0; j < 4; j++) {
          s.oval(
            x + rng() * 0.48 - 0.24,
            y + 0.104 + rng() * 0.101,
            0.027 + 0.188 * rng(),
            0.128,
            0.134,
            0.119,
            [0xfaf4dc, 0xc22e46, 0xe98695][(i + j) % 3],
          )
        }
      }
    }
  }
}
function galleryCabinets(b: Shop) {
  const pbr = oscRetailPbr()
  const pane = archGlass()
  for (const spec of showCabinets) {
    const s = b.at(spec),
      { w, d, seat } = spec
    if (seat) {
      s.block(0, 0.947, -d / 2 + 0.202, w, 1.89, 0.401, onyx, pbr.darkCharcoalFrame)
      s.block(0, 0.229, 0.111, w, 0.461, 0.791, onyx, pbr.darkCharcoalFrame)
      s.soft(0, 0.47, 0.178, w - 1.17, 0.095, 0.711, ember)
      for (const i of [-1, 0, 1]) {
        const x = (i * (w - 1.2)) / 3
        s.block(x, 1.644, -0.192, 1.012, 0.429, 0.036, 0xffdeb0, glow)
        for (let k = 0; k < 3; k++) miniature(s, x + 0.299 * (k - 1), 1.641, -0.017, 0.84, 4 + i * 3 + k)
        s.block(x, 1.645, 0.136, 1.028, 0.433, 0.017, ARCH_GLASS_COLOR, pane)
      }
      for (const d of [-1, 1]) {
        s.block((d * (w - 0.578)) / 2, 0.683, 0.072, 0.582, 1.37, 0.894, onyx, pbr.darkCharcoalFrame)
        s.stamp(star, (d * (w - 0.578)) / 2, 1.066, 0.525, 0.573, 0.573)
        miniature(s, (d * (w - 0.578)) / 2, 1.062, 0.538, 0.82, d + 1)
      }
    } else {
      for (let i = 0; i < 5; i++) {
        const x = ((i - 2) * w) / 5
        s.stamp(i % 2 ? star : wrap, x, 1.261, -0.306, 0.572, 0.574, pi)
        s.block(x, 0.908, -0.095, w / 5 - 0.035, 1.826, d - 0.199, onyx, pbr.darkCharcoalFrame)
        const h = i % 2 ? 1.425 : 1.498
        if (i % 2 === 1) {
          s.stamp(star, x, h, 0.121, 0.648, 0.648)
          miniature(s, x, h, 0.159, 1.216, i * 2)
        } else {
          s.block(x, h, 0.126, 0.578, 0.562, 0.026, warm, glow)
          miniature(s, x, h - 0.023, 0.224, 1.228, i)
          s.block(x, h, 0.316, 0.602, 0.572, 0.022, ARCH_GLASS_COLOR, pane)
        }
        s.stamp(i % 2 ? star : wrap, x, 0.811, 0.127, 0.608, 0.579)
      }
    }
  }
}

function lobby(g: T.Group, y: number, led: T.Material) {
  const h = y === 56 ? 3.54 : y === 65 ? 4.28 : 3.76
  const b = new Shop(g)
  const pbr = oscRetailPbr()
  const plaster = archPlasterMat()
  const ground = y === 0,
    width = ground ? 5.91 : 11.638
  const axis = b.at({ x: 53.865, z: ground ? 68.41 : 68.081, yaw: -side })
  if (!ground) {
    const depth = y === 65 ? 4.205 : 3.345
    axis.block(0, h / 2, -depth / 2, width, h, depth, onyx, pbr.darkCharcoalFrame)
    b.block(
      y === 65 ? 52.655 : 52.225,
      h / 2,
      y === 65 ? 61.963 : 61.383,
      y === 65 ? 10.83 : 9.97,
      h,
      y === 65 ? 0.598 : 1.758,
      onyx,
      pbr.darkCharcoalFrame,
    )
    b.stamp(wrap, 50.54, 1.956, 62.183, 5.839, 2.314, pi)
    if (y === 56) {
      axis.stamp(wrap, -2.742, 1.769, 0.006, 5.965, 2.638)
      axis.stamp(wrap, 4.27, 1.765, 0.006, 2.897, 2.724)
    } else {
      axis.stamp(wrap, -5.167, 1.716, 0.006, 1.256, 2.618)
      axis.stamp(wrap, 5.57, 1.723, 0.006, 0.484, 2.681)
    }
    const cap = h - 0.139
    b.block(50.303, cap, 68.952, 7.084, 0.091, 7.278, y === 65 ? 0x282425 : 0xe8dcce, plaster)
    // Specular leaf-shaped mirror insets sit flush with the ceiling tray.
    for (const x of [48.039, 51.671]) {
      for (const z of [67.43, 70.26])
        for (let k = 0; k < 8; k++) {
          const a = (k * pi) / 4
          b.oval(
            x + 0.614 * Math.sin(a),
            cap - 0.064,
            z + 0.614 * Math.cos(a),
            0.413,
            0.061,
            1.073,
            silver,
            mirrored,
            a,
          )
        }
    }
    for (const x of [47.43, 53.44])
      for (let i = 0; i < 6; i++) {
        b.round(x, cap - 0.062, 65.874 + 1.23 * i, 0.163, 0.052, warm, glow)
      }
  } else {
    axis.block(0, h * 0.5, -0.064, width, h, 0.129, onyx, pbr.darkCharcoalFrame)
    for (let i = -1; i <= 1; i++) {
      b.round(50.45 + i * 1.047, 0.015, 69.016 - i * 0.591, 0.91, 0.013, ember)
      b.stamp(decals[i + 1], 50.45 + i * 1.047, 0.024, 69.016 - i * 0.591, 0.71, 0.71, 0, -side)
    }
    axis.stamp(wrap, 0, 3.081, 0.014, width, 0.56)
  }
  const U = ground ? 0 : 0.524,
    W = ground ? 3.79 : 3.983,
    H = ground ? 2.312 : 2.541
  axis.block(U, 1.562, 0.039, W + 0.174, H + 0.192, 0.083, 0x393336, steel)
  axis.wall(U, 1.564, 0.086, W, H, 0, led)
  if (y === 65) {
    for (const k of [-1, 1])
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 4; j++) {
          const u = U + k * (2.477 + 0.633 * i),
            height = 0.529 + j * 0.654
          axis.block(u, height, 0.046, 0.554, 0.103, 0.554, 0x9d7847, steel, 0, side, 0, circle)
          axis.block(u, height, 0.097, 0.491, 0.037, 0.491, 0xfaf3e1, glow, 0, side, 0, circle)
          miniature(axis, u, height, 0.174, 0.91, i * 4 + j)
        }
    galleryCabinets(b)
    restArea(b)
  }
  return b.compile()
}
const circle = new T.CylinderGeometry(0.5, 0.5, 1, 20)
function eastWall(g: T.Group, video: T.Material) {
  const b = new Shop(g)
  const x = 23.81,
    z = 76.57
  for (let i = -2; i <= 2; i++) b.block(x + 2.626 * i, 4.139, z, 0.15, 8.293, 0.39, 0xcac2b4, steel)
  const rng = random(714)
  const { mat, shrubbery } = greeneryKit(g)
  for (let k = 0; k < 10; k++) {
    const h = 0.322 + k * 0.808
    b.block(x, h, z, 10.641, 0.17, 0.346, silver, oscRetailPbr().brushedAluminum)
    b.block(x, h - 0.03, z + 0.168, 10.616, 0.036, 0.032, 0xffdfb1, glow)
    for (let i = 0; i < 39; i++) {
      const leaf = 0.27 + rng() * 0.176
      b.block(
        x - 5.1 + 0.268 * i,
        h + 0.061,
        z - 0.04,
        leaf,
        0.216 + rng() * 0.236,
        leaf,
        i % 5 ? 0xd7f6ac : 0xffd479,
        mat,
        rng() * pi,
        0,
        0,
        shrubbery,
      )
    }
  }
  for (const i of [-1, 0, 1]) {
    const u = x + i * 3.543,
      h = 4.221 - i * 1.627
    b.block(u, h, z + 0.187, 1.811, 3.06, 0.075, onyx, steel)
    b.wall(u, h, z + 0.231, 1.749, 2.976, 0, video)
  }
  b.compile()
}

export function southGallery(scene: T.Scene) {
  const parent = new T.Group()
  parent.name = 'South dining displays'
  const b = new Shop(parent),
    led = projection(b, false),
    portrait = projection(b, true)
  scene.add(parent)
  const rooms = [0, 56, 65].map((y) => {
    const g = new T.Group()
    g.position.y = y
    parent.add(g)
    return { g, detail: lobby(g, y, led), y }
  })
  const ladder = new T.Group()
  ladder.position.y = 60
  parent.add(ladder)
  eastWall(ladder, portrait)
  return (time: number, p: Pos) => {
    const d = Math.hypot(p.x - 49.42, p.z - 68.08)
    for (const { g, detail, y } of rooms) {
      g.visible = Math.abs(y - p.y) < (y === 0 ? 6.4 : 5.19) && d < 144
      detail.visible = d < 62
    }
    ladder.visible = p.y >= 52 && Math.hypot(p.x - 24, p.z - 79) < 108
    if ((p.y < 5 || p.y > 52) && d < 39) b.ticks[0](time)
    if (ladder.visible && Math.hypot(p.x - 24, p.z - 79) < 27) b.ticks[1](time)
  }
}
