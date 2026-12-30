import * as T from 'three'
import { glow, label, steel } from '../../../core/art.ts'
import type { Pos } from '../../../core/world.ts'
import { downlight, plaque, print, Shop, wood, type Print } from '../districts/interiors/interiorArt.ts'
import { convenience, sevenBand, sevenStripe, kioskMark, heartMark } from './jrKonbini.ts'
import { iicot } from './iicot.ts'
import { bridgeConvenience, bridgeStoreEquipment } from './bridgeRetailArt.ts'
import { midoPaid, bridgePaid, bridgePublic, platformShops, platformHeart, type Stand } from './jrStandsLayout.ts'
import { smallMarket } from './jrSmallMarketArt.ts'
import { automaticDoor } from './publicDoor.ts'
import { menyaDoor, menyaInset } from './menyaLayout.ts'
import { midoCase } from './midoCases.ts'

const finish = {
  bento: [0x3b3531, 0x78716c, 0xbb8950],
  warabi: [0x20191c, 0x342934, 0x97492e],
  potato: [0xf8ede8, 0xfaf9f4, 0xdb4156],
  menya: [0x66625d, 0xe5d2a2, 0xa47749],
  kiosk: [0xe8e8e3, 0xfdfaf7, 0xadb2b6],
  heart: [0xeeeeec, 0xf8faf5, 0x959390],
  iicot: [0xf1ece2, 0xfff9e9, 0x543e34],
}
const iron = 0x393a39
const staffOnly = plaque('関係者以外立入禁止', '', '#f7f1e4', '#533232', 312, 75)
const bentoMark = print(992, 196, (c, w, h) => {
  c.strokeStyle = '#fce1a4'
  c.lineWidth = 4
  c.beginPath()
  c.ellipse(598, 97, 294, 89, 0, 0, Math.PI * 2)
  c.stroke()
  label(c, '四季の和ごころ', 154, 95, 38, '#ffe3a9', 580, 'center', 267)
  label(c, '旅弁当', 600, 96, 135, '#ffe7b0', 670, 'center', 451)
})
const mochiMark = print(1220, 180, (c) => {
  c.fillStyle = '#b32017'
  c.fillRect(78, 49, 183, 63)
  label(c, '姫路名物', 170, 80, 41, '#fff8ed', 650, 'center')
  label(c, '江戸屋', 605, 33, 36, '#fcf4dc', 500, 'center')
  label(c, '本わらび餅', 606, 111, 107, '#fff7df', 550, 'center')
  c.fillStyle = '#fffbf6'
  c.fillRect(935, 81, 220, 60)
  label(c, 'warabi mochi', 1045, 111, 35, '#3b2f38', 700, 'center', 203)
})
const noodleMark = print(945, 189, (c, w, h) => {
  const g = c.createLinearGradient(0, 0, 0, h)
  g.addColorStop(0, '#ffe7a6')
  g.addColorStop(0.66, '#fff9eb')
  g.addColorStop(1, '#ffe6aa')
  c.fillStyle = g
  c.fillRect(0, 0, w, h)
  for (let x = 4; x < w; x += 16) {
    c.fillStyle = '#9b724124'
    c.fillRect(x, 0, 2, h)
  }
  for (const x of [82, 768]) {
    c.fillStyle = '#b43419'
    c.fillRect(x, x === 82 ? 29 : 61, 94, 94)
    label(c, x === 82 ? '麺家' : '大阪', x + 47, x === 82 ? 76 : 108, 45, '#fff6e7', 640, 'center', 84)
  }
  label(c, 'うどん・そば', 472, 94, 106, '#37221d', 770, 'center', 552)
})
const potatoMark = print(722, 188, (c, w, h) => {
  c.fillStyle = '#fffcf4'
  c.fillRect(0, 0, w, h)
  label(c, 'らぽっぽ', w / 2, 71, 120, '#d4455b', 900, 'center', 610)
  label(c, 'Mini-on', w / 2, 153, 56, '#302024', 720, 'center')
})
const railBento = print(888, 170, (c, w, h) => {
  c.fillStyle = '#526886'
  c.fillRect(0, 0, w, h)
  for (const x of [23, 752]) {
    c.fillStyle = '#f9f6eb'
    c.fillRect(x, 6, 113, h - 12)
    label(c, '駅弁', x + 56, 84, 49, '#252328', 740, 'center', 106)
  }
  for (const [j, k] of Array.from('駅弁旅弁当').entries())
    label(c, k, 203 + j * 116, 87, j === 2 ? 117 : 109, j === 2 ? '#e94f2e' : '#fffdf8', 790, 'center', 116)
})
const iicotMark = print(623, 204, (c, w, h) => {
  c.fillStyle = '#ee7527'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#fffbf2'
  c.beginPath()
  c.arc(101, 105, 68, 0, Math.PI * 2)
  c.fill()
  for (const [x, y] of [
    [82, 80],
    [123, 83],
    [93, 129],
  ]) {
    c.fillStyle = '#ee7527'
    c.beginPath()
    c.arc(x, y, 11, 0, Math.PI * 2)
    c.fill()
  }
  c.shadowColor = '#f8aa40'
  c.shadowBlur = 14
  label(c, 'iicot', 383, 96, 178, '#fffbf2', 620, 'center', 373)
})
const marks = {
  heart: heartMark,
  iicot: iicotMark,
  bento: bentoMark,
  warabi: mochiMark,
  menya: noodleMark,
  potato: potatoMark,
  kiosk: kioskMark,
}

function sign(b: Shop, s: Stand, mark: Print) {
  const { kind, width: w } = s
  switch (kind) {
    case 'iicot':
      b.stamp(mark, 0, 2.705, -0.023, 1.992, 0.636)
      b.block(0, 2.368, -0.045, w - 0.136, 0.087, 0.04, 0x45332a, wood)
      return
    case 'heart':
    case 'kiosk':
      sevenBand(b, w, kind === 'kiosk')
      return
    case 'bento':
      if (s.y === 6) {
        b.stamp(mark, 0, 2.712, -0.022, w - 0.5, 0.629)
        b.block(0, 2.382, -0.053, w - 0.207, 0.033, 0.044, 0xffe1b0, glow)
        return
      }
      b.stamp(mark, 0, 2.758, -0.024, 3.08, 0.537)
      b.block(0, 2.407, -0.06, w - 0.07, 0.122, 0.011, 0xffe3af, glow)
      for (let i = -41; i <= 41; i++) b.block(i * 0.066, 2.406, -0.039, 0.027, 0.126, 0.036, 0x62452b, wood)
      return
    case 'menya':
      b.block(0, 2.719, -0.045, 3.636, 0.669, 0.045, 0xc59768, wood)
      b.stamp(mark, 0, 2.719, -0.018, 3.556, 0.611)
      break
    case 'warabi':
      b.stamp(mark, 0, 2.72, -0.025, w - 0.31, 0.623)
      break
    case 'potato':
      b.stamp(mark, 0, 2.7, -0.025, 2.436, 0.626)
  }
}

function palette(s: Stand) {
  return s.y === 6 && s.kind === 'bento' ? [0xf4e4c8, 0x677998, 0xddd5bf] : finish[s.kind]
}

// Both sides and the back are visible from the surrounding aisles. Isolate
// the utility door and the louvres from the customer face of the booth.
function returns(b: Shop, s: Stand, mark: Print) {
  const { width: w, depth: d, kind } = s
  const [wall, header, trim] = palette(s)
  const metal = kind === 'kiosk' || kind === 'heart'
  function line(edge: Shop, len: number, back: boolean) {
    const n = Math.ceil(len / (metal ? 0.102 : 0.56))
    edge.block(0, 1.19, -0.14, len - 0.153, 2.325, 0.153, wall, metal ? steel : wood)
    for (let i = 0; i < n; i++) {
      const u = len * ((i + 0.5) / n - 0.5)
      edge.block(
        u,
        1.185,
        -0.06,
        len / n - (metal ? 0.021 : 0.009),
        2.33,
        0.032,
        metal ? 0xd2d4d1 : wall,
        metal ? steel : wood,
      )
    }
    edge.block(0, 0.119, -0.053, len - 0.036, 0.197, 0.061, 0x555451, steel)
    edge.block(0, 0.249, -0.048, len - 0.043, 0.021, 0.051, trim, steel)
    edge.block(0, 2.722, -0.059, len - 0.057, 0.699, 0.033, header)
    edge.block(0, 2.369, -0.065, len - 0.032, 0.052, 0.046, trim, steel)
    if (!back) {
      if (metal) edge.stamp(sevenStripe, 0, 2.7, -0.034, len - 0.096, 0.59)
      if (s===platformShops[1]) {
        // The slim side service hatch and small illuminated rice-box
        // sign are visible from the stair side of the chamfered counter.
        edge.block(0,1.135,-.046,1.089,2.127,.048,0xb29f84,steel)
        edge.block(0,1.131,-.03,1.052,2.091,.032,0xf7edd9)
        edge.block(-.379,.981,-.015,.167,.044,.019,iron,steel)
        edge.block(.063,1.633,-.019,.53,.636,.019,0xfff7ec,glow)
        edge.stamp(plaque('駅弁','旅弁当','#faf6e8','#313943',158,199),.063,1.637,-.006,.503,.611)
      }
      const width = Math.min(len - 0.5, metal ? 0.588 : 2.47)
      edge.stamp(mark, 0, 2.72, -0.026, width, Math.min(0.61, (width * mark.h) / mark.w))
      return
    }
    const x = (len - 1.58) / 2
    edge.block(x, 1.163, -0.03, 1.053, 2.251, 0.019, iron)
    edge.block(x, 1.158, -0.018, 1.016, 2.218, 0.014, metal ? 0xf5f3ec : wall)
    edge.block(x - 0.397, 1.043, -0.009, 0.112, 0.054, 0.013, 0xa7a6a2, steel)
    edge.stamp(staffOnly, x, 1.548, -0.006, 0.543, 0.137)
    edge.block(-x, 0.578, -0.036, 0.85, 0.55, 0.014, iron)
    for (let i = -6; i <= 6; i++) edge.block(-x, 0.578 + i * 0.04, -0.023, 0.854, 0.019, 0.02, trim, steel)
    edge.stamp(mark, 0, 2.719, -0.029, metal ? 0.566 : 2.611, 0.538)
  }
  for (const side of [-1, 1]) {
    const u = side * (w / 2 - 0.12)
    line(b.at({ x: (side * w) / 2, z: -d / 2, yaw: (side * Math.PI) / 2 }), d, false)
    for (const z of [-0.125, -d + 0.124]) {
      b.block(u, 1.561, z, 0.223, 3.086, 0.224, wall, steel)
      b.block(u, 1.176, z, 0.232, 2.318, 0.231, trim, steel)
    }
  }
  line(b.at({ x: 0, z: -d, yaw: Math.PI }), w, true)
}

function booth(b: Shop, s: Stand) {
  const { width: w, depth: d, height: h, kind } = s
  const [wall, header, trim] = palette(s)
  const face = kind === 'bento' && s.y === 6 ? railBento : marks[kind]
  b.block(0, 0.01, -d / 2, w - 0.058, 0.016, d - 0.068, 0x67635e)
  b.block(0, (h + 2.347) / 2, -d / 2, w - 0.132, h - 2.358, d - 0.134, header)
  b.block(0, h - 0.051, -d / 2, w - 0.027, 0.083, d - 0.031, 0x555452, steel)
  b.block(0, 2.354, -d / 2, w - 0.108, 0.042, d - 0.121, trim, wood)
  b.block(0, 2.707, -0.097, w - 0.128, 0.655, 0.098, header)
  b.block(0, 2.322, -0.124, w - 0.49, 0.018, 0.091, 0xffeed6, glow)
  b.block(
    0,
    1.17,
    -d + 0.218,
    w - 0.411,
    2.313,
    0.028,
    kind === 'kiosk' || kind === 'heart' ? 0xe7e9e7 : wall,
  )
  const n = Math.ceil(w / 1.26)
  for (let i = 0; i < n; i++) {
    const x = w * ((i + 0.5) / n - 0.5)
    downlight(b, x, 2.337, -0.539, 0.131)
    b.light(x, 1.589, -d + 0.236, w / n - 0.01, 1.438)
  }
  returns(b, s, face)
  sign(b, s, face)
  const width = w - 0.48,
    depth = d - 0.42
  const counter = b.at({ x: 0, z: kind === 'menya' ? -menyaInset : -0.119, yaw: 0 })
  if (kind==='heart' && s.y===12) bridgeConvenience(b,s)
  else if (s===platformShops[0]) smallMarket(b,platformHeart)
  else if (s===platformShops[1]) midoCase(counter,'platformBento',width,depth)
  else if (kind === 'kiosk' || kind === 'heart') convenience(counter, width, depth, s.id, kind === 'kiosk')
  else if (kind === 'iicot') iicot(b)
  else midoCase(counter, kind === 'menya' ? 'menyaPaid' : kind, width, depth)
}

function rack(scene: T.Object3D, name: string, items: Stand[]) {
  const group = new T.Group()
  group.name = name
  group.position.y = items[0].y
  scene.add(group)
  const batch = new Shop(group)
  for (const s of items) booth(batch.at(s), s)
  const detail = batch.compile()
  return (on: boolean, near: boolean, time=0) => {
    group.visible = on
    detail.visible = on && near
    if (on&&near) for(const update of batch.ticks)update(time)
  }
}

export function jrStands(scene: T.Object3D) {
  const mido = rack(scene, 'Midosuji paid shops', midoPaid)
  const door = automaticDoor(scene,menyaDoor)
  const bridge = rack(scene, 'Bridge Gate shops', [bridgePublic, ...bridgePaid])
  const terminals = bridgeStoreEquipment(scene)
  const platform = rack(scene, 'Platform 11 shops', platformShops)
  return (p: Pos,time=0) => {
    door(p)
    terminals(p)
    mido(
      p.y >= -1 && p.y < 6.05 && Math.abs(p.x - 84) < 97 && Math.abs(p.z + 5) < 120,
      Math.abs(p.x - 85) < 51 && Math.abs(p.z + 1) < 68,
    )
    bridge(
      p.y >= 4.5 && p.y <= 21 && Math.abs(p.x - 14) < 144 && Math.abs(p.z + 4) < 147,
      Math.abs(p.x - 15) < 54 && Math.abs(p.z + 3) < 86,
      time,
    )
    const along = Math.abs(p.x + 82.4),
      across = Math.abs(p.z + 53)
    platform(p.y >= 2.8 && p.y < 22 && along < 222 && across < 142, along < 74 && across < 48)
  }
}
