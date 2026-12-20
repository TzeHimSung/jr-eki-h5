import * as T from 'three'
import { glow, label, solid, steel, warm } from '../../../../core/art.ts'
import { Shop, glaze, print, terminal, windowGlass, wood, type Print } from '../interiors/interiorArt.ts'

export type CaseKind =
  | 'wagashi'
  | 'cake'
  | 'chocolate'
  | 'gift'
  | 'bakery'
  | 'deli'
  | 'bento'
  | 'tea'
  | 'service'
export type FoodCase = {
  x: number
  z: number
  yaw: number
  width: number
  depth: number
  name: string
  kind: CaseKind
  color?: number
}

const paper = 0xfffae8,
  brass = 0xc49a5e,
  silver = 0xbfc5c3,
  charcoal = 0x292526
const finishes: Record<CaseKind, number[]> = {
  wagashi: [0x5b3731, 0x3e5040, 0x775367, 0x9b3f31],
  cake: [0x873647, 0x408e91, 0xf3dfc7, 0x36587f],
  chocolate: [0x352429, 0x402d36, 0x784834, 0x2d3b4f],
  gift: [0x8a5435, 0x396c75, 0x9c3446, 0x596381],
  bakery: [0x714329, 0xb1813f, 0x273945, 0x843d35],
  deli: [0x325445, 0x8d3030, 0x233e50, 0x4d392c],
  bento: [0x783427, 0x382728, 0x394557, 0x644032],
  tea: [0x27503e, 0x657132, 0x344f59, 0x594d39],
  service: [0x6b293d, 0x704540, 0x68423d, 0x46362f],
}

// Display cards denote the modelled samples, not a store menu or a live offer.
const samples = {
  wagashi: ['上生菓子', '大福', 'どら焼き', '羊羹'],
  cake: ['ショートケーキ', 'ショコラ', 'タルト', 'ケーキ'],
  chocolate: ['ショコラ', 'プラリネ', 'トリュフ', '詰合せ'],
  gift: ['焼菓子', '詰合せ', 'ギフト', 'クッキー'],
  bakery: ['バゲット', 'クロワッサン', 'あんぱん', 'パン'],
  deli: ['サラダ', '揚げ物', 'お惣菜', 'サラダ'],
  bento: ['お弁当', '折詰', 'お弁当', '折詰'],
  tea: ['茶葉', 'お茶', '茶葉', 'ギフト'],
  service: ['ご案内'],
  exchange: ['外貨両替'],
  juice: ['ジュース'],
  coffee: ['コーヒー'],
  pork: ['豚まん'],
  sushi: ['すし'],
  leaves: ['柿の葉すし'],
  dumplings: ['餃子'],
  soup: ['スープ'],
  salad: ['サラダ'],
  croquette: ['コロッケ'],
  curry: ['カレーパン'],
  snack: ['スナック', '詰合せ'],
  mochi: ['餅'],
  jelly: ['羊羹'],
  ring: ['バームクーヘン'],
  honey: ['はちみつ'],
  jam: ['コンフィチュール'],
  vinegar: ['飲む酢'],
  oil: ['オリーブオイル'],
  nuts: ['ナッツ'],
  yogurt: ['ヨーグルト'],
  butter: ['バター', 'サブレ'],
  baking: ['製菓材料', '小麦粉'],
  regional: ['昆布', 'だし'],
  kyoto: ['京の佃煮'],
}
type Product = keyof typeof samples

const specialists = new Map<string, Product>([
  ['ネスプレッソ', 'coffee'],
  ['551蓬莱', 'pork'],
  ['大阪王', 'dumplings'],
  ['外貨両替機', 'exchange'],
  ['すし萬', 'sushi'],
  ['柿の葉すし本舗たなか', 'leaves'],
  ['スープストックトーキョー', 'soup'],
  ['RF1', 'salad'],
  ['サラパラ', 'salad'],
  ['コロッケのいろは', 'croquette'],
  ['カレーパンノヒ', 'curry'],
  ['グランカルビー', 'snack'],
  ['ハッピーターンズ', 'snack'],
  ['タネビッツ', 'snack'],
  ['コロロ', 'snack'],
  ['赤福', 'mochi'],
  ['とらや', 'jelly'],
  ['ねんりん家', 'ring'],
  ['ユーハイム', 'ring'],
  ['ミールミィ', 'honey'],
  ['馬渡はちみつ', 'honey'],
  ['フラベド', 'jam'],
  ['オリーヴォ', 'oil'],
  ['ピーナッツショップ・ドレ', 'nuts'],
  ['ロイヤルフレーバー', 'coffee'],
  ['オスヤ', 'vinegar'],
  ['アトリエ ヨーグルト フォー シーズンズ', 'yogurt'],
  ['ベジテリア・RF1', 'salad'],
  ['ワールドサラダシェフズデリ', 'salad'],
  ['エシレ・マルシェ オ ブール', 'butter'],
  ['富澤商店', 'baking'],
  ['日本の味', 'regional'],
  ['京のれん', 'kyoto'],
])
function specialty({ name, kind }: FoodCase): Product {
  if (name.includes('ジュース')) return 'juice'
  return specialists.get(name) ?? kind
}

function finish(f: FoodCase, seed: number, previous?: number) {
  if (f.color !== undefined) return f.color
  if (f.name === '五感') return 0x542d22
  if (f.name.startsWith('エシレ')) return 0x254d84
  if (f.name.includes('ジュース')) return 0x627a25
  const palette = finishes[f.kind],
    offset = (seed >> 3) & 3
  if (previous !== undefined) {
    const a = new T.Color(previous).getHSL({ h: 0, s: 0, l: 0 }, T.SRGBColorSpace)
    for (let k = 0; k < palette.length; k++) {
      const col = palette[(offset + k) % palette.length]
      const b = new T.Color(col).getHSL({ h: 0, s: 0, l: 0 }, T.SRGBColorSpace)
      const hue = Math.abs(a.h - b.h)
      if (Math.min(hue, 1 - hue) > 0.08 || Math.abs(a.l - b.l) > 0.23) return col
    }
  }
  return palette[offset]
}

function card(text: string) {
  return print(174, 73, (c) => {
    c.fillStyle = '#fffbee'
    c.fillRect(0, 0, 174, 73)
    c.fillStyle = '#a88453'
    c.fillRect(9, 7, 156, 3)
    c.fillRect(9, 61, 156, 2)
    label(c, text, 87, 36, 26, '#30221e', 650, 'center', 150)
  })
}

function fascia(name: string, color: number, serif: boolean) {
  const shade = new T.Color(color)
  const light = shade.r * 0.21 + shade.g * 0.72 + shade.b * 0.07 > 0.33
  return print(604, 96, (c, w, h) => {
    c.fillStyle = '#' + shade.getHexString()
    c.fillRect(0, 0, w, h)
    c.fillStyle = light ? '#372027' : '#fff9e7'
    c.font = serif ? '600 63px Georgia,"Yu Mincho",serif' : '600 58px "Meiryo",sans-serif'
    c.textBaseline = 'middle'
    c.textAlign = 'center'
    c.fillText(name, w / 2, h / 2, w - 49)
  })
}

const disk = new T.CylinderGeometry(0.5, 0.5, 1, 12)
const oval = new T.SphereGeometry(0.5, 10, 6)
const ring = new T.LatheGeometry(
  [
    [0.19, 0],
    [0.48, 0],
    [0.5, 0.13],
    [0.5, 0.87],
    [0.48, 1],
    [0.21, 1],
    [0.19, 0.87],
    [0.19, 0],
  ].map(([x, y]) => new T.Vector2(x, y)),
  18,
)
function fruit(
  b: Shop,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  col: number,
  yaw = 0,
) {
  b.block(x, y, z, w, h, d, col, glaze, yaw, 0, 0, oval)
}
function round(b: Shop, x: number, y: number, z: number, w: number, h: number, col: number) {
  b.block(x, y, z, w, h, w, col, glaze, 0, 0, 0, disk)
}

function parcel(b: Shop, x: number, y: number, z: number, w: number, h: number, col: number) {
  const ribbon = col === paper ? 0xa33042 : 0xf6cf8b
  b.block(x, y + (h - 0.03) / 2, z, w, h - 0.03, 0.203, col)
  b.block(x, y + h - 0.017, z, w + 0.006, 0.034, 0.21, col)
  b.block(x - w * 0.22, y + h / 2, z, 0.024, h + 0.004, 0.213, ribbon)
  b.block(x, y + h + 0.003, z + 0.03, w, 0.005, 0.022, ribbon)
  for (const s of [-1, 1])
    fruit(b, x - w * 0.22 + s * 0.024, y + h + 0.014, z + 0.03, 0.061, 0.024, 0.032, ribbon, s * 0.43)
}

const tins = [0x405c40, 0x9c4337, 0x22354c, 0xb39053]
function teaTin(b: Shop, x: number, y: number, z: number, i: number) {
  const h = 0.146 + (i % 3) * 0.021
  round(b, x, y + h / 2, z, 0.102, h, tins[i % 4])
  round(b, x, y + 0.051, z, 0.104, 0.045, paper)
  round(b, x, y + h, z, 0.106, 0.018, brass)
}

function confection(b: Shop, type: Product, x: number, y: number, z: number, w: number, i: number) {
  const ivory = 0xfff2ce,
    berry = 0xd0222e,
    cocoa = 0x542c23
  if (type === 'baking' || type === 'regional' || type === 'kyoto') {
    const flour = type === 'baking'
    const color = flour ? 0xf5ead5 : type === 'kyoto' ? 0xb28b65 : 0x3a4635
    const band = flour ? (i % 2 ? 0xa42a32 : 0x2d5da4) : type === 'kyoto' ? 0x573938 : 0xd4c9a4
    const height = flour ? 0.231 : 0.15
    for (let k = 0; k < 6; k++) {
      const u = x + ((k % 3) - 1) * w * 0.305,
        v = z + (k < 3 ? -0.087 : 0.087)
      const width = w * 0.274
      b.block(u, y + height / 2, v, width, height, flour ? 0.094 : 0.049, color)
      b.block(u, y + height * 0.54, v + (flour ? 0.048 : 0.026), width * 0.739, height * 0.49, 0.005, band)
      b.block(u, y + height, v, width * 0.972, 0.019, 0.034, color)
      b.block(u, y + height * 0.88, v, width * 1.02, 0.01, flour ? 0.097 : 0.051, band)
    }
  } else if (type === 'oil') {
    for (let k = -1; k <= 1; k++) {
      const u = x + k * w * 0.32
      round(b, u, y + 0.089, z, 0.089, 0.178, 0x384522)
      round(b, u, y + 0.104, z, 0.092, 0.094, k ? 0xe4d996 : 0xa8ac8a)
      round(b, u, y + 0.197, z, 0.043, 0.065, 0x323b1d)
      round(b, u, y + 0.236, z, 0.046, 0.028, 0x26211f)
    }
  } else if (type === 'honey' || type === 'jam' || type === 'nuts' || type === 'yogurt') {
    const tones =
      type === 'yogurt'
        ? [0xfff9ea, 0xf5dabf, 0xffe5ef, 0xf9f7ff]
        : type === 'jam'
          ? [0xb9362c, 0x75284a, 0xec922b, 0x617234]
          : type === 'honey'
            ? [0xf4b84b, 0xe48528, 0xd48d23, 0xc06923]
            : [0xab8352, 0xba996e, 0x8e5c38, 0xcab190]
    const h = type === 'honey' ? 0.118 : type === 'nuts' ? 0.152 : 0.092
    for (let k = 0; k < 6; k++) {
      const u = x + ((k % 3) - 1) * w * 0.313,
        v = z + (k < 3 ? -0.084 : 0.084)
      round(b, u, y + h * 0.5, v, 0.101, h, tones[i])
      round(b, u, y + h * 0.44, v, 0.103, h * 0.32, ivory)
      round(b, u, y + h, v, 0.109, 0.015, type === 'yogurt' ? tins[i] : brass)
    }
  } else if (type === 'ring') {
    const width = 0.217 + 0.014 * i
    for (let k = 0; k < 4; k++)
      b.block(x, y + k * 0.033, z, width, 0.033, width, k % 2 ? 0xe2af64 : 0xc88838, glaze, 0, 0, 0, ring)
  } else if (type === 'snack') {
    const tones = [0x916431, 0x428484, 0x942d3b, 0x9d8931]
    for (let k = 0; k < 9; k++) {
      const u = x + ((k % 3) - 1) * w * 0.312,
        v = z + (Math.floor(k / 3) - 1) * 0.119
      b.block(u, y + 0.087, v, w * 0.273, 0.175, 0.062, tones[(i + (k % 3)) % 4], solid, 0, -0.126)
      b.block(u, y + 0.157, v, w * 0.276, 0.018, 0.068, brass, solid, 0, -0.126)
      b.block(u, y + 0.075, v, w * 0.277, 0.053, 0.069, ivory, solid, 0, -0.126)
    }
  } else if (type === 'cake') {
    if (i === 3) {
      round(b, x, y + 0.056, z, 0.257, 0.112, ivory)
      round(b, x, y + 0.067, z, 0.259, 0.012, 0xde7954)
      round(b, x, y + 0.119, z, 0.268, 0.022, paper)
      for (let j = 0; j < 8; j++) {
        const a = (j * Math.PI) / 4
        fruit(
          b,
          x + 0.09 * Math.cos(a),
          y + 0.144,
          z + 0.09 * Math.sin(a),
          0.046,
          0.056,
          0.046,
          j % 2 ? paper : berry,
        )
      }
    } else
      for (const a of [-1, 1])
        for (const d of [-1, 1]) {
          const u = x + a * w * 0.227,
            v = z + d * 0.103
          b.block(u, y + 0.003, v, 0.16, 0.006, 0.169, paper)
          if (!i) {
            b.block(u, y + 0.057, v, 0.114, 0.105, 0.124, ivory)
            b.block(u, y + 0.052, v, 0.116, 0.016, 0.127, 0xe98663)
            b.block(u, y + 0.115, v, 0.12, 0.022, 0.13, paper)
          } else {
            round(b, u, y + 0.043, v, 0.128, 0.074, i === 1 ? cocoa : 0xc27b35)
            round(b, u, y + 0.085, v, 0.12, 0.022, i === 1 ? 0x43201c : ivory)
          }
          const h = y + (i ? 0.107 : 0.141)
          fruit(b, u, h, v, 0.049, 0.056, 0.045, i === 2 ? 0xf0b12d : berry)
          fruit(b, u + 0.027, h + 0.008, v, 0.043, 0.012, 0.017, i === 1 ? 0xd4af63 : 0x749531, -0.6)
        }
  } else if (type === 'wagashi' || type === 'mochi' || type === 'jelly') {
    const ink = [0xf9b6b7, 0xf9eedb, 0xb96326, 0x583636][i]
    for (let k = 0; k < 9; k++) {
      const u = x + w * 0.302 * ((k % 3) - 1),
        v = z + 0.127 * (Math.floor(k / 3) - 1)
      if (type === 'mochi') {
        fruit(b, u, y + 0.024, v, 0.103, 0.048, 0.093, ivory)
        for (let j = -1; j <= 1; j++) fruit(b, u, y + 0.042, v + j * 0.027, 0.1, 0.053, 0.043, 0x623327)
      } else if (i === 3 || type === 'jelly') {
        const tone = type === 'jelly' ? [0x552728, 0x87633a, 0x5c7737, 0x41252a][i] : ink
        b.block(u, y + 0.029, v, 0.081, 0.058, 0.099, tone)
        b.block(u, y + 0.033, v, 0.083, 0.013, 0.101, 0xdda24d)
      } else if (i === 2) {
        fruit(b, u, y + 0.036, v, 0.106, 0.068, 0.106, ink)
        round(b, u, y + 0.035, v, 0.105, 0.012, cocoa)
      } else {
        fruit(b, u, y + 0.039, v, 0.098, 0.081, 0.097, ink)
        fruit(b, u + 0.015, y + 0.077, v, 0.033, 0.013, 0.019, i ? cocoa : 0x76944a, 0.47)
      }
    }
  } else if (type === 'gift') {
    parcel(b, x, y, z - 0.101, w - 0.061, 0.096, [0xb04938, 0x3a7385, 0x975378, paper][i])
    b.block(x, y + 0.016, z + 0.11, w - 0.062, 0.032, 0.18, ivory)
    for (let j = 0; j < 8; j++) {
      const u = x + w * 0.194 * ((j % 4) - 1.5),
        v = z + 0.072 + 0.076 * Math.floor(j / 4)
      round(b, u, y + 0.047, v, 0.065, 0.029, (i + j) % 3 ? 0xdb9c50 : 0x784529)
      if (j % 2) round(b, u, y + 0.063, v, 0.024, 0.006, berry)
    }
  } else {
    b.block(x, y + 0.007, z, w - 0.042, 0.014, 0.378, 0xbc975d)
    for (let k = 0; k < 16; k++) {
      const u = x + w * 0.218 * ((k % 4) - 1.5),
        v = z + 0.089 * (Math.floor(k / 4) - 1.5)
      const tone = [0x371e1b, 0x974f34, 0x653426, 0xffecbf][(i + (k % 4)) % 4]
      if (i % 2) b.block(u, y + 0.038, v, 0.058, 0.045, 0.061, tone)
      else fruit(b, u, y + 0.034, v, 0.068, 0.059, 0.067, tone)
      if (k % 3 === 1) b.block(u, y + 0.062, v, 0.009, 0.004, 0.05, brass, solid, 0.43)
    }
  }
}

function savoury(b: Shop, type: Product, x: number, y: number, z: number, w: number, i: number) {
  if (type === 'butter') {
    for (let k = 0; k < 4; k++) {
      const u = x + ((k % 2) - 0.5) * w * 0.467,
        v = z + (k < 2 ? -0.098 : 0.098)
      if (i % 2) {
        round(b, u, y + 0.041, v, 0.147, 0.083, 0x284c87)
        round(b, u, y + 0.084, v, 0.152, 0.011, brass)
        round(b, u, y + 0.092, v, 0.123, 0.006, 0xcc8f46)
      } else {
        b.block(u, y + 0.047, v, w * 0.39, 0.094, 0.129, 0xfff6c7)
        b.block(u, y + 0.052, v + 0.064, w * 0.31, 0.047, 0.003, 0x244784)
        b.block(u, y + 0.094, v, w * 0.08, 0.004, 0.13, 0x244784)
      }
    }
  } else if (type === 'soup') {
    round(b, x, y + 0.063, z, 0.312, 0.126, silver)
    round(b, x, y + 0.126, z, 0.336, 0.024, charcoal)
    round(b, x, y + 0.139, z, 0.299, 0.012, [0xd87a23, 0xede1a1, 0xb9472a, 0x738841][i])
    for (let j = 0; j < 9; j++)
      fruit(
        b,
        x + 0.084 * Math.cos(j),
        y + 0.145,
        z + 0.047 * Math.sin(j),
        0.036,
        0.016,
        0.028,
        j % 3 ? 0xffe8b0 : 0x789235,
      )
  } else if (type === 'dumplings' || type === 'croquette' || type === 'curry') {
    const gyoza = type === 'dumplings'
    for (let j = 0; j < 9; j++) {
      const u = x + ((j % 3) - 1) * w * 0.301,
        v = z + (Math.floor(j / 3) - 1) * 0.135
      fruit(b, u, y + 0.036, v, 0.134, 0.073, 0.098, gyoza ? 0xffe2ad : 0xc57326, -0.44)
      fruit(b, u, y + 0.069, v, 0.108, 0.014, 0.044, gyoza ? 0xbe6426 : 0xe49838, -0.44)
    }
  } else if (type === 'bakery') {
    if (!i)
      for (let j = -1; j <= 1; j++) {
        const u = x + j * w * 0.303
        fruit(b, u, y + 0.049, z, 0.104, 0.109, 0.413, 0xc57c27)
        for (let k = -1; k <= 1; k++)
          fruit(b, u, y + 0.101 - 0.008 * Math.abs(k), z + k * 0.09, 0.073, 0.012, 0.016, 0xffdb87, 0.4)
      }
    else
      for (const a of [-1, 1])
        for (const d of [-1, 1]) {
          const u = x + a * w * 0.23,
            v = z + d * 0.102
          if (i === 1) {
            for (let j = -2; j <= 2; j++)
              fruit(
                b,
                u + 0.032 * j,
                y + 0.043,
                v + 0.009 * j * j,
                0.056,
                0.101 - 0.029 * Math.abs(j),
                0.133 - 0.029 * Math.abs(j),
                j % 2 ? 0xe7a038 : 0xc67826,
                j * 0.39,
              )
          } else {
            fruit(b, u, y + 0.057, v, 0.163, 0.12, 0.166, i === 2 ? 0xc47024 : 0xe0a54c)
            for (let j = -1; j <= 1; j++)
              fruit(
                b,
                u + 0.023 * j,
                y + 0.113 - Math.abs(j) * 0.004,
                v,
                0.016,
                0.01,
                0.03,
                i === 2 ? charcoal : paper,
                j,
              )
          }
        }
  } else if (type === 'pork') {
    round(b, x, y + 0.031, z, 0.385, 0.062, 0xc88442)
    round(b, x, y + 0.064, z, 0.358, 0.012, 0xe5b570)
    for (let k = 0; k < 7; k++) {
      const u = x + (k ? 0.117 * Math.cos((k * Math.PI) / 3) : 0),
        v = z + (k ? 0.117 * Math.sin((k * Math.PI) / 3) : 0)
      fruit(b, u, y + 0.112, v, 0.111, 0.093, 0.111, paper)
      fruit(b, u, y + 0.157, v, 0.036, 0.017, 0.036, paper)
    }
  } else if (type === 'deli' || type === 'salad') {
    if (type === 'salad') i = i % 2 ? 3 : 0
    const colors = [
      [0x6c9d38, 0x91bf40, 0xd8432c, 0xc2d36a],
      [0xc87420, 0xe09030, 0xa14322, 0xd7a245],
      [0x69441b, 0xd96623, 0xd3b456, 0x74873b],
      [0xf1d39d, 0xfff0d2, 0x6b9133, 0xde9d3e],
    ][i]
    b.block(x, y + 0.031, z, w - 0.017, 0.062, 0.422, paper)
    b.block(x, y + 0.063, z, w - 0.042, 0.007, 0.398, colors[0])
    for (let j = 0; j < 26; j++) {
      const a = j * 2.4,
        r = 0.166 * Math.sqrt(j / 26)
      fruit(
        b,
        x + w * 1.97 * r * Math.cos(a),
        y + 0.151 - 0.396 * r,
        z + r * Math.sin(a),
        0.115,
        0.084,
        0.091,
        colors[j % 4],
        a,
      )
    }
    for (const s of [-1, 1])
      b.block(
        x + w * 0.36 + s * 0.012,
        y + 0.144,
        z - 0.031,
        0.011,
        0.012,
        0.267,
        silver,
        solid,
        s * 0.079,
        0.38,
      )
  } else {
    for (const d of [-1, 1]) {
      const v = z + d * 0.108
      b.block(x, y + 0.023, v, w - 0.04, 0.046, 0.201, charcoal)
      b.block(x, y + 0.047, v, w - 0.049, 0.008, 0.193, 0xa42a25)
      if (type === 'sushi' || type === 'leaves') {
        for (let j = 0; j < 5; j++) {
          const u = x + w * 0.169 * (j - 2)
          if (type === 'leaves') {
            b.block(u, y + 0.08, v, 0.063, 0.057, 0.14, j % 2 ? 0x68772b : 0x525e26)
            b.block(u, y + 0.109, v, 0.067, 0.004, 0.011, 0x98a55e, solid, 0.33)
          } else {
            b.block(u, y + 0.078, v, 0.068, 0.056, 0.136, paper)
            b.block(
              u,
              y + 0.113,
              v,
              0.071,
              0.017,
              0.144,
              [0xdf7041, 0xdbba36, 0xc23732, 0x88623b, 0xeb9d83][j],
            )
          }
        }
      } else {
        b.block(x - w * 0.202, y + 0.069, v, w * 0.404, 0.039, 0.163, paper)
        fruit(b, x - w * 0.19, y + 0.094, v, 0.043, 0.025, 0.042, 0xad2829)
        for (let j = 0; j < 4; j++)
          b.block(
            x + w * 0.227,
            y + 0.074,
            v - 0.054 + j * 0.035,
            w * 0.358,
            0.043,
            0.031,
            i % 2 ? 0xb56731 : 0x7d432d,
            solid,
            0.054,
          )
        for (const s of [-1, 1])
          fruit(b, x + 0.016, y + 0.093, v + s * 0.032, 0.057, 0.048, 0.049, s > 0 ? 0x6a992a : 0xeab735)
      }
    }
  }
}

// Keep sightlines across the islands: some have just a low credenza and a
// sign on posts, others a partial screen or a taller, panelled back bar.
function backBar(
  b: Shop,
  stock: Shop,
  f: FoodCase,
  sign: Print,
  col: number,
  style: number,
  product: Product,
) {
  const w = f.width - 0.105,
    z = -f.depth / 2 + 0.114
  const h = [2.045, 2.286, 2.544, 2.861][style]
  const top = 0.93,
    wide = style > 1
  const trim = f.kind === 'deli' ? silver : brass
  b.block(0, (top - 0.051) / 2, z + 0.124, w, top - 0.051, 0.428, wide ? col : 0x917052, wood)
  b.block(0, top - 0.028, z + 0.159, w + 0.016, 0.056, 0.472, paper)
  // Back panels and cupboard pulls face the return aisle.
  const n = Math.ceil(w / 0.925)
  for (let j = 0; j < n; j++) {
    const x = w * ((j + 0.5) / n - 0.5)
    b.block(x, 0.463, z - 0.096, w / n - 0.017, 0.786, 0.016, wide ? col : 0x936746, wood)
    b.block(x, 0.784, z - 0.106, 0.167, 0.019, 0.009, trim, steel)
  }
  if (wide) {
    b.block(0, h / 2, z, w, h, 0.129, col)
    for (let i = 1; i < n; i++) {
      b.block(w * (i / n - 0.5), h / 2, z + 0.065, 0.009, h, 0.006, trim, steel)
      b.block(w * (i / n - 0.5), (top + h) / 2, z - 0.07, 0.018, h - top, 0.014, trim, steel)
    }
    for (const y of [top, h - 0.112]) b.block(0, y, z - 0.073, w, 0.044, 0.023, trim, steel)
    b.block(0, h - 0.055, z + 0.131, w, 0.11, 0.389, style === 2 ? 0x714e32 : col, wood)
    b.block(0, h - 0.116, z + 0.273, w - 0.18, 0.015, 0.041, warm, glow)
  }
  const sw = Math.min(2.93, w * (wide ? 0.81 : 0.67)),
    sh = sw * 0.16
  const sy = h - sh / 2 - (wide ? 0.22 : 0.036)
  const span = style === 1 ? w - 0.14 : sw + 0.13
  if (!wide)
    for (const s of [-1, 1]) {
      b.block(s * (span / 2 - 0.071), (sy + top) / 2, z + 0.121, 0.046, sy - top, 0.05, trim, steel)
    }
  b.block(0, sy, z + 0.123, span, sh + 0.058, 0.098, col)
  b.stamp(sign, 0, sy, z + 0.176, sw, sh)
  for (const s of [-1, 1]) b.block(0, sy + s * (sh / 2 + 0.029), z + 0.127, span, 0.014, 0.104, trim, steel)

  const shelf = wide ? w * 0.296 : w * 0.376
  for (const side of [-1, 1]) {
    const mid = side * (w / 2 - shelf / 2 - 0.112)
    const levels = wide ? [top, 1.411] : [top]
    for (const [level, y] of levels.entries()) {
      if (level) {
        b.block(mid, y - 0.023, z + 0.205, shelf, 0.046, 0.292, trim, steel)
        b.block(mid, y - 0.051, z + 0.303, shelf - 0.04, 0.012, 0.023, warm, glow)
      }
      const n = Math.max(2, Math.floor(shelf / 0.34)),
        pitch = (shelf - 0.04) / n
      for (let i = 0; i < n; i++) {
        const x = mid + (i + 0.5 - n * 0.5) * pitch,
          k = i + level + style
        if (product === 'coffee') {
          for (let j = 0; j < 5; j++)
            stock.block(x, y + 0.024 + j * 0.051, z + 0.211, pitch - 0.019, 0.048, 0.13, tins[(j + i) % 4])
        } else if (product === 'tea') {
          for (const s of [-1, 1]) teaTin(stock, x + s * 0.064, y, z + 0.21, k)
        } else if (f.kind === 'bakery') {
          stock.block(x, y + 0.037, z + 0.212, pitch - 0.016, 0.074, 0.228, 0x966236)
          for (let j = -1; j <= 1; j++)
            fruit(stock, x + j * 0.092, y + 0.176, z + 0.221, 0.084, 0.279, 0.111, j ? 0xd98c38 : 0xeab153)
        } else if (f.kind === 'bento' || f.kind === 'deli' || f.kind === 'service') {
          for (let j = 0; j < 3 + (k % 3); j++)
            stock.block(
              x,
              y + 0.023 + 0.047 * j,
              z + 0.214,
              pitch - 0.033,
              0.04,
              0.211,
              f.kind === 'service' || j % 2 ? paper : charcoal,
            )
        } else parcel(stock, x, y, z + 0.212, pitch - 0.027, 0.129 + 0.04 * (k % 3), k % 3 ? col : paper)
      }
    }
  }
}

const juices = [0x923629, 0xc9d645, 0xfca227, 0xf7d739, 0x71883d, 0xe56b46]
const crown = new T.CylinderGeometry(0.5, 0.5, 1, 40)

// The Tree Terrace juice counter sits under a circular gold pelmet. Only
// the cap projects over the clerk; the supporting column is at the back.
function juiceBar(b: Shop, stock: Shop, f: FoodCase, sign: Print) {
  const radius = Math.min(1.21, f.depth / 2 - 0.081, f.width / 2 - 0.082)
  const z = -f.depth / 2 + 0.296
  b.block(0, 1.391, z, 1.534, 2.782, 0.486, 0xab7442, wood)
  b.block(0, 2.765, 0, radius * 2, 0.213, radius * 2, brass, steel, 0, 0, 0, crown)
  b.block(0, 2.657, 0, radius * 1.94, 0.024, radius * 1.94, warm, glow, 0, 0, 0, crown)
  b.block(0, 2.973, 0, radius * 1.82, 0.26, radius * 1.82, 0x946035, wood, 0, 0, 0, crown)
  for (const [i, ch] of [...'TREE TERRACE'].entries()) {
    if (ch === ' ') continue
    const angle = (i - 5.5) * 0.154,
      r = radius * 0.91 + 0.006
    b.stamp(
      print(81, 107, (c) => label(c, ch, 41, 54, 80, '#fff7cf', 700, 'center', 77)),
      r * Math.sin(angle),
      2.97,
      r * Math.cos(angle),
      0.157,
      0.207,
      angle,
    )
  }
  b.block(0, 2.287, z + 0.253, 2.362, 0.434, 0.084, 0xae884a, steel)
  b.stamp(sign, 0, 2.287, z + 0.299, 2.317, 0.369)
  for (const s of [-1, 1]) {
    const x = s * (f.width / 2 - 0.51)
    b.block(x, 0.841, z - 0.052, 0.773, 1.682, 0.269, 0x714932, wood)
    for (let j = 0; j < 3; j++) {
      b.block(x, 0.91 + 0.265 * j, z + 0.183, 0.768, 0.053, 0.287, brass)
      for (let i = 0; i < 5; i++)
        fruit(
          stock,
          x + (i - 2) * 0.137,
          1.009 + 0.265 * j,
          z + 0.18,
          0.143,
          0.157,
          0.146,
          juices[(j * 2 + (i % 2)) % 6],
        )
    }
  }
}

// Glazed cases have a sloped front pane, not a tilted box intersecting
// the counter. The ends taper by the same fraction of the glass depth.
const endPane = new T.BoxGeometry()
const pos = endPane.attributes.position
for (let i = 0; i < pos.count; i++) if (pos.getY(i) > 0 && pos.getZ(i) > 0) pos.setZ(i, 0.34)
endPane.computeVertexNormals()

function glazing(
  b: Shop,
  x: number,
  front: number,
  w: number,
  deck: number,
  cap: number,
  trim: number,
  double: boolean,
  bays: number,
) {
  const face = front - 0.059,
    depth = 0.718,
    rise = cap - deck,
    rake = depth * 0.16
  const pitch = -Math.atan2(rake, rise),
    span = Math.hypot(rise, rake)
  const glass = 0xd5f4fa
  b.block(x, cap, face - (depth + rake) / 2, w, 0.015, depth - rake, glass, windowGlass)
  b.block(x, deck + rise / 2, face - rake / 2, w, span, 0.014, glass, windowGlass, 0, pitch)
  for (const s of [-1, 1])
    b.block(
      x + s * (w / 2 - 0.013),
      deck + rise / 2,
      face - depth / 2,
      0.014,
      rise,
      depth,
      glass,
      windowGlass,
      0,
      0,
      0,
      endPane,
    )
  for (let j = 0; j <= bays; j++) {
    const u = x + (j / bays - 0.5) * (w - 0.028)
    b.block(u, deck + rise / 2, face - rake / 2, 0.025, span, 0.024, trim, steel, 0, pitch)
    b.block(u, deck + rise / 2, face - depth, 0.029, rise, 0.027, trim, steel)
    b.block(u, cap, face - (depth + rake) / 2, 0.027, 0.021, depth - rake, trim, steel)
  }
  for (const z of [face - rake, face - depth]) b.block(x, cap, z, w, 0.025, 0.031, trim, steel)
  b.block(x, cap - 0.021, face - rake - 0.017, w - 0.035, 0.017, 0.026, paper, glow)
  if (double) {
    b.block(x, deck + 0.294, front - 0.477, w, 0.018, 0.598, glass, windowGlass)
    b.block(x, deck + 0.294, front - 0.186, w, 0.019, 0.019, trim, steel)
    b.block(x, deck + 0.28, front - 0.199, w - 0.04, 0.011, 0.024, warm, glow)
  }
}

function tag(b: Shop, label: Print, x: number, y: number, z: number) {
  b.block(x, y + 0.041, z, 0.186, 0.082, 0.016, brass, steel, 0, -0.395)
  b.stamp(label, x, y + 0.045, z + 0.01, 0.178, 0.075, 0, -0.395)
}

function drink(b: Shop, type: Product, x: number, y: number, z: number, i: number) {
  if (type === 'vinegar') {
    for (let j = -1; j <= 1; j++) {
      const u = x + j * 0.121
      round(b, u, y + 0.091, z, 0.079, 0.182, [0xb64444, 0xd58c45, 0x8b4853, 0xcfa452][i % 4])
      round(b, u, y + 0.087, z, 0.081, 0.096, paper)
      round(b, u, y + 0.211, z, 0.041, 0.074, brass)
    }
  } else if (type === 'juice') {
    round(b, x, y + 0.116, z - 0.066, 0.171, 0.232, juices[i % 6])
    round(b, x, y + 0.239, z - 0.066, 0.183, 0.022, paper)
    round(b, x, y + 0.033, z - 0.066, 0.173, 0.063, paper)
    for (const d of [-1, 1]) fruit(b, x + 0.077 * d, y + 0.059, z + 0.114, 0.122, 0.117, 0.122, juices[i % 6])
  } else if (type === 'coffee') {
    for (let j = 0; j < 5; j++) {
      b.block(x, y + 0.023 + j * 0.048, z - 0.066, 0.343, 0.045, 0.1, tins[i % 4])
      round(b, x + 0.069 * (j - 2), y + 0.024, z + 0.113, 0.057, 0.045, tins[(i + j) % 4])
      round(b, x + 0.069 * (j - 2), y + 0.048, z + 0.113, 0.067, 0.006, brass)
    }
  } else {
    for (const d of [-1, 1]) for (const a of [-1, 0, 1]) teaTin(b, x + a * 0.118, y, z + d * 0.101, i + a + 1)
  }
}

const screen = (text: string) =>
  print(214, 126, (c) => {
    c.fillStyle = '#d7eeeb'
    c.fillRect(0, 0, 214, 126)
    c.fillStyle = '#2f6052'
    c.fillRect(0, 0, 214, 13)
    label(c, text, 107, 65, 37, '#244540', 600, 'center')
  })
const serviceScreen = screen('ご案内'),
  checkout = screen('お会計')

function serviceDesk(b: Shop, stock: Shop, width: number, deck: number, z: number, exchange: boolean) {
  const n = Math.max(1, Math.floor((width - 1.6) / 1.69))
  for (let i = 0; i < n; i++) {
    const x = (width - 1.6) * ((i + 0.5) / n - 0.5)
    if (exchange) {
      b.block(x, deck + 0.191, z, 0.72, 0.382, 0.392, 0xc9cbcb, steel)
      b.block(x, deck + 0.234, z + 0.201, 0.467, 0.244, 0.04, charcoal)
      b.block(x, deck + 0.236, z + 0.224, 0.431, 0.211, 0.012, 0x7cafb8, glow)
      b.block(x, deck + 0.065, z + 0.202, 0.312, 0.033, 0.044, charcoal)
    } else {
      b.block(x, deck + 0.008, z + 0.086, 0.581, 0.016, 0.394, 0x32463e)
      stock.block(x, deck + 0.021, z + 0.088, 0.222, 0.012, 0.296, paper, solid, -0.12)
      stock.block(x + 0.199, deck + 0.024, z + 0.069, 0.013, 0.014, 0.157, charcoal, solid, 0.27)
      b.block(x + 0.489, deck + 0.083, z - 0.04, 0.22, 0.166, 0.12, 0xd1ba8e, steel)
      for (let j = 0; j < 4; j++)
        stock.block(
          x + 0.489,
          deck + 0.18 + 0.014 * j,
          z - 0.014 - j * 0.017,
          0.183,
          0.164,
          0.011,
          j % 2 ? paper : 0x9b3f42,
        )
    }
  }
}

function counter(
  b: Shop,
  f: FoodCase,
  front: number,
  deck: number,
  sign: Print,
  col: number,
  style: number,
  trim: number,
) {
  const w = f.width - 0.082
  const light = style === 1 || style === 2
  const patina = light ? 0xd2ac83 : style === 3 ? col : 0x62432e
  b.block(0, 0.057, front - 0.446, w - 0.148, 0.114, 0.701, charcoal)
  b.block(0, (deck + 0.071) / 2, front - 0.438, w - 0.069, deck - 0.14, 0.763, patina, wood)
  b.block(0, 0.118, front - 0.442, w - 0.053, 0.024, 0.784, trim, steel)
  b.block(0, deck - 0.033, front - 0.431, w, 0.066, 0.843, light ? paper : charcoal)
  b.block(0, deck - 0.072, front - 0.047, w - 0.042, 0.019, 0.023, warm, glow)
  const sy = deck / 2 + 0.021,
    sw = Math.min(1.61, w * 0.397)
  b.block(0, sy, front - 0.04, sw + 0.06, sw * 0.16 + 0.048, 0.044, trim, steel)
  b.stamp(sign, 0, sy, front - 0.014, sw, sw * 0.16)
  for (const s of [-1, 1]) {
    if (style === 0 || style === 2) {
      const span = (w - sw) / 2 - 0.196,
        n = Math.floor(span / 0.096)
      for (let j = 0; j < n; j++)
        b.block(
          s * (w / 2 - 0.129 - (j * span) / n),
          sy,
          front - 0.05,
          0.027,
          deck - 0.25,
          0.034,
          style ? 0x96623f : 0x432824,
        )
    } else {
      const span = (w - sw) / 2 - 0.231
      for (const t of [-1, 1])
        b.block(
          s * ((w + sw) / 4),
          sy + (t * (deck - 0.328)) / 2,
          front - 0.05,
          span,
          0.013,
          0.022,
          trim,
          steel,
        )
    }
  }
}

function display(b: Shop, stock: Shop, f: FoodCase, cards: Map<string, Print>, previous?: number) {
  const { name, kind } = f
  let seed = 1
  for (const ch of name) seed = (Math.imul(31, seed) + ch.charCodeAt(0)) >>> 0
  const type = specialty(f)
  const atelier = name.startsWith('アトリエうかい')
  const style = atelier ? 2 : seed % 4,
    col = finish(f, seed, previous)
  const sign = fascia(name, col, kind === 'wagashi' || kind === 'tea' || style % 2 === 0)
  const trim = kind === 'deli' || (kind === 'cake' && style > 1) ? silver : brass
  const front = f.depth / 2 - 0.038
  const service = kind === 'service'
  const open = service || kind === 'tea' || kind === 'bakery' || (kind === 'gift' && style === 1)
  const double = kind === 'cake' || kind === 'chocolate' || (kind === 'wagashi' && style % 2 === 0) || atelier
  const deck = open ? 0.967 : double ? 0.601 : 0.737 + style * 0.025
  const cap = double ? 1.295 : 1.155 + 0.047 * style
  if (type === 'juice') juiceBar(b, stock, f, sign)
  else backBar(b, stock, f, sign, col, style, type)
  counter(b, f, front, deck, sign, col, style, trim)
  const cash = type !== 'exchange' && (service || (seed & 16) !== 0 || f.width > 5.3)
  const side = seed & 32 ? 1 : -1,
    till = cash ? 0.878 : 0
  const w = f.width - 0.185 - till,
    x = (-side * till) / 2
  if (cash) {
    const u = side * (f.width / 2 - 0.533)
    const top = open ? deck : 0.964
    if (!open) {
      b.block(u, (top + deck - 0.035) / 2, front - 0.436, till - 0.038, top - deck - 0.035, 0.752, col)
      b.block(u, top - 0.019, front - 0.436, till - 0.022, 0.038, 0.788, paper)
    }
    terminal(b, u - 0.12, top, front - 0.483, service ? serviceScreen : checkout)
    b.block(u, top + 0.013, front - 0.186, 0.305, 0.026, 0.151, charcoal)
    b.block(u, top + 0.027, front - 0.186, 0.283, 0.006, 0.126, 0x57635e)
  }
  const productCard = (text: string) => {
    if (!cards.has(text)) cards.set(text, card(text))
    return cards.get(text)!
  }
  if (service) {
    serviceDesk(b, stock, f.width, deck, front - 0.441, type === 'exchange')
    tag(b, productCard(samples[type][0]), -side * (f.width / 2 - 0.483), deck, front - 0.2)
    return col
  }
  const bays = Math.max(1, Math.round(w / 1.78))
  if (open) {
    b.block(x, deck + 0.098, front - 0.07, w, 0.196, 0.014, 0xd5f4fa, windowGlass)
    for (let i = 0; i <= bays; i++)
      b.block(x + (i / bays - 0.5) * w, deck + 0.098, front - 0.07, 0.017, 0.196, 0.022, trim, steel)
  } else glazing(b, x, front, w, deck, cap, trim, double, bays)

  // Centre the trays between mullions so neither the cards nor the samples
  // get cut in half. The lower tier extends towards the customer.
  const count = Math.max(2, Math.floor((w - 0.091) / bays / 0.474)) * bays
  const pitch = (w - 0.091) / count
  const sweets = kind === 'cake' || kind === 'wagashi' || kind === 'gift' || kind === 'chocolate'
  for (let layer = 0; layer < (double ? 2 : 1); layer++) {
    const y = deck + layer * 0.303,
      z = front - 0.451 - layer * 0.039
    for (let j = 0; j < count; j++) {
      const u = x + (j + 0.5 - count / 2) * pitch
      const index = j + layer * 2 + ((seed >> 8) & 3)
      const i = index % 4
      tag(b, productCard(samples[type][index % samples[type].length]), u, y, z + 0.272)
      const tray =
        kind === 'bakery' ? 0xb28356 : kind === 'chocolate' || kind === 'wagashi' ? charcoal : paper
      stock.block(u, y + 0.013, z, pitch - 0.022, 0.026, 0.448, tray)
      if (sweets) confection(stock, type, u, y + 0.026, z, pitch - 0.032, i)
      else if (kind === 'tea') drink(stock, type, u, y + 0.026, z, index)
      else savoury(stock, type, u, y + 0.026, z, pitch - 0.032, i)
    }
  }
  return col
}

export function depachikaCases(parent: T.Group, cases: FoodCase[]): void {
  const hall = new Shop(parent),
    stock = new Map<string, Shop>(),
    cards = new Map<string, Print>()
  let color: number | undefined
  for (const [i, f] of cases.entries()) {
    const cell = Math.floor(f.x / 19) + '/' + Math.floor(f.z / 19)
    if (!stock.has(cell)) stock.set(cell, new Shop(parent))
    const prior = cases[i - 1]
    const adjacent =
      prior &&
      prior.yaw === f.yaw &&
      Math.hypot(f.x - prior.x, f.z - prior.z) < (f.width + prior.width) / 2 + 0.2
    color = display(hall.at(f), stock.get(cell)!.at(f), f, cards, adjacent ? color : undefined)
  }
  // Lettering and cards stay anchored to the permanent casework. Only
  // the loose contents need a separate, short draw range per aisle.
  hall.press.finish(hall, hall)
  hall.finish(84)
  for (const s of stock.values()) s.finish(17)
}
