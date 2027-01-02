import * as T from 'three'
import {
  Batch,
  canvas,
  contact,
  glow,
  label,
  random,
  solid,
  steel,
  warm,
} from '../../../../core/art.ts'
import { windows, arcadeColumns, doorClear, arches } from './eastLayout.ts'
import { oscRetailPbr } from '../oscSharedArt.ts'
import { signMaterial, umedaHangingSign } from '../../signage/index.ts'
import { jrPbr } from '../../station/jrPbrPalette.ts'
import { archPlasterMat } from '../../station/plenumKit.ts'
import { ARCH_GLASS_COLOR, archGlass } from '../../station/portalKit.ts'

const brass = 0xae8751,
  bronze = 0x372a27
const west = Math.PI / 2

// 2026 Hankyu Umeda Main Store 1F Concourse Windows ("Warmest White Christmas" /
// "The Secret Christmas Party", 2026-11-12 to 12-25): 7 giant illuminated Snow Domes.
function displays(b: Batch) {
  const rng = random(20261112)
  const themes: readonly [
    title: string,
    main: number,
    accent: number,
    back: number,
    pedestal: number,
  ][] = [
    ['FOREST PARTY', 0x1d4d3a, 0xf2d184, 0x142622, 0x7c1d2a],
    ['DEEP SEA NOEL', 0x1e5c72, 0x9ce2ee, 0x102536, 0x1b3754],
    ['CLOUD PALACE', 0x5c6896, 0xf5e3c2, 0x222645, 0x453058],
    ['STARRY NIGHT', 0x263566, 0xf5d682, 0x121933, 0x202b4f],
    ['NORDIC HEARTH', 0x78362a, 0xf3cc82, 0x2e1a18, 0x6b2824],
    ['TOY CAROUSEL', 0x8f2438, 0xf4d689, 0x331622, 0x7c1d2a],
    ['WHITE FINALE', 0x3b6859, 0xf9eed5, 0x1e2c32, 0x28473b],
  ]
  const domeGeo = new T.SphereGeometry(1.66, 22, 16)
  const coneGeo = new T.CylinderGeometry(0.08, 0.5, 1, 12)
  const pbr = oscRetailPbr()
  const plaster = archPlasterMat()
  const glazing = archGlass()

  for (const [i, z] of windows.entries()) {
    const [title, main, accent, back, pedestal] = themes[i]
    // Deep recessed architectural vitrine walls & festive starlight ribbed backdrop
    b.block(-13.74, 5, z, 0.23, 9.52, 8.17, back, plaster)
    b.block(-11.7, 0.44, z, 4.1, 0.23, 8.22, pedestal, plaster)
    for (const s of [-1, 1]) {
      b.block(-11.61, 4.94, z + s * 4.11, 4.34, 9.36, 0.155, 0xd8cbc2, pbr.darkCharcoalFrame)
      b.block(-9.63, 4.94, z + s * 4.1, 0.49, 9.47, 0.31, bronze, steel)
      b.block(-9.38, 5, z + s * 4, 0.032, 9.11, 0.044, brass, steel)
      b.block(-12.1, 9.25, z + s * 2.1, 2.8, 0.06, 3.83, 0xfff2db, glow)
      b.block(-13.61, 5.31, z + s * 2.01, 0.055, 7.97, 3.91, main, glow)
      for (let j = 0; j < 9; j++)
        b.block(-13.56, 5.75, z + s * (0.17 + j * 0.46), 0.032, 7.1, 0.066, accent, steel)
    }
    for (const y of [0.57, 6.62, 9.45]) {
      b.block(-9.6, y, z, 0.43, 0.27, 8.34, 0xd8cbc2, pbr.darkCharcoalFrame)
      b.block(-9.38, y, z, 0.025, 0.038, 8.02, brass, steel)
    }
    for (let j = -3; j <= 3; j++) b.block(-9.62, 8.01, z + j * 1.02, 0.15, 2.9, 0.082, bronze, steel)
    for (const d of [-1.99, 1.99]) b.block(-9.7, 3.52, z + d, 0.11, 6.08, 0.039, 0x4a4339, steel)

    // Giant centerpiece Snow Globe (pedestal + snowy floor + bespoke miniature holiday vignette + crystal dome)
    const gx = -11.65
    b.pipe(gx, 0.56, z, gx, 1.56, z, 1.72, pedestal, solid)
    b.pipe(gx, 1.56, z, gx, 1.66, z, 1.78, brass, steel)
    b.pipe(gx, 1.66, z, gx, 1.73, z, 1.64, 0xffe4a0, glow)
    b.pipe(gx, 1.73, z, gx, 1.94, z, 1.62, 0xf2f6fa, solid)
    // Unique 3D Christmas Party diorama inside each of the 7 snow globes
    if (i === 0 || i === 4 || i === 6) {
      // Snowy woodland / hearth / white finale conifer trees & glowing party house
      const treeCol = i === 6 ? 0xeaf2f5 : 0x1f563d
      for (const [dx, dz, h, r] of [
        [-0.35, -0.58, 1.95, 0.58],
        [0.42, 0.52, 1.52, 0.46],
        [-0.55, 0.62, 1.24, 0.38],
      ] as const) {
        b.block(gx + dx, 1.94 + h * 0.5, z + dz, r * 2, h, r * 2, treeCol, solid, 0, 0, 0, coneGeo)
        b.dot(gx + dx, 1.98 + h, z + dz, 0.18, 0.18, 0.18, 0xffe69c, glow)
      }
      b.block(gx + 0.34, 2.38, z - 0.32, 0.72, 0.86, 0.82, i === 4 ? 0x995838 : 0x8f2438)
      b.block(gx + 0.72, 2.34, z - 0.32, 0.04, 0.34, 0.34, 0xffe09c, glow)
      b.block(gx + 0.34, 2.94, z - 0.32, 0.92, 0.36, 0.96, 0xf4f7fa, solid, 0, 0, 0, coneGeo)
    } else if (i === 1 || i === 2 || i === 3) {
      // Deep Sea / Cloud Palace / Starry Night glowing celestial arches & golden party spire
      b.pipe(gx, 1.94, z, gx, 3.88, z, 0.32, accent, steel)
      b.dot(gx, 4.18, z, 0.42, 0.42, 0.42, 0xffe8a0, glow)
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * Math.PI * 2 + i * 0.5
        const px = gx + Math.cos(a) * 0.86,
          pz = z + Math.sin(a) * 0.86
        b.dot(px, 2.34 + (k % 2) * 0.42, pz, 0.48, 0.48, 0.48, i === 2 ? 0xf5f0e8 : main)
        b.dot(px, 2.86 + (k % 2) * 0.42, pz, 0.16, 0.16, 0.16, 0xffe49c, glow)
      }
      b.pipe(gx, 2.86, z - 0.96, gx, 2.86, z + 0.96, 0.07, 0xffdf8c, glow)
    } else {
      // Window 5: Golden Holiday Toy Carousel inside the Snow Globe
      b.pipe(gx, 1.94, z, gx, 3.85, z, 0.18, brass, steel)
      b.block(gx, 3.92, z, 2.1, 0.78, 2.1, 0x9e2436, solid, 0, 0, 0, coneGeo)
      b.pipe(gx, 3.52, z, gx, 3.58, z, 1.08, 0xffe39a, glow)
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2
        const px = gx + Math.cos(a) * 0.78,
          pz = z + Math.sin(a) * 0.78
        b.pipe(px, 1.94, pz, px, 3.52, pz, 0.036, brass, steel)
        b.block(px, 2.45 + (k % 2) * 0.22, pz, 0.24, 0.22, 0.34, k % 2 ? 0xf4ead8 : 0xd69a42, solid, -a)
      }
    }
    // Floating snow particles suspended inside the crystal snow globe
    for (let s = 0; s < 14; s++) {
      const a = rng() * Math.PI * 2
      const r = 0.35 + rng() * 0.98
      const sy = 2.4 + rng() * 2.4
      b.dot(gx + Math.cos(a) * r, sy, z + Math.sin(a) * r, 0.075, 0.075, 0.075, 0xffffff, glow)
    }
    // Translucent crystal Snow Globe dome enveloping the miniature scene
    b.block(gx, 3.56, z, 1, 1, 1, 0xe4eef4, glazing, 0, 0, 0, domeGeo)

    // Flanking holiday gift piles & hanging crystal stars on left/right of the Snow Globe
    for (const side of [-1, 1]) {
      const gz = z + side * 2.68
      b.block(gx + 0.18, 0.92, gz, 0.84, 0.74, 0.84, side > 0 ? pedestal : main)
      b.block(gx + 0.18, 0.92, gz, 0.87, 0.76, 0.1, brass, steel)
      b.block(gx + 0.18, 1.56, gz - side * 0.18, 0.56, 0.52, 0.56, accent)
      b.block(gx + 0.18, 1.56, gz - side * 0.18, 0.59, 0.54, 0.08, 0xffe6a6, glow)
      for (let k = 0; k < 3; k++) {
        const sy = 5.9 + k * 0.98
        const sz = z + side * (1.85 + k * 0.62)
        b.pipe(gx + 0.25, 9.22, sz, gx + 0.25, sy, sz, 0.012, brass)
        b.block(gx + 0.25, sy, sz, 0.08, 0.38, 0.38, k % 2 ? 0xffe49c : 0xffffff, glow, 0, Math.PI / 4)
      }
    }
    // Brass-framed campaign plaque inside window base behind outer glass
    const badge = signMaterial(
      `hankyu-xmas-window-${i}`,
      2.3,
      0.46,
      (c, w, h) => {
        c.fillStyle = '#24181b'
        c.fillRect(0, 0, w, h)
        c.strokeStyle = '#e5c174'
        c.lineWidth = 4
        c.strokeRect(4, 4, w - 8, h - 8)
        label(c, 'Warmest White Christmas 2026', w * 0.5, h * 0.36, h * 0.28, '#f7da8c', 760, 'center', w * 0.92)
        label(c, `The Secret Christmas Party  ·  ${title}`, w * 0.5, h * 0.74, h * 0.24, '#fff8eb', 640, 'center', w * 0.92)
      },
      { pxPerMeter: 220, lit: true, name: `Hankyu Christmas window ${i + 1}`, theme: 'hankyuDept', role: 'directory' },
    )
    b.block(-9.82, 0.92, z, 0.06, 0.5, 2.38, brass, steel)
    b.wall(-9.78, 0.92, z, 2.3, 0.46, west, badge)

    b.block(-9.58, 5.015, z, 0.043, 9.01, 8, ARCH_GLASS_COLOR, glazing)
  }
}

function wroughtPortal(b: Batch, z: number, w: number) {
  // Deep lintel, arched transom, bronze branching tracery, four glazed doors.
  const pbr = oscRetailPbr()
  const { honedMarble } = jrPbr()
  const glazing = archGlass()
  const x = -14.63
  for (const s of [-1, 1]) {
    b.block(x, 4.47, z + (s * w) / 2, 0.74, 8.94, 0.24, bronze, steel)
    b.block(-12.3, 5.33, z + s * (w / 2 + 0.4), 5.02, 10.67, 0.68, 0xfaf2e4, honedMarble)
  }
  for (let i = 0; i < 28; i++) {
    const a = (i * Math.PI) / 28,
      A = ((i + 1) * Math.PI) / 28
    const y = 6.62 + Math.sin(a) * 2.68,
      Y = 6.62 + Math.sin(A) * 2.68
    const u = z + w * 0.5 * Math.cos(a),
      v = z + w * 0.5 * Math.cos(A)
    b.pipe(x, y, u, x, Y, v, 0.165, bronze, steel)
    b.block(x - 0.09, (Y + 10.47) / 2, (u + v) / 2, 0.35, 10.51 - Y, Math.abs(v - u) + 0.035, 0xfaf2e4, pbr.champagneLimestone)
  }
  b.block(x - 0.2, 6.3, z, 0.062, 6.86, w, 0xf3c581, glow)
  for (let i = -7; i <= 7; i++) {
    const Z = z + (i * w) / 16,
      top = 6.57 + 2.68 * Math.sqrt(1 - (i / 8) ** 2)
    b.pipe(x, 3.4, Z, x, top, Z, 0.083, bronze, steel)
    for (let j = 0; j < 6; j++) {
      const h = 3.7 + ((top - 3.7) * j) / 7
      b.pipe(x + 0.02, h, Z, x + 0.02, h + 0.51, Z + (j % 2 ? -0.51 : 0.51), 0.043, 0x715239, steel)
    }
  }
  b.block(x, 3.14, z, 0.62, 0.48, w, bronze, steel)
  b.block(x + 0.33, 3.37, z, 0.045, 0.055, w, warm, glow)
  for (let j = -3; j <= 3; j++) {
    const Z = z + (j * w) / 8
    if (Math.abs(Z - z) < doorClear / 2 + 0.051) continue
    b.block(x, 1.46, Z, 0.13, 2.89, 0.098, brass, steel)
    b.block(x + 0.087, 1.09, Z, 0.058, 0.69, 0.068, 0xead3a9, steel)
  }
  for (const d of [-1, 1]) {
    b.block(x, 1.48, z + (d * (w + doorClear)) / 4, 0.075, 2.89, (w - doorClear) / 2, ARCH_GLASS_COLOR, glazing)
    b.block(x, 1.46, z + d * (doorClear / 2 + 0.063), 0.161, 2.917, 0.11, brass, steel)
  }
}

// The permanent window dimensions and two portals follow Hankyu's own
// description of the Umeda flagship, not the old row of poster stands.
export function departmentArcade(g: T.Group) {
  const b = new Batch(g)
  const pbr = oscRetailPbr()
  const { honedMarble } = jrPbr()
  displays(b)
  for (const [z, w] of arches) wroughtPortal(b, z, w)
  b.block(-11.36, 10.17, 49.7, 3.62, 1.18, 105.4, 0xf8f0e2, pbr.champagneLimestone)
  for (const z of arcadeColumns) {
    b.block(-10.26, 5.26, z, 1.2, 10.51, 1.61, 0xfaf3e6, honedMarble)
    b.block(-9.64, 0.47, z, 0.56, 0.94, 1.72, 0xe6d6bc, pbr.travertine)
    for (const y of [0.073, 1.07, 6.4, 9.9]) b.block(-9.63, y, z, 0.3, 0.051, 1.69, 0x99856b, steel)
    b.block(-9.28, 4.25, z, 0.45, 2.51, 0.32, bronze, steel)
    b.block(-9.1, 4.52, z, 0.44, 1.46, 0.41, 0xffe6ab, glow)
    for (const y of [3.77, 5.3]) b.block(-9.07, y, z, 0.51, 0.127, 0.49, bronze, steel)
    b.block(8.23, 5.37, z, 1.15, 10.7, 1.6, 0xfff8ec, honedMarble)
    b.block(8.23, 0.56, z, 1.22, 1.12, 1.68, 0xdad0c2, pbr.travertine)
    for (const y of [0.17, 0.9, 3.6, 9.82]) b.block(8.23, y, z, 1.24, 0.06, 1.71, brass, steel)
    b.block(7.6, 4.4, z, 0.27, 1.68, 0.31, warm, glow)
    contact(b, 8.23, 0, z, 2.42, 2.67)
  }
  const ad = canvas(1024, 192, (c) => {
    c.fillStyle = '#251f1f'
    c.fillRect(0, 0, 1024, 192)
    c.font = 'italic 600 127px Georgia, serif'
    c.textAlign = 'center'
    c.fillStyle = '#ffdfb3'
    c.fillText('Hankyu', 512, 143)
  })
  const sign = new T.MeshBasicMaterial({ map: ad })
  for (const [z] of arches) b.wall(-14.29, 3.12, z, 3.87, 0.63, west, sign)
  // All 549 coffered arcade ceiling bays upgraded from bare solid to honedMarble / champagneLimestone PBR.
  for (let j = 0; j < 61; j++) {
    const z = 1.5 + j * 1.65
    for (const s of [-1, 1]) b.block(s * 8.2, 10.01, z, 2.9, 0.062, 1.642, warm, glow)
    for (let i = -4; i < 5; i++) {
      const x = 1.65 * i
      const isInlay = (i + j) % 3 === 0
      b.block(
        x,
        9.97,
        z,
        1.643,
        0.11,
        1.642,
        isInlay ? 0xf2ebe0 : 0xffffff,
        isInlay ? honedMarble : pbr.champagneLimestone,
      )
      if (isInlay) b.dot(x, 9.892, z, 0.154, 0.057, 0.154, 0xfffaed, glow, true)
    }
  }
  for (const s of [-1, 1]) {
    b.block(s * 7.47, 9.86, 51, 0.27, 0.33, 100, 0xfaf2e4, pbr.champagneLimestone)
    b.block(s * 7.64, 9.78, 51, 0.085, 0.089, 100, 0xfff1d6, glow)
    for (const x of [4.98, 5.43, 6.2, 8.98]) b.block(s * x, 0.016, 51, 0.043, 0.016, 100, 0x75604d, steel)
  }
  for (const z of [17, 51, 83]) {
    umedaHangingSign(b, {
      x: -1.44,
      y: 4.27,
      z,
      w: 5.4,
      h: 0.86,
      rot: Math.PI,
      ceilingY: 9.93,
      theme: 'hankyuDept',
      front: {
        jp: '阪神電車・地下鉄谷町線',
        en: 'Hanshin Railway / Tanimachi Line',
        badges: ['HS', 'T20'],
        arrow: 'up',
      },
      back: {
        theme: 'hankyu',
        jp: '阪急電車 大阪梅田駅・JR大阪駅',
        en: 'Hankyu Osaka-Umeda Sta. / JR Osaka Sta.',
        badges: ['HK', 'JR'],
        arrow: 'up',
      },
    })
  }
  // Brass-trimmed directory just inside the east arcade.
  const directory = canvas(630, 1092, (c) => {
    c.fillStyle = '#272527'
    c.fillRect(0, 0, 630, 1092)
    label(c, '阪急うめだ本店', 35, 64, 61, '#ffd497')
    label(c, 'HANKYU   UMEDA', 36, 128, 33, '#f0dfc6')
    const list = [
      'レストラン街',
      'こども服',
      'うめだスーク',
      '祝祭広場',
      'スポーツ',
      'リビング',
      '婦人服',
      '婦人服',
      '婦人靴',
      '婦人服',
      '化粧品',
      '服飾雑貨',
      '食品',
      '生鮮食品',
    ]
    for (const [j, txt] of list.entries()) {
      const y = 208 + j * 62
      c.fillStyle = '#706456'
      c.fillRect(35, y - 29, 548, 1)
      label(c, j < 12 ? 12 - j + 'F' : 'B' + (j - 11), 54, y, 34, '#f8d2a6')
      label(c, txt, 179, y, 33, '#fff7e5')
    }
  })
  b.wall(7.614, 2.24, 48, 1.21, 2.21, -west, new T.MeshBasicMaterial({ map: directory }))

  // Lumière Ribbon Illumination 2026 (~75,000 LED gift ribbons overhead across the 100 m granite concourse)
  // Sweeps cleanly at y ∈ [6.9, 9.4] above the y = 4.27 hanging signs with full 6.5 m+ headroom.
  for (const strand of [-1, 1]) {
    let px = -0.6 + strand * 4.8,
      py = 8.4,
      pz = 6
    for (let s = 1; s <= 46; s++) {
      const z = 6 + (s / 46) * 90
      const phase = (z / 90) * Math.PI * 4 + (strand > 0 ? 0 : Math.PI)
      const x = -0.6 + Math.sin(phase) * 5.2
      const y = 8.15 + Math.cos(phase * 1.5) * 0.85
      b.pipe(px, py, pz, x, y, z, 0.11, strand > 0 ? 0xe7c16c : 0xf4e8d2, steel)
      b.pipe(px, py - 0.12, pz, x, y - 0.12, z, 0.045, 0xffe8a8, glow)
      px = x
      py = y
      pz = z
    }
  }
  // Three sculptural luminous gift bows suspended along the central concourse spine
  for (const bz of [26, 51, 76]) {
    b.pipe(-0.6, 8.65, bz, -0.6, 9.88, bz, 0.03, brass, steel)
    b.dot(-0.6, 8.42, bz, 0.72, 0.72, 0.72, 0xffe39c, glow)
    for (const s of [-1, 1]) {
      b.block(-0.6 + s * 1.45, 8.55, bz, 2.4, 0.42, 0.16, 0xedd088, steel, 0, 0, s * 0.28)
      b.block(-0.6 + s * 1.45, 8.32, bz, 2.32, 0.08, 0.19, 0xfff0be, glow, 0, 0, s * 0.28)
      b.block(-0.6 + s * 0.92, 7.65, bz, 0.36, 1.45, 0.12, 0xd8a84c, steel, 0, 0, -s * 0.34)
    }
  }
  b.finish()

  // Single-draw-call GPU-instanced shimmering Lumière Ribbon LED pearls (780 lights)
  const ledCount = 780
  const pearlGeo = new T.OctahedronGeometry(0.058, 0)
  const pearlMat = new T.MeshBasicMaterial({ color: 0xffffff, toneMapped: false })
  const pearls = new T.InstancedMesh(pearlGeo, pearlMat, ledCount)
  pearls.name = 'Hankyu Lumiere Ribbon LEDs'
  pearls.frustumCulled = false
  g.add(pearls)
  const m4 = new T.Matrix4()
  const pos = new T.Vector3()
  const quat = new T.Quaternion()
  const scl = new T.Vector3(1, 1, 1)
  const meta: { z: number; idx: number }[] = []
  for (let i = 0; i < ledCount; i++) {
    const strand = i % 2 === 0 ? 1 : -1
    const frac = Math.floor(i / 2) / (ledCount / 2)
    const z = 6 + frac * 90
    const phase = frac * Math.PI * 4 + (strand > 0 ? 0 : Math.PI)
    const spread = ((i % 5) - 2) * 0.19
    const x = -0.6 + Math.sin(phase) * 5.2 + spread
    const y = 7.98 + Math.cos(phase * 1.5) * 0.85 - Math.abs(spread) * 0.28
    pos.set(x, y, z)
    const s = 0.78 + (i % 3) * 0.22
    scl.set(s, s, s)
    m4.compose(pos, quat, scl)
    pearls.setMatrixAt(i, m4)
    meta.push({ z, idx: i })
  }
  pearls.instanceMatrix.needsUpdate = true
  const goldCol = new T.Color(0xffe194)
  const ivoryCol = new T.Color(0xfff9ea)
  const amberCol = new T.Color(0xffc966)
  const cur = new T.Color()
  const animate = (time: number) => {
    if (!g.visible) return
    for (let i = 0; i < ledCount; i++) {
      const { z, idx } = meta[i]
      const wave = 0.5 + 0.5 * Math.sin(z * 0.22 - time * 1.9 + idx * 0.09)
      cur.copy(idx % 3 === 0 ? amberCol : goldCol).lerp(ivoryCol, wave)
      cur.multiplyScalar(0.82 + 0.34 * wave)
      pearls.setColorAt(i, cur)
    }
    if (pearls.instanceColor) pearls.instanceColor.needsUpdate = true
  }
  animate(0)
  return animate
}
