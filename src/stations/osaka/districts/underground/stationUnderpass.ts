import * as T from 'three'
import { Batch, glow, steel, warm } from '../../../../core/art.ts'
import { localPoint, onRamp } from '../../../../core/world.ts'
import { ramps } from '../../layout.ts'
import { umedaFaceMaterial, umedaHangingSign } from '../../signage/index.ts'
import { addWellCollar, archPlasterMat } from '../../station/plenumKit.ts'
import { oscRetailPbr } from '../oscSharedArt.ts'
import { jrPbr } from '../../station/jrPbrPalette.ts'

const pi = Math.PI
const halfPi = pi / 2
const bronzeTrim = 0x826c54
const darkFrame = 0x262a30

function ceilingRun(
  b: Batch,
  x0: number,
  z0: number,
  x1: number,
  z1: number,
  width: number,
  warmTone = true,
) {
  const plaster = archPlasterMat()
  const { brushedAluminum, brushedBronze, warmOak } = oscRetailPbr()
  const { paintedSteel } = jrPbr()
  const dx = x1 - x0
  const dz = z1 - z0
  const len = Math.hypot(dx, dz)
  const yaw = Math.atan2(dx, dz)
  const step = 4.8
  const n = Math.max(1, Math.round(len / step))
  const seg = len / n
  const b1Ramps = ramps.filter((r) => r.from.y === -6 || r.to.y === -6)
  const perpX = Math.cos(yaw)
  const perpZ = -Math.sin(yaw)

  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n
    const cx = x0 + dx * t
    const cz = z0 + dz * t
    if (b1Ramps.some((r) => onRamp(r, cx, cz, 4.6))) continue
    // Continuous finished architectural ceiling slab cleanly below -1.70 (local y = 4.19..4.25)
    b.block(
      cx,
      4.21,
      cz,
      width,
      0.06,
      seg + 0.02,
      warmTone ? 0xf3eee4 : 0xffffff,
      warmTone ? plaster : brushedAluminum,
      yaw,
    )
    // Transverse architectural rib + longitudinal slatted baffles
    b.block(
      cx,
      4.11,
      cz,
      width,
      0.12,
      0.2,
      0xffffff,
      warmTone ? warmOak : brushedAluminum,
      yaw,
    )
    if (!warmTone) {
      for (const slatU of [-width * 0.16, 0, width * 0.16]) {
        b.block(cx + perpX * slatU, 4.135, cz + perpZ * slatU, 0.14, 0.07, seg - 0.06, 0xffffff, brushedAluminum, yaw)
      }
    }
    // Recessed slim architectural LED light troughs at local y = 4.02 (world -1.98)
    for (const s of [-1, 1]) {
      const off = s * (width * 0.34)
      b.block(cx + perpX * off, 4.06, cz + perpZ * off, 0.24, 0.09, seg - 0.14, darkFrame, paintedSteel, yaw)
      b.block(
        cx + perpX * off,
        4.01,
        cz + perpZ * off,
        0.1,
        0.028,
        seg - 0.28,
        warmTone ? 0xffe9c7 : 0xf2faff,
        glow,
        yaw,
      )
    }
    // Ceiling edge molding rails
    for (const s of [-1, 1]) {
      const edge = s * (width * 0.48)
      b.block(
        cx + perpX * edge,
        4.08,
        cz + perpZ * edge,
        0.14,
        0.12,
        seg,
        0xffffff,
        warmTone ? brushedBronze : brushedAluminum,
        yaw,
      )
    }
  }
}

function portalBanner(
  b: Batch,
  x: number,
  z: number,
  rot: number,
  w: number,
  jp: string,
  en: string,
  theme: 'daimaru' | 'lucua' | 'osc',
) {
  const h = 0.72
  const y = 3.22
  const ceilingY = 4.12
  b.block(x, y, z, w + 0.12, h + 0.08, 0.18, darkFrame, steel, rot)
  b.block(x, y - h / 2 - 0.03, z, w, 0.04, 0.08, warm, glow, rot)
  const sinR = Math.sin(rot)
  const cosR = Math.cos(rot)
  for (const s of [-1, 1]) {
    const rodOff = s * (w * 0.38)
    b.block(x + cosR * rodOff, (y + h / 2 + ceilingY) / 2, z - sinR * rodOff, 0.045, ceilingY - (y + h / 2), 0.045, bronzeTrim, steel)
  }
  const mat = umedaFaceMaterial({ jp, en, align: 'center' }, w, h, theme, `B1 portal ${jp}`)
  for (const s of [-1, 1]) {
    b.wall(x + sinR * 0.1 * s, y, z + cosR * 0.1 * s, w, h, s > 0 ? rot : rot + pi, mat)
  }
}

export function stationUnderpass(g: T.Group) {
  const b = new Batch(g)

  // 1. Central North B1 corridors (connecting JR Central North B1, LUCUA B1, Grand Front & Umekita B1)
  ceilingRun(b, -12, -72, 128, -72, 8.6, false)
  ceilingRun(b, -2, -97, 122, -97, 7.6, false)
  ceilingRun(b, -4, -128, -4, -76, 7.4, false)
  ceilingRun(b, -138, -133, -12, -133, 8.4, false)

  // LUCUA & LUCUA 1100 B1 entrance portals above the north concourse approaches
  portalBanner(b, -18, -60.6, 0, 4.6, 'LUCUA 1100  B1', 'ルクア イーレ B1  バルチカ・フード', 'lucua')
  portalBanner(b, 10, -60.6, 0, 4.6, 'LUCUA  B1', 'ルクア B1  スイーツ・ファッション', 'lucua')

  // Walkers heading east see the west-facing side. Returning from M16,
  // turn north at LUCUA for Grand Front and the Umekita gate passage.
  umedaHangingSign(b, {
    x: -3,
    y: 3.16,
    z: -72,
    w: 4.8,
    h: 0.84,
    rot: -halfPi,
    ceilingY: 4.12,
    theme: 'umedaTransit',
    front: { jp: '御堂筋線 梅田駅・阪急電車', en: 'Midosuji Line Umeda / Hankyu', badges: ['M16', 'HK'], arrow: 'up' },
    back: {
      theme: 'grandFront',
      jp: 'グランフロント大阪・うめきた地下口',
      en: 'Grand Front Osaka / JR Umekita Gate',
      badges: ['JR'],
      arrow: 'right',
      arrowSide: 'right',
    },
  })
  umedaHangingSign(b, {
    x: 55,
    y: 3.16,
    z: -72,
    w: 4.8,
    h: 0.84,
    rot: -halfPi,
    ceilingY: 4.12,
    theme: 'umedaTransit',
    front: { jp: '御堂筋線 梅田駅・ヨドバシ梅田', en: 'Umeda Sta. / Yodobashi Umeda', badges: ['M16'], arrow: 'up' },
    back: { jp: 'JR大阪駅 中央北口・LUCUA B1', en: 'JR Osaka Central North / LUCUA B1', badges: ['JR'], arrow: 'up' },
  })
  umedaHangingSign(b, {
    x: 55,
    y: 3.16,
    z: -97,
    w: 4.6,
    h: 0.82,
    rot: -halfPi,
    ceilingY: 4.12,
    theme: 'umedaTransit',
    front: { jp: 'LINKS UMEDA・阪急大阪梅田駅', en: 'LINKS UMEDA / Hankyu Osaka-Umeda', badges: ['HK'], arrow: 'up' },
    back: { theme: 'grandFront', jp: 'グランフロント大阪・うめきた広場', en: 'Grand Front / Umekita Plaza', arrow: 'up' },
  })
  umedaHangingSign(b, {
    x: -4,
    y: 3.16,
    z: -110,
    w: 4.6,
    h: 0.82,
    rot: 0,
    ceilingY: 4.12,
    theme: 'grandFront',
    front: { jp: 'うめきた地下口・グランフロント大阪', en: 'JR Umekita Gate / Grand Front', badges: ['JR'], arrow: 'up' },
    back: {
      theme: 'umedaTransit',
      jp: 'JR大阪駅 中央北口・LUCUA',
      en: 'JR Osaka Central North / LUCUA',
      badges: ['JR'],
      arrow: 'up',
    },
  })
  umedaHangingSign(b, {
    x: -95,
    y: 3.16,
    z: -133,
    w: 4.8,
    h: 0.84,
    rot: halfPi,
    ceilingY: 4.12,
    theme: 'umedaTransit',
    front: { jp: 'JR大阪駅 うめきた地下口（21–24番）', en: 'JR Umekita Underground Gate (21–24)', badges: ['JR'], arrow: 'up' },
    back: { theme: 'grandFront', jp: 'うめきた広場・御堂筋線 梅田駅', en: 'Umekita Plaza / Midosuji Umeda', badges: ['M16'], arrow: 'up' },
  })

  // 2. CROST, Sakurabashi Underground Ave, Daimaru B1 Central South Hall & Diagonal Corridor
  //    are rendered with bespoke 2026 interiors, ceilings & wayfinding in crostArt.ts.

  // 3. Hanshin B1 east-west passage (east of Daimaru B1 Central South Hall)
  ceilingRun(b, 16, 141, 128, 141, 10.6, true)
  portalBanner(b, 18, 141, halfPi, 5.2, 'ごちそうパラダイス  B1', 'Daimaru B1 Food Hall · Hanshin Passage', 'daimaru')
  umedaHangingSign(b, {
    x: 85,
    y: 3.16,
    z: 141,
    w: 5.0,
    h: 0.86,
    rot: -halfPi,
    ceilingY: 4.12,
    theme: 'umedaTransit',
    front: { jp: '阪神梅田本店・ホワイティうめだ・東梅田', en: 'Hanshin / Whity Umeda / Higashi-Umeda', badges: ['HS', 'T20'], arrow: 'up' },
    back: {
      theme: 'daimaru',
      jp: '大丸梅田店 B1・JR大阪駅 中央口',
      en: 'Daimaru Umeda B1 / JR Osaka Sta.',
      badges: ['JR'],
      arrow: 'up',
    },
  })

  // Seal Central North B1→1F escalator mouths cleanly up to 0.00
  const plaster = archPlasterMat()
  const { brushedAluminum } = oscRetailPbr()
  for (const r of ramps) {
    if (r.from.y !== -6 || r.to.y !== 0) continue
    if (r.from.z > -50 || r.from.z < -85 || Math.abs(r.from.x) > 30) continue
    const yaw = Math.atan2(r.dx, r.dz)
    addWellCollar(b, {
      x0: -(r.w + 0.1),
      x1: r.w + 0.1,
      z0: -0.72,
      z1: r.length + 0.32,
      yLo: 4.12,
      yHi: 5.995,
      outset: 0.02,
      thickness: 0.16,
      wallColor: 0xf2f0ea,
      trimColor: 0xffffff,
      wallMaterial: plaster,
      trimMaterial: brushedAluminum,
      origin: { x: r.from.x, z: r.from.z, yaw },
    })
    const spanW = 2 * (r.w + 0.13)
    const [nx, nz] = localPoint(r.from.x, r.from.z, yaw, 0, -0.4)
    b.block(nx, 5.955, nz, spanW, 0.05, 0.68, 0xf2f0ea, plaster, yaw)
    const [sx, sz] = localPoint(r.from.x, r.from.z, yaw, 0, r.length + 0.2)
    b.block(sx, 5.955, sz, spanW, 0.05, 0.28, 0xf2f0ea, plaster, yaw)
  }

  b.finish(128)
}
