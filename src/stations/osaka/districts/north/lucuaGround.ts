import * as T from 'three'
import { contact, glow, moduleCanvas, random, solid, steel, warm } from '../../../../core/art.ts'
import { signMaterial } from '../../signage/index.ts'
import { archPlasterMat } from '../../station/plenumKit.ts'
import { Shop, pi, plaque, print, side, windowGlass, wood, type Print } from '../interiors/interiorArt.ts'
import { lucuaBays } from './lucuaLayout.ts'

type Bay = (typeof lucuaBays)[number]
const brass = 0xcfa460,
  silver = 0xd8d8d1,
  milk = 0xfff9ed,
  ink = 0x252329
const hide = [0xb3562d, 0xe9a054, 0x342828, 0xbb3425, 0x3f4939, 0xddc295, 0x663538]
const pastels = [0xe48e97, 0x9dbe76, 0xf5c162, 0x937363, 0xe4a9cb, 0x9bcfd5]
const arch = new T.TorusGeometry(0.5, 0.018, 5, 18, pi)
const handle = new T.TorusGeometry(0.5, 0.035, 4, 8, pi)
const loop = new T.RingGeometry(0.416, 0.5, 12)
const cylinder = new T.CylinderGeometry(0.5, 0.5, 1, 10)
const biscuit = new T.CylinderGeometry(0.5, 0.5, 1, 8)
const filling = new T.CylinderGeometry(0.506, 0.506, 1, 8, 1, true)
const bead = new T.SphereGeometry(0.5, 8, 5)
// Chamfer the profile only. A three-axis rounded box costs almost
// four times as many triangles on every phone, sole and handbag.
const purse = new T.ExtrudeGeometry(
  new T.Shape()
    .moveTo(-0.435, -0.5)
    .lineTo(0.435, -0.5)
    .lineTo(0.5, -0.435)
    .lineTo(0.5, 0.435)
    .lineTo(0.435, 0.5)
    .lineTo(-0.435, 0.5)
    .lineTo(-0.5, 0.435)
    .lineTo(-0.5, -0.435)
    .closePath(),
  { depth: 1, bevelEnabled: false },
).translate(0, 0, -0.5)

function lettering({ name, kind }: Bay) {
  const light = ['fashion', 'shoes', 'macarons'].includes(kind)
  const face =
    kind === 'cakes'
      ? 'italic 600 78px "Segoe Script",cursive'
      : kind === 'macarons'
        ? '76px Georgia,serif'
        : kind === 'cosmetics'
          ? 'italic 600 76px Georgia,serif'
          : kind === 'shoes'
            ? '600 74px "Segoe UI",Arial,sans-serif'
            : '600 68px Arial,sans-serif'
  return print(kind === 'fashion' ? 664 : Math.min(768, 94 + name.length * 46), 124, (c, w, h) => {
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillStyle = light ? '#fff9e5' : '#211e20'
    c.font = face
    if (kind === 'fashion') {
      c.fillText('UNITED ARROWS', w / 2, 41, w - 40)
      c.font = '500 40px Arial,sans-serif'
      c.fillText("WOMEN'S STORE", w / 2, 97, w - 40)
    } else c.fillText(name, w / 2, h / 2, w - 38)
  })
}

// Local +Z looks out of a window. A single pane keeps the recessed
// merchandise legible even when the visitor looks along an entire run.
function windowFrame(b: Shop, w: number, face: Print, colour: number, trim: number) {
  const plaster = archPlasterMat()
  // Lap the return under the front rail rather than double up the
  // horizontal faces where the two cornices meet.
  const lap = Math.abs(b.yaw) === side ? 0.008 : 0
  b.block(0, 3.373, -0.228, w, 1.055 - lap, 0.351, colour, plaster)
  b.block(0, 2.849, -0.178, w - 0.018, 0.047 - lap, 0.297, trim, steel)
  b.block(0, 0.081, -0.124, w, 0.153 - lap, 0.163, trim, steel)
  b.block(0, 0.168, -0.113, w - 0.08, 0.022 - lap, 0.122, colour, plaster)
  b.wall(0, 1.494, -0.131, w - 0.106, 2.69, 0, windowGlass, 0xdbebed)
  const n = Math.ceil(w / 2.58)
  for (let i = 0; i <= n; i++) {
    const end = !i || i === n
    b.block(
      (i / n - 0.5) * (w - 0.17),
      1.501,
      -0.122,
      end ? 0.161 : 0.025,
      2.693 - lap,
      end ? 0.19 : 0.053,
      trim,
      steel,
    )
  }
  const width = Math.min(w - 0.48, face.w * 0.0053)
  b.stamp(face, 0, 3.303, -0.043, width, (width * face.h) / face.w)
}

function shell(b: Shop, bay: Bay, face: Print, colour: number, trim: number) {
  const plaster = archPlasterMat()
  const { x0, x1, z0, z1, island, kind } = bay
  const w = x1 - x0,
    d = z1 - z0
  b.block(0, 0.052, -d / 2, w - 0.105, 0.093, d - 0.136, kind === 'fashion' ? 0xd7ae80 : 0xded6cb, wood)
  b.block(0, 3.819, -d / 2, w - 0.098, 0.169, d - 0.16, 0xdad4c7, plaster)
  if (!island) b.block(0, 1.926, -d + 0.08, w - 0.02, 3.832, 0.146, colour, plaster)
  for (const s of [-1, 1]) {
    const connected = lucuaBays.some((q) => q.z0 === z0 && (s < 0 ? q.x1 === x0 : q.x0 === x1))
    if (connected) b.block(s * (w / 2 - 0.061), 1.95, -d / 2, 0.119, 3.897, d - 0.147, colour, plaster)
    else windowFrame(b.at({ x: (s * w) / 2, z: -d / 2, yaw: s * side }), d - 0.11, face, colour, trim)
  }
  const n = Math.ceil(w / 1.76)
  for (let i = 0; i < n; i++) {
    const x = ((i + 0.5) / n - 0.5) * w
    for (const z of [-0.92, 0.92 - d]) {
      b.block(x, 3.694, z, 0.346, 0.085, 0.152, trim, steel)
      b.block(x, 3.652, z, 0.294, 0.024, 0.105, warm, glow)
    }
  }
}

const granite = new T.MeshStandardMaterial({
  roughness: 0.53,
  map: moduleCanvas(128, 512, c => {
    const rng = random(8215)
    c.fillStyle = '#54443f'
    c.fillRect(0, 0, 128, 512)
    for (let i = 0; i < 12000; i++) {
      c.fillStyle = i % 3 ? '#120f0f70' : '#e3c6aa60'
      c.fillRect(rng() * 128, rng() * 512, 1.7, 1.3)
    }
    c.fillStyle = '#241c1b'
    for (let i = 1; i < 5; i++) c.fillRect(0, i * 102, 128, 2)
  }),
})

function displayScreen(frosted: boolean) {
  return signMaterial('lucua-terminal-screen-' + frosted, 1.48, 3.38, (c, w, h) => {
    const wash = c.createLinearGradient(0, 0, 0, h)
    wash.addColorStop(0, '#fff1cf')
    wash.addColorStop(0.21, frosted ? '#b6bbb4' : '#d0b89a')
    wash.addColorStop(0.92, frosted ? '#7a8b88' : '#958273')
    wash.addColorStop(1, '#494542')
    c.fillStyle = wash
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 10; i++) {
      c.fillStyle = i % 2 ? '#fff7e411' : '#40362c11'
      c.fillRect(i * w / 10, 0, w / 10, h)
    }
    c.fillStyle = '#fff8e568'
    for (let j = 0; j < 16; j++) c.fillRect(0, h * (0.48 + j * 0.015), w, h * 0.01)
  }, { pxPerMeter: 110, role: 'lucua-showcase' })
}

// Exterior lining belongs to the gallery, not the closed shop leases.
// Work outward from each rear wall; never bridge the north entrance.
export function terminalFront(gallery: Shop) {
  for (const { x0, x1, z0, z1, island } of lucuaBays) {
    if (island) continue
    const b = gallery.at({ x: (x0 + x1) / 2, z: z1, yaw: 0 })
    const w = x1 - x0, rear = z0 - z1
    const clear = w - 0.66, panes = Math.ceil(clear / 1.59), pitch = clear / panes
    b.block(0, 0.111, rear - 0.085, w - 0.008, 0.222, 0.186, 0x323034, steel)
    b.block(0, 3.797, rear - 0.08, w - 0.008, 0.414, 0.19, ink, steel)
    b.block(0, 3.567, rear - 0.142, clear, 0.05, 0.065, silver, steel)
    b.block(0, 3.535, rear - 0.139, clear - 0.08, 0.024, 0.046, 0xffe3b6, glow)
    for (const s of [-1, 1]) {
      b.block(s * (w / 2 - 0.167), 1.906, rear - 0.093, 0.326, 3.39, 0.212, 0xffffff, granite)
      b.block(s * (clear / 2 - 0.017), 1.89, rear - 0.113, 0.04, 3.35, 0.126, silver, steel)
    }
    for (let i = 0; i < panes; i++) {
      const u = (i + 0.5) * pitch - clear / 2
      b.wall(u, 1.91, rear - 0.023, pitch - 0.012, 3.39, pi, displayScreen(i % 3 !== 0))
      b.wall(u, 1.882, rear - 0.122, pitch - 0.022, 3.352, pi, windowGlass, 0xb0d1d4)
      if (i) {
        b.block(u - pitch / 2, 1.9, rear - 0.091, 0.064, 3.381, 0.158, 0x908d86, steel)
        b.block(u - pitch / 2, 1.91, rear - 0.174, 0.028, 3.354, 0.03, silver, steel)
      }
      if (i % 3 === 0) {
        // Shallow lit display shelf and fluted sample plinths behind the glass.
        b.block(u, 1.245, rear - 0.057, pitch - 0.13, 0.044, 0.122, 0x766654, steel)
        for (let j = -1; j <= 1; j++) {
          const h = j === 0 ? 0.42 : 0.252
          b.block(u + j * 0.26, 1.265 + h / 2, rear - 0.066, 0.19, h, 0.063, j ? 0xe1d6bc : 0xf3eee2)
        }
      }
    }
    for (const y of [1.037, 2.84])
      b.block(0, y, rear - 0.134, clear - 0.052, 0.051, 0.041, 0xc2c2b9, steel)
    b.block(0, 1.118, rear - 0.145, clear - 0.06, 0.026, 0.021, 0x8a3732)
    contact(gallery, (x0 + x1) / 2, 0, z0, w, 0.872)
  }
}

// A single stock rail can sit in a rear alcove or immediately behind
// the glass. Heights denote the finished top, not the shelf centre.
function shelf(b: Shop, w: number, y: number, z: number, finish: number) {
  b.block(0, y - 0.028, z, w, 0.056, 0.405, finish, wood)
  b.block(0, y - 0.059, z + 0.151, w - 0.046, 0.014, 0.023, warm, glow)
}

function panel(b: Shop, w: number, finish: number) {
  b.block(0, 1.501, -0.249, w - 0.011, 2.817, 0.072, finish, archPlasterMat())
  b.light(0, 1.761, -0.201, w - 0.02, 2.248)
  b.block(0, 0.388, -0.065, w - 0.088, 0.579, 0.424, finish, wood)
  for (const s of [-1, 1]) b.block(s * (w / 2 - 0.027), 1.52, -0.015, 0.054, 2.821, 0.41, finish, wood)
  shelf(b, w - 0.06, 2.926, 0, finish)
}

function handbag(b: Shop, y: number, i: number) {
  const c = hide[i % hide.length],
    w = 0.29 + (i % 3) * 0.049,
    h = i % 2 ? 0.214 : 0.261
  b.block(0, y + h / 2, 0, w, h, 0.146, c, solid, 0, 0, 0, purse)
  b.block(0, y + h * 0.723, 0.074, w * 0.95, h * 0.477, 0.012, c)
  b.block(0, y + h * 0.504, 0.082, w * 0.934, 0.006, 0.005, 0x6c4433)
  b.block(0, y + h * 0.511, 0.089, 0.038, 0.032, 0.013, brass, steel)
  b.block(0, y + h - 0.009, 0, w * 0.618, 0.227, 0.289, c, solid, 0, 0, 0, handle)
}

function leather(b: Shop, face: Print) {
  // Recessed taupe display wall and two dark timber wallet tables.
  for (let j = -3; j <= 3; j++) {
    const p = b.at({ x: j * 3.058, z: -4.1, yaw: 0 })
    panel(p, 3.037, j ? 0xa69a8d : 0xd0b28f)
    if (!j) {
      p.stamp(face, 0, 1.949, -0.182, 2.264, 0.498)
      continue
    }
    for (let k = 0; k < 3; k++) {
      const y = 0.761 + k * 0.691
      shelf(p, 2.949, y, 0, 0x706457)
      for (let i = 0; i < 5; i++)
        handbag(p.at({ x: (i - 2) * 0.555, z: 0, yaw: ((i % 3) - 1) * 0.185 }), y, i + k + j + 4)
    }
  }
  for (const s of [-1, 1]) {
    const p = b.at({ x: s * 4.671, z: -0.924, yaw: 0 })
    p.block(0, 0.187, 0, 6.591, 0.177, 0.708, ink)
    p.block(0, 0.612, 0, 6.917, 0.722, 0.856, 0x745643, wood)
    p.block(0, 0.951, 0, 6.98, 0.063, 0.896, 0x503b2e, wood)
    for (let i = -5; i <= 5; i++) {
      const x = i * 0.611
      if (i % 3 === 0) {
        handbag(p.at({ x, z: 0.035, yaw: s * 0.26 }), 0.986, i + 7 + s)
        continue
      }
      for (let k = 0; k < 3; k++) {
        p.block(x, 0.998, -k * 0.213 + 0.204, 0.568, 0.031, 0.203, 0xc59d72, wood)
        for (const t of [-1, 1])
          p.block(
            x + t * 0.122,
            1.061,
            -k * 0.213 + 0.214,
            0.204,
            0.116,
            0.036,
            hide[(7 + i + t + k) % hide.length],
            solid,
            0,
            -0.423,
          )
      }
    }
  }
}

const jacket = new T.ExtrudeGeometry(
  new T.Shape()
    .moveTo(-0.34, -0.5)
    .lineTo(0.34, -0.5)
    .lineTo(0.28, 0.175)
    .lineTo(0.384, -0.289)
    .lineTo(0.503, -0.249)
    .lineTo(0.354, 0.367)
    .lineTo(0.127, 0.5)
    .lineTo(0, 0.397)
    .lineTo(-0.127, 0.5)
    .lineTo(-0.354, 0.367)
    .lineTo(-0.503, -0.249)
    .lineTo(-0.384, -0.289)
    .lineTo(-0.28, 0.175)
    .closePath(),
  { depth: 1, bevelEnabled: false },
).translate(0, 0, -0.5)

function rail(b: Shop, i: number, sports: boolean) {
  const fabric = sports
    ? [ink, milk, 0xbb382d, 0x253d60, 0xb0afb6]
    : [0xb17349, ink, milk, 0x8b5160, 0x797768]
  for (const s of [-1, 1]) {
    b.block(1.218 * s, 1.207, 0, 0.032, 2.183, 0.032, ink, steel)
    b.block(1.218 * s, 0.126, 0, 0.112, 0.058, 0.661, ink, steel)
  }
  b.block(0, 2.275, 0, 2.463, 0.043, 0.043, ink, steel)
  for (let k = 0; k < 7; k++) {
    const out = k === 6
    const p = b.at({ x: out ? 0.747 : k * 0.191 - 0.959, z: 0, yaw: out ? -0.196 : 1.354 })
    const h = sports ? 0.772 : 0.926 + (k % 3) * 0.152
    const c = fabric[(Math.floor(k / 2) + i) % fabric.length]
    p.block(0, 2.167, 0, 0.016, 0.246, 0.016, brass, steel)
    p.block(0, 2.125 - h / 2, 0, 0.702, h, 0.124, c, solid, 0, 0, 0, jacket)
    if (!out) continue
    for (const s of [-1, 1]) {
      p.block(s * 0.049, 1.978, 0.069, 0.036, 0.265, 0.012, c === ink ? silver : ink, solid, 0, 0, -s * 0.37)
      p.block(s * 0.129, 2.139 - h * 0.63, 0.069, 0.113, 0.016, 0.013, c === ink ? silver : ink)
    }
    p.block(0, 1.99 - h / 2, 0.065, 0.012, h - 0.27, 0.011, brass, steel)
  }
}

function footwear(b: Shop, y: number, colour: number) {
  b.block(0, y + 0.021, 0, 0.303, 0.121, 0.043, milk, solid, 0, -side, 0, purse)
  b.block(0, y + 0.031, 0.061, 0.288, 0.007, 0.003, ink)
  b.block(-0.036, y + 0.069, 0, 0.218, 0.062, 0.111, colour)
  b.block(-0.091, y + 0.125, 0, 0.108, 0.087, 0.105, colour, solid, 0, 0, -0.114)
  b.block(0.094, y + 0.064, 0, 0.116, 0.051, 0.11, milk, solid, 0, 0, -0.224, bead)
  for (let k = -1; k < 3; k++) b.block(k * 0.023, y + 0.107, 0, 0.009, 0.01, 0.084, milk, solid, 0.38)
}

function apparel(b: Shop, sports: boolean, width: number) {
  // One clothing lease fronts both sides of the northern exit.
  const compact = width < 8,
    panels = sports ? 7 : Math.floor((width - 0.158) / 2.92)
  for (let i = 0; i < panels; i++) {
    const p = b.at({ x: (i - (panels - 1) * 0.5) * 2.92, z: -3.794, yaw: 0 })
    panel(p, 2.907, sports ? 0xc4cacc : 0xe6d7bd)
    rail(p.at({ x: 0, z: 0.557, yaw: 0 }), i + 4, sports)
  }
  for (const s of [-1, 1]) {
    if (!compact || s < 0)
      rail(b.at({ x: s * (sports ? 8.644 : 1.37), z: -1.109, yaw: -s * 0.18 }), s + 3, sports)
    if (compact && s < 0) continue
    const p = b.at({ x: s * (sports ? 4.431 : compact ? 1.506 : 4.116), z: -0.913, yaw: 0 })
    const finish = sports ? 0x354055 : 0xa17c56
    p.block(0, 0.4, 0, 2.656, 0.603, 0.708, finish, wood)
    for (let k = 0; k < (sports ? 3 : 1); k++) {
      const y = 0.757 + 0.454 * k
      shelf(p, 2.878, y, 0, finish)
      for (let j = -2; j <= 2; j++) {
        const item = p.at({ x: j * 0.521, z: 0.027, yaw: s * 0.214 })
        if (sports) footwear(item, y, [0xb83027, ink, 0x1b4669, 0xcab197][(k + j + 3) % 4])
        else handbag(item, y, j + 4)
      }
    }
    if (sports) {
      for (const end of [-1, 1]) p.block(end * 1.314, 1.164, 0, 0.04, 1.041, 0.062, silver, steel)
    } else {
      for (const end of [-1, 1]) p.block(end * 0.684, 3.04, 0, 0.018, 1.384, 0.018, ink, steel)
      p.block(0, 2.336, 0, 2.071, 0.144, 0.524, ink, steel)
      p.block(0, 2.257, 0, 1.971, 0.022, 0.474, warm, glow)
    }
  }
  if (!sports) {
    for (const side of [-1, 1]) b.block(side * 1.807, 1.078, -0.119, 0.156, 1.882, 0.143, ink)
    b.block(0, 2.003, -0.117, 3.62, 1.797, 1, ink, solid, 0, 0, 0, arch)
  }
}

function niche(b: Shop, w: number, colour: number) {
  for (const s of [-1, 1]) {
    b.block(s * w * 0.5, 1.416, 0, w * 0.044, 1.608, 0.062, colour, wood)
    b.block(s * w * 0.477, 1.416, 0.012, 0.017, 1.607, 0.021, milk, glow)
  }
  b.block(0, 2.22, 0, w, w, 1, milk, glow, 0, 0, 0, arch)
  b.light(0, 1.692, -0.011, w * 0.95, 2.162)
}

function bottle(b: Shop, x: number, y: number, i: number, pump: boolean) {
  const colour = [0x774126, 0x648367, 0xf8ebdc, 0xc08862, 0x3d3533, 0x9db5c1][i % 6]
  const h = pump ? 0.219 : 0.143,
    cap = i % 3 ? ink : milk
  b.block(x, y + h / 2, 0, 0.105, h, 0.105, colour, solid, 0, 0, 0, cylinder)
  b.block(x, y + h * 0.526, 0, 0.108, h * 0.43, 0.108, i % 3 ? milk : ink, solid, 0, 0, 0, cylinder)
  b.block(x, y + h + 0.018, 0, 0.064, 0.039, 0.064, cap, solid, 0, 0, 0, cylinder)
  if (pump) {
    b.block(x, y + h + 0.051, 0, 0.016, 0.031, 0.017, cap)
    b.block(x + 0.016, y + h + 0.069, 0, 0.093, 0.014, 0.022, cap)
  }
}

function haircare(b: Shop) {
  for (let i = -2; i <= 2; i++) {
    const p = b.at({ x: i * 1.348, z: -4.162, yaw: 0 })
    p.block(0, 0.394, 0, 1.331, 0.595, 0.492, 0xbe986c, wood)
    niche(p, 1.021, 0xb48659)
    for (let k = 0; k < 4; k++) {
      const y = 0.744 + 0.406 * k
      shelf(p, 0.967, y, 0, 0xc9a275)
      for (let j = 0; j < 4; j++) bottle(p, (j - 1.5) * 0.213, y, 3 + k + i, false)
    }
  }
  const oi = plaque('OI', '', '', '#1f1c18', 62, 44)
  for (const s of [-1, 1]) {
    const p = b.at({ x: s * 1.743, z: -0.973, yaw: 0 })
    p.block(0, 0.565, 0, 2.074, 0.932, 0.854, 0xc29665, wood)
    p.block(0, 1.013, 0, 2.112, 0.097, 0.907, milk)
    for (let j = 0; j < 8; j++) {
      const x = (j - 3.5) * 0.231
      bottle(p, x, 1.064, Math.floor(j / 3) + s + 1, j % 3 !== 0)
      p.stamp(oi, x, j % 3 ? 1.181 : 1.139, 0.057, 0.051, 0.036)
    }
    for (const end of [-1, 1]) p.block(end * 1.014, 1.788, 0, 0.027, 1.487, 0.027, brass, steel)
    p.block(0, 2.536, 0, 2.066, 0.042, 0.048, brass, steel)
    for (let i = -1; i <= 1; i++) p.block(i * 0.59, 2.472, 0, 0.133, 0.133, 0.133, milk, glow, 0, 0, 0, bead)
  }
}

const fern = print(206, 165, (c, w, h) => {
  const fill = c.createRadialGradient(111, 112, 2, 97, 92, 118)
  fill.addColorStop(0, '#fbfbe9')
  fill.addColorStop(1, '#8c988c')
  c.fillStyle = fill
  c.fillRect(0, 0, w, h)
  for (let i = 0; i < 7; i++) {
    c.fillStyle = i % 2 ? '#59624796' : '#586a578a'
    c.beginPath()
    c.ellipse(27 + ((i * 73) % 152), 23 + i * 18, 29, 10, (i % 3) - 0.9, 0, pi * 2)
    c.fill()
  }
})
const stand = new T.CylinderGeometry(0.31, 0.5, 1, 10)
function jewels(b: Shop, face: Print, garland: boolean) {
  const stone = garland ? 0xc3bdae : 0xebdcd0
  if (garland) {
    for (let i = -2; i <= 2; i++) {
      const p = b.at({ x: i * 1.158, z: -4.116, yaw: 0 })
      panel(p, 1.13, stone)
      for (const y of [0.756, 1.322, 1.888]) {
        shelf(p, 1.058, y, 0, milk)
        p.block(0, y + 0.228, -0.043, 0.963, 0.456, 0.082, 0x554e45)
        for (let k = -1; k <= 1; k++)
          p.block(k * 0.276, y + 0.244, 0, 0.181, 0.383, 0.212, brass, steel, 0, 0, 0, loop)
      }
      p.block(0, 3.222, 2.167, 0.013, 1.083, 0.013, silver, steel)
      p.oval(0, 2.65, 2.167, 0.314, 0.306, 0.314, silver, steel)
      p.round(0, 2.554, 2.167, 0.257, 0.02, warm, glow)
    }
  } else {
    for (const s of [-1, 1]) {
      const p = b.at({ x: s * 1.422, z: -4.341, yaw: 0 })
      niche(p, 2.024, brass)
      p.stamp(face, 0, 2.32, -0.133, 1.342, 0.308)
      p.block(0, 0.528, 0.137, 2.035, 0.861, 0.625, stone, wood)
      p.round(0, 0.303, 1.2, 0.484, 0.411, 0xb89377)
      p.round(0, 0.518, 1.2, 0.531, 0.109, 0x96735e)
    }
    b.block(0, 0.593, -1.521, 4.243, 0.988, 1.993, stone, solid, 0, 0, 0, cylinder)
    b.block(0, 1.077, -1.521, 4.319, 0.064, 2.021, milk, solid, 0, 0, 0, cylinder)
    b.stamp(face, 0, 0.851, -0.507, 1.039, 0.239)
  }
  for (let i = -1; i <= 1; i++) {
    const p = b.at({ x: i * 1.312, z: i ? -1.133 : -0.918, yaw: 0 })
    const h = garland ? (i ? 1.033 : 1.223) : 1.109
    if (garland) {
      p.block(0, (h + 0.098) / 2, 0, 1.224, h - 0.098, 0.884, stone)
      p.stamp(fern, 0, (h + 0.1) / 2, 0.444, 1.207, h - 0.124)
    }
    p.block(0, h + 0.024, 0, 1.078, 0.047, 0.414, i ? milk : 0x62524b)
    for (let k = -1; k <= 1; k++) {
      const x = k * 0.343
      p.block(x, h + 0.223, 0, 0.283, 0.353, 0.124, k ? 0x544541 : milk, solid, 0, 0, 0, stand)
      for (const s of [-1, 1]) p.pipe(x + s * 0.077, h + 0.365, 0.065, x, h + 0.184, 0.071, 0.009, 0xffd376)
      p.block(x, h + 0.171, 0.074, 0.052, 0.061, 0.036, pastels[2 + k + i], solid, 0, 0, 0, bead)
      p.block(x, h + 0.079, 0.161, 0.071, 0.066, 0.071, brass, steel, 0, 0, 0, loop)
    }
  }
}

// ajew's sand-coloured cabinetry and brass fittings meet A SCENE's
// steel booth. The JR side has a still, original graphic, not a video.
const casesPanel = print(278, 382, (c, w, h) => {
  c.fillStyle = '#d48a94'
  c.fillRect(0, 0, w, h)
  for (let j = 0; j < 4; j++) {
    c.strokeStyle = j % 2 ? '#fac96b' : '#ffeacb'
    c.lineWidth = 17
    c.beginPath()
    c.ellipse(129, 208, 47 + 34 * j, 84 + 41 * j, 0.62, 0, pi * 2)
    c.stroke()
  }
  c.fillStyle = '#652743'
  c.font = 'italic 700 67px Georgia,serif'
  c.fillText('ajew', 64, 206)
})
function phone(b: Shop, x: number, y: number, z: number, i: number) {
  const c = pastels[i % 6]
  b.block(x, y + 0.104, z, 0.113, 0.209, 0.032, c, solid, 0, 0, 0, purse)
  b.block(x - 0.022, y + 0.17, z + 0.017, 0.049, 0.052, 0.007, ink)
  b.block(x, y + 0.066, z + 0.025, 0.107, 0.109, 0.022, c)
  b.block(x, y + 0.101, z + 0.038, 0.102, 0.01, 0.005, brass, steel)
  b.block(x + 0.031, y + 0.161, z + 0.018, 0.04, 0.045, 0.064, brass, steel, 0, 0, 0, loop)
}

function cases(b: Shop, jr: boolean) {
  const sand = 0xdfbb83
  b.block(0, 1.79, -1.697, 1.84, 3.382, 0.25, sand)
  if (jr) b.stamp(casesPanel, 0, 1.692, -1.558, 1.748, 2.389)
  else {
    const ajew = plaque('ajew', '', '', '#513c2a', 197, 92)
    b.stamp(ajew, 0, 2.412, -1.558, 0.984, 0.46)
    shelf(b, 1.744, 0.933, -1.372, sand)
    for (const s of [-1, 1]) handbag(b.at({ x: 0.364 * s, z: -1.332, yaw: 0 }), 0.933, s + 1)
  }
  for (const s of [-1, 1]) {
    const booth = jr ? s > 0 : s < 0
    const p = b.at({ x: s * 2.751, z: -1.469, yaw: 0 })
    const trim = booth ? silver : brass,
      finish = booth ? 0x959a9b : sand
    panel(p, 3.332, finish)
    for (let j = 0; j < 3; j++) {
      const h = 0.948 + j * 0.469
      shelf(p, 3.263, h, 0, finish)
      for (let i = -2; i <= 2; i++) {
        if (j === 2 && i % 2) handbag(p.at({ x: i * 0.584, z: 0, yaw: 0 }), h, i + 2 + s)
        else phone(p, i * 0.584, h, 0.078, 3 + i + j + s)
      }
    }
    p.block(0, 1.032, 0.842, 2.624, 0.102, 0.646, finish, wood)
    for (const t of [-1, 1]) {
      p.block(t * 0.811, 0.541, 0.842, 0.605, 0.885, 0.508, booth ? silver : 0xe8e3d9)
      p.block(t * 1.206, 1.852, 0.878, 0.028, 1.543, 0.028, trim, steel)
    }
    p.block(0, 2.617, 0.878, 2.677, 0.049, 0.43, trim, steel)
    p.block(0, 2.583, 0.878, 2.475, 0.026, 0.244, milk, glow)
    for (let i = -4; i <= 4; i++) {
      const x = i * 0.242,
        h = i % 3 ? 1.122 : 1.212
      p.block(x, (1.083 + h) / 2, 0.941, 0.176, h - 1.083, 0.136, milk)
      phone(p, x, h, 0.974, i + 5 + s)
    }
  }
}

const frill = print(216, 81, (c, w, h) => {
  c.fillStyle = '#fffaea'
  c.fillRect(0, 0, w, 41)
  for (const x of [36, 108, 180]) {
    c.beginPath()
    c.arc(x, h / 2, 35, 0, 2 * pi)
    c.fill()
    c.beginPath()
    c.arc(x, h / 2, 10, 0, 2 * pi)
    c.fillStyle = '#bb9854'
    c.fill()
    c.fillStyle = '#fffaea'
  }
})
const green = 0x97b481
function gift(b: Shop, x: number, y: number, colour: number) {
  b.block(x, y + 0.077, 0, 0.327, 0.154, 0.266, colour)
  b.block(x, y + 0.146, 0, 0.342, 0.051, 0.277, colour)
  b.block(x, y + 0.088, 0, 0.037, 0.18, 0.283, milk)
  for (const s of [-1, 1])
    b.block(x + s * 0.04, y + 0.189, 0, 0.104, 0.032, 0.066, milk, solid, 0, 0, s * 0.33)
}

function macarons(b: Shop, face: Print) {
  for (const s of [-1, 1]) {
    const p = b.at({ x: s * 3.743, z: -1.418, yaw: 0 })
    panel(p, 1.841, 0xb4d0ce)
    for (let i = 0; i < 3; i++) {
      const y = 0.876 + i * 0.571
      shelf(p, 1.801, y, 0, green)
      for (let j = -1; j <= 1; j++) gift(p, j * 0.471, y, pastels[(i + j + 2 + s) % 6])
    }
  }
  b.block(0, 0.558, -0.797, 5.267, 0.918, 0.937, green, wood)
  b.block(0, 0.146, -0.798, 5.302, 0.088, 0.952, brass, steel)
  b.block(0, 1.007, -0.797, 5.364, 0.086, 0.988, milk)
  b.stamp(face, 0, 0.552, -0.309, 2.016, 0.602)
  for (let i = -5; i <= 5; i++) {
    b.stamp(frill, i * 0.872, 2.695, -0.184, 0.872, 0.326)
    b.stamp(frill, i * 0.481, 0.926, -0.294, 0.481, 0.176)
  }
  for (let j = -2; j <= 2; j++) {
    const x = j * 1.012
    b.block(x, 2.715, -0.651, 0.022, 2.055, 0.022, brass, steel)
    for (const y of [1.672, 2.292]) {
      b.block(x, y + 0.109, -0.651, 0.183, 0.086, 0.183, brass, steel, 0, 0, 0, cylinder)
      b.block(x, y, -0.651, 0.236, 0.21, 0.236, milk, glow, 0, 0, 0, bead)
    }
  }
  for (let i = 0; i < 10; i++) {
    const x = (i - 4.5) * 0.501
    b.block(x, 1.071, -0.748, 0.451, 0.039, 0.615, brass, steel)
    b.block(x, 1.094, -0.404, 0.142, 0.087, 0.016, milk, solid, 0, -0.22)
    for (let k = 0; k < 9; k++) {
      const u = x + ((k % 3) - 1) * 0.113,
        z = k < 3 ? -0.671 : k < 6 ? -0.767 : -0.719
      const y = k < 6 ? 1.115 : 1.163
      b.block(u, y, z, 0.094, 0.048, 0.094, pastels[i % 6], solid, 0, 0, 0, biscuit)
      b.block(u, y, z, 0.094, 0.012, 0.094, milk, solid, 0, 0, 0, filling)
    }
  }
}

// Alternating radii give the small caneles their fluted profile.
const fluted = new T.CylinderGeometry(0.437, 0.5, 1, 20)
const vertices = fluted.getAttribute('position')
for (let i = 0; i < vertices.count; i++) {
  const x = vertices.getX(i),
    z = vertices.getZ(i)
  if (Math.round((Math.atan2(x, z) * 10) / pi) % 2) vertices.setXYZ(i, x * 0.764, vertices.getY(i), z * 0.764)
}
fluted.computeVertexNormals()
const canele = plaque('Canelé', '', '#fffbf0', '#573422', 122, 48)
function cakes(b: Shop, face: Print) {
  const cocoa = [0x813f20, 0x4e2716, 0x773215, 0x512916, 0x925339]
  b.block(0, 0.519, -0.845, 4.622, 0.841, 1.121, 0xdac3a3, wood)
  b.block(0, 0.943, -0.844, 4.678, 0.074, 1.147, milk)
  b.stamp(face, 0, 0.551, -0.273, 1.431, 0.486)
  for (let i = -2; i <= 2; i++) {
    const p = b.at({ x: i * 0.864, z: -1.489, yaw: 0 })
    shelf(p, 0.86, 1.719, 0, 0xab794c)
    for (const s of [-1, 1]) gift(p, s * 0.191, 1.722, i % 2 ? 0xc9a081 : 0x613524)
    p.block(0, 1.026, 0.82, 0.749, 0.092, 0.511, 0xe2b480, wood)
    p.stamp(canele, 0, 1.041, 1.078, 0.173, 0.068)
    for (let k = 0; k < 10; k++) {
      const x = ((k % 5) - 2) * 0.139,
        z = k < 5 ? 0.932 : 0.728
      p.block(x, 1.129, z, 0.119, 0.116, 0.119, cocoa[2 + i], solid, 0, 0, 0, fluted)
      p.block(
        x,
        1.185,
        z,
        0.074,
        0.013,
        0.074,
        i === 1 ? 0x849245 : i < 0 ? 0xdbb983 : 0x633017,
        solid,
        0,
        0,
        0,
        cylinder,
      )
    }
    p.block(0, 1.126, 0.303, 0.676, 0.292, 0.372, 0x906240, wood)
    p.block(0, 1.336, 0.303, 0.552, 0.13, 0.167, 0x4f291d)
    for (let k = -2; k <= 2; k++)
      p.block(k * 0.105, 1.399, 0.303, 0.022, 0.012, 0.171, 0xe5bb87, solid, 0.214)
  }
}

export function lucuaGround(g: T.Group) {
  const shops = new Shop(g)
  for (const bay of lucuaBays) {
    const { x0, x1, z0, z1, kind, island, name } = bay
    const x = (x0 + x1) / 2,
      w = x1 - x0,
      face = lettering(bay)
    const [colour, trim] = {
      fashion: [0x363336, ink],
      jewels: [0xe3dacf, silver],
      cosmetics: [0xb1c6cd, brass],
      leather: [0xb7aa97, 0x564942],
      shoes: [0x1f293b, silver],
      cases: [0xe5c696, brass],
      macarons: [green, brass],
      cakes: [0xdabc91, 0xa88967],
    }[kind]
    const shop = shops.at({ x, z: z1, yaw: 0 })
    shell(shop, bay, face, colour, trim)
    if (kind === 'cakes') shop.block(0, 1.338, (z0 - z1) / 2, 4.536, 2.481, 0.354, 0xbc895b, wood)
    for (const b of island ? [shop, shops.at({ x, z: z0, yaw: pi })] : [shop]) {
      windowFrame(b, w - 0.008, face, colour, trim)
      switch (kind) {
        case 'fashion':
        case 'shoes':
          apparel(b, kind === 'shoes', w)
          break
        case 'jewels':
          jewels(b, face, name.startsWith('Garland'))
          break
        case 'cosmetics':
          haircare(b)
          break
        case 'leather':
          leather(b, face)
          break
        case 'cases':
          cases(b, b === shop)
          break
        case 'macarons':
          macarons(b, face)
          break
        case 'cakes':
          cakes(b, face)
          break
      }
    }
  }
  shops.compile()
}
