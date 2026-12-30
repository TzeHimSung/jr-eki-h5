import * as T from 'three'
import { glow, label, steel } from '../../../core/art.ts'
import type { Pos } from '../../../core/world.ts'
import { backRooms, eastCourt, midoHeart, midoNoodles, bookStudio, midoIkari, type CourtShop } from './eastCourtLayout.ts'
import { automaticDoor } from './publicDoor.ts'
import { diningFurniture } from './diningFurniture.ts'
import { downlight, glaze, plaque, print, Shop, terminal, windowGlass, wood } from '../districts/interiors/interiorArt.ts'
import { cooler, snacks, marketWindow, sevenBand, sevenStripe, heartMark } from './jrKonbini.ts'
import { midoCase } from './midoCases.ts'
import { groceryReturn, northWindow, bookInterior, ikariInterior } from './eastCourtNorth.ts'

const marble = 0xebe6de,
  iron = 0x343231,
  brass = 0xc7b591
const bun = new T.SphereGeometry(0.5, 12, 6)
const red = 0xa61121
const horai = print(348, 212, (c, w, h) => {
  c.fillStyle = '#aa1021'
  c.fillRect(0, 0, w, h)
  label(c, '551', 174, 74, 150, '#fffef3', 900, 'center', 302)
  label(c, 'HORAI', 174, 173, 57, '#fffef6', 870, 'center', 286)
})

function bunMenu(title: string, sub: string, dumpling: boolean) {
  return print(416, 155, (c, w, h) => {
    c.fillStyle = '#fff3d2'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#8e1a1a'
    c.fillRect(0, h - 13, w, 13)
    label(c, title, 298, 52, 61, '#ae2424', 800, 'center', 185)
    label(c, sub, 299, 111, 28, '#512a20', 690, 'center', 190)
    function oval(x: number, y: number, a: number, b: number, fill: string) {
      c.fillStyle = fill
      c.beginPath()
      c.ellipse(x, y, a, b, 0, 0, Math.PI * 2)
      c.fill()
    }
    oval(99, 78, 96, 62, '#be8144')
    oval(99, 75, 87, 55, '#85522e')
    for (let i = 0; i < 5; i++) {
      const x = 99 + Math.cos(1.257 * i) * 51,
        y = 68 + Math.sin(1.257 * i) * 28
      oval(x, y + 4, 31, 26, '#d6975a')
      oval(x, y, 30, 24, '#fffbe7')
      if (dumpling) oval(x, y - 3, 22, 17, '#c77c47')
      else
        for (let j = 0; j < 8; j++) {
          c.beginPath()
          c.moveTo(x, y - 6)
          c.lineTo(x + 18 * Math.cos(j * 0.785), y - 5 + 13 * Math.sin(j * 0.785))
          c.lineWidth = 2
          c.strokeStyle = '#ecc995'
          c.stroke()
        }
    }
  })
}
const buns = bunMenu('豚まん', 'Pork buns', false),
  shumai = bunMenu('焼売', 'Shumai', true)

// The steamer stacks and the hot-food window are visible from both the
// till and the south door. They sit inside the same corner as the glass.
function horaiCase(b: Shop, s: CourtShop) {
  const w = s.width
  b.block(0, 2.922, -0.287, w - 0.126, 1.124, 0.441, red, steel)
  b.stamp(horai, 0, 2.964, -0.058, 1.642, 0.986)
  b.block(0, 2.381, -0.061, w - 0.024, 0.021, 0.066, 0xff6b37, glow)
  for (const k of [-2, -1, 0, 1, 2]) {
    b.block(k * 0.956, 2.152, -0.483, 0.944, 0.393, 0.072, iron)
    b.stamp(k % 2 ? shumai : buns, k * 0.956, 2.152, -0.439, 0.919, 0.357)
  }
  // Recess the steel carcass behind both rows, leaving the counter above open for orders.
  const width = w - 0.412, pitch = 0.667, span = 7 * pitch
  const enamel = 0xdcc2a2
  b.block(0, 0.135, -0.715, width, 0.254, 1.18, enamel, steel)
  b.block(0, 0.653, -0.844, width, 0.782, 0.922, enamel, steel)
  for (const side of [-1, 1])
    b.block(side * (width + span) / 4, 0.536, -0.249, (width - span) / 2, 0.548, 0.268, enamel, steel)
  b.block(0, 0.927, -0.256, width, 0.234, 0.254, enamel, steel)
  b.block(0, 0.123, -0.118, w - 0.308, 0.17, 0.015, iron, steel)
  b.block(0, 1.07, -0.673, width + 0.028, 0.063, 1.214, 0xefe2c8, glaze)
  b.block(0, 0.536, -0.373, span, 0.548, 0.02, red)
  b.block(0, 0.536, -0.126, span, 0.548, 0.016, 0xc1d7e1, windowGlass)
  for (const y of [0.262, 0.81]) b.block(0, y, -0.232, span, 0.023, 0.265, brass, steel)
  for (let i = -3; i <= 3; i++) {
    const x = i * pitch
    for (const y of [0.312, 0.57]) {
      b.block(x, y, -0.259, 0.651, 0.044, 0.208, brass, steel)
      for (let j = -1; j <= 1; j++) {
        const u = x + j * 0.185
        b.block(u, y + 0.057, -0.23, 0.179, 0.061, 0.129, 0xffffff)
        b.block(
          u,
          y + 0.103,
          -0.23,
          0.152,
          0.099,
          0.117,
          i % 2 ? 0xfbf2d6 : 0xf4cb8e,
          undefined,
          0,
          0,
          0,
          bun,
        )
      }
      b.block(x, y + 0.21, -0.154, 0.643, 0.017, 0.018, 0xffdb8e, glow)
    }
    b.stamp(i % 2 ? shumai : buns, x, 0.924, -0.121, 0.557, 0.19)
  }
  terminal(b, -1.899, 1.102, -0.627, plaque('お会計', '', '#861e1b', '#fff7d2', 173, 98))
  b.block(0, 0.47, -3.702, w - 0.396, 0.916, 1.53, 0xc4c4bf, steel)
  b.block(0, 1.557, -4.148, w - 0.445, 1.134, 0.075, 0xf1e2d2)
  for (let i = -3; i <= 3; i++) {
    const x = i * 0.61
    if (i <= -2) {
      for (let j = 0; j < 5 - i; j++) {
        b.block(x, 0.999 + 0.162 * j, -3.37, 0.584, 0.159, 0.457, red, wood)
        b.stamp(horai, x, 1 + 0.162 * j, -3.138, 0.242, 0.149)
      }
    } else {
      for (let j = 0; j < 3 + ((i + 2) % 4); j++) {
        const y = 1.032 + 0.202 * j
        b.round(x, y, -3.414, 0.569, 0.201, 0xdbad6b, wood)
        for (const side of [-1, 1]) b.round(x, y + side * 0.082, -3.414, 0.578, 0.018, 0x946333)
        b.block(x, y, -3.128, 0.16, 0.072, 0.032, 0xb1683a, wood)
      }
    }
  }
  const side = b.at({ x: -w / 2, z: -s.depth / 2, yaw: -Math.PI / 2 })
  side.block(0, 2.924, -0.068, s.depth - 0.061, 1.126, 0.076, red, steel)
  side.stamp(horai, 0, 2.957, -0.021, 1.609, 0.982)
  side.block(0, 1.752, -0.119, s.depth - 0.103, 1.172, 0.033, 0xacc1c7, windowGlass)
  side.block(0, 0.57, -0.132, s.depth - 0.135, 1.119, 0.193, marble)
  for (let i = -2; i <= 2; i++) {
    side.block(i * 0.971, 1.731, -0.071, 0.058, 1.232, 0.089, brass, steel)
    side.block(0, 0.548 + i * 0.252, -0.028, s.depth - 0.184, 0.013, 0.009, 0x948676)
  }
  side.block(0, 1.128, -0.177, s.depth - 0.066, 0.082, 0.335, iron, steel)
  b.block(0, 2.306, -2.53, w - 0.182, 0.083, 3.796, 0xb8aa8f, steel)
  for (const x of [-1.51, 0, 1.51]) downlight(b, x, 2.266, -1.716, 0.176)
}

const noodleTitle = print(1134, 172, (c, w, h) => {
  c.fillStyle = '#272124'
  c.fillRect(0, 0, w, h)
  label(c, 'うどん・そば', 221, 85, 71, '#fff3df', 670, 'center', 424)
  label(c, '麺家', 604, 82, 141, '#fff9e7', 790, 'center')
  label(c, '大阪みどう店', 939, 86, 51, '#fff2d3', 580, 'center', 318)
})

function southGrocer(b: Shop) {
  const { site, door, till, shelves, aisles } = midoHeart
  b.block(0,3.089,-2.914,site.width-0.248,1.533,0.143,0xf5f4ef)
  b.block(0,3.238,-1.441,site.width-0.22,1.271,2.511,0xf7f6ee)
  for (const [x0,x1] of [[-site.width/2+0.19,door.left],[door.right,site.width/2-0.19]]) {
    b.block((x0+x1)/2,1.209,-0.129,x1-x0,2.247,0.038,0xbad9da,windowGlass)
    b.block((x0+x1)/2,0.086,-0.148,x1-x0,0.135,0.194,iron,steel)
    b.stamp(sevenStripe,(x0+x1)/2,1.526,-0.104,x1-x0,0.081)
  }
  for (const u of [door.left-0.045,door.right+0.045]) b.block(u,1.157,-0.118,0.091,2.312,0.198,iron,steel)
  const checkout=b.at(till)
  checkout.block(0,0.47,0.544,till.w,0.904,0.783,0xebece5)
  checkout.block(0,0.941,0.538,till.w,0.06,0.839,0x666b67,steel)
  const cashier=plaque('お会計','CHECKOUT','#0f5643')
  for(const x of [-1.098,1.098]) {
    terminal(checkout,x,0.972,0.651,cashier)
    checkout.stamp(cashier,x,0.649,0.94,0.886,0.211)
  }
  checkout.block(0,1.769,-0.891,4.276,0.971,0.075,0x115649)
  checkout.stamp(plaque('レジ  ·  セブンカフェ','CHECKOUT & COFFEE','#175544'),0,1.78,-0.842,3.411,0.81)
  for (const [i,txt] of ['サンドイッチ','おにぎり','お弁当','菓子パン'].entries()) {
    const panel=b.at({x:site.width/2-1.187, z:-3.11-3.249*i,yaw:-Math.PI/2})
    panel.block(0,1.643,0,2.37,1.034,0.049,0x453c31,steel)
    panel.stamp(plaque(txt,'Heart-in',['#904128','#225d51','#62433a','#b76419'][i]),0,1.646,0.03,2.276,0.932)
  }
  for(const [i,f] of shelves.entries()) {
    const s = b.at(f)
    if (i===0) snacks(s,0,f.d/2-0.059,f.w,5,7)
    else {
      const n=Math.ceil(f.w/2.31)
      for(let j=0;j<n;j++) cooler(s,f.w*((j+0.5)/n-0.5),0.286,f.w/n-0.024,i+j)
    }
  }
  const tags = ['おにぎり','お弁当','お菓子']
  for(const [i,f] of aisles.entries()) {
    const a = b.at(f)
    for(const yaw of [0,Math.PI]) snacks(a.at({x:0,z:0,yaw}),0,0.483,f.w,5,i*3)
    a.block(0,1.431,0,f.w,0.025,f.d-0.02,0xffefce)
    a.stamp(plaque(tags[i],'','#07664d','#fff',176,64),-f.w/2-0.009,0.836,0,0.825,0.322,-Math.PI/2)
  }
  for (let i=0;i<5;i++) {
    const x = (i-2)*1.461
    b.block(x,3.765,-8.464,0.118,0.199,14.77,0xd3d1c2,steel)
    for (let j=0;j<5;j++) b.block(x,3.652,-2.183-j*2.791,0.101,0.044,2.581,0xf0f6ff,glow)
  }
}

function southWindow(b: Shop, s: CourtShop) {
  const w = s.width
  if (s.id === 14) {
    horaiCase(b, s)
    return
  }
  const food = s.id === 12
  b.block(0, 2.709, -0.229, w - 0.22, 0.752, 0.364, food ? 0x292323 : 0xf5f4ed)
  b.block(0, 2.325, -1.552, w - 0.214, 0.059, 2.889, 0xfaf2e7)
  for (let i = -2; i <= 2; i++) downlight(b, i * w * 0.18, 2.303, -1.023, 0.154)
  if (food) {
    b.stamp(noodleTitle, 0, 2.723, -0.033, 4.784, 0.718)
    midoCase(b, 'menya', s.width, s.depth)
    b.block(0,2.35,-3.906,w-0.22,0.098,2.124,0xfff5e4)
    for(const x of [-3,-1,1,3]) downlight(b,x,2.302,-3.389,0.177)
  } else {
    sevenBand(b, w, false)
    southGrocer(b)
    const flank = b.at({ x: w / 2, z: -s.depth / 2, yaw: Math.PI / 2 })
    flank.block(0, 2.728, -0.121, s.depth - 0.127, 0.81, 0.116, marble)
    flank.stamp(sevenStripe, 0, 2.694, -0.038, s.depth - 0.174, 0.629)
    for (const x of [-4.29, 0, 4.29]) flank.stamp(heartMark, x, 2.706, -0.026, 0.662, 0.714)
    marketWindow(flank, s.depth)
  }
}

function store(b: Shop, s: CourtShop) {
  const { width: w, depth: d, id } = s
  const lining = id === 14 ? 0xeee8d8 : marble
  b.block(0, 1.996, -d + 0.094, w - 0.05, 3.975, 0.156, lining)
  b.block(0, 3.93, -d / 2, w - 0.024, 0.095, d - 0.049, 0xadaaa4)
  b.block(0, 0.007, -d / 2, w - 0.05, 0.01, d - 0.049, 0xc9c5bf)
  for (const side of [-1, 1]) {
    const x = side * (w / 2 - 0.104)
    if (id === 10 && side < 0) groceryReturn(b.at({ x: -w / 2, z: -d / 2, yaw: -Math.PI / 2 }), d)
    else if ((id !== 14 || side > 0) && (id !== 13 || side < 0)) {
      b.block(x, 1.97, -d / 2, 0.19, 3.924, d - 0.02, lining)
      b.block(x, 0.105, -d / 2, 0.201, 0.173, d - 0.02, iron, steel)
    }
    b.block(x, 1.97, -0.168, 0.201, 3.92, 0.314, lining)
    b.block(x, 0.103, -0.167, 0.203, 0.169, 0.324, iron, steel)
  }
  if (id === 11) return
  const north = id === 8 || id === 9 || id === 10
  if (id===14) b.block(0,1.93,-d+0.158,w-0.328,3.84,0.114,0xddcfbb)
  if (north) northWindow(b, id, w - 0.42)
  else {
    b.block(0, 3.477, -0.54, w - 0.023, 0.914, 0.826, marble)
    southWindow(b, s)
  }
}

export function eastCourtArt(scene: T.Scene) {
  const group = new T.Group()
  group.name = 'JR East Court'
  scene.add(group)
  const b = new Shop(group)
  for (const s of eastCourt) if (s.id !== 11) store(b.at(s), s)
  diningFurniture(b,midoNoodles.dining,{legs:iron,wood:0x68341e,top:0xd9a75f,fabric:0x6c2923})
  const doors = [
    automaticDoor(group,{...bookStudio.door.leaf,pocket:-1,trim:0x554433,height:2.327}),
    automaticDoor(group,{...midoIkari.door.leaf,trim:0x322f2c}),
    automaticDoor(group,{...midoHeart.door.leaf,stripe:0x1d8858,height:2.218}),
  ]
  const book = new Shop(group), grocery = new Shop(group)
  bookInterior(book.at(bookStudio.site))
  ikariInterior(grocery.at(midoIkari.site))
  const bookDetails=book.compile(), groceryDetails=grocery.compile()
  for (const [x, z, X, Z] of backRooms) {
    b.block((x + X) / 2, 1.992, (z + Z) / 2, X - x - 0.012, 3.97, Z - z - 0.016, marble)
    b.block((x + X) / 2, 0.125, (z + Z) / 2, X - x - 0.008, 0.224, Z - z - 0.009, iron, steel)
  }
  const close = b.compile()
  return (p: Pos) => {
    group.visible = p.y > -6.03 && p.y < 6.04 && Math.abs(p.x - 136) < 114 && Math.abs(p.z + 5) < 129
    if (!group.visible) return
    for(const door of doors) door(p)
    close.visible = Math.abs(p.x - 136) < 56 && Math.abs(p.z + 6) < 91
    bookDetails.visible = Math.hypot(p.x-bookStudio.site.x,p.z-bookStudio.site.z)<38
    groceryDetails.visible = Math.hypot(p.x-midoIkari.site.x,p.z-midoIkari.site.z)<55
  }
}
