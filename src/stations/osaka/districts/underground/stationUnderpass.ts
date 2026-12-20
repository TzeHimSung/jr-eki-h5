import * as T from 'three'
import { Batch, glow, solid, steel, warm } from '../../../../core/art.ts'
import { onRamp } from '../../../../core/world.ts'
import { ramps } from '../../layout.ts'
import { umedaFaceMaterial, umedaHangingSign } from '../../signage/index.ts'

const pi = Math.PI
const halfPi = pi / 2
const ceilingStone = 0xdad7cf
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
    // Transverse architectural rib + recessed cove lighting strip at local y=4.05 (world -1.95)
    b.block(cx, 4.08, cz, width, 0.14, 0.22, warmTone ? 0xc2b6a2 : ceilingStone, solid, yaw)
    for (const s of [-1, 1]) {
      const off = s * (width * 0.34)
      b.block(cx + perpX * off, 4.02, cz + perpZ * off, 0.26, 0.08, seg - 0.14, darkFrame, steel, yaw)
      b.block(
        cx + perpX * off,
        3.97,
        cz + perpZ * off,
        0.16,
        0.036,
        seg - 0.28,
        warmTone ? 0xffe9c7 : 0xf2faff,
        glow,
        yaw,
      )
    }
    // Subtle ceiling edge molding rails
    for (const s of [-1, 1]) {
      const edge = s * (width * 0.48)
      b.block(cx + perpX * edge, 4.04, cz + perpZ * edge, 0.14, 0.12, seg, bronzeTrim, steel, yaw)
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

  // Central North B1 double-sided hanging wayfinding
  umedaHangingSign(b, {
    x: -3,
    y: 3.16,
    z: -72,
    w: 4.8,
    h: 0.84,
    rot: halfPi,
    ceilingY: 4.12,
    theme: 'umedaTransit',
    front: { jp: '御堂筋線 梅田駅・阪急電車', en: 'Midosuji Line Umeda / Hankyu', badges: ['M16', 'HK'], arrow: 'up' },
    back: {
      theme: 'grandFront',
      jp: 'グランフロント大阪・うめきた地下口',
      en: 'Grand Front Osaka / JR Umekita Gate',
      badges: ['JR'],
      arrow: 'up',
    },
  })
  umedaHangingSign(b, {
    x: 55,
    y: 3.16,
    z: -72,
    w: 4.8,
    h: 0.84,
    rot: halfPi,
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
    rot: halfPi,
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
    rot: pi,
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
    rot: -halfPi,
    ceilingY: 4.12,
    theme: 'umedaTransit',
    front: { jp: 'JR大阪駅 うめきた地下口（21–24番）', en: 'JR Umekita Underground Gate (21–24)', badges: ['JR'], arrow: 'up' },
    back: { theme: 'grandFront', jp: 'うめきた広場・御堂筋線 梅田駅', en: 'Umekita Plaza / Midosuji Umeda', badges: ['M16'], arrow: 'up' },
  })

  // 2. CROST & Sakurabashi B1 corridors
  ceilingRun(b, -110, 41, -16, 41, 7.2, true)
  ceilingRun(b, -114, 46, -114, 130, 7.2, false)
  portalBanner(b, -20, 41, halfPi, 4.4, 'CROST  大阪駅地下街', 'クロスト  ファッション・カフェ・雑貨', 'osc')
  portalBanner(b, -106, 41, halfPi, 4.4, 'CROST  桜橋口方面', 'クロスト  JR大阪駅 桜橋口地下通路', 'osc')
  umedaHangingSign(b, {
    x: -62,
    y: 3.16,
    z: 41,
    w: 4.8,
    h: 0.84,
    rot: -halfPi,
    ceilingY: 4.12,
    theme: 'umedaTransit',
    front: { jp: 'JR大阪駅 桜橋口・四つ橋線 西梅田', en: 'Sakurabashi / Nishi-Umeda Sta.', badges: ['JR', 'Y11'], arrow: 'up' },
    back: { jp: '大丸梅田店・阪神大阪梅田駅', en: 'Daimaru Umeda / Hanshin Sta.', badges: ['HS'], arrow: 'up' },
  })
  umedaHangingSign(b, {
    x: -114,
    y: 3.16,
    z: 88,
    w: 4.6,
    h: 0.82,
    rot: 0,
    ceilingY: 4.12,
    theme: 'umedaTransit',
    front: { jp: '四つ橋線 西梅田駅・KITTE大阪', en: 'Nishi-Umeda / KITTE Osaka', badges: ['Y11'], arrow: 'up' },
    back: { jp: 'JR大阪駅 桜橋口・CROST', en: 'JR Osaka Sakurabashi / CROST', badges: ['JR'], arrow: 'up' },
  })

  // 3. Daimaru Umeda B1 Gochiso Paradise & Hanshin B1 passage
  ceilingRun(b, -3, 82, -3, 132, 9.6, true)
  ceilingRun(b, 16, 141, 128, 141, 10.6, true)
  portalBanner(b, -3, 86, 0, 5.2, '大丸梅田店  B1  ごちそうパラダイス', 'Daimaru Umeda B1 · Gochiso Paradise', 'daimaru')
  portalBanner(b, 18, 141, halfPi, 5.2, 'ごちそうパラダイス  B1', 'Daimaru B1 Food Hall · Hanshin Passage', 'daimaru')
  umedaHangingSign(b, {
    x: 85,
    y: 3.16,
    z: 141,
    w: 5.0,
    h: 0.86,
    rot: halfPi,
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

  b.finish(128)
}
