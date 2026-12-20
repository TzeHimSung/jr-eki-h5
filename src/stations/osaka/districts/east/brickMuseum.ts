import * as T from 'three'
import { Batch, glow, label, solid, steel, warm } from '../../../../core/art.ts'
import { signMaterial } from '../../signage/index.ts'

export interface BrickExhibit {
  readonly id: string
  readonly num: string
  readonly z: number
  readonly jp: string
  readonly en: string
  readonly caption: string
  readonly pieces: string
}

export const brickMuseumSpan = {
  z0: -218.44,
  z1: -190.6,
  xBack: 3.92,
  xFront: 6.48,
} as const

export const brickExhibits: readonly BrickExhibit[] = [
  {
    id: 'great-wave',
    num: '01',
    z: -193.88,
    jp: '神奈川沖浪裏',
    en: 'The Great Wave off Kanagawa',
    caption: '葛飾北斎 浮世絵立体再現 · 三井淳平',
    pieces: '約50,000ピース / approx. 50,000 bricks',
  },
  {
    id: 'dragon-clouds',
    num: '02',
    z: -199.2,
    jp: '雲龍図',
    en: 'Dragon and Clouds',
    caption: '水墨画モチーフ立体作品 · 三井淳平',
    pieces: '約70,000ピース / approx. 70,000 bricks',
  },
  {
    id: 'arashiyama',
    num: '03',
    z: -204.52,
    jp: '京都・嵐山',
    en: 'Kyoto Arashiyama',
    caption: '渡月橋と桂川・紅葉の風景 · 三井淳平',
    pieces: '約50,000ピース / approx. 50,000 bricks',
  },
  {
    id: 'kyo-train-garaku',
    num: '04',
    z: -209.84,
    jp: '京とれいん 雅洛',
    en: 'Hankyu Kyo-Train Garaku',
    caption: '阪急電車 観光特急7000系 · 三井淳平',
    pieces: '約45,000ピース / approx. 45,000 bricks',
  },
  {
    id: 'future-osaka',
    num: '05',
    z: -215.16,
    jp: '未来のOSAKA',
    en: 'Future OSAKA',
    caption: '梅田スカイラインと未来都市 · 三井淳平',
    pieces: '約80,000ピース / approx. 80,000 bricks',
  },
]

function headerBannerMaterial() {
  return signMaterial(
    'hankyu-brick-museum-hero',
    9.4,
    1.08,
    (c, w, h) => {
      c.fillStyle = '#151820'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#c9a468'
      c.fillRect(0, 0, w, 6)
      c.fillRect(0, h - 6, w, 6)
      // Brick mosaic emblem on left
      const colors = ['#d01012', '#f5c400', '#0055bf', '#237841', '#fe8a18', '#ffffff']
      const cell = Math.round(h * 0.2)
      const ox = Math.round(h * 0.28)
      const oy = Math.round(h * 0.2)
      for (let row = 0; row < 3; row++) {
        for (let col = 0; col < 4; col++) {
          const bx = ox + col * (cell + 4)
          const by = oy + row * (cell + 4)
          c.fillStyle = colors[(row * 4 + col) % colors.length]
          c.fillRect(bx, by, cell, cell)
          c.fillStyle = 'rgba(255,255,255,0.28)'
          c.beginPath()
          c.arc(bx + cell * 0.5, by + cell * 0.5, cell * 0.26, 0, Math.PI * 2)
          c.fill()
        }
      }
      const tx = ox + 4 * (cell + 4) + h * 0.34
      label(c, 'HANKYU BRICK MUSEUM', tx, h * 0.38, h * 0.36, '#ffffff', 820, 'left', w - tx - 32)
      label(
        c,
        '阪急ブリックミュージアム  ·  プロビルダー 三井淳平 常設展示  |  Permanent Brick Art Gallery',
        tx,
        h * 0.74,
        h * 0.175,
        '#e5d5b7',
        600,
        'left',
        w - tx - 32,
      )
    },
    { pxPerMeter: 180, maxW: 1536, maxH: 256, name: 'Hankyu Brick Museum hero', theme: 'hankyu' },
  )
}

function sideBannerMaterial(id: string, topText: string, subText: string, accent: string) {
  return signMaterial(
    `hankyu-brick-museum-side-${id}`,
    5.4,
    0.84,
    (c, w, h) => {
      c.fillStyle = '#191d26'
      c.fillRect(0, 0, w, h)
      c.fillStyle = accent
      c.fillRect(0, 0, 14, h)
      c.fillRect(w - 14, 0, 14, h)
      label(c, topText, w * 0.5, h * 0.36, h * 0.28, '#fff7e8', 760, 'center', w * 0.88)
      label(c, subText, w * 0.5, h * 0.72, h * 0.19, '#cfd6df', 560, 'center', w * 0.88)
    },
    { pxPerMeter: 180, maxW: 1024, maxH: 192, name: `Hankyu Brick Museum ${id}`, theme: 'hankyu' },
  )
}

function plaqueMaterial(ex: BrickExhibit) {
  return signMaterial(
    `hankyu-brick-plaque-${ex.id}`,
    1.68,
    0.42,
    (c, w, h) => {
      c.fillStyle = '#14171e'
      c.fillRect(0, 0, w, h)
      c.strokeStyle = '#c8a369'
      c.lineWidth = 4
      c.strokeRect(4, 4, w - 8, h - 8)
      c.fillStyle = '#c8a369'
      c.fillRect(14, 14, h * 0.72, h - 28)
      label(c, ex.num, 14 + h * 0.36, h * 0.52, h * 0.34, '#14171e', 840, 'center')
      const tx = 14 + h * 0.72 + 18
      label(c, `${ex.jp}   ${ex.en}`, tx, h * 0.3, h * 0.24, '#ffffff', 760, 'left', w - tx - 18)
      label(c, ex.caption, tx, h * 0.59, h * 0.165, '#e2d2b5', 560, 'left', w - tx - 18)
      label(c, ex.pieces, tx, h * 0.82, h * 0.145, '#9ea7b4', 520, 'left', w - tx - 18)
    },
    { pxPerMeter: 360, maxW: 640, maxH: 192, name: `Brick Museum plaque ${ex.en}`, theme: 'hankyu' },
  )
}

function backdropMaterial(ex: BrickExhibit) {
  return signMaterial(
    `hankyu-brick-backdrop-${ex.id}`,
    4.04,
    2.24,
    (c, w, h) => {
      if (ex.id === 'great-wave') {
        const g = c.createLinearGradient(0, 0, 0, h)
        g.addColorStop(0, '#e8dcc0')
        g.addColorStop(0.55, '#dfd0ae')
        g.addColorStop(1, '#c6b38b')
        c.fillStyle = g
        c.fillRect(0, 0, w, h)
        // Subtle traditional woodblock cartouche in upper-left
        c.fillStyle = '#d6c39d'
        c.fillRect(w * 0.06, h * 0.09, w * 0.065, h * 0.36)
        c.strokeStyle = '#6b4f34'
        c.lineWidth = 3
        c.strokeRect(w * 0.06, h * 0.09, w * 0.065, h * 0.36)
        c.fillStyle = '#a8362a'
        c.fillRect(w * 0.075, h * 0.14, w * 0.035, h * 0.07)
      } else if (ex.id === 'dragon-clouds') {
        const g = c.createLinearGradient(0, 0, w, h)
        g.addColorStop(0, '#ded6c5')
        g.addColorStop(0.5, '#cfc5b2')
        g.addColorStop(1, '#b8ae99')
        c.fillStyle = g
        c.fillRect(0, 0, w, h)
        // Subtle folding-screen gold vertical ribs
        c.strokeStyle = 'rgba(130,115,92,0.35)'
        c.lineWidth = 3
        for (let i = 1; i < 6; i++) {
          c.beginPath()
          c.moveTo((w * i) / 6, 0)
          c.lineTo((w * i) / 6, h)
          c.stroke()
        }
      } else if (ex.id === 'arashiyama') {
        const g = c.createLinearGradient(0, 0, 0, h)
        g.addColorStop(0, '#4f7aa3')
        g.addColorStop(0.55, '#89aecb')
        g.addColorStop(1, '#d7d6c8')
        c.fillStyle = g
        c.fillRect(0, 0, w, h)
      } else if (ex.id === 'kyo-train-garaku') {
        const g = c.createLinearGradient(0, 0, 0, h)
        g.addColorStop(0, '#2a1c20')
        g.addColorStop(1, '#181114')
        c.fillStyle = g
        c.fillRect(0, 0, w, h)
        // Warm Kyoto lattice ribs in backdrop
        c.fillStyle = 'rgba(186,138,88,0.22)'
        for (let i = 0; i < 24; i++) c.fillRect(i * (w / 24), 0, 4, h)
        c.fillStyle = 'rgba(210,168,108,0.3)'
        c.fillRect(0, h * 0.24, w, 4)
        c.fillRect(0, h * 0.76, w, 4)
      } else {
        const g = c.createLinearGradient(0, 0, 0, h)
        g.addColorStop(0, '#0f1b32')
        g.addColorStop(0.6, '#1c3154')
        g.addColorStop(1, '#2b4368')
        c.fillStyle = g
        c.fillRect(0, 0, w, h)
        // Soft dusk horizon glow
        c.fillStyle = 'rgba(255,196,120,0.16)'
        c.fillRect(0, h * 0.72, w, h * 0.28)
      }
    },
    { pxPerMeter: 160, maxW: 768, maxH: 448, name: `Brick Museum backdrop ${ex.id}`, theme: 'hankyu' },
  )
}

function buildGreatWave(b: Batch, vz: number) {
  // Inset voxel helper prevents coplanar z-fighting between adjacent bricks
  const vox = (x: number, y: number, z: number, w: number, h: number, d: number, col: number) =>
    b.block(x, y, vz + z, Math.max(0.02, w - 0.004), Math.max(0.02, h - 0.004), Math.max(0.02, d - 0.004), col)
  const deep = 0x163968,
    cobalt = 0x24589a,
    sky = 0x5c96cc,
    foam = 0xf4f6f8,
    wood = 0xc59a62

  // Base ocean swell tiers
  for (let i = 0; i < 16; i++) {
    const z = -1.68 + i * 0.22
    const swell = 0.24 + 0.14 * Math.sin(i * 0.65)
    vox(5.22, 1.05 + swell * 0.5, z, 1.56, swell, 0.21, i % 3 === 0 ? cobalt : deep)
    if (i % 2 === 0) vox(5.86, 1.05 + swell + 0.04, z, 0.22, 0.08, 0.19, foam)
  }
  // Distant stepped brick Mt. Fuji (tucked right-center under the arch)
  const fujiX = 4.66,
    fujiZ = 0.56
  for (let tier = 0; tier < 7; tier++) {
    const span = 0.88 - tier * 0.11
    const y = 1.24 + tier * 0.105
    vox(fujiX, y, fujiZ, 0.34 - tier * 0.03, 0.1, span, tier >= 5 ? foam : 0x1e385c)
  }
  // Sweeping curling Great Wave crest arching from south (-z) up and north (+z)
  const waveArc: readonly [number, number, number, number, number, number][] = [
    [5.06, 1.38, -1.42, 0.72, 0.44, 0.54],
    [5.12, 1.68, -1.16, 0.78, 0.42, 0.52],
    [5.18, 2.02, -0.92, 0.82, 0.42, 0.5],
    [5.24, 2.34, -0.66, 0.84, 0.38, 0.48],
    [5.3, 2.6, -0.36, 0.82, 0.32, 0.46],
    [5.38, 2.74, -0.02, 0.76, 0.26, 0.44],
    [5.48, 2.68, 0.34, 0.68, 0.24, 0.4],
    [5.58, 2.48, 0.66, 0.56, 0.22, 0.34],
  ]
  for (const [i, [x, y, z, w, h, d]] of waveArc.entries()) {
    vox(x, y, z, w, h, d, i < 3 ? deep : i < 6 ? cobalt : sky)
    // Bright white brick foam claws crowning the breaking lip
    vox(x + 0.18, y + h * 0.5 + 0.08, z + 0.06, w * 0.62, 0.16, d * 0.78, foam)
    if (i >= 4) {
      vox(x + 0.34, y - 0.06, z + 0.2, 0.22, 0.18, 0.18, foam)
      vox(x + 0.28, y - 0.24, z + 0.34, 0.14, 0.14, 0.14, foam)
    }
  }
  // Secondary foreground breaking wave curl
  for (let i = 0; i < 6; i++) {
    const z = -0.78 + i * 0.22
    const h = 0.26 + Math.sin((i / 5) * Math.PI) * 0.42
    vox(5.68, 1.24 + h * 0.5, z, 0.34, h, 0.2, i % 2 ? sky : cobalt)
    vox(5.74, 1.28 + h, z, 0.26, 0.11, 0.18, foam)
  }
  // Wooden oshiokuri-bune boats riding the swell
  for (const [bx, by, bz] of [
    [5.46, 1.38, 0.24],
    [5.64, 1.32, 1.18],
  ]) {
    vox(bx, by, bz, 0.2, 0.1, 0.96, wood)
    vox(bx, by + 0.08, bz - 0.34, 0.16, 0.1, 0.26, 0xa87d4a)
  }
}

function buildDragonClouds(b: Batch, vz: number) {
  const vox = (x: number, y: number, z: number, w: number, h: number, d: number, col: number, mat: T.Material = solid) =>
    b.block(x, y, vz + z, Math.max(0.02, w - 0.004), Math.max(0.02, h - 0.004), Math.max(0.02, d - 0.004), col, mat)
  const ink = 0x1b1e23,
    slate = 0x454b54,
    silver = 0x868d96,
    cloud = 0xedeae2

  // Billowing brick sumi-ink cloud banks across lower & upper zones
  const clouds: readonly [number, number, number, number, number, number, number][] = [
    [4.92, 1.22, -1.25, 0.72, 0.34, 0.86, cloud],
    [5.32, 1.32, -0.58, 0.64, 0.38, 0.74, silver],
    [4.88, 1.28, 0.35, 0.76, 0.36, 0.96, cloud],
    [5.28, 1.24, 1.28, 0.68, 0.34, 0.84, silver],
    [4.76, 2.66, -1.12, 0.52, 0.3, 0.78, silver],
    [4.84, 2.74, 0.96, 0.56, 0.32, 0.88, cloud],
  ]
  for (const [x, y, z, w, h, d, col] of clouds) {
    vox(x, y, z, w, h, d, col)
    vox(x + 0.12, y + h * 0.45, z + 0.08, w * 0.68, h * 0.62, d * 0.64, col)
  }
  // Sweeping S-curved 3D dragon torso built from articulated stepped charcoal/slate bricks
  const spine = 18
  for (let i = 0; i < spine; i++) {
    const t = i / (spine - 1)
    const z = -1.48 + t * 2.86
    const y = 1.88 + Math.sin(t * Math.PI * 2.15) * 0.56
    const x = 5.18 + Math.cos(t * Math.PI * 1.9) * 0.34
    const girth = 0.22 + Math.sin(t * Math.PI) * 0.18
    vox(x, y, z, girth + 0.08, girth, 0.22, i % 3 === 0 ? slate : ink)
    // Pale ivory belly scales & dorsal ridge spines
    vox(x + girth * 0.34, y - girth * 0.36, z, girth * 0.45, 0.08, 0.18, cloud)
    if (i % 2 === 0) vox(x - 0.06, y + girth * 0.56, z, 0.1, 0.14, 0.1, silver)
  }
  // Sculpted brick dragon head on right-center foreground
  const hx = 5.56,
    hy = 2.28,
    hz = 0.52
  vox(hx, hy, hz, 0.44, 0.34, 0.48, ink)
  vox(hx + 0.18, hy - 0.04, hz + 0.22, 0.34, 0.22, 0.26, slate) // snout
  vox(hx + 0.16, hy + 0.08, hz + 0.08, 0.12, 0.09, 0.12, 0xffbe38, glow) // glowing amber eye
  vox(hx - 0.08, hy + 0.28, hz - 0.12, 0.09, 0.3, 0.09, cloud) // antler horn 1
  vox(hx - 0.04, hy + 0.28, hz + 0.04, 0.09, 0.3, 0.09, cloud) // antler horn 2
  // Flowing ivory whiskers
  vox(hx + 0.26, hy - 0.12, hz + 0.46, 0.06, 0.06, 0.42, cloud)
  vox(hx + 0.22, hy - 0.22, hz - 0.24, 0.06, 0.06, 0.36, cloud)
  // Foreground dragon claw clutching a gleaming pearl
  vox(5.72, 1.66, -0.18, 0.24, 0.16, 0.24, slate)
  vox(5.78, 1.76, -0.18, 0.14, 0.14, 0.14, 0xfff3c4, glow)
}

function buildArashiyama(b: Batch, vz: number) {
  const vox = (x: number, y: number, z: number, w: number, h: number, d: number, col: number) =>
    b.block(x, y, vz + z, Math.max(0.02, w - 0.004), Math.max(0.02, h - 0.004), Math.max(0.02, d - 0.004), col)
  const river = 0x267096,
    shallow = 0x3f95b8,
    timber = 0x9c6d42,
    stone = 0x8b877d,
    foliage = [0xb93224, 0xd86b28, 0xe4b232, 0x2f6338, 0x417a43]

  // Katsura River foreground surface & white-water weir ripples
  vox(5.52, 1.1, 0, 1.14, 0.11, 3.74, river)
  for (let i = 0; i < 6; i++) vox(5.68, 1.16, -1.4 + i * 0.56, 0.62, 0.03, 0.12, shallow)
  // Iconic Togetsukyo wooden bridge spanning the river
  for (let i = 0; i < 7; i++) {
    const bz = -1.35 + i * 0.45
    vox(5.46, 1.24, bz, 0.38, 0.22, 0.12, stone) // bridge pier
  }
  vox(5.46, 1.39, 0, 0.42, 0.09, 3.36, timber) // bridge deck
  for (const dx of [-0.18, 0.18]) {
    vox(5.46 + dx, 1.49, 0, 0.05, 0.11, 3.36, 0xc9a06c) // bridge railings
  }
  // Tiny river sightseeing boats (yakatabune)
  for (const [bx, bz] of [
    [5.84, -0.72],
    [5.86, 0.94],
  ]) {
    vox(bx, 1.2, bz, 0.16, 0.08, 0.42, 0x7a4f2d)
    vox(bx, 1.27, bz, 0.14, 0.07, 0.22, 0xe8ddc2)
  }
  // Rising Arashiyama autumn hillside built from stepped colored brick clusters
  for (let col = 0; col < 14; col++) {
    const z = -1.62 + col * 0.25
    const peak = 4 + Math.round(4 * Math.sin(((col + 1) / 15) * Math.PI))
    for (let row = 0; row < peak; row++) {
      const x = 4.64 - row * 0.045 + (col % 2) * 0.06
      const y = 1.22 + row * 0.18
      vox(x, y, z, 0.42, 0.17, 0.24, foliage[(col * 3 + row * 2) % foliage.length])
    }
  }
  // Miniature 3-tier vermilion temple pagoda tucked on the right hillside
  const px = 5.08,
    pz = 0.82
  for (let tier = 0; tier < 3; tier++) {
    const s = 0.36 - tier * 0.06
    const y = 1.66 + tier * 0.25
    vox(px, y, pz, s, 0.16, s, 0xc83224)
    vox(px, y + 0.11, pz, s + 0.14, 0.065, s + 0.14, 0x262c34)
  }
  vox(px, 2.38, pz, 0.045, 0.2, 0.045, 0xe8be58)
  // Iconic Arashiyama vertical emerald bamboo grove on left bank
  for (let i = 0; i < 8; i++) {
    const bx = 4.92 + (i % 2) * 0.14
    const bz = -1.56 + i * 0.11
    vox(bx, 1.88, bz, 0.055, 1.32, 0.055, i % 2 ? 0x3b7c3f : 0x52994a)
  }
}

function buildKyoTrainGaraku(b: Batch, vz: number) {
  const vox = (x: number, y: number, z: number, w: number, h: number, d: number, col: number, mat: T.Material = solid) =>
    b.block(x, y, vz + z, Math.max(0.02, w - 0.004), Math.max(0.02, h - 0.004), Math.max(0.02, d - 0.004), col, mat)
  const maroon = 0x5c1727,
    cream = 0xf2ead7,
    gold = 0xd8ae58,
    windowGlass = 0x202b36

  // Ballast bed, sleepers, twin steel rails
  vox(5.46, 1.09, 0, 0.88, 0.09, 3.68, 0x62666b)
  for (let i = 0; i < 22; i++) vox(5.46, 1.15, -1.72 + i * 0.163, 0.58, 0.04, 0.07, 0x453a32)
  for (const dx of [-0.18, 0.18]) vox(5.46 + dx, 1.19, 0, 0.04, 0.04, 3.66, 0xbec4cc, steel)
  // Miniature Kyoto-station wooden platform behind the train
  vox(4.68, 1.24, 0, 0.62, 0.36, 3.54, 0x3a3532)
  vox(4.94, 1.43, 0, 0.1, 0.03, 3.52, 0xd8a832) // miniature yellow tactile strip
  // Kyoto red maple bonsai tree + stone lantern on platform
  vox(4.64, 1.66, -1.26, 0.1, 0.46, 0.1, 0x5e3c28)
  vox(4.64, 1.98, -1.26, 0.44, 0.34, 0.44, 0xb82e24)
  vox(4.68, 1.62, 1.28, 0.18, 0.38, 0.18, 0x9b958b)
  vox(4.68, 1.72, 1.28, 0.12, 0.1, 0.12, 0xffe4a8, glow)
  // Two-car scale Hankyu 7000-series "Kyo-Train Garaku"
  for (const carZ of [-0.88, 0.88]) {
    // Underframe & bogies
    vox(5.46, 1.29, carZ, 0.44, 0.14, 1.56, 0x26292e)
    // Main Hankyu maroon lower + upper body
    vox(5.46, 1.64, carZ, 0.5, 0.56, 1.64, maroon)
    // Cream roof stripe & rooftop AC units
    vox(5.46, 1.98, carZ, 0.48, 0.12, 1.64, cream)
    vox(5.46, 2.08, carZ - 0.38, 0.32, 0.09, 0.42, 0xa8aeb5)
    vox(5.46, 2.08, carZ + 0.38, 0.32, 0.09, 0.42, 0xa8aeb5)
    // Signature Kyo-Train Garaku golden round Kyoto marumado windows & fan accent
    for (const wz of [-0.52, 0, 0.52]) {
      vox(5.728, 1.68, carZ + wz, 0.032, 0.24, 0.24, gold, steel)
      vox(5.754, 1.68, carZ + wz, 0.024, 0.17, 0.17, windowGlass)
    }
    // Gold Japanese folding-fan motif along lower maroon flank
    vox(5.72, 1.44, carZ - 0.26, 0.03, 0.12, 0.32, gold, steel)
    vox(5.72, 1.44, carZ + 0.26, 0.03, 0.12, 0.32, gold, steel)
  }
  // Coupling gangway between cars + roof pantograph
  vox(5.46, 1.64, 0, 0.36, 0.48, 0.12, 0x2c2e33)
  vox(5.46, 2.22, -0.88, 0.26, 0.18, 0.24, 0xbac0c8, steel)
  // Glowing twin LED headlights on front nose (+z)
  vox(5.36, 1.5, 1.72, 0.09, 0.09, 0.04, 0xfff4cf, glow)
  vox(5.56, 1.5, 1.72, 0.09, 0.09, 0.04, 0xfff4cf, glow)
  // Cab destination indicator
  vox(5.46, 1.88, 1.72, 0.22, 0.08, 0.04, 0xe84b3c, glow)
}

function buildFutureOsaka(b: Batch, vz: number) {
  const vox = (x: number, y: number, z: number, w: number, h: number, d: number, col: number, mat: T.Material = solid) =>
    b.block(x, y, vz + z, Math.max(0.02, w - 0.004), Math.max(0.02, h - 0.004), Math.max(0.02, d - 0.004), col, mat)

  // Green Umekita urban park plaza base
  vox(5.36, 1.09, 0, 1.38, 0.08, 3.68, 0x487c4b)
  vox(5.62, 1.14, 0, 0.44, 0.03, 3.62, 0x565c66) // central avenue
  // Elevated JR/Hankyu brick viaduct cutting across foreground
  vox(5.78, 1.34, 0, 0.22, 0.08, 3.62, 0xc8c3b8)
  for (let i = 0; i < 6; i++) vox(5.78, 1.22, -1.5 + i * 0.6, 0.14, 0.18, 0.12, 0x9c988e)
  // Miniature maroon & blue commuter trains on the viaduct
  vox(5.78, 1.43, -0.78, 0.12, 0.11, 0.86, 0x5c1727)
  vox(5.78, 1.43, 0.86, 0.12, 0.11, 0.92, 0x2c6eb2)

  // Iconic Umeda Sky Building twin bridged towers (north-left)
  for (const dz of [-1.22, -0.74]) {
    vox(4.92, 1.94, dz, 0.34, 1.62, 0.28, 0x5f82a3, steel)
    for (let fl = 0; fl < 6; fl++)
      vox(5.1, 1.32 + fl * 0.23, dz, 0.03, 0.08, 0.2, fl % 2 ? 0xffe4a0 : 0xaad8ff, glow)
  }
  vox(4.92, 2.78, -0.98, 0.46, 0.18, 0.86, 0x9ab0c4, steel) // Floating Garden Observatory crown!
  vox(4.92, 2.88, -0.98, 0.34, 0.05, 0.64, 0x9ce2ff, glow)

  // Grand Front / Osaka Station City futuristic tower cluster (center)
  const towers: readonly [number, number, number, number, number, number][] = [
    [4.88, -0.06, 0.44, 1.48, 0.42, 0x3b4d63],
    [5.22, 0.42, 0.38, 1.24, 0.38, 0x4b637d],
    [4.82, 0.96, 0.4, 1.36, 0.36, 0x34465b],
    [5.18, -0.34, 0.3, 0.96, 0.3, 0x5d728a],
  ]
  for (const [tx, tz, tw, th, td, col] of towers) {
    vox(tx, 1.13 + th * 0.5, tz, tw, th, td, col, steel)
    const floors = Math.floor(th / 0.22)
    for (let f = 0; f < floors; f++) {
      vox(tx + tw * 0.5 + 0.012, 1.26 + f * 0.21, tz, 0.025, 0.06, td * 0.72, f % 2 ? 0xffe6a8 : 0xbce6ff, glow)
    }
  }
  // Iconic red HEP FIVE Ferris wheel brick silhouette (right-south)
  const fx = 5.06,
    fy = 1.98,
    fz = 1.42
  vox(fx, 1.44, fz, 0.14, 0.64, 0.42, 0x363b42) // rooftop base
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * Math.PI * 2
    vox(fx, fy + Math.sin(a) * 0.38, fz + Math.cos(a) * 0.38, 0.1, 0.1, 0.1, 0xd82a24)
  }
  vox(fx + 0.04, fy, fz, 0.08, 0.1, 0.1, 0xffe596, glow)

  // Bright green brick park trees along Umekita foreground
  for (const tz of [-1.42, -0.42, 0.18, 0.78, 1.32]) {
    vox(5.46, 1.24, tz, 0.06, 0.14, 0.06, 0x6b4a30)
    vox(5.46, 1.36, tz, 0.18, 0.16, 0.18, 0x3fa048)
  }
}

export function hankyuBrickMuseum(north: T.Group) {
  const b = new Batch(north)
  const { z0, z1 } = brickMuseumSpan
  const len = z1 - z0
  const cz = (z0 + z1) * 0.5
  const face = Math.PI / 2

  const charcoal = 0x1b1e25
  const slate = 0x242830
  const oak = 0x8d6340
  const bronze = 0x5c4c40

  // Non-overlapping horizontal strata so zero coplanar faces exist
  // 1. Recessed obsidian toe-kick & floor-wash LED strip
  b.block(5.16, 0.057, cz, 2.32, 0.106, len, 0x121418)
  b.block(6.36, 0.128, cz, 0.04, 0.032, len - 0.24, 0xffe5b8, glow)
  // 2. Lower gallery plinth wall + oak sill ledge
  b.block(5.2, 0.487, cz, 2.48, 0.746, len, slate)
  b.block(5.23, 0.889, cz, 2.5, 0.054, len + 0.02, oak)
  // 3. Rear gallery bulkhead behind all 5 vitrines
  b.block(4.0, 2.28, cz, 0.16, 2.72, len, 0x161920)
  // 4. Vitrine soffit overhang, oak cornice, header frieze & top crown trim
  b.block(5.27, 3.52, cz, 2.34, 0.236, len - 0.04, charcoal)
  b.block(5.235, 3.671, cz, 2.51, 0.058, len + 0.02, oak)
  b.block(5.205, 4.421, cz, 2.49, 1.438, len, 0x171a21)
  b.block(5.23, 5.181, cz, 2.5, 0.078, len + 0.02, bronze, steel)

  // 5. Six solid vertical piers separating the 5 recessed vitrines
  const pierBounds: readonly (readonly [number, number])[] = [
    [-218.44, -217.26],
    [-213.06, -211.94],
    [-207.74, -206.62],
    [-202.42, -201.3],
    [-197.1, -195.98],
    [-191.78, -190.6],
  ]
  for (const [p0, p1] of pierBounds) {
    const pz = (p0 + p1) * 0.5
    const pd = p1 - p0
    b.block(5.275, 2.158, pz, 2.35, 2.476, pd, charcoal)
    // Front oak architectural pilaster accent strip
    b.block(6.466, 2.158, pz, 0.024, 2.42, Math.min(0.46, pd - 0.36), oak)
  }

  // 6. Upper frieze museum hero sign & flanking bilingual banners
  b.wall(6.472, 4.42, cz, 9.4, 1.08, face, headerBannerMaterial())
  b.wall(
    6.472,
    4.42,
    -194.2,
    5.4,
    0.84,
    face,
    sideBannerMaterial('hours', '観覧無料 · FREE ADMISSION', '阪急三番街 北館 1F  ·  10:00 – 21:00', '#c9a468'),
  )
  b.wall(
    6.472,
    4.42,
    -214.8,
    5.4,
    0.84,
    face,
    sideBannerMaterial('lego', 'NEXT DOOR → レゴ®ストア', 'LEGO® Store · Sanbangai North 1F', '#d01012'),
  )

  // 7. Five illuminated museum glass vitrines + procedural 3D brick dioramas
  const pane = new T.MeshStandardMaterial({
    color: 0xd8eaf2,
    roughness: 0.08,
    metalness: 0.1,
    transparent: true,
    opacity: 0.11,
  })
  for (const ex of brickExhibits) {
    // Matte obsidian display stage pedestal (inset 2 cm from piers/back wall)
    b.block(5.22, 0.981, ex.z, 2.16, 0.118, 4.08, 0x161920)
    // Thematic museum backdrop panel filling the full inner rear wall
    b.wall(4.12, 2.2, ex.z, 4.18, 2.4, face, backdropMaterial(ex))
    // Recessed overhead museum spotlight rail & 5 warm gallery spot lenses
    b.block(5.6, 3.35, ex.z, 0.12, 0.06, 3.84, 0x14161a, steel)
    for (let k = -2; k <= 2; k++) {
      b.block(5.6, 3.29, ex.z + k * 0.84, 0.09, 0.07, 0.09, 0x262930, steel)
      b.block(5.6, 3.245, ex.z + k * 0.84, 0.075, 0.025, 0.075, 0xfff5e0, glow)
    }
    // Slim black aluminum showcase glass frame & clear anti-reflective front pane
    b.block(6.38, 0.945, ex.z, 0.048, 0.044, 4.14, 0x14161a, steel)
    b.block(6.38, 3.375, ex.z, 0.048, 0.044, 4.14, 0x14161a, steel)
    b.block(6.38, 2.16, ex.z, 0.02, 2.38, 4.12, 0xd8eaf2, pane)
    // Title plaque on lower plinth
    b.wall(6.462, 0.52, ex.z, 1.68, 0.42, face, plaqueMaterial(ex))
    // Brushed brass lip accent along plinth edge
    b.block(6.49, 0.889, ex.z, 0.014, 0.036, 4.12, 0xc9a468, steel)
    // Bespoke 3D brick sculpture inside vitrine
    if (ex.id === 'great-wave') buildGreatWave(b, ex.z)
    else if (ex.id === 'dragon-clouds') buildDragonClouds(b, ex.z)
    else if (ex.id === 'arashiyama') buildArashiyama(b, ex.z)
    else if (ex.id === 'kyo-train-garaku') buildKyoTrainGaraku(b, ex.z)
    else buildFutureOsaka(b, ex.z)
  }

  // Subtle ambient warm strip under the oak cornice above all vitrines
  b.block(6.465, 3.632, cz, 0.028, 0.022, len - 0.16, warm, glow)

  b.finish()
}
