import * as T from 'three'
import { Batch, canvas, contact, glow, label, random, steel } from '../../../../core/art.ts'
import { inRing, type Point } from '../../../../core/world.ts'
import { umedaFaceMaterial } from '../../signage/index.ts'
import { archPlasterMat } from '../../station/plenumKit.ts'
import { jrPbr } from '../../station/jrPbrPalette.ts'
import { oscRetailPbr } from '../oscSharedArt.ts'
import { columns, demoTables } from './linksLayout.ts'
import { LINKS_2F_CEIL_CUTS } from './linksUpperCore.ts'

const black = 0x242529,
  metal = 0x8f9499,
  snow = 0xf1f2f3
const trim = 0xa31d26
const drum = new T.CylinderGeometry(0.5, 0.5, 1, 16)
const tube = new T.CylinderGeometry(0.5, 0.5, 1, 24).rotateX(Math.PI / 2)
const dial = new T.TorusGeometry(0.439, 0.051, 5, 18)
const body = new T.MeshStandardMaterial({ roughness: 0.54, metalness: 0.14 })
const worktop = new T.MeshStandardMaterial({ roughness: 0.32, emissive: 0x6d6157 })
const optics = new T.MeshStandardMaterial({ metalness: 0.61, roughness: 0.087, emissive: 0x062433 })

function display(type: string, index: number) {
  const mobile = type === 'phone'
  const w = mobile ? 256 : 512,
    h = mobile ? 512 : 320
  const map = canvas(w, h, (c) => {
    const palette = [
      ['#021c3d', '#20b6d6', '#d7f9ff'],
      ['#60062b', '#ed6236', '#fff5e0'],
      ['#18301f', '#328d5d', '#bcd6a5'],
    ][index]
    c.fillStyle = palette[0]
    c.fillRect(0, 0, w, h)
    for (let i = -1; i < 5; i++) {
      c.fillStyle = palette[(i + 3) % 3]
      c.beginPath()
      c.moveTo(0, h * (0.17 + i * 0.15))
      c.bezierCurveTo(w * 0.44, h * (0.93 + i * 0.1), w * 0.72, h * (i * 0.19), w, h * (0.23 + i * 0.13))
      c.lineTo(w, h)
      c.lineTo(0, h)
      c.fill()
    }
    if (mobile) {
      c.fillStyle = '#fff9'
      for (let j = 0; j < 4; j++) c.fillRect(26 + j * 57, h - 67, 36, 36)
      c.fillStyle = '#171719'
      c.fillRect(w / 2 - 34, 5, 68, 11)
    } else {
      c.fillStyle = '#fff8'
      c.fillRect(0, h - 24, w, 24)
      for (let j = 0; j < 10; j++) {
        c.fillStyle = palette[j % 3]
        c.fillRect(128 + j * 26, h - 20, 16, 16)
      }
    }
  })
  return new T.MeshBasicMaterial({ map, color: new T.Color(1.66, 1.63, 1.65) })
}

function lens(b: Batch, x: number, y: number, z: number, side: number, zoom: boolean, color: number) {
  const length = zoom ? 0.237 : 0.135,
    face = z + side * length
  b.block(x, y, z + side * length * 0.5, 0.124, 0.124, length, color, body, 0, 0, 0, tube)
  for (const off of [0.091, 0.294, 0.706, 0.82, 0.988]) {
    const d = off > 0.75 ? 0.132 : 0.129
    b.block(
      x,
      y,
      z + side * length * off,
      d,
      d,
      off === 0.294 ? 0.034 : 0.007,
      off === 0.82 ? 0xb84a35 : color === black ? 0x404145 : metal,
      body,
      0,
      0,
      0,
      tube,
    )
  }
  b.block(x, y, face + side * 0.004, 0.117, 0.117, 0.007, 0x192931, optics, 0, 0, 0, tube)
  b.block(x, y, face + side * 0.008, 0.103, 0.103, 0.019, 0x292a2d, body, 0, 0, 0, dial)
  b.block(x - 0.014, y + 0.022, face + side * 0.009, 0.031, 0.014, 0.005, 0x6e92b0, optics, 0, 0, 0, tube)
}

function camera(b: Batch, x: number, y: number, z: number, i: number) {
  const sign = i % 4 === 2 ? -1 : 1
  const finish = i % 5 ? black : 0xcdcfcc
  b.block(x, y + 0.074, z, 0.222, 0.134, 0.091, finish, body)
  b.block(x + 0.085 * sign, y + 0.081, z + 0.025 * sign, 0.061, 0.134, 0.126, 0x27272b, body)
  b.block(x - 0.011 * sign, y + 0.15, z, 0.083, 0.044, 0.082, black, body)
  b.block(x - 0.011 * sign, y + 0.173, z, 0.046, 0.009, 0.055, metal, steel)
  b.block(x - 0.079 * sign, y + 0.149, z, 0.037, 0.021, 0.037, 0x4b4c4b, steel, 0, 0, 0, drum)
  b.block(x + 0.081 * sign, y + 0.152, z + 0.052 * sign, 0.031, 0.017, 0.031, 0xdbdcd9, steel, 0, 0, 0, drum)
  b.block(x - 0.009, y + 0.074, z - 0.047 * sign, 0.137, 0.091, 0.011, 0x1c3148, optics)
  b.block(x + 0.083, y + 0.081, z - 0.057 * sign, 0.022, 0.022, 0.008, 0x747875, steel, 0, 0, 0, tube)
  lens(b, x - 0.014 * sign, y + 0.073, z + sign * 0.047, sign, i % 3 === 0, i % 6 === 0 ? snow : black)
}

function tableCard(title: string) {
  const map = canvas(1024, 228, (c) => {
    c.fillStyle = '#af1623'
    c.fillRect(0, 0, 1024, 228)
    c.fillStyle = '#fff'
    c.fillRect(23, 18, 978, 190)
    label(c, title, 504, 115, 92, '#252426', 720, 'center', 922)
  })
  return new T.MeshBasicMaterial({ map })
}

function sample(
  b: Batch,
  stock: Batch,
  x: number,
  y: number,
  z: number,
  side: number,
  i: number,
  map: T.Material,
  phone: boolean,
) {
  const a = side < 0 ? Math.PI : 0
  if (phone) {
    stock.block(x, y + 0.036, z, 0.112, 0.065, 0.12, snow, body)
    stock.block(x, y + 0.091, z - 0.011 * side, 0.03, 0.126, 0.03, metal, steel)
    stock.block(x, y + 0.166, z, 0.121, 0.246, 0.014, black, steel, a, -0.24)
    stock.block(x, y + 0.168, z + 0.0079 * side, 0.108, 0.226, 1, 0xffffff, map, a, -0.24, 0, newPhoneFace)
  } else {
    b.block(x, y + 0.016, z, 0.391, 0.031, 0.257, i % 3 ? metal : black, steel)
    stock.block(x, y + 0.036, z - 0.017 * side, 0.364, 0.011, 0.149, 0x262629, body)
    for (let j = -3; j <= 3; j++)
      stock.block(x + 0.042 * j, y + 0.039, z - 0.019 * side, 0.002, 0.003, 0.14, 0xb0ada8)
    stock.block(x, y + 0.037, z + 0.085 * side, 0.128, 0.005, 0.052, 0xd5d9d8, steel)
    stock.block(x, y + 0.145, z - 0.143 * side, 0.394, 0.249, 0.021, black, steel, a, -0.14)
    stock.block(x, y + 0.147, z - 0.13 * side, 0.367, 0.221, 1, 0xffffff, map, a, -0.14, 0, newPhoneFace)
  }
}
const newPhoneFace = new T.PlaneGeometry()

export function electronics(group: T.Group, y: number) {
  const b = new Batch(group),
    goods = new Batch(group),
    rng = random(1019 + 100 * y)
  const type = y === 0 ? 'phone' : y > 0 ? 'camera' : 'computer'
  const mobile = y === 0
  const monitors = y === 6 ? [] : [0, 1, 2].map((i) => display(type, i))
  const height = y < 0 ? 4.064 : 5.19
  const section =
    y > 0
      ? ['デジタル一眼', '交換レンズ', 'ミラーレスカメラ', '写真用品']
      : mobile
        ? ['スマートフォン', 'スマホアクセサリー', '携帯電話', 'モバイルバッテリー']
        : ['ノートパソコン', 'タブレット', 'パソコン周辺機器', 'パソコンサプライ']
  const cards = section.map(tableCard)
  const pbr = oscRetailPbr()
  const jr = jrPbr()
  const plaster = archPlasterMat()
  const colH = y < 0 ? 4.29 : 5.35
  const ceilingY = y + colH
  const floor = y > 0 ? '2F' : mobile ? '1F' : 'B1'
  for (const [j, { x, z, w }] of demoTables.filter((a) => a.y === y).entries()) {
    const code = (Math.floor(j / 4) + Math.round((z + 141.46) / 10) + 4) % 4
    const h = y + 0.98
    b.block(x, y + 0.43, z, w - 0.151, 0.84, 1.35, 0xeeece8, plaster)
    b.block(x, y + 0.118, z, w - 0.033, 0.187, 1.398, 0xffffff, pbr.darkCharcoalFrame)
    b.block(x, y + 0.855, z, w, 0.127, 1.387, trim, jr.paintedSteel)
    b.block(x, h - 0.056, z, w, 0.112, 1.406, snow, worktop)
    b.block(x, h - 0.005, z, w - 0.223, 0.049, 0.129, 0xffffff, pbr.brushedAluminum)
    for (const side of [-1, 1]) {
      const a = side > 0 ? 0 : Math.PI
      b.block(x, h - 0.033, z + side * 0.695, w - 0.081, 0.048, 0.022, 0xfff3dd, glow)
      b.wall(x, y + 0.613, z + side * 0.681, 1.834, 0.399, a, cards[code])
      for (let k = -3; k <= 3; k++) {
        b.block(x + (k * w) / 8, y + 0.471, z + side * 0.677, 0.03, 0.668, 0.015, 0x6a6c70, steel)
      }
    }
    const n = Math.floor(w / (mobile ? 0.438 : 0.534)),
      pitch = (w - 0.53) / n
    for (let i = 0; i < n; i++) {
      const u = x + (i + 0.5 - n / 2) * pitch,
        v = z + (i % 2 ? 0.152 : -0.152)
      const side = i % 2 === 0 ? 1 : -1
      const card = z + side * 0.512
      goods.block(u, h + 0.051, card, 0.297, 0.092, 0.043, 0xeee7d5, body, 0, -0.36 * side)
      goods.block(u, h + 0.065, card + side * 0.029, 0.265, 0.013, 0.014, i % 3 ? trim : black)
      goods.block(u, h + 0.044, card + side * 0.036, 0.104, 0.016, 0.011, black)
      if (type === 'camera') {
        if (code === 1 || i % 6 === 5) {
          const H = 0.154 + rng() * 0.258
          goods.block(u, h + H * 0.5, v, 0.148, H, 0.148, black, body, 0, 0, 0, drum)
          for (const k of [0.15, 0.6, 0.76, 1]) {
            goods.block(
              u,
              h + H * k,
              v,
              0.151,
              0.012,
              0.151,
              k === 0.76 ? trim : 0x545657,
              steel,
              0,
              0,
              0,
              drum,
            )
          }
        } else camera(goods, u, h + 0.025, v, i + j)
      } else sample(b, goods, u, h + 0.019, v, side, i, monitors[(j + i) % 3], mobile)
      goods.pipe(u, h + 0.022, z, u + 0.083, h + 0.107, v, 0.011, 0xc1c1bd)
    }
    if (j % 4 === 1 || j % 4 === 3) {
      for (const side of [-1, 1]) {
        b.pipe(x + side * 1.326, y + 2.976, z, x + side * 1.326, y + height, z, 0.032, black, steel)
        b.wall(x, y + 2.89, z + side * 0.069, 3.891, 0.842, side === 1 ? 0 : Math.PI, cards[code])
      }
      b.block(x, y + 2.892, z, 3.971, 0.976, 0.124, trim, steel)
    }
    contact(b, x, y + 0.011, z, w + 1.87, 2.91)
  }
  const finish = umedaFaceMaterial(
    { jp: 'ヨドバシカメラ', en: 'マルチメディア梅田', floor },
    0.879,
    0.336,
    'links',
    `Yodobashi column ${floor}`,
  )
  for (const [x, z] of columns) {
    b.block(x, y + colH / 2, z, 0.946, colH, 0.947, 0xf2eee6, plaster)
    for (const h of [0.16, 1.457, 2.11, height - 0.57])
      b.block(x, y + h, z, 0.967, 0.141, 0.966, h < 1 ? 0xffffff : trim, h < 1 ? pbr.brushedAluminum : jr.paintedSteel)
    for (const d of [-1, 1]) b.wall(x, y + 1.788, z + 0.478 * d, 0.879, 0.336, d > 0 ? 0 : Math.PI, finish)
    contact(b, x, y + 0.012, z, 2.84, 2.84)
  }
  const beamTop = y + height + 0.094
  const hangerH = Math.max(0.02, ceilingY - beamTop)
  for (let x = 85.21; x < 183; x += 3.61) {
    for (let z = -175; z < -127; z += 7.6) {
      if (y < 0 && x > 173 && z > -155) continue
      if (
        (y === 0 && x > 138 && x < 148 && z > -158) ||
        (y === 0 && x > 181.5 && z > -171 && z < -149.5) ||
        (y === -6 && x > 180 && z < -164)
      )
        continue
      if (
        y === 6 &&
        LINKS_2F_CEIL_CUTS.some((cut) =>
          [-3.85, -1.9, 0, 1.9, 3.85].some((dz) => inRing(cut as Point[], x, z + dz)),
        )
      )
        continue
      b.block(x, y + height, z, 0.294, 0.188, 7.6, 0xe8eaee, pbr.brushedAluminum)
      if (hangerH > 0.03) {
        for (const dz of [-2.8, 2.8]) {
          b.block(x, beamTop + hangerH * 0.5, z + dz, 0.044, hangerH, 0.044, 0xffffff, pbr.darkCharcoalFrame)
        }
      }
      for (const d of [-1, 1])
        b.block(x + d * 0.071, y + height - 0.111, z, 0.091, 0.042, 7.24, 0xf5f6ff, glow)
    }
  }
  b.finish(97)
  goods.finish(42)
}
