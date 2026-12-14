import * as T from 'three'
import { Batch, canvas, label, random } from '../../core/art.ts'

// Each tenant has a fascia, a product list, four shelf tickets and a wall finish.
// Prices and names are illustrative, not a directory of actual businesses.
export const tenants = {
  patisserie: [
    '菓子工房　花音',
    'PATISSERIE  KANON',
    '#773949',
    '#ffe1a6',
    '苺タルト',
    640,
    'モンブラン',
    580,
    'ショコラ',
    720,
    '季節のケーキ',
    680,
  ],
  bakery: [
    '麦とバター',
    'B O U L A N G E R I E',
    '#74341f',
    '#fff4db',
    '塩パン',
    210,
    'クロワッサン',
    320,
    'メロンパン',
    260,
    'あんぱん',
    280,
  ],
  coffee: [
    '珈琲　みどり',
    'MIDORI   /   COFFEE ROASTERS',
    '#134136',
    '#ffe7b0',
    'カフェラテ',
    540,
    'ブレンド',
    480,
    'カプチーノ',
    560,
    'エスプレッソ',
    420,
  ],
  bento: [
    '旅の駅弁',
    'OSAKA   /   LOCAL BENTO',
    '#632626',
    '#ffe9c3',
    '幕の内弁当',
    1280,
    'すき焼き',
    1480,
    '鯖寿司',
    980,
    '季節の御膳',
    1620,
  ],
  wagashi: [
    '菓匠　なにわ',
    'NANIWA   /   WAGASHI',
    '#414025',
    '#f6edcc',
    '桜もち',
    320,
    '豆大福',
    250,
    '抹茶団子',
    300,
    '栗まんじゅう',
    360,
  ],
  bags: [
    'Atelier huit',
    '鞄 と 革 小 物  ・  OSAKA',
    '#efe0c5',
    '#483430',
    'トートバッグ',
    21800,
    'ミニバッグ',
    14800,
    '本革バッグ',
    36400,
    'ハンドバッグ',
    18500,
  ],
  dress: [
    'maison RUE',
    'ウィメンズ   /   COLLECTION',
    '#31272c',
    '#fff5df',
    'ワンピース',
    19800,
    'コート',
    32800,
    'ブラウス',
    12900,
    'スカート',
    15200,
  ],
  tailor: [
    'K I T O',
    '紳士服   /   OSAKA  TAILOR',
    '#183442',
    '#fae7c4',
    'ジャケット',
    34600,
    'シャツ',
    13800,
    'コート',
    42800,
    'パンツ',
    16900,
  ],
  books: [
    '青い書店',
    'BOOKS   /   TRAVEL  &  DESIGN',
    '#223967',
    '#fff6de',
    '大阪散歩',
    1320,
    '関西の旅',
    1400,
    'デザイン',
    2200,
    '建築と街',
    1680,
  ],
  perfume: [
    'É C L A T',
    '香 り の 工 房   /   PARFUMS',
    '#eed8d5',
    '#572642',
    'ローズ',
    7800,
    'ホワイトティー',
    6900,
    '金木犀',
    8400,
    'ゆず',
    6600,
  ],
  knit: [
    'n o i e',
    'ニット と 暮らし   /   KNITWEAR',
    '#446961',
    '#fff3df',
    'ニット',
    8300,
    'カーディガン',
    14500,
    'セーター',
    12800,
    'マフラー',
    6400,
  ],
  chocolate: [
    'Cacao Noir',
    '大阪チョコレート   /   CHOCOLATIER',
    '#402326',
    '#ffc686',
    '生チョコ',
    720,
    'トリュフ',
    580,
    'プラリネ',
    540,
    'ガトーショコラ',
    760,
  ],
} as const

export type Tenant = keyof typeof tenants
const names = Object.keys(tenants) as Tenant[]
const height = 256 * names.length

export function printAtlas() {
  const rng = random(371)
  const map = canvas(2048, height, (c) => {
    names.forEach((key, i) => {
      const [title, sub, bg, ink, ...goods] = tenants[key]
      c.save()
      c.translate(0, i * 256)
      c.fillStyle = bg
      c.fillRect(0, 0, 1408, 256)
      c.strokeStyle = ink
      c.lineWidth = 2
      c.strokeRect(12, 10, 1000, 157)
      if (i % 3 === 0 || i >= 5) {
        c.fillStyle = ink
        c.textAlign = 'center'
        c.textBaseline = 'middle'
        c.font = '600 94px Georgia, "Yu Mincho", serif'
        c.fillText(title, 512, 69, 915)
      } else label(c, title, 512, 65, 84, ink, 700, 'center', 930)
      label(c, sub, 512, 137, 30, ink, 500, 'center', 930)

      c.strokeRect(1035, 10, 360, 236)
      label(c, title, 1216, 47, 37, ink, 600, 'center', 326)
      for (let j = 0; j < 4; j++) {
        const item = String(goods[2 * j]),
          price = '¥' + goods[2 * j + 1]
        label(c, item, 1056, 99 + j * 39, 23, ink, 500, 'left', 201)
        label(c, price, 1373, 99 + j * 39, 23, ink, 600, 'right')
        c.fillStyle = '#fff4df'
        c.fillRect(j * 256 + 3, 181, 250, 72)
        label(c, item, j * 256 + 128, 202, 24, '#332624', 600, 'center', 231)
        label(c, price, j * 256 + 128, 235, 29, bg === '#eed8d5' ? ink : '#873824', 700, 'center')
      }

      // Warm downlight pools, millwork grain and recessed corners behind the actual stock.
      c.beginPath()
      c.rect(1408, 0, 640, 256)
      c.clip()
      c.translate(1408, 0)
      c.fillStyle = i % 2 ? '#71432f' : bg
      c.fillRect(0, 0, 640, 256)
      for (let x = 0; x < 640; x++) {
        c.fillStyle = 'rgba(46,20,9,' + (0.05 + rng() * 0.23) + ')'
        c.fillRect(x, 0, x % 80 ? 1 : 3, 256)
      }
      c.scale(1, 2)
      for (let x = 80; x < 640; x += 160) {
        const g = c.createRadialGradient(x, 12, 1, x, 12, 116)
        g.addColorStop(0, '#fff8cb')
        g.addColorStop(0.46, '#ffcf8bb0')
        g.addColorStop(1, '#ed9d5f00')
        c.fillStyle = g
        c.fillRect(x - 120, 0, 240, 128)
      }
      c.restore()
    })
  })
  return new T.MeshBasicMaterial({ map, color: new T.Color(1.25, 1.2, 1.15) })
}

// Combine the differently cropped prints into one indexed surface per spatial batch.
export class Prints {
  private positions: number[] = []
  private uvs: number[] = []
  private indices: number[] = []

  add(
    key: Tenant,
    part: 'sign' | 'menu' | 'back' | number,
    x: number,
    y: number,
    z: number,
    angle: number,
    w: number,
    h: number,
  ) {
    const [u, v, width, size] =
      part === 'sign'
        ? [2, 2, 1020, 174]
        : part === 'menu'
          ? [1026, 2, 380, 252]
          : part === 'back'
            ? [1411, 3, 634, 250]
            : [part * 256 + 5, 183, 246, 68]
    const row = names.indexOf(key) * 256 + v
    const n = this.positions.length / 3
    for (const [a, b] of [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ]) {
      const s = (a - 0.5) * w
      this.positions.push(x + s * Math.cos(angle), y + (b - 0.5) * h, z - s * Math.sin(angle))
      this.uvs.push((u + width * a) / 2048, 1 - (row + size * (1 - b)) / height)
    }
    this.indices.push(n, n + 1, n + 2, n, n + 2, n + 3)
  }

  flush(b: Batch, material: T.Material) {
    if (!this.indices.length) return
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(this.positions, 3))
    geo.setAttribute('uv', new T.Float32BufferAttribute(this.uvs, 2))
    geo.setIndex(this.indices)
    b.block(0, 0, 0, 1, 1, 1, 0xffffff, material, 0, 0, 0, geo)
  }
}
