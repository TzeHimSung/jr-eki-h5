import * as T from 'three'
import { canvas, glow, label, random, steel } from '../../../core/art.ts'
import type { Pos } from '../../../core/world.ts'
import { print, Shop } from '../districts/interiors/interiorArt.ts'
import { localMinutes } from '../rail/rail.ts'
import { drawArrow, JR } from '../signage/index.ts'
import { jrPbr } from './jrPbrPalette.ts'
import { ARCH_GLASS_COLOR, archGlass } from './portalKit.ts'
import { hokurikuPanel, tabidachi } from './tabidachiLayout.ts'

const brass = 0xaf8963
const silver = 0xc2c7c3
const ink = 0x272629

// South Gate to the JR concourse: left and right are relative to a
// passenger facing north. The pit behind the bell is not a stair entrance.
const directions = print(1536, 174, (c, w, h) => {
  c.fillStyle = JR.darkBg
  c.fillRect(0, 0, w, h)
  for (const [i, [jp, en, gate, sub, arrow]] of ([
    ['中央北口', 'Central North Gate', 'JR線（桜橋口）', 'JR Lines / Sakurabashi Gate', 'left'],
    ['ルクア・ルクア イーレ', 'LUCUA / LUCUA 1100', 'JR線（中央口）', 'JR Lines / Central Gate', 'up'],
    ['お手洗', 'Restrooms', 'JR線（御堂筋口・南口）', 'JR Lines / Midosuji & South Gates', 'right'],
  ] as const).entries()) {
    const x = i * w / 3
    c.fillStyle = i === 0 ? JR.exitBg : '#f2f4f5'
    c.fillRect(x, 0, w / 3 - 2, 85)
    drawArrow(c, x + 47, 42, 49, 'up', JR.exitInk)
    label(c, jp, x + 92, 27, 36, JR.exitInk, 740, 'left', 392)
    label(c, en, x + 92, 63, 23, JR.exitInk, 600, 'left', 392)
    drawArrow(c, x + 47, 128, 45, arrow, '#fffef5')
    label(c, gate, x + 92, 111, 33, '#fffef5', 690, 'left', 398)
    label(c, sub, x + 92, 148, 22, '#dbedff', 520, 'left', 398)
  }
})

// An original embossed skyline, rail viaduct and river on the inclined
// soffit. The relief's height is compressed to retain the gameplay headroom.
const relief = print(1536, 228, (c, w, h) => {
  const rng = random(1874)
  const tone = c.createLinearGradient(0, 0, 0, h)
  tone.addColorStop(0, '#66472f')
  tone.addColorStop(0.48, '#a58155')
  tone.addColorStop(1, '#604128')
  c.fillStyle = tone
  c.fillRect(0, 0, w, h)
  for (let i = 0; i < 14000; i++) {
    c.fillStyle = i % 2 ? '#ffedbb29' : '#180e0329'
    c.fillRect(w * rng(), h * rng(), 1.5, 1.5)
  }
  c.shadowColor = '#321d0c'
  c.shadowBlur = 3
  c.shadowOffsetY = 4
  const gold = '#e6c691'
  function panel(x: number, y: number, width: number, height: number, color = gold) {
    c.fillStyle = color
    c.fillRect(x, y, width, height)
    c.fillStyle = '#fff3cb'
    c.fillRect(x, y, width, 1.5)
  }
  for (let x = 4; x < w; x += 41 + rng() * 12) {
    const height = 36 + rng() * 80
    if (Math.abs(x - w / 2) < 145) continue
    panel(x, 151 - height, 32, height, '#bc935f')
    for (let y = 158 - height; y < 129; y += 18)
      for (let j = 0; j < 3; j++) panel(x + 4 + j * 9, y, 5, 8)
  }
  for (let level = 0; level < 4; level++) {
    const dx = 123 - 22 * level, y = 120 - 25 * level
    panel(768 - dx, y, dx * 2, 22)
    c.fillStyle = '#72472b'
    c.beginPath()
    c.moveTo(753 - dx, y + 3)
    c.quadraticCurveTo(766 - dx, y + 13, 768, y - 26)
    c.quadraticCurveTo(770 + dx, y + 13, 783 + dx, y + 3)
    c.closePath()
    c.fill()
  }
  panel(0, 149, w, 8)
  c.strokeStyle = gold
  c.lineWidth = 7
  for (let x = 48; x < w; x += 96) {
    c.beginPath()
    c.arc(x, 205, 43, Math.PI, Math.PI * 2)
    c.stroke()
  }
  for (let y = 194; y <= 215; y += 9) {
    c.beginPath()
    for (let x = 0; x <= w; x += 6) c.lineTo(x, y + 8 * Math.sin(x * 0.046 + y * 0.12))
    c.lineWidth = 3
    c.stroke()
  }
})

function portal(b: Shop) {
  const { frame, rail } = tabidachi
  const width = frame.u * 2 + frame.w
  for (const s of [-1, 1]) {
    const x = s * frame.u
    b.block(x, frame.h / 2, frame.v, frame.w, frame.h, frame.d, brass, steel)
    for (const y of [0.17, 1.11, 2.08, 3.01])
      b.block(x, y, frame.v, frame.w + 0.005, 0.012, frame.d + 0.005, ink, jrPbr().paintedSteel)
    b.pipe(s * rail.u - rail.w / 2, 0.85, rail.v, s * rail.u + rail.w / 2, 0.85, rail.v, 0.071, silver, steel)
    for (const offset of [-1.68, 0, 1.68]) {
      b.round(s * rail.u + offset, 0.426, rail.v, 0.046, 0.85, silver, steel)
    }
  }
  b.block(0, frame.h - 0.11, plinthCentre, width, 0.22, 1.29, brass, steel)
  for (const s of [-1, 1]) {
    b.round(s * 0.32, 3.174, plinthCentre + 0.26, 0.067, 0.018, 0xfff7d8, glow)
    b.block(s * 3.068, 3.31, 2.19, 0.036, 0.295, 0.042, ink, steel)
  }
  b.block(0, 2.862, 2.19, 6.9, 0.804, 0.109, ink, steel)
  b.stamp(directions, 0, 2.862, 2.249, 6.8, 0.76)
  const back = print(1080, 110, (c, w, h) => {
    c.fillStyle = JR.exitBg
    c.fillRect(0, 0, w, h)
    drawArrow(c, 70, 55, 61, 'up', JR.exitInk)
    label(c, '中央南口・大丸梅田店・ホテルグランヴィア大阪', 581, 34, 46, JR.exitInk, 760, 'center', 925)
    label(c, 'Central South Exit / Daimaru Umeda / Hotel Granvia Osaka', 581, 83, 29, JR.exitInk, 590, 'center', 925)
  })
  b.stamp(back, 0, 2.862, 2.131, 6.8, 0.74, Math.PI)
  const pitch = 1.355
  b.block(0, 3.347, 3.17, width, 1.488, 0.057, brass, steel, 0, pitch)
  b.stamp(relief, 0, 3.315, 3.177, width - 0.05, 1.46, 0, pitch)
}

const plinthCentre = tabidachi.plinth.v

function benches(b: Shop) {
  const { bench, frame } = tabidachi
  const hm = jrPbr().honedMarble
  const stone = new T.MeshStandardMaterial({
    roughness: 0.34,
    normalMap: hm.normalMap,
    normalScale: new T.Vector2(0.22, 0.22),
    roughnessMap: hm.roughnessMap,
    aoMap: hm.aoMap,
    aoMapIntensity: 0.35,
    side: T.FrontSide,
    map: canvas(384, 192, (c) => {
      const rng = random(328)
      c.fillStyle = '#594431'
      c.fillRect(0, 0, 384, 192)
      for (let i = 0; i < 230; i++) {
        c.strokeStyle = i % 3 ? '#e4d2af80' : '#251a13aa'
        c.lineWidth = 0.3 + rng()
        let y = rng() * 192
        const x = rng() * 410 - 33, slope = rng() * 3 - 1.5
        c.beginPath()
        for (let j = 0; j < 42; j++) {
          c.lineTo(x + j * 2, y)
          y += slope * 2 + 4 * rng() - 2
        }
        c.stroke()
      }
    }),
  })
  b.block(0, 0.023, 1.09, 2 * frame.u + frame.w, 0.012, 2.06, 0x908a84, jrPbr().flamedGranite)
  for (const x of bench.centres) {
    const { w, d, h, v } = bench
    b.block(x, 0.075, v, w - 0.086, 0.129, d - 0.082, ink, jrPbr().paintedSteel)
    b.block(x, (h + 0.134) / 2, v, w, h - 0.134, d, 0xffffff, stone)
    for (const y of [0.138, h - 0.008]) b.block(x, y, v, w + 0.003, 0.011, d + 0.003, silver, steel)
    for (const s of [-1, 1])
      b.block(x + s * (w / 2 - 0.005), (h + 0.134) / 2, v, 0.011, h - 0.134, d + 0.003, silver, steel)
  }
  const plate = print(288, 288, (c, w, h) => {
    c.fillStyle = '#928e83'
    c.fillRect(0, 0, w, h)
    c.strokeStyle = '#dedad1'
    c.lineWidth = 2
    c.strokeRect(7, 7, w - 14, h - 14)
    c.translate(w / 2, h / 2)
    for (let i = 0; i < 4; i++) {
      label(c, '旅立ちの広場', 0, -111, 22, '#f4efe3', 540, 'center', 156)
      label(c, 'TABIDACHI PLAZA', 0, -75, 12, '#fff5df', 530, 'center', 116)
      c.rotate(Math.PI / 2)
    }
    label(c, '1874', 0, 0, 31, '#fff5df', 530, 'center', 96)
  })
  b.stamp(plate, 0, 0.026, 3.89, 0.64, 0.64, 0, -Math.PI / 2)
}

function stackedGlass() {
  const map = canvas(192, 512, (c) => {
    const rng = random(32819)
    for (let y = 0; y < 512; y += 4) {
      const v = Math.round(78 + 74 * rng())
      c.fillStyle = 'rgb(19,' + v + ',' + (v - 1) + ')'
      c.fillRect(0, y, 192, 4)
      c.fillStyle = '#b7f7df88'
      c.fillRect(0, y, 192, 0.9)
      for (let x = 0; x < 192; x += 3) {
        c.fillStyle = rng() < 0.6 ? '#052b4847' : '#dcfff480'
        c.fillRect(x, y + rng() * 2, 3 + rng() * 5, 0.25 + rng())
      }
    }
  })
  const light = new T.MeshBasicMaterial({ map, toneMapped: false })
  light.name = 'Tabidachi laminated light'
  return light
}

function bell(b: Shop, light: T.MeshBasicMaterial) {
  const { w, d, v } = tabidachi.plinth
  b.block(0, 0.09, v, w, 0.173, d, ink, steel)
  b.block(0, 0.184, v, w - 0.071, 0.021, d - 0.071, silver, steel)
  // The glass case is separate from the broken column inside. Leave the
  // underside of the bell hollow: the historical signal has no clapper.
  const span = 1.028, top = 3.18
  for (const s of [-1, 1]) {
    b.block(0, (top + 0.19) / 2, v + s * span / 2, span, top - 0.19, 0.012, ARCH_GLASS_COLOR, archGlass())
    b.block(s * span / 2, (top + 0.19) / 2, v, 0.012, top - 0.19, span, ARCH_GLASS_COLOR, archGlass())
    for (const a of [-1, 1])
      b.block(a * span / 2, (top + 0.19) / 2, v + s * span / 2, 0.021, top - 0.19, 0.021, silver, steel)
  }
  for (const [low, high] of [[0.303, 1.895], [2.663, top]]) {
    b.block(0, (high + low) / 2, v, 0.382, high - low, 0.382, 0xffffff, light)
    for (const y of [low, high])
      b.block(0, y, v, 0.409, 0.02, 0.409, 0xc9fff2, glow)
  }
  const base = new T.CylinderGeometry(0.295, 0.595, 0.115, 4).rotateY(Math.PI / 4)
  b.block(0, 0.248, v, 1, 1, 1, silver, steel, 0, 0, 0, base)
  b.block(0, 2.572, v, 0.097, 0.169, 0.124, silver, steel)
  b.round(0, 2.486, v, 0.128, 0.059, brass, steel)
  const profile = [
    [0, 0.328], [0.104, 0.306], [0.121, 0.271], [0.147, 0.091], [0.194, 0.019],
    [0.209, 0], [0.239, 0], [0.237, 0.041], [0.22, 0.081], [0.223, 0.087],
    [0.218, 0.096], [0.203, 0.102], [0.195, 0.128], [0.2, 0.14], [0.19, 0.149],
    [0.165, 0.186], [0.149, 0.246], [0.142, 0.332], [0.129, 0.358], [0.09, 0.383], [0, 0.407],
  ]
  const shell = new T.LatheGeometry(profile.map(([r, y]) => new T.Vector2(r, y)), 48)
  const brassFinish = new T.MeshStandardMaterial({ roughness: 0.28, metalness: 0.62, side: T.FrontSide })
  b.block(0, 2.055, v, 1, 1, 1, 0xe6d49f, brassFinish, 0, 0, 0, shell)
  const inscription = print(272, 108, (c, w) => {
    label(c, '旅立ちの鐘', w / 2, 29, 36, '#f7f7ed', 630, 'center')
    label(c, 'OSAKA  ·  1874', w / 2, 76, 22, '#f5f7fa', 560, 'center')
  })
  b.stamp(inscription, 0, 1.093, v + span / 2 + 0.009, 0.441, 0.175)
}

// The concourse side is a winter panorama. The return is a guide to the
// five themes. Both are original drawings, not the campaign photographs.
const prefectures = ['福井', '石川', '富山']
const winter = print(2000, 400, (c, w, h) => {
  const rng = random(1207)
  const sky = c.createLinearGradient(0, 0, 0, 245)
  sky.addColorStop(0, '#0a3451')
  sky.addColorStop(0.71, '#336b82')
  sky.addColorStop(1, '#bfdedc')
  c.fillStyle = sky
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#ffdb9c'
  c.beginPath()
  c.arc(1146, 112, 64, 0, 2 * Math.PI)
  c.fill()
  for (const [x, y, span] of [[150, 193, 249], [625, 131, 214], [902, 58, 332],
    [1374, 111, 293], [758, 122, 316], [1045, 138, 198]]) {
    c.fillStyle = '#37637c'
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(x - span, 256)
    c.lineTo(x + span, 256)
    c.fill()
    c.fillStyle = '#1d4760'
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(x + span * 0.14, 185)
    c.lineTo(x - span * 0.02, 256)
    c.lineTo(x + span, 256)
    c.fill()
    c.fillStyle = '#edf6f3'
    c.beginPath()
    c.moveTo(x, y)
    for (let i = -6; i <= 6; i++) {
      c.lineTo(x + i * span / 17, y + (256 - y) * (Math.abs(i) / 17 + rng() * 0.23))
    }
    c.fill()
  }
  c.fillStyle = '#137584'
  c.fillRect(0, 255, w, 145)
  for (let i = 0; i < 570; i++) {
    c.fillStyle = i % 3 ? '#aee2df6b' : '#1441617f'
    c.fillRect(rng() * 1560, 257 + rng() * 143, 5 + rng() * 62, 0.5 + rng() * 2)
  }
  c.fillStyle = '#102f42'
  c.fillRect(0, 258, 1580, 8)
  for (let x = 43; x < 1580; x += 118) c.fillRect(x, 262, 9, 29)
  for (let x = 354; x < 830; x += 99) {
    c.fillStyle = '#fbf9e9'
    c.fillRect(x, 233, 97, 23)
    c.fillStyle = '#193e59'
    for (let i = 0; i < 8; i++) c.fillRect(x + i * 11 + 5, 237, 7, 7)
    c.fillStyle = '#b36b35'
    c.fillRect(x, 247, 97, 3)
  }
  for (const [x, y] of [[1220, 179], [1420, 151], [1350, 211]]) {
    c.fillStyle = '#553029'
    c.fillRect(x - 83, y + 60, 166, 115)
    for (let j = 0; j < 2; j++) {
      const top = y + j * 64
      c.fillStyle = '#ffc262'
      for (let i = 0; i < 10; i++) c.fillRect(x - 74 + i * 15, top + 72, 10, 31)
      for (const off of [15, 0]) {
        c.fillStyle = off ? '#1b3444' : '#f5f7eb'
        c.beginPath()
        c.moveTo(x - 100, top + off + 56)
        c.lineTo(x - 49, top + off)
        c.lineTo(x + 49, top + off)
        c.lineTo(x + 100, top + off + 56)
        c.fill()
      }
    }
  }
  c.fillStyle = '#ecf6fa'
  c.beginPath()
  c.moveTo(1030, h)
  c.quadraticCurveTo(1180, 315, 1530, 367)
  c.lineTo(1580, h)
  c.fill()
  for (let i = 0; i < 430; i++) {
    const size = 1 + rng() * 3
    c.fillRect(rng() * 1550, rng() * 400, size, size)
  }
  label(c, 'Japanese Beauty Hokuriku', 53, 53, 32, '#f5ce87', 520)
  label(c, '冬の北陸へ。', 44, 135, 85, '#fffdfa', 710, 'left', 526)
  c.fillStyle = '#f8f2e3'
  c.fillRect(1550, 0, 450, h)
  label(c, '北陸三県の旅', 1600, 64, 48, '#123f50', 710)
  for (const [i, title] of ['雪の峰と日本海', '町家に灯る明かり', '湯けむりの里'].entries()) {
    const y = 139 + i * 65
    c.fillStyle = ['#367d9b', '#b9633b', '#468572'][i]
    c.fillRect(1602, y - 14, 13, 29)
    label(c, title, 1648, y, 32, '#183c49', 600)
  }
  label(c, prefectures.join('   ・   '), 1600, 348, 33, '#933d29', 670)
})

const themes = print(2000, 400, (c, w, h) => {
  c.fillStyle = '#f9f5e8'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#143e4c'
  c.fillRect(0, 0, 465, h)
  c.strokeStyle = '#f2cb87'
  c.lineWidth = 2
  for (let i = 0; i < 4; i++) {
    c.beginPath()
    c.ellipse(232, 200, 193 - i * 3, 182 - i * 3, i * 0.67, 0, Math.PI * 2)
    c.stroke()
  }
  label(c, '北陸の', 232, 122, 54, '#fdf9ed', 530, 'center')
  label(c, '五つの美', 232, 200, 66, '#f7ce87', 740, 'center')
  label(c, 'HOKURIKU IN WINTER', 232, 278, 20, '#fdf9ed', 610, 'center')
  const rows = [
    ['美観', '雪をいただく山なみ', 'Scenery', '#365374'],
    ['美食', '冬の海の幸', 'Cuisine', '#af5725'],
    ['美技', '匠の手しごと', 'Craft', '#9a435a'],
    ['美湯', '山あいの温泉', 'Hot springs', '#676831'],
    ['美心', '街と人のぬくもり', 'Hospitality', '#26726f'],
  ]
  for (const [i, [jp, sub, en, color]] of rows.entries()) {
    const y = 52 + 74 * i
    c.fillStyle = color
    c.fillRect(874, y - 32, 511, 64)
    label(c, jp, 948, y, 43, '#fffcef', 710, 'center')
    label(c, sub, 1034, y - 10, 27, '#ffffff', 630)
    label(c, en, 1034, y + 16, 19, '#fffae3', 480)
    c.strokeStyle = color
    c.lineWidth = 4
    c.beginPath()
    c.moveTo(709, 200)
    c.bezierCurveTo(777, 200, 781, y, 874, y)
    c.stroke()
    c.fillRect(842, y - 6, 12, 12)
  }
  label(c, '旅のテーマ', 607, 178, 33, '#183746', 710, 'center')
  label(c, 'CHOOSE A THEME', 607, 222, 18, '#815330', 520, 'center')
  label(c, '北陸新幹線', 1472, 64, 39, '#173d55', 730)
  label(c, 'HOKURIKU SHINKANSEN', 1472, 108, 22, '#536f77', 520)
  c.fillStyle = '#2a7289'
  c.fillRect(1472, 229, 459, 8)
  for (const [i, city] of ['福井', '金沢', '富山'].entries()) {
    const x = 1523 + i * 173
    c.beginPath()
    c.arc(x, 233, 18, 0, Math.PI * 2)
    c.fillStyle = '#2a7289'
    c.fill()
    c.beginPath()
    c.arc(x, 233, 9, 0, Math.PI * 2)
    c.fillStyle = '#f9f5e8'
    c.fill()
    label(c, city, x, 188, 34, '#173d55', 720, 'center')
    label(c, prefectures[i] + '県', x, 285, 24, '#465566', 540, 'center')
  }
  label(c, '2026.12.07   −   12.20', 1473, 356, 29, '#a15035', 630)
})

function winterDisplay(parent: T.Group) {
  const panel = new T.Group()
  panel.name = 'Tabidachi Hokuriku display'
  const { x, z, columns, opening, width, height, depth } = hokurikuPanel
  panel.position.set(x - tabidachi.x, -tabidachi.y, z - tabidachi.z)
  parent.add(panel)
  const b = new Shop(panel)
  const rim = (opening - width) / 2
  b.block(0, 0.02, 0, opening, 0.04, depth, ink, steel)
  b.block(0, height / 2 + 0.039, 0, width, height, 0.163, 0x484640, jrPbr().paintedSteel)
  for (const s of [-1, 1]) {
    const u = s * (opening + columns.width) / 2
    b.block(u, columns.height / 2, 0, columns.width - 0.03, columns.height, columns.depth - 0.03, 0xf2ead8, jrPbr().honedMarble)
    b.block(u, 0.1, 0, columns.width, 0.2, columns.depth, 0x565049, steel)
    for (const y of [0.22, 1.15, 2.1, 3.05, 4.0])
      b.block(u, y, 0, columns.width - 0.024, 0.014, columns.depth - 0.024, 0xa3917d, steel)
    b.block(s * (width + rim) / 2, 1.087, 0, rim, height + 0.006, 0.191, silver, steel)
    b.stamp(s < 0 ? winter : themes, 0, height / 2 + 0.039, s * 0.085, width, height, s < 0 ? Math.PI : 0)
  }
  b.compile()
}

export function tabidachiArt(scene: T.Scene) {
  const group = new T.Group()
  group.name = 'Tabidachi Plaza'
  group.position.set(tabidachi.x, tabidachi.y, tabidachi.z)
  scene.add(group)
  const b = new Shop(group)
  const light = stackedGlass()
  portal(b)
  benches(b)
  bell(b, light)
  b.compile()
  winterDisplay(group)
  return (time: number, p: Pos) => {
    group.visible = p.y < 6 && Math.hypot(p.x - tabidachi.x, p.z - tabidachi.z) < 152
    if (!group.visible) return
    // OSC recreates the hourly signal with a speaker and light. Only the
    // illumination is simulated; its envelope is not a measured sequence.
    const minutes = localMinutes(time)
    const seconds = ((time % 60) + 60) % 60
    const open = minutes >= 280 || minutes < 75
    const pulse = open && minutes % 60 === 0 && seconds < 12 ? Math.sin(Math.PI * seconds / 12) : 0
    light.color.setRGB(1 + pulse * 1.5, 1 + pulse * 2.4, 1 + pulse * 1.7)
  }
}
