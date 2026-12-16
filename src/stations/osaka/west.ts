import { barchicaArt } from './barchica.ts'
import { marubiruFence, westSide, jamb, type Frontage } from './westLayout.ts'
import { westArt } from './westArt.ts'
import { inogateArt } from './inogate.ts'
import * as T from 'three'
import { Batch, board, canvas, dark, glass, glow, label, random, solid, steel, warm } from '../../core/art.ts'
import { localPoint, type Pos, type Point } from '../../core/world.ts'
import { buildings } from './world.ts'
import { wallRuns } from './office.ts'
import { jpTower, kitte } from './kitte.ts'

function showcase(i: number) {
  const rng = random(1996 + i)
  const map = canvas(768, 896, (c) => {
    const bg = ['#927554', '#515055', '#95634c', '#353f43'][i]
    const grad = c.createLinearGradient(0, 0, 0, 896)
    grad.addColorStop(0, '#282728')
    grad.addColorStop(0.24, bg)
    grad.addColorStop(0.76, bg)
    grad.addColorStop(1, '#d3b993')
    c.fillStyle = grad
    c.fillRect(0, 0, 768, 896)
    for (let j = 0; j < 15; j++) {
      c.fillStyle = 'rgba(20,17,16,' + 0.19 * rng() + ')'
      c.fillRect(j * 53, 56, 51, 687)
    }
    for (const d of [-1, 1]) {
      const x = 384 + d * 189
      const light = c.createRadialGradient(x, 174, 0, x, 190, 325)
      light.addColorStop(0, '#ffefbcbd')
      light.addColorStop(0.88, '#ffd79e00')
      c.fillStyle = light
      c.fillRect(x - 283, 0, 569, 704)
      c.fillStyle = '#fff7e3'
      c.fillRect(x - 28, 85, 56, 12)
      c.fillStyle = '#4d3b27'
      c.fillRect(x - 172, 393, 342, 6)
      c.fillRect(x - 172, 609, 342, 6)
      for (let k = 0; k < 6; k++) {
        const u = x + ((k % 3) - 1) * 96,
          v = 386 + 216 * (k >= 3 ? 1 : 0)
        const h = 51 + rng() * 64
        c.strokeStyle = '#583b2b'
        c.lineWidth = 7
        c.beginPath()
        c.arc(u, v - h, 21, Math.PI, 2 * Math.PI)
        c.stroke()
        c.fillStyle = ['#342a2f', '#ebc9a1', '#6c2d27', '#614d3f', '#1f2c33'][Math.floor(rng() * 5)]
        c.fillRect(u - 36, v - h, 72, h)
        c.fillStyle = '#dbc07a'
        c.fillRect(u - 6, v - h + 15, 12, 11)
      }
    }
    c.fillStyle = '#b89568'
    c.fillRect(48, 722, 672, 55)
    c.fillStyle = '#ffdf9f'
    c.fillRect(48, 718, 672, 4)
  })
  return new T.MeshBasicMaterial({ map, side: T.DoubleSide })
}
function streetDoors(g: T.Group, record: Frontage, panes: T.Material[]) {
  const [id, shop, sign, bg, ink, hue] = record
  const site = buildings.find((a) => a.id.startsWith('bldg_' + id))!
  const b = new Batch(g)
  const lettering = board(shop, sign, bg, ink)
  const flagship = id === '7db6a1f4',
    old = shop.startsWith('大阪駅前')
  const h = old ? 4.29 : 5.47
  let names = 0
  wallRuns(site.ring, (x, z, yaw, len) => {
    if (len < 1.5) return
    const at = (t: number, v: number) => localPoint(x, z, yaw, t, v)
    const strip = (
      t: number,
      y: number,
      v: number,
      w: number,
      H: number,
      d: number,
      tint: number,
      m: T.Material = solid,
    ) => {
      const [a, c] = at(t, v)
      b.block(a, y, c, w, H, d, tint, m, yaw)
    }
    strip(0, 0.15, 0.05, len, 0.36, 0.24, 0x565154, steel)
    strip(0, h + 0.32, 0.08, len, 0.97, 0.37, hue, steel)
    strip(0, h - 0.11, 0.48, len, 0.17, 1.15, 0xe1d8c5, steel)
    strip(0, h - 0.21, 0.94, len, 0.061, 0.14, 0xfff0d1, glow)
    const count = Math.max(1, Math.ceil(len / 4.8)),
      width = len / count
    for (let j = 0; j < count; j++) {
      const t = width * (j + 0.5 - count / 2)
      strip(t, h / 2, 0.02, width - 0.09, h - 0.24, 0.15, 0x1a2229)
      const [a, c] = at(t, 0.113)
      b.wall(a, h * 0.52, c, width - 0.21, h - 0.4, yaw, panes[(j + Math.round(Math.abs(z))) % panes.length])
      strip(t, h / 2, 0.154, width - 0.29, h - 0.21, 0.048, hue, glass)
      strip(t - width / 2, h * 0.5, 0.143, 0.23, h, 0.27, old ? 0xb9b8ae : 0x514639, steel)
      for (const u of [-0.25, 0, 0.25])
        strip(t + u * width, h * 0.5, 0.17, 0.049, h - 0.23, 0.063, 0x4d4b45, steel)
      strip(t, h * 0.57, 0.18, width, 0.075, 0.083, 0xd4bf93, steel)
      if (j % 3 === 0 && !old) {
        strip(t - width / 2, 2.86, 0.29, 0.12, 1.7, 0.111, 0xffd59a, glow)
        strip(t, h * 1.31, 0.16, width - 0.08, h * 0.43, 0.15, hue, steel)
        for (let i = 0; i < 9; i++)
          strip(t + width * (i / 9 - 0.45), h * 1.31, 0.291, 0.046, h * 0.426, 0.083, 0xc3b195, steel)
      }
    }
    if (len < 11) return
    const w = Math.min(len - 1, old ? 7.6 : 10.3)
    strip(0, h - 0.43, 0.24, w + 0.3, 1.65, 0.31, 0x312c2d, steel)
    const [a, c] = at(0, 0.407)
    const m =
      flagship && names < 2
        ? board(names === 0 ? 'GUCCI' : 'TIFFANY & CO.', '', names === 0 ? '#302c2c' : '#2f847d')
        : lettering
    b.wall(a, h - 0.43, c, w, 1.56, yaw, m)
    names++
    for (const side of [-1, 1]) {
      strip(jamb.offset * side, 1.57, jamb.at, jamb.width, jamb.height, jamb.depth, hue, steel)
      strip(0.12 * side, 1.28, 0.284, 0.07, 0.83, 0.07, 0xbd9665, steel)
    }
    strip(0, 3.21, 1.1, 6.21, 0.2, 2.29, 0x4d5158, steel)
    strip(0, 3.1, 2.1, 5.85, 0.055, 0.29, warm, glow)
  })
  b.finish()
}
function worksite(g: T.Group) {
  const b = new Batch(g)
  const poster = board('大阪マルビル 建替工事', 'OSAKA MARUBIRU', '#22383c', '#e3e9da')
  const plans = canvas(768, 536, (c) => {
    c.fillStyle = '#f8f7ef'
    c.fillRect(0, 0, 768, 536)
    label(c, '建築計画のお知らせ', 384, 56, 48, '#232728', 650, 'center')
    const a = ['建築物の名称', '地名地番', '主要用途', '着工時期']
    const v = ['大阪マルビル', '大阪市北区梅田 1丁目', 'ホテル ・ オフィス ・ ホール', '2026 年 12 月']
    c.strokeStyle = '#3d4041'
    c.lineWidth = 2
    for (let i = 0; i < a.length; i++) {
      c.strokeRect(43, 111 + i * 89, 682, 89)
      c.strokeRect(43, 111 + i * 89, 194, 89)
      label(c, a[i], 54, 155 + i * 89, 25, '#2d3033', 550, 'left', 171)
      label(c, v[i], 255, 155 + i * 89, 29, '#212630', 550, 'left', 450)
    }
  })
  const paper = new T.MeshBasicMaterial({ map: plans })
  wallRuns(marubiruFence, (x, z, angle, length) => {
    b.block(x, 1.61, z, length + 0.1, 3.26, 0.09, 0xd7dddb, steel, angle)
    b.block(x, 0.25, z, length, 0.37, 0.12, 0x385662, steel, angle)
    b.block(x, 3.19, z, length + 0.03, 0.165, 0.14, 0x73858e, steel, angle)
    const n = Math.ceil(length / 1.21)
    for (let i = 0; i < n; i++) {
      const [u, v] = localPoint(x, z, angle, length * (i / n - 0.5), 0.045)
      b.block(u, 1.61, v, 0.021, 3.06, 0.033, 0x899295, steel, angle)
      if (i % 5 === 0) {
        b.block(u, 3.36, v, 0.33, 0.17, 0.21, dark, steel, angle)
        b.block(u, 3.24, v, 0.296, 0.049, 0.199, warm, glow, angle)
      }
    }
    if (length > 10 || (z < 265 && length > 8)) {
      const [u, v] = localPoint(x, z, angle, 0, 0.074)
      b.wall(u, 1.87, v, 6.75, 1.4, angle, poster)
      const [a, d] = localPoint(x, z, angle, 4.29, 0.087)
      b.wall(a, 1.58, d, 1.53, 1.1, angle, paper)
    }
  })
  // Early foundation work only. Do not put the demolished cylinder or a
  // finished proposed hotel back on the 2026 site.
  for (let k = 0; k < 3; k++) {
    const x = -80 + 10 * k,
      z = 294 - 8 * k
    b.block(x, 1.73, z, 7.11, 3.21, 4.03, 0xb8c5c7)
    for (let i = -2; i <= 2; i++) b.block(x + i, 2, z - 2.03, 0.85, 1.15, 0.13, 0x466173)
    b.block(x, 3.49, z, 7.35, 0.21, 4.31, 0x4e626e)
  }
  for (const [x, z] of [
    [-64, 288],
    [-86, 303],
  ]) {
    b.block(x, 0.62, z, 4.7, 1.35, 6.21, 0x4a4c49)
    b.block(x, 1.92, z, 3.92, 1.44, 5.63, 0xf1b133)
    b.block(x + 1.01, 3.11, z + 1.38, 1.48, 1.67, 1.86, 0x40616a, steel)
    for (const s of [-1, 1]) b.pipe(x + s * 0.44, 1.47, z, x + s * 0.44, 18.43, z, 0.21, 0xf6aa3d)
    for (let i = 0; i < 16; i++) b.pipe(x - 0.46, 2.4 + i, z, x + 0.46, 2.4 + i, z, 0.11, 0x534d3b)
    b.pipe(x, 17.6, z, x, 21.31, z - 2.1, 0.34, 0xe5a124)
    b.pipe(x, 21.31, z - 2.1, x, 5, z - 2.1, 0.094, 0x454454)
  }
  b.finish()
}

export function westDistrict(scene: T.Scene) {
  const groups: { g: T.Group; x: number; z: number; r: number; low: number; high: number }[] = []
  function region(name: string, x: number, z: number, r: number, low = -1, high = 40) {
    const g = new T.Group()
    g.name = name
    scene.add(g)
    groups.push({ g, x, z, r, low, high })
    return g
  }
  jpTower(region('JP Tower Osaka', -248, 88, 1050))
  kitte(region('KITTE Atrium', -233, 79, 161, -1, 25))
  const inogate = inogateArt(scene)
  const art = westArt(scene)
  const dining = barchicaArt(scene)
  worksite(region('Marubiru worksite', -70, 290, 208))
  const windows = [0, 1, 2, 3].map(showcase)
  for (const [index, site] of westSide.entries()) {
    const b = buildings.find((b) => b.id.startsWith('bldg_' + site[0]))!
    const name =
      index === 0 ? 'HERBIS ENT' : index === 1 ? 'HERBIS OSAKA' : index === 5 ? 'Hilton Plaza' : site[1]
    const g = region(name, (b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2, 236)
    streetDoors(g, site, windows)
  }
  return (time: number, p: Pos) => {
    art(time, p)
    dining(p)
    inogate(p)
    for (const { g, x, z, r, low, high } of groups) {
      g.visible = p.y >= low && p.y <= high && (x - p.x) ** 2 + (z - p.z) ** 2 < r * r
    }
  }
}
