import * as T from 'three'
import { glow, label, solid, steel } from '../../../core/art.ts'
import { glaze, pi, plaque, print, type Shop, side, terminal, windowGlass } from '../districts/interiors/interiorArt.ts'
import { iicotDisplay as display } from './bridgeRetailLayout.ts'

const porcelain = 0xfffbf4, nickel = 0xc4c1bb, brass = 0xe2b66e, walnut = 0x553937
const hoop = new T.TorusGeometry(0.41, 0.07, 4, 10)
const bead = new T.SphereGeometry(0.5, 7, 4)
const tube = new T.CylinderGeometry(0.5, 0.5, 1, 9)
const ticket = (name: string) => plaque(name, '', '#fffaf5', '#563338', 128, 32)
const earring = ticket('ピアス'), clip = ticket('ヘアクリップ'), stole = ticket('ストール')
const shades = [0xb14759, 0xf1ab9c, 0xe3cfbd, 0x8771a6, 0x84afad, 0x354864]
const payment = plaque('お会計', 'CASHIER', '#513336', '#fff8e8', 168, 96)
const mosaic = print(216, 24, (c, w, h) => {
  c.fillStyle = '#eedbd0'
  c.fillRect(0, 0, w, h)
  for (let k = 0; k < 36; k++) {
    c.fillStyle = ['#8c4436', '#ba6053', '#cc7764', '#eb9c6c', '#913526'][k * 7 % 5]
    c.fillRect(k % 18 * 12 + 1, Math.floor(k / 18) * 12 + 1, 10, 10)
  }
})

function cabinet(b: Shop, w: number, top: number, d: number, drawers: number) {
  b.block(0, 0.071, 0, w - 0.092, 0.098, d - 0.102, nickel, steel)
  b.block(0, (top + 0.05) / 2, 0, w - 0.02, top - 0.184, d - 0.05, 0xd0c7bc)
  b.block(0, top - 0.034, 0, w, 0.068, d, porcelain, glaze)
  const span = (w - 0.025) / drawers
  for (let j = 0; j < drawers; j++) {
    const x = (j - (drawers - 1) / 2) * span
    b.block(x, (top + 0.024) / 2, d / 2 - 0.024, span - 0.009, top - 0.244, 0.031, porcelain)
    b.block(x, top - 0.129, d / 2 - 0.006, span - 0.038, 0.016, 0.015, nickel, steel)
    b.stamp(mosaic, x, top - 0.031, d / 2 + 0.003, span, 0.051)
  }
}

function glazing(b:Shop){
  const start=display.opening.right, w=4.364-start
  for (const s of [-1,1]){
    const x=s*(start+w/2)
    b.block(x,1.17,-0.12,w,2.264,0.026,0xd4eaf4,windowGlass)
    b.block(s*start,1.161,-0.122,0.041,2.298,0.064,nickel,steel)
    for(const y of [0.061,2.28]) b.block(x,y,-0.123,w,0.068,0.081,nickel,steel)
    b.block(x,0.673,-0.082,w,0.054,0.022,brass,steel)
  }
  b.block(0,1.169,-4.595,8.663,2.289,0.091,porcelain)
}

const fabrics = ['#73354b', '#e7b296', '#40695f', '#40435c']
const pouchPrints = fabrics.map((bg, i) => print(132, 84, (c, w, h) => {
  c.fillStyle = bg
  c.fillRect(0, 0, w, h)
  for (let k = 0; k < 12; k++) {
    const x = k % 4 * 36 + Math.floor(k / 4) % 2 * 16, y = 12 + Math.floor(k / 4) * 30
    for (let a = 0; a < 5; a++) {
      c.fillStyle = (k + i) % 3 ? '#fff2dc' : '#de836f'
      c.beginPath()
      c.ellipse(x + 5 * Math.cos(a * 2 * pi / 5), y + 5 * Math.sin(a * 2 * pi / 5), 3, 3, 0, 0, 2 * pi)
      c.fill()
    }
    c.fillStyle = '#e9ba57'
    c.fillRect(x - 2, y - 2, 4, 4)
  }
  c.fillStyle = '#f7e6d0'
  c.fillRect(44, 33, 44, 18)
  label(c, 'iicot', 66, 42, 13, '#673936', 600, 'center')
}))

function indoorCards(b: Shop) {
  for (const side of [-1, 1]) {
    const u = side * 0.638
    b.block(u, 1.61, 0.029, 1.243, 0.08, 0.056, porcelain, glaze)
    b.stamp(side > 0 ? earring : clip, u, 1.61, 0.062, 0.413, 0.076)
    for (let row = 0; row < 4; row++) {
      const y = 0.94 + 0.163 * row
      b.block(u, y + 0.077, 0.015, 1.193, 0.009, 0.017, brass, steel)
      for (let j = 0; j < 7; j++) {
        const x = u + (j - 3) * 0.17, tint = shades[(row + j) % shades.length]
        b.block(x, y, 0.032, 0.149, 0.141, 0.015, j % 3 ? porcelain : 0x513335)
        b.block(x, y + 0.065, 0.047, 0.014, 0.024, 0.008, brass, steel)
        if (side > 0) for (const half of [-1, 1]) {
          b.block(x + half * 0.033, y + 0.008, 0.055, 0.007, 0.056, 0.009, brass, steel)
          b.block(x + half * 0.033, y - 0.024, 0.056, 0.032, 0.032, 0.027,
            (row + j) % 2 ? tint : brass, glaze, 0, 0, pi / 4)
        } else {
          b.block(x, y, 0.051, 0.122, 0.048, 0.019, tint, glaze, 0, 0, 0.31)
          b.block(x, y, 0.064, 0.085, 0.006, 0.007, brass, steel, 0, 0, 0.31)
        }
      }
    }
  }
}

function accessories(b: Shop) {
  cabinet(b, 2.61, 0.817, 0.782, 4)
  indoorCards(b.at({ x: 0, z: -0.321, yaw: pi }))
  // Rows of cards suspended from rails, with paired drops, hoops, bows and comb clips.
  for (const s of [-1, 1]) {
    const center = 0.638 * s
    b.block(center, 1.228, -0.303, 1.244, 0.822, 0.036, s < 0 ? 0xdfb9ab : 0xffe4de)
    b.block(center, 1.61, -0.254, 1.247, 0.082, 0.086, porcelain, glaze)
    b.stamp(s < 0 ? earring : clip, center, 1.61, -0.208, 0.302, 0.077)
    for (let row = 0; row < 4; row++) {
      const y = 0.973 + row * 0.169, n = s < 0 ? 8 : 6
      b.block(center, y + 0.054, -0.266, 1.219, 0.012, 0.036, brass, steel)
      for (let j = 0; j < n; j++) {
        const x = center + ((j + 0.5) / n - 0.5) * 1.2
        const color = shades[(row + j) % shades.length], metal = j % 3 ? brass : nickel
        b.block(x, y, -0.239, 1.07 / n, 0.144, 0.016, (row + j) % 4 ? porcelain : 0x654346)
        b.block(x, y + 0.057, -0.229, 0.012, 0.009, 0.011, metal, steel)
        if (s < 0) {
          for (const u of [x - 0.031, x + 0.031]) {
            b.block(u, y + 0.024, -0.222, 0.018, 0.018, 0.018, metal, steel, 0, 0, 0, bead)
            if (row % 2) b.block(u, y - 0.002, -0.217, 0.054, 0.061, 0.064, metal, steel, 0, 0, 0, hoop)
            else {
              b.block(u, y + 0.002, -0.221, 0.006, 0.042, 0.005, metal, steel)
              b.block(u, y - 0.028, -0.216, 0.033, 0.045, 0.031, j % 2 ? color : 0xe6d3af, glaze, 0, 0, 0, bead)
            }
          }
        } else if (row % 2) {
          for (const k of [-1, 1])
            b.block(x + k * 0.034, y, -0.202, 0.082, 0.088, 0.054, color, solid, 0, 0, k * 0.51, bead)
          b.block(x, y, -0.192, 0.027, 0.045, 0.046, metal, steel)
        } else {
          b.block(x, y + 0.007, -0.206, 0.132, 0.045, 0.048, color, glaze)
          b.block(x, y + 0.014, -0.179, 0.114, 0.005, 0.008, metal, steel)
          for (let t = -2; t <= 2; t++) b.block(x + t * 0.026, y - 0.026, -0.196, 0.013, 0.036, 0.026, color, glaze)
        }
      }
    }
  }
  for (let row = 0; row < 2; row++) {
    const y = 0.839 + row * 0.072, z = 0.257 - row * 0.19
    b.block(0, (0.817 + y) / 2, z, 2.536, y - 0.817, 0.182, 0xeee5e0)
    for (let j = 0; j < 10; j++) {
      const x = (j - 4.5) * 0.25, fabric = (j + 2 * row) % fabrics.length
      b.block(x, y + 0.068, z, 0.212, 0.136, 0.095, fabrics[fabric])
      b.stamp(pouchPrints[fabric], x, y + 0.068, z + 0.05, 0.212, 0.136)
      b.block(x, y + 0.138, z, 0.207, 0.006, 0.013, brass, steel)
      b.block(x + 0.095, y + 0.122, z + 0.054, 0.012, 0.036, 0.006, brass, steel)
    }
    b.block(0, y + 0.023, z + 0.086, 2.528, 0.046, 0.009, 0xd4eaf4, windowGlass)
  }
}

const wool = ['#18433d', '#cd9143', '#823d43', '#35435e', '#c7b5a2']
const plaids = wool.map((bg, i) => print(56, 256, (c, w, h) => {
  c.fillStyle = bg
  c.fillRect(0, 0, w, h)
  for (let k = 0; k < 2; k++) {
    for (let p = -8; p < (k ? h : w); p += 44) {
      for (const d of [0, 5, 15, 28, 35]) {
        c.fillStyle = d === 5 ? '#121b32aa' : d === 28 ? (i % 2 ? '#af3232' : '#ffdf75') : '#fff5d99e'
        const t = d === 5 ? 9 : d === 15 ? 4 : 1
        if (k) c.fillRect(0, p + d, w, t)
        else c.fillRect(p + d, 0, t, h)
      }
    }
  }
  const folds = c.createLinearGradient(0, 0, w, 0)
  for (let j = 0; j < 5; j++) folds.addColorStop(j / 4, j % 2 ? '#26132960' : '#fff6da20')
  c.fillStyle = folds
  c.fillRect(0, 0, w, h)
}))

function scarves(b: Shop) {
  b.block(0, 1.482, 0, 1.02, 0.027, 0.028, nickel, steel)
  b.block(0, 1.536, 0, 0.321, 0.085, 0.026, porcelain)
  b.stamp(stole, 0, 1.536, 0.016, 0.3, 0.076)
  for (const s of [-1, 1]) {
    b.block(s * 0.486, 0.819, 0, 0.026, 1.313, 0.026, nickel, steel)
    b.block(s * 0.486, 0.139, 0, 0.046, 0.052, 0.652, porcelain)
    for (const z of [-0.281, 0.281]) b.block(s * 0.486, 0.07, z, 0.09, 0.039, 0.09, walnut, solid, 0, 0, side, tube)
  }
  for (let i = 0; i < 6; i++) {
    const hanger = b.at({ x: (i - 2.5) * 0.153, z: 0, yaw: 0.31 })
    const len = 0.793 + i * 7 % 5 * 0.067, bottom = 1.421 - len, tint = i % wool.length
    hanger.block(0, 1.452, 0, 0.01, 0.076, 0.01, brass, steel)
    hanger.block(0, 1.421 - len / 2, 0, 0.136, len, 0.079, wool[tint])
    hanger.stamp(plaids[tint], 0, 1.421 - len / 2, 0.042, 0.136, len)
    for (let j = -4; j <= 4; j++) hanger.block(j * 0.014, bottom - 0.021, 0.026, 0.007, 0.043, 0.009, 0xe0ccad)
  }
}

const bagTag = ticket('バッグ')
function bags(b: Shop, offset: number) {
  b.block(0, 0.309, 0.165, 2.705, 0.57, 0.33, 0xe8e0d5)
  for (const x of [-1.335, 1.335]) b.block(x, 1.288, 0.047, 0.03, 1.53, 0.077, brass, steel)
  for (let row = 0; row < 2; row++) {
    const y = 0.616 + row * 0.73
    b.block(0, y - 0.022, 0.165, 2.711, 0.044, 0.336, porcelain, glaze)
    for (let j = 0; j < 5; j++) {
      const x = (j - 2) * 0.529, k = j + row + offset, h = 0.359 + k % 3 * 0.027
      const fabric = k % fabrics.length
      b.block(x, y + h / 2, 0.173, 0.413, h, 0.172, fabrics[fabric])
      b.block(x, y + h, 0.173, 0.274, 0.382, 0.191, walnut, solid, 0, 0, 0, hoop)
      for (const s of [-1, 1]) {
        b.block(x + s * 0.11, y + h - 0.067, 0.264, 0.031, 0.137, 0.014, walnut)
        b.block(x + s * 0.11, y + h - 0.113, 0.274, 0.02, 0.02, 0.008, brass, steel)
      }
      if (k % 2) b.stamp(pouchPrints[fabric], x, y + 0.108, 0.264, 0.273, 0.173)
      else b.block(x, y + 0.095, 0.263, 0.409, 0.19, 0.012, 0xd9c0a6)
    }
  }
  b.block(0, 2.058, 0.165, 2.712, 0.101, 0.336, porcelain)
  b.stamp(bagTag, 0, 2.058, 0.337, 0.362, 0.091)
}

const cosmetics = [
  ['ネイル', 'NAIL'], ['リップ', 'LIP'], ['アイシャドウ', 'EYE SHADOW'],
  ['チーク', 'CHEEK'], ['フェイスマスク', 'FACE MASK'], ['スキンケア', 'SKIN CARE'],
]
const shelfLabels = cosmetics.map(([jp]) => ticket(jp))
const headers = cosmetics.map(([jp, en], i) =>
  plaque(en, jp, '#effaff', i % 2 ? '#874358' : '#344862', 256, 56))
const sleeves = cosmetics.map(([, en], i) => print(64, 92, (c, w, h) => {
  c.fillStyle = '#fff5e7'
  c.fillRect(0, 0, w, h)
  for (let k = 0; k < 4; k++) {
    c.fillStyle = '#' + shades[(i + k) % shades.length].toString(16)
    c.beginPath()
    c.ellipse(14 + k * 12, 29 + k % 2 * 7, 5, 17, 0.49, 0, 2 * pi)
    c.fill()
  }
  label(c, en, 32, 65, 14, '#553937', 600, 'center', 56)
  c.fillStyle = '#cb9755'
  c.fillRect(17, 78, 30, 2)
}))
const lacquer = [0xa12940, 0xd85c63, 0xea8274, 0xd09080, 0xbf657a, 0x96405f, 0x5b3554, 0xc66b5b]
const cosmeticsBoard = print(480, 80, (c, w, h) => {
  c.fillStyle = '#fff2ed'
  c.fillRect(0, 0, w, h)
  for (let j = 0; j < 8; j++) {
    const x = 14 + (j % 4) * 33 + (j < 4 ? 0 : 350)
    c.fillStyle = '#' + lacquer[j].toString(16)
    c.beginPath()
    c.ellipse(x, 40, 14, 46, 0.43, 0, 2 * pi)
    c.fill()
  }
  label(c, 'MAKE UP', 240, 42, 34, '#63313e', 500, 'center')
})

function makeup(b: Shop) {
  cabinet(b, 1.58, 0.758, 0.782, 3)
  b.block(0, 1.169, -0.361, 1.527, 0.827, 0.044, porcelain)
  b.stamp(cosmeticsBoard, 0, 1.449, -0.336, 1.486, 0.241)
  for (let row = 0; row < 4; row++) {
    const y = 0.81 + row * 0.128, z = 0.282 - row * 0.17
    b.block(0, (0.758 + y) / 2, z, 1.524, y - 0.758, 0.17, row === 2 ? walnut : porcelain, glaze)
    for (const x of [-0.46, 0, 0.46]) b.stamp(shelfLabels[row], x, y - 0.025, z + 0.088, 0.176, 0.044)
    if (row < 2) {
      for (let j = 0; j < 22; j++) {
        const x = (j - 10.5) * 0.068, color = lacquer[Math.floor(j / 3)]
        if (row === 0) {
          b.block(x, y + 0.028, z, 0.048, 0.056, 0.045, color, glaze)
          b.block(x, y + 0.081, z, 0.033, 0.05, 0.033, walnut, glaze, 0, 0, 0, tube)
          b.block(x, y + 0.052, z + 0.023, 0.042, 0.005, 0.003, brass, steel)
        } else {
          b.block(x, y + 0.034, z, 0.039, 0.068, 0.039, walnut, glaze, 0, 0, 0, tube)
          b.block(x, y + 0.079, z, 0.036, 0.022, 0.036, brass, steel, 0, 0, 0, tube)
          b.block(x, y + 0.106, z, 0.026, 0.032, 0.026, color, glaze, 0, 0, 0, tube)
        }
      }
    } else {
      for (let j = 0; j < 10; j++) {
        const x = (j - 4.5) * 0.15
        b.block(x, y + 0.056, z, 0.128, 0.106, 0.024, row === 2 ? 0xd6ae90 : porcelain, glaze, 0, -0.24)
        if (row === 2) {
          for (let k = 0; k < 4; k++) {
            const v = k < 2 ? 1 : -1
            b.block(x + (k % 2 ? 0.028 : -0.028), y + 0.06 + v * 0.022, z + 0.016 - v * 0.005,
              0.051, 0.039, 0.008, shades[(k + j) % 6], solid, 0, -0.24)
          }
        } else b.block(x, y + 0.06, z + 0.016, 0.085, 0.012, 0.085, lacquer[(j + 2) % 8], solid, 0, side - 0.24, 0, tube)
      }
    }
  }
}

function backBar(b: Shop, index: number) {
  b.block(0, 1.071, -0.181, 1.203, 2.087, 0.069, 0xe5e5e2)
  b.block(0, 0.214, 0, 1.187, 0.378, 0.408, porcelain)
  b.block(0, 2.046, 0, 1.202, 0.242, 0.406, porcelain)
  b.stamp(headers[index], 0, 2.046, 0.206, 1.16, 0.207)
  for (const s of [-1, 1]) b.block(s * 0.59, 1.162, 0, 0.023, 1.528, 0.401, nickel, steel)
  for (let row = 0; row < 5; row++) {
    const y = 0.441 + row * 0.294
    b.block(0, y - 0.024, 0.03, 1.16, 0.048, 0.355, 0x535156)
    b.block(0, row === 4 ? 1.919 : y + 0.24, 0.161, 1.15, 0.012, 0.037, 0xdaf3ff, glow)
    for (const x of [-0.373, 0, 0.373]) b.stamp(shelfLabels[index], x, y - 0.024, 0.211, 0.152, 0.04)
    for (let j = 0; j < 13; j++) {
      const x = (j - 6) * 0.086
      const group = Math.floor(j / 4) + row + index, tone = shades[group % 6]
      const h = 0.152 + 0.014 * (group % 5)
      // Alternate cartons with capped flacons. Face the stock up to the shelf edge.
      if ((index + row) % 3) {
        b.block(x, y + h / 2, 0.081, 0.076, h, 0.167, tone, glaze)
        b.stamp(sleeves[index], x, y + h * 0.57, 0.168, 0.065, 0.094)
      } else {
        b.block(x, y + h / 2, 0.115, 0.069, h, 0.069, tone, glaze, 0, 0, 0, tube)
        b.block(x, y + h + 0.016, 0.115, 0.044, 0.032, 0.044, row % 2 ? walnut : porcelain)
      }
    }
  }
}

export function iicot(b: Shop): void {
  glazing(b)
  accessories(b.at(display.left))
  scarves(b.at(display.shawls))
  makeup(b.at(display.right))
  for (const f of display.bags) {
    const s=Math.sign(f.x)
    bags(b.at({x:f.x+s*0.187,z:f.z,yaw:-s*side}),s+1)
  }
  for (let i=0;i<cosmetics.length;i++)
    backBar(b.at({x:(i-2.5)*1.206,z:display.shelves.z,yaw:0}),i)
  const till=b.at(display.till)
  cabinet(till, 1.52, 0.933, 0.646, 3)
  terminal(till, -0.31, 0.933, -0.03, payment)
  till.block(0.44, 0.947, 0.184, 0.247, 0.028, 0.172, walnut, glaze)
  till.block(0.44, 0.961, 0.184, 0.222, 0.004, 0.148, 0x658882)
}
