import * as T from 'three'
import { printedAtlas } from '../../../../core/printedTexture.ts'
import { Batch, label, random } from '../../../../core/art.ts'

// Generic stock categories never put a made-up price or tenant name on a
// real shop. The actual floor-specific fascia is selected separately.
export const tenants = {
  patisserie: [
    '洋菓子',
    'PATISSERIE',
    '#773949',
    '#ffe1a6',
    '苺タルト',
    'モンブラン',
    'ショコラ',
    '季節のケーキ',
  ],
  bakery: ['パン', 'BAKERY', '#74341f', '#fff4db', '塩パン', 'クロワッサン', 'メロンパン', 'あんぱん'],
  coffee: ['喫茶', 'CAFE', '#134136', '#ffe7b0', 'カフェラテ', 'ブレンド', 'カプチーノ', 'コーヒー'],
  bento: ['お食事', 'DINING', '#632626', '#ffe9c3', '惣菜', 'お弁当', 'おにぎり', '季節の御膳'],
  wagashi: ['和菓子', 'WAGASHI', '#414025', '#f6edcc', '桜もち', '豆大福', '抹茶団子', '栗まんじゅう'],
  bags: [
    '鞄・革小物',
    'ACCESSORIES',
    '#efe0c5',
    '#483430',
    'トートバッグ',
    'ミニバッグ',
    '本革バッグ',
    'ハンドバッグ',
  ],
  dress: ['婦人服', 'WOMENSWEAR', '#31272c', '#fff5df', 'ワンピース', 'コート', 'ブラウス', 'スカート'],
  tailor: ['紳士服', 'MENSWEAR', '#183442', '#fae7c4', 'ジャケット', 'シャツ', 'コート', 'パンツ'],
  books: ['書籍', 'BOOKS', '#223967', '#fff6de', '旅行', '人文', 'デザイン', '建築と街'],
  perfume: ['化粧品', 'BEAUTY', '#eed8d5', '#572642', 'ローズ', 'ホワイトティー', '金木犀', 'ゆず'],
  knit: ['ニット', 'KNITWEAR', '#446961', '#fff3df', 'ニット', 'カーディガン', 'セーター', 'マフラー'],
  chocolate: [
    'チョコレート',
    'CHOCOLATE',
    '#402326',
    '#ffc686',
    '生チョコ',
    'トリュフ',
    'プラリネ',
    'ガトーショコラ',
  ],
  watches: ['時計', 'TIMEPIECES', '#24272e', '#faebc2', 'クロノグラフ', '腕時計', '自動巻', 'メンテナンス'],
  camera: ['カメラ', 'CAMERAS', '#313641', '#f9e8c8', '交換レンズ', '一眼レフ', 'ミラーレス', 'カメラ用品'],
  grocery: ['食品', 'GROCERY', '#554539', '#ffeecc', '食品', 'ドリンク', '菓子', '惣菜'],
  electronics: [
    '電子機器',
    'ELECTRONICS',
    '#292c34',
    '#fff9ea',
    'スマートフォン',
    'タブレット',
    'アクセサリー',
    '充電器',
  ],
  glasses: ['めがね', 'EYEWEAR', '#343137', '#f1edf1', 'サングラス', 'フレーム', 'レンズ', 'メガネケース'],
  tea: ['お茶', 'TEA', '#345640', '#f1eacb', '茶葉', 'ティーバッグ', '茶器', 'ギフト'],
  jewelry: ['アクセサリー', 'JEWELRY', '#3c3536', '#efd1aa', 'リング', 'ネックレス', 'ピアス', 'イヤリング'],
  plants: ['グリーン', 'PLANTS', '#293e31', '#f7ead6', '観葉植物', 'プランター', '鉢', '植物'],
  exhibit: ['展示', 'EXHIBITION', '#222c36', '#fff7e5', '展示', '交流', 'イベント', '体験'],
  lifestyle: ['雑貨', 'LIFESTYLE', '#a18262', '#fffbe5', '小物', '雑貨', '生活用品', 'ギフト'],
  lounge: ['受付', 'RECEPTION', '#664535', '#eee6d8', '受付', 'ご案内', '予約', 'サービス'],
  shoes: ['シューズ', 'FOOTWEAR', '#382a24', '#ffefdf', 'シューズ', 'スニーカー', 'レザー', 'ケア用品'],
  spirits: ['洋酒', 'SPIRITS', '#282822', '#ebd090', 'グラス', '洋酒', 'ボトル', 'ギフト'],
  takeaway: ['フード', 'FOOD', '#75362b', '#fff7ec', 'フード', 'サイド', 'ドリンク', 'テイクアウト'],
  pharmacy: ['ドラッグストア', 'DRUGSTORE', '#16528c', '#ffffff', '日用品', '化粧品', '衛生用品', 'ヘアケア'],
  atm: ['ATM', 'ATM', '#135b44', '#f5f8d4', 'ATM', '取扱時間', 'ご案内', 'お知らせ'],
  repair: ['リペア', 'REPAIR', '#a63323', '#fff4db', '靴修理', '合カギ', '時計', 'バッグ'],
  exchange: ['チケット', 'TICKETS', '#143653', '#f1f5fa', '商品券', '交通', '旅行', 'チケット'],
  donut: ['ドーナツ', 'DONUTS', '#a03420', '#fff2dd', 'ドーナツ', 'パイ', 'コーヒー', '紅茶'],
  service: ['駅のご案内', 'INFORMATION', '#155681', '#ffffff', 'きっぷ', '列車', '乗換', '駅構内図'],
} as const

export type Tenant = keyof typeof tenants
const names = Object.keys(tenants) as Tenant[]
const cellW = 1024, cellH = 256, atlasColumns = 2
const atlasW = cellW * atlasColumns, atlasH = cellH * Math.ceil(names.length / atlasColumns)
// Keep the lettering near 3/4 resolution on both axes. Only the vertically
// graded wood backdrop needs the short strip underneath the text.
const textH = 192
const lettering = { top: 0, sx: cellW / 1408, sy: textH / 256 }
const backdrop = { top: textH, sx: cellW / 640, sy: (cellH - textH) / 256 }
function region(i: number, part: typeof lettering) {
  return {
    x: (i % atlasColumns) * cellW, y: Math.floor(i / atlasColumns) * cellH + part.top,
    sx: part.sx, sy: part.sy,
  }
}

const byScene = new WeakMap<T.Object3D, T.MeshBasicMaterial>()
export function printAtlas(scene: T.Object3D) {
  const cached = byScene.get(scene)
  if (cached?.map instanceof T.CanvasTexture && cached.map.source.data.width) return cached
  const map = printedAtlas(atlasW, atlasH, names, (c, key, i) => {
    const rng = random(371 + i)
    const [title, sub, bg, ink, ...goods] = tenants[key]
    const text = region(i, lettering)
    c.save()
    c.translate(text.x, text.y)
    c.scale(text.sx, text.sy)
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
      const item = goods[j]
      label(c, item, 1215, 99 + j * 39, 24, ink, 500, 'center', 301)
      c.fillStyle = '#fff4df'
      c.fillRect(j * 256 + 3, 181, 250, 72)
      label(c, item, j * 256 + 128, 216, 28, '#332624', 600, 'center', 231)
    }
    c.restore()

    // Warm downlight pools, millwork grain and recessed corners behind the actual stock.
    const back = region(i, backdrop)
    c.save()
    c.translate(back.x, back.y)
    c.scale(back.sx, back.sy)
    c.beginPath()
    c.rect(0, 0, 640, 256)
    c.clip()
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
  const material = new T.MeshBasicMaterial({ map, color: new T.Color(1.25, 1.2, 1.15) })
  byScene.set(scene, material)
  return material
}

export type Lease = readonly [name: string, category: Tenant, background?: string, ink?: string]
const columns = 4,
  sw = 768,
  sh = 132,
  perPage = columns * Math.floor(2048 / sh)
function storePage(stores: readonly Lease[]) {
  const rows = Math.max(1, Math.ceil(stores.length / columns))
  const map = printedAtlas(sw * columns, sh * rows, stores, (c, [name, key, bg, ink], i) => {
    const left = (i % columns) * sw,
      top = Math.floor(i / columns) * sh
    c.fillStyle = bg ?? tenants[key][2]
    c.fillRect(left, top, sw, sh)
    const font =
      key === 'bags' || key === 'dress' || key === 'tailor'
        ? 'Georgia, "Yu Mincho", serif'
        : '"Meiryo", sans-serif'
    c.font = '600 83px ' + font
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillStyle = ink ?? tenants[key][3]
    c.fillText(name, left + sw * 0.5, top + sh * 0.53, sw - 58)
  })
  return {
    rows,
    material: new T.MeshBasicMaterial({ map, color: new T.Color(1.28, 1.23, 1.18) }),
  }
}

export function storeSigns(stores: readonly Lease[]) {
  const pages = [storePage(stores.slice(0, perPage))]
  for (let i = perPage; i < stores.length; i += perPage)
    pages.push(storePage(stores.slice(i, i + perPage)))
  return { names: stores.map((a) => a[0]), pages, ...pages[0] }
}

class Sheet {
  private positions: number[] = []
  private uvs: number[] = []
  private indices: number[] = []

  add(
    x: number,
    y: number,
    z: number,
    angle: number,
    w: number,
    h: number,
    u: number,
    v: number,
    width: number,
    size: number,
  ) {
    const n = this.positions.length / 3
    for (const [a, b] of [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ]) {
      const s = (a - 0.5) * w
      this.positions.push(x + s * Math.cos(angle), y + (b - 0.5) * h, z - s * Math.sin(angle))
      this.uvs.push(u + width * a, 1 - v - size * (1 - b))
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

// Each bay submits only the pages that contain its own fascias.
export class Prints {
  private goods = new Sheet()
  private fronts = new Map<T.Material, Sheet>()
  private sheet?: ReturnType<typeof storeSigns>
  private current = -1
  constructor(sheet?: ReturnType<typeof storeSigns>) {
    this.sheet = sheet
  }
  select(name: string) {
    this.current = this.sheet?.names.indexOf(name) ?? -1
    if (this.current < 0) throw Error('Unknown shop: ' + name)
  }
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
    if (part === 'sign' && this.current >= 0 && this.sheet) {
      const { rows, material } = this.sheet.pages[Math.floor(this.current / perPage)]
      const index = this.current % perPage
      let fronts = this.fronts.get(material)
      if (!fronts) this.fronts.set(material, fronts = new Sheet())
      fronts.add(
        x,
        y,
        z,
        angle,
        w,
        h,
        ((index % columns) + 2 / sw) / columns,
        (Math.floor(index / columns) + 2 / sh) / rows,
        (1 - 4 / sw) / columns,
        (1 - 4 / sh) / rows,
      )
      return
    }
    const cell = region(names.indexOf(key), part === 'back' ? backdrop : lettering)
    const [u, v, width, size] =
      part === 'sign'
        ? [2, 2, 1020, 174]
        : part === 'menu'
          ? [1026, 2, 380, 252]
          : part === 'back'
            ? [3, 3, 634, 250]
            : [part * 256 + 5, 183, 246, 68]
    this.goods.add(
      x,
      y,
      z,
      angle,
      w,
      h,
      (cell.x + u * cell.sx) / atlasW,
      (cell.y + v * cell.sy) / atlasH,
      width * cell.sx / atlasW,
      size * cell.sy / atlasH,
    )
  }
  flush(b: Batch, material: T.Material) {
    this.goods.flush(b, material)
    for (const [page, fronts] of this.fronts) fronts.flush(b, page)
  }
}
