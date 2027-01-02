import * as T from 'three'
import { Batch, canvas, glow, label, onResetArt, random, steel } from '../../../core/art.ts'
import { releaseDrawingSurface } from '../../../core/canvas.ts'
import { cabinLayer, liftFloor, type LiftRide } from '../../../core/lift.ts'
import type { Pos } from '../../../core/world.ts'
import { oscFloorVisibility, oscRetailPbr, OscSignAtlas } from '../districts/oscSharedArt.ts'
import { jrPbr } from '../station/jrPbrPalette.ts'
import type { Ink } from '../signage/index.ts'
import {
  GRANVIA_EXPRESS_CARS,
  granviaExpressLift,
  type GranviaExpressCarSpec,
} from './granviaExpressLiftLayout.ts'

// ============================================================================
// 3D Architecture, Animated Car C Doors, Live Floor LEDs & Luxury Rideable
// Cabin for Hotel Granvia Osaka Express Lift Bank A–E (1F <-> 19F).
//
// Visual fidelity anchored to archived real-world references (#365):
//   - 1F Hall (1f_granvia_express_lifts_ae_2023.jpg):
//       5 charcoal brushed-metal door bays (No. A–E) framed in Nero Marquina
//       black-veined marble (#141517), separated by linear pale-beige travertine
//       piers (#cfc5b4) flanked by dark walnut vertical strips each holding
//       4 staggered warm-backlit light niches (#fff0d1), engraved metallic 1F
//       transoms + live floor indicators, and a Royal Granvia Purple (#4b3468)
//       directory return plaque (z ∈ [95.54, 97.42]).
//   - 19F Hall (19f_granvia_elevator_hall_lifts_2022.jpg):
//       5 tall matte-black door bays (No. A–E), pale horizontal-veined travertine
//       piers with inset dark-bronze call-button/lantern vertical channels,
//       glowing ivory 19F transom numerals, live floor indicators, and continuous
//       warm linear ceiling cove lighting.
//   - Live Rideable Car C Cabin (cabinLayer = 1):
//       Warm walnut & champagne-travertine walls, Nero Marquina floor surround,
//       beveled rear mirror, brushed-brass handrails, backlit skylight ceiling
//       coffer, live overhead LED indicator, and 1F / 19F COP with 20F–27F
//       card-key security notice.
//
// Strictly FrontSide materials, 1 single OscSignAtlas (<= 2 budget), <= 12%
// aspect error, zero coplanar overlaps, per-floor oscFloorVisibility culling,
// and complete onResetArt() GPU/canvas disposal.
// ============================================================================

const pi = Math.PI
const sides = [-1, 1] as const

const ROYAL_PURPLE = '#4b3468'
const ROYAL_PURPLE_LO = '#33224a'
const CHAMPAGNE_GOLD = '#d6be8c'
const WARM_NICHE_GLOW = 0xfff0d1
const DOOR_HALF = 0.56
const PIER_MIDS = [85.275, 87.925, 90.575, 93.225] as const

function makeNeroMarquinaMaterial() {
  const rng = random(20261215)
  const map = canvas(256, 256, (c) => {
    c.fillStyle = '#141517'
    c.fillRect(0, 0, 256, 256)
    // Subtle deep charcoal clouding
    for (let i = 0; i < 36; i++) {
      c.fillStyle = i % 2 === 0 ? 'rgba(34, 36, 40, 0.28)' : 'rgba(8, 9, 11, 0.34)'
      c.beginPath()
      c.ellipse(rng() * 256, rng() * 256, 24 + rng() * 48, 8 + rng() * 20, rng() * pi, 0, pi * 2)
      c.fill()
    }
    // Crisp white/ivory calcite diagonal veins characteristic of Nero Marquina
    for (let i = 0; i < 16; i++) {
      c.strokeStyle = i % 3 === 0 ? 'rgba(232, 228, 220, 0.42)' : 'rgba(182, 178, 170, 0.24)'
      c.lineWidth = i % 4 === 0 ? 1.8 : 0.9
      const sx = rng() * 256
      const sy = rng() * 256
      c.beginPath()
      c.moveTo(sx - 60, sy - 40)
      c.bezierCurveTo(
        sx - 15 + (rng() - 0.5) * 32,
        sy - 10 + (rng() - 0.5) * 28,
        sx + 25 + (rng() - 0.5) * 32,
        sy + 20 + (rng() - 0.5) * 28,
        sx + 70,
        sy + 48,
      )
      c.stroke()
    }
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  const mat = new T.MeshStandardMaterial({
    name: 'Granvia Nero Marquina Marble',
    map,
    roughness: 0.22,
    metalness: 0.14,
    emissive: 0x0c0d10,
    emissiveIntensity: 0.2,
    side: T.FrontSide,
  })
  onResetArt(() => {
    map.dispose()
    releaseDrawingSurface(map.image)
    mat.dispose()
  })
  return mat
}

function makeBrushedCharcoalDoorMaterial(name: string, baseHex: string, roughness: number, metalness: number) {
  const rng = random(name.length * 913 + 71)
  const map = canvas(128, 256, (c) => {
    const grad = c.createLinearGradient(0, 0, 128, 0)
    grad.addColorStop(0, baseHex)
    grad.addColorStop(0.5, baseHex)
    grad.addColorStop(1, '#18191c')
    c.fillStyle = grad
    c.fillRect(0, 0, 128, 256)
    for (let y = 0; y < 256; y += 2) {
      c.fillStyle = rng() < 0.5 ? 'rgba(255, 252, 245, 0.045)' : 'rgba(0, 0, 0, 0.08)'
      c.fillRect(0, y, 128, 1)
    }
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  const mat = new T.MeshStandardMaterial({
    name,
    map,
    roughness,
    metalness,
    emissive: 0x111214,
    emissiveIntensity: 0.16,
    side: T.FrontSide,
  })
  onResetArt(() => {
    map.dispose()
    releaseDrawingSurface(map.image)
    mat.dispose()
  })
  return mat
}

function drawGranviaCrest(c: Ink, cx: number, cy: number, r: number, color: string) {
  c.save()
  c.translate(cx, cy)
  c.strokeStyle = color
  c.fillStyle = color
  c.lineWidth = Math.max(1.5, r * 0.07)
  // Outer octagonal floral medallion
  for (let i = 0; i < 8; i++) {
    c.save()
    c.rotate((i * pi) / 4)
    c.beginPath()
    c.ellipse(0, -r * 0.56, r * 0.2, r * 0.36, 0, 0, pi * 2)
    c.stroke()
    c.restore()
  }
  c.beginPath()
  c.arc(0, 0, r * 0.22, 0, pi * 2)
  c.fill()
  c.restore()
}

function floorIndicator(initial: string) {
  let last = ''
  const map = canvas(256, 128, () => {})
  const draw = (text: string, dir: -1 | 0 | 1) => {
    const key = `${text}|${dir}`
    if (key === last) return
    last = key
    const c = (map.image as HTMLCanvasElement).getContext('2d')!
    c.fillStyle = '#141315'
    c.fillRect(0, 0, 256, 128)
    c.strokeStyle = '#c8ad7a'
    c.lineWidth = 4
    c.strokeRect(4, 4, 248, 120)
    if (dir !== 0) {
      c.fillStyle = '#ffd580'
      c.beginPath()
      if (dir > 0) {
        c.moveTo(48, 34)
        c.lineTo(76, 88)
        c.lineTo(20, 88)
      } else {
        c.moveTo(48, 94)
        c.lineTo(76, 40)
        c.lineTo(20, 40)
      }
      c.closePath()
      c.fill()
    }
    label(c, text, dir === 0 ? 128 : 158, 66, 60, '#fff4dc', 740, 'center', 152)
    map.needsUpdate = true
  }
  draw(initial, 0)
  const material = new T.MeshBasicMaterial({
    name: 'Granvia Express Lift Floor LED',
    map,
    side: T.FrontSide,
    toneMapped: false,
  })
  onResetArt(() => {
    map.dispose()
    releaseDrawingSurface(map.image)
    material.dispose()
  })
  return { draw, material }
}

function buildGranviaSignAtlas() {
  const atlas = new OscSignAtlas({
    name: 'Granvia Express Lift Sign Atlas',
    atlasWidth: 2048,
    maxAtlasHeight: 1600,
    pxPerMeter: 220,
    maxPanelW: 1024,
    maxPanelH: 512,
    theme: 'daimaru',
    lit: true,
  })

  // 1F crisp white marble-jamb car plaques: No. A .. No. E (1f_granvia_express_lifts_ae_2023.jpg)
  for (const car of GRANVIA_EXPRESS_CARS) {
    atlas.addPanel(
      `no1f_${car.id}`,
      0.24,
      0.24,
      (c, w, h) => {
        c.fillStyle = '#f4f0e8'
        c.fillRect(0, 0, w, h)
        c.strokeStyle = '#2c2927'
        c.lineWidth = Math.max(2, Math.round(w * 0.03))
        c.strokeRect(w * 0.05, h * 0.05, w * 0.9, h * 0.9)
        label(c, 'No.', w * 0.25, h * 0.64, h * 0.23, '#2b2826', 620, 'center', w * 0.36)
        label(c, car.id, w * 0.68, h * 0.56, h * 0.62, '#171618', 760, 'center', w * 0.5)
      },
      { pxPerMeter: 360, texts: [`No. ${car.id}`] },
    )
    // 19F sleek dark-bronze jamb car plaques: A .. E (19f_granvia_elevator_hall_lifts_2022.jpg)
    atlas.addPanel(
      `no19f_${car.id}`,
      0.2,
      0.2,
      (c, w, h) => {
        c.fillStyle = '#1e1d20'
        c.fillRect(0, 0, w, h)
        c.strokeStyle = CHAMPAGNE_GOLD
        c.lineWidth = Math.max(2, Math.round(w * 0.04))
        c.strokeRect(w * 0.06, h * 0.06, w * 0.88, h * 0.88)
        label(c, car.id, w * 0.5, h * 0.55, h * 0.62, '#f9f2e4', 760, 'center', w * 0.7)
      },
      { pxPerMeter: 360, texts: [car.id] },
    )
  }

  // 1F engraved metallic "1F" transom plate matched to warm shaded travertine fascia
  atlas.addPanel(
    'transom1f',
    0.64,
    0.36,
    (c, w, h) => {
      c.fillStyle = '#cbbba5'
      c.fillRect(0, 0, w, h)
      for (let y = 0; y < h; y += 6) {
        c.fillStyle = y % 12 === 0 ? 'rgba(150, 128, 100, 0.24)' : 'rgba(224, 208, 184, 0.22)'
        c.fillRect(0, y, w, 2)
      }
      label(c, '1', w * 0.42, h * 0.54, h * 0.72, '#342c25', 720, 'center', w * 0.44)
      label(c, 'F', w * 0.62, h * 0.62, h * 0.46, '#342c25', 680, 'center', w * 0.3)
    },
    { pxPerMeter: 280, texts: ['1F'] },
  )

  // 19F glowing ivory "19F" transom plate blended seamlessly into warm lit travertine fascia
  atlas.addPanel(
    'transom19f',
    0.64,
    0.36,
    (c, w, h) => {
      c.fillStyle = '#dfd0b8'
      c.fillRect(0, 0, w, h)
      for (let y = 0; y < h; y += 6) {
        c.fillStyle = y % 12 === 0 ? 'rgba(172, 148, 116, 0.22)' : 'rgba(246, 236, 216, 0.22)'
        c.fillRect(0, y, w, 2)
      }
      // Subtle warm-stone shadow behind raised glowing 19F numerals for crisp readability without a grey box
      label(c, '19', w * 0.415, h * 0.555, h * 0.68, 'rgba(94, 76, 54, 0.45)', 760, 'center', w * 0.48)
      label(c, 'F', w * 0.715, h * 0.635, h * 0.42, 'rgba(94, 76, 54, 0.45)', 700, 'center', w * 0.24)
      label(c, '19', w * 0.41, h * 0.54, h * 0.68, '#fffcf2', 760, 'center', w * 0.48)
      label(c, 'F', w * 0.71, h * 0.62, h * 0.42, '#fff8e6', 700, 'center', w * 0.24)
    },
    { pxPerMeter: 280, texts: ['19F'] },
  )

  // 1F narrow vertical travertine pier directory plaque (matches 1f_granvia_express_lifts_ae_2023.jpg)
  atlas.addPanel(
    'pierDir1f',
    0.56,
    1.12,
    (c, w, h) => {
      c.fillStyle = '#232328'
      c.fillRect(0, 0, w, h)
      c.fillStyle = ROYAL_PURPLE
      c.fillRect(0, 0, w, h * 0.14)
      c.fillStyle = CHAMPAGNE_GOLD
      c.fillRect(0, h * 0.14, w, Math.max(2, h * 0.01))
      label(c, 'A・B  1F・19F・20–26F', w * 0.5, h * 0.055, h * 0.044, '#fff8ea', 740, 'center', w * 0.9)
      label(c, 'C・D・E  1F・19F・20–27F', w * 0.5, h * 0.108, h * 0.042, '#e8d8b6', 680, 'center', w * 0.9)

      const rows: readonly [fl: string, jp: string, en: string][] = [
        ['27F', 'グランヴィアフロア', 'Granvia Floor'],
        ['21–26F', '客室', 'Guest Rooms'],
        ['20F', '宴会場', 'Banquet Halls'],
        ['19F', 'フロント・ロビー・レストラン', 'Front Desk · Dining'],
        ['1F', 'ホテルロビー・JR大阪駅', 'Hotel Lobby · JR Osaka'],
      ]
      const y0 = h * 0.19
      const step = (h * 0.63) / rows.length
      for (const [i, [fl, jp, en]] of rows.entries()) {
        const ry = y0 + i * step
        c.fillStyle = fl === '19F' ? 'rgba(75, 52, 104, 0.55)' : 'rgba(255, 255, 255, 0.04)'
        c.fillRect(w * 0.04, ry, w * 0.92, step * 0.86)
        label(c, fl, w * 0.08, ry + step * 0.44, h * 0.044, fl === '19F' ? '#ffe09c' : '#e6d8bd', 760, 'left', w * 0.3)
        label(c, jp, w * 0.4, ry + step * 0.28, h * 0.036, '#fffbf2', 640, 'left', w * 0.54)
        label(c, en, w * 0.4, ry + step * 0.64, h * 0.028, '#c8c4cc', 520, 'left', w * 0.54)
      }

      // Iconic bottom Royal Purple Reception notice
      c.fillStyle = ROYAL_PURPLE
      c.fillRect(0, h * 0.84, w, h * 0.16)
      c.fillStyle = CHAMPAGNE_GOLD
      c.fillRect(0, h * 0.84, w, Math.max(2, h * 0.008))
      label(c, 'フロントは19階です', w * 0.5, h * 0.895, h * 0.048, '#ffffff', 780, 'center', w * 0.9)
      label(c, 'Reception is on 19F', w * 0.5, h * 0.955, h * 0.036, '#ebe0f5', 600, 'center', w * 0.9)
    },
    {
      pxPerMeter: 260,
      texts: [
        'A・B 1F・19F・20-26F',
        'C・D・E 1F・19F・20-27F',
        'フロントは19階です',
        'Reception is on 19F',
      ],
    },
  )

  // 1F Grand Royal Granvia Purple directory return plaque (z ∈ [95.54, 97.42])
  atlas.addPanel(
    'returnDir1f',
    1.56,
    1.18,
    (c, w, h) => {
      const grad = c.createLinearGradient(0, 0, 0, h)
      grad.addColorStop(0, ROYAL_PURPLE)
      grad.addColorStop(1, ROYAL_PURPLE_LO)
      c.fillStyle = grad
      c.fillRect(0, 0, w, h)
      c.strokeStyle = CHAMPAGNE_GOLD
      c.lineWidth = Math.max(3, Math.round(h * 0.012))
      c.strokeRect(w * 0.03, h * 0.04, w * 0.94, h * 0.92)

      drawGranviaCrest(c, w * 0.14, h * 0.19, h * 0.09, '#f7ecd6')
      label(c, 'HOTEL GRANVIA OSAKA', w * 0.55, h * 0.145, h * 0.078, '#fffaf0', 760, 'center', w * 0.72)
      label(c, 'ホテルグランヴィア大阪  直通エレベーターご案内', w * 0.55, h * 0.235, h * 0.052, '#e6d8bc', 640, 'center', w * 0.72)

      // Prominent Reception on 19F callout box
      c.fillStyle = 'rgba(20, 14, 30, 0.52)'
      c.fillRect(w * 0.07, h * 0.31, w * 0.86, h * 0.23)
      c.strokeStyle = CHAMPAGNE_GOLD
      c.lineWidth = Math.max(2, Math.round(h * 0.008))
      c.strokeRect(w * 0.07, h * 0.31, w * 0.86, h * 0.23)
      label(c, 'フロントは19階です', w * 0.5, h * 0.39, h * 0.094, '#ffffff', 800, 'center', w * 0.8)
      label(c, 'Reception is on 19F  ·  Sky Lobby & Restaurants', w * 0.5, h * 0.485, h * 0.052, '#f1dfb8', 620, 'center', w * 0.8)

      // Two-column express car allocation A-B vs C-D-E
      const colW = w * 0.41
      const colY = h * 0.59
      const colH = h * 0.24
      for (const [idx, [cars, floors, detail]] of [
        ['A・B', '1F / 19F / 20–26F', 'Sky Lobby · Banquet · Standard Rooms'],
        ['C・D・E', '1F / 19F / 20–27F', 'Sky Lobby · Granvia Floor 27F · Accessible'],
      ].entries()) {
        const cx0 = idx === 0 ? w * 0.07 : w * 0.52
        c.fillStyle = 'rgba(255, 255, 255, 0.08)'
        c.fillRect(cx0, colY, colW, colH)
        c.fillStyle = CHAMPAGNE_GOLD
        c.fillRect(cx0, colY, colW, Math.max(2, h * 0.008))
        label(c, cars, cx0 + colW * 0.5, colY + colH * 0.28, h * 0.068, '#ffe6ad', 780, 'center', colW * 0.88)
        label(c, floors, cx0 + colW * 0.5, colY + colH * 0.58, h * 0.052, '#ffffff', 700, 'center', colW * 0.88)
        label(c, detail, cx0 + colW * 0.5, colY + colH * 0.83, h * 0.034, '#d9cde8', 540, 'center', colW * 0.92)
      }

      label(
        c,
        '20F–27F 客室・宴会場フロアはカードキーが必要です  ·  Keycard required for 20F-27F',
        w * 0.5,
        h * 0.895,
        h * 0.038,
        '#e8dcf4',
        560,
        'center',
        w * 0.88,
      )
    },
    {
      pxPerMeter: 260,
      texts: [
        'HOTEL GRANVIA OSAKA',
        'フロントは19階です',
        'Reception is on 19F',
        'A・B (1F/19F/20-26F)',
        'C・D・E (1F/19F/20-27F)',
      ],
    },
  )

  // 1F high frieze header over Express Bank A–E
  atlas.addPanel(
    'header1f',
    4.6,
    0.56,
    (c, w, h) => {
      const grad = c.createLinearGradient(0, 0, 0, h)
      grad.addColorStop(0, ROYAL_PURPLE)
      grad.addColorStop(1, ROYAL_PURPLE_LO)
      c.fillStyle = grad
      c.fillRect(0, 0, w, h)
      c.fillStyle = CHAMPAGNE_GOLD
      c.fillRect(0, 0, w, Math.max(3, h * 0.07))
      c.fillRect(0, h - Math.max(3, h * 0.07), w, Math.max(3, h * 0.07))
      drawGranviaCrest(c, w * 0.055, h * 0.5, h * 0.3, '#f7ecd6')
      label(c, 'ホテルグランヴィア大阪  直通エレベーター (A–E)   フロント 19F', w * 0.52, h * 0.37, h * 0.35, '#fffdf7', 760, 'center', w * 0.82)
      label(c, 'HOTEL GRANVIA OSAKA  EXPRESS ELEVATORS (A-E)  ·  RECEPTION ON 19F', w * 0.52, h * 0.74, h * 0.22, '#eadbc0', 580, 'center', w * 0.82)
    },
    {
      pxPerMeter: 200,
      texts: [
        'ホテルグランヴィア大阪 直通エレベーター (A–E)',
        'HOTEL GRANVIA OSAKA EXPRESS ELEVATORS (A-E)',
      ],
    },
  )

  // 19F high frieze header over Express Bank A–E
  atlas.addPanel(
    'header19f',
    4.6,
    0.52,
    (c, w, h) => {
      c.fillStyle = '#1f1d21'
      c.fillRect(0, 0, w, h)
      c.fillStyle = CHAMPAGNE_GOLD
      c.fillRect(0, 0, w, Math.max(3, h * 0.07))
      c.fillRect(0, h - Math.max(3, h * 0.07), w, Math.max(3, h * 0.07))
      drawGranviaCrest(c, w * 0.055, h * 0.5, h * 0.3, CHAMPAGNE_GOLD)
      label(c, '直通エレベーター (A–E)   1F ロビー・JR大阪駅方面', w * 0.52, h * 0.37, h * 0.36, '#fffaf0', 760, 'center', w * 0.82)
      label(c, 'EXPRESS ELEVATORS (A-E)  ·  TO 1F HOTEL LOBBY & JR OSAKA STATION', w * 0.52, h * 0.74, h * 0.22, '#d8c5a0', 580, 'center', w * 0.82)
    },
    {
      pxPerMeter: 200,
      texts: [
        '直通エレベーター (A–E) 1F ロビー・JR大阪駅方面',
        'EXPRESS ELEVATORS (A-E) TO 1F HOTEL LOBBY & JR OSAKA STATION',
      ],
    },
  )

  // 19F travertine pier directory plaque
  atlas.addPanel(
    'pierDir19f',
    0.52,
    0.88,
    (c, w, h) => {
      c.fillStyle = '#201e23'
      c.fillRect(0, 0, w, h)
      c.fillStyle = CHAMPAGNE_GOLD
      c.fillRect(0, 0, w, Math.max(2, h * 0.015))
      label(c, '19F SKY LOBBY', w * 0.5, h * 0.09, h * 0.068, '#f5e2ba', 760, 'center', w * 0.88)
      label(c, '直通エレベーター A–E', w * 0.5, h * 0.17, h * 0.054, '#ffffff', 660, 'center', w * 0.88)

      const rows: readonly [fl: string, jp: string, en: string][] = [
        ['19F', 'フロント・レストラン', 'Front Desk · Dining'],
        ['1F', 'ロビー・JR大阪駅', '1F Lobby · JR Osaka'],
      ]
      for (const [i, [fl, jp, en]] of rows.entries()) {
        const ry = h * (0.25 + i * 0.23)
        c.fillStyle = 'rgba(255, 255, 255, 0.06)'
        c.fillRect(w * 0.06, ry, w * 0.88, h * 0.19)
        label(c, fl, w * 0.12, ry + h * 0.095, h * 0.072, '#ffe09c', 780, 'left', w * 0.28)
        label(c, jp, w * 0.42, ry + h * 0.062, h * 0.048, '#fffbf2', 660, 'left', w * 0.5)
        label(c, en, w * 0.42, ry + h * 0.135, h * 0.036, '#cfc7b8', 540, 'left', w * 0.5)
      }

      c.fillStyle = ROYAL_PURPLE
      c.fillRect(w * 0.06, h * 0.72, w * 0.88, h * 0.22)
      label(c, '20F–27F 客室・宴会場', w * 0.5, h * 0.78, h * 0.048, '#ffe6ad', 720, 'center', w * 0.82)
      label(c, 'ご宿泊者様専用 (カードキー)', w * 0.5, h * 0.84, h * 0.04, '#ffffff', 620, 'center', w * 0.82)
      label(c, 'Hotel Guests Only · Keycard', w * 0.5, h * 0.9, h * 0.034, '#e3d6f2', 540, 'center', w * 0.82)
    },
    {
      pxPerMeter: 260,
      texts: [
        '19F SKY LOBBY',
        '直通エレベーター A–E',
        '20F-27F Hotel Guests Only',
      ],
    },
  )

  // Rideable Car C interior COP directory + 20F–27F card-key notice
  atlas.addPanel(
    'cabinCop',
    0.42,
    0.58,
    (c, w, h) => {
      c.fillStyle = '#1d1b1e'
      c.fillRect(0, 0, w, h)
      c.fillStyle = ROYAL_PURPLE
      c.fillRect(0, 0, w, h * 0.17)
      c.fillStyle = CHAMPAGNE_GOLD
      c.fillRect(0, h * 0.17, w, Math.max(2, h * 0.012))
      label(c, 'HOTEL GRANVIA OSAKA', w * 0.5, h * 0.065, h * 0.062, '#fff9ee', 760, 'center', w * 0.9)
      label(c, 'EXPRESS CAR C  ·  1F / 19F', w * 0.5, h * 0.13, h * 0.044, '#e9d8b5', 620, 'center', w * 0.9)

      const stops: readonly [fl: string, jp: string, en: string][] = [
        ['19F', 'フロント・スカイロビー・レストラン', 'Sky Lobby · Front Desk · Dining'],
        ['1F', 'ホテルロビー・JR大阪駅', 'Hotel Lobby · JR Osaka Station'],
      ]
      for (const [i, [fl, jp, en]] of stops.entries()) {
        const ry = h * (0.22 + i * 0.22)
        c.fillStyle = '#2c272c'
        c.fillRect(w * 0.05, ry, w * 0.9, h * 0.18)
        label(c, fl, w * 0.1, ry + h * 0.092, h * 0.074, '#ffdc92', 780, 'left', w * 0.24)
        label(c, jp, w * 0.35, ry + h * 0.058, h * 0.042, '#fffbf2', 640, 'left', w * 0.58)
        label(c, en, w * 0.35, ry + h * 0.132, h * 0.032, '#d5c9b8', 540, 'left', w * 0.58)
      }

      // 20F–27F card-key security notice inside cabin
      c.fillStyle = 'rgba(75, 52, 104, 0.72)'
      c.fillRect(w * 0.05, h * 0.68, w * 0.9, h * 0.27)
      c.strokeStyle = CHAMPAGNE_GOLD
      c.lineWidth = Math.max(1.5, Math.round(h * 0.008))
      c.strokeRect(w * 0.05, h * 0.68, w * 0.9, h * 0.27)
      label(c, '20F–27F 客室・宴会場フロア', w * 0.5, h * 0.74, h * 0.046, '#ffe5a8', 740, 'center', w * 0.84)
      label(c, 'カードキーをかざしてください', w * 0.5, h * 0.815, h * 0.042, '#ffffff', 640, 'center', w * 0.84)
      label(c, 'Guest Floors 20F-27F: Tap Room Keycard', w * 0.5, h * 0.895, h * 0.033, '#e5d8f4', 560, 'center', w * 0.84)
    },
    {
      pxPerMeter: 300,
      texts: [
        'HOTEL GRANVIA OSAKA',
        'EXPRESS CAR C',
        'Guest Floors 20F-27F: Tap Room Keycard',
      ],
    },
  )

  atlas.buildMaterial()
  return atlas
}

function addWalnutNicheStrip(
  b: Batch,
  detail: Batch,
  pbr: ReturnType<typeof oscRetailPbr>,
  zCenter: number,
  xBack: number,
  xFront: number,
  staggerUp: boolean,
) {
  const stripW = 0.14
  const depth = xFront - xBack
  const xMid = (xBack + xFront) / 2
  const nicheH = 0.44
  const step = 0.9
  const baseY = staggerUp ? 0.66 : 0.24
  const niches = [0, 1, 2, 3].map((k) => [baseY + k * step, baseY + k * step + nicheH] as const)

  // Solid walnut segments strictly disjoint in Y between the 4 recessed glowing niches
  let cursor = 0.006
  for (const [ny0, ny1] of niches) {
    const segH = ny0 - cursor - 0.004
    if (segH > 0.01) {
      b.block(xMid, cursor + segH / 2, zCenter, depth, segH, stripW, 0xffffff, pbr.walnut)
    }
    // Recessed luminous ivory niche diffuser strictly inside [ny0, ny1]
    const backX = xBack + depth * 0.34
    const innerDepth = depth * 0.54
    detail.block(backX, (ny0 + ny1) / 2, zCenter, innerDepth, nicheH - 0.024, stripW - 0.018, WARM_NICHE_GLOW, glow)
    // Top & bottom warm illuminated travertine niche shelves
    detail.block(xMid + depth * 0.1, ny0 + 0.007, zCenter, depth * 0.72, 0.012, stripW - 0.01, 0xf3e8d4, pbr.champagneLimestone)
    detail.block(xMid + depth * 0.1, ny1 - 0.007, zCenter, depth * 0.72, 0.012, stripW - 0.01, 0xf3e8d4, pbr.champagneLimestone)
    cursor = ny1 + 0.004
  }
  const topH = 4.542 - cursor
  if (topH > 0.01) {
    b.block(xMid, cursor + topH / 2, zCenter, depth, topH, stripW, 0xffffff, pbr.walnut)
  }
}

function build1fHall(
  scene: T.Scene,
  atlas: OscSignAtlas,
  neroMat: T.Material,
  doorMat: T.Material,
  ledMat: T.Material,
) {
  const pbr = oscRetailPbr()
  const main = new T.Group()
  main.name = 'Granvia Express Lift Bank 1F'
  const detail = new T.Group()
  detail.name = 'Granvia Express Lift Bank 1F Detail'
  scene.add(main, detail)

  const b = new Batch(main)
  const d = new Batch(detail)

  // 1. Solid housing core carved open around Car C shaft recess [-49.40, -46.80] × [87.95, 90.55].
  //    Stays strictly inside southGateLayout.ts liftLobby core [-58.52, -46.77] × [83.17, 97.45].
  b.block(-53.95, 2.4, 90.31, 9.02, 4.792, 14.18, 0xe7dfd2, pbr.travertine)
  // North-East wing (behind Cars A & B) & South-East wing (behind Cars D & E + return)
  b.block(-48.305, 2.4, 85.57, 2.25, 4.792, 4.7, 0xe7dfd2, pbr.travertine)
  b.block(-48.305, 2.4, 93.99, 2.25, 4.792, 6.82, 0xe7dfd2, pbr.travertine)
  // Upper shaft ceiling cap over Car C recess (above cabin top 2.46 m)
  b.block(-48.305, 3.708, 89.25, 2.25, 2.176, 2.62, 0x1d1e20, pbr.darkCharcoalFrame)

  // Exterior architectural dark-bronze baseboards & champagne-bronze crown trims on W/N/S faces
  // (strictly inside southGateLayout.ts [-58.52, -46.77] × [83.17, 97.45] with >= 2.5 cm margin)
  b.block(-58.474, 0.1, 90.31, 0.022, 0.188, 14.12, 0x2a2421, pbr.darkCharcoalFrame)
  b.block(-58.474, 4.68, 90.31, 0.022, 0.2, 14.12, 0xffffff, pbr.brushedBronze)
  b.block(-52.63, 0.1, 83.206, 11.6, 0.188, 0.022, 0x2a2421, pbr.darkCharcoalFrame)
  b.block(-52.63, 4.68, 83.206, 11.6, 0.2, 0.022, 0xffffff, pbr.brushedBronze)
  b.block(-52.63, 0.1, 97.414, 11.6, 0.188, 0.022, 0x2a2421, pbr.darkCharcoalFrame)
  b.block(-52.63, 4.68, 97.414, 11.6, 0.2, 0.022, 0xffffff, pbr.brushedBronze)

  // Continuous dark-bronze top fascia & warm cove light above entire East facade
  b.block(-46.99, 4.671, 90.31, 0.34, 0.242, 14.22, 0x262220, pbr.darkCharcoalFrame)
  d.block(-46.834, 4.534, 90.31, 0.022, 0.022, 14.12, WARM_NICHE_GLOW, glow)

  // 2. Five Express Bays (No. A–E): Nero Marquina black-veined marble portals,
  //    recessed brushed-charcoal doors, engraved 1F transoms & live LED floor displays.
  const doorH = 2.38
  for (const [idx, car] of GRANVIA_EXPRESS_CARS.entries()) {
    const cz = car.z
    const leftZ0 = idx === 0 ? 83.204 : cz - 0.836
    const leftZ1 = cz - DOOR_HALF - 0.004
    const leftW = leftZ1 - leftZ0
    const leftZc = (leftZ0 + leftZ1) / 2
    const rightZ0 = cz + DOOR_HALF + 0.004
    const rightZ1 = cz + 0.836
    const rightW = rightZ1 - rightZ0
    const rightZc = (rightZ0 + rightZ1) / 2

    // For live Car C, keep front jambs strictly east of x = -46.93 so the animated
    // sliding door leaves at x = -46.97 glide cleanly into the pocket behind them.
    const jambX0 = car.live ? -46.93 : -47.16
    const jambX1 = -46.84
    const jambXc = (jambX0 + jambX1) / 2
    const jambDepth = jambX1 - jambX0

    // Left & right Nero Marquina black marble jambs
    b.block(jambXc, 1.373, leftZc, jambDepth, 2.734, leftW, 0xffffff, neroMat)
    b.block(jambXc, 1.373, rightZc, jambDepth, 2.734, rightW, 0xffffff, neroMat)
    // Black marble lintel above door reveal
    b.block(jambXc, 2.572, cz, jambDepth, 0.336, DOOR_HALF * 2, 0xffffff, neroMat)

    // Slender brushed-silver inner doorway reveal frame & overhead soffit downlight
    const revealX0 = car.live ? -46.925 : -47.13
    const revealX1 = -46.865
    const revealXc = (revealX0 + revealX1) / 2
    const revealDepth = revealX1 - revealX0
    for (const s of sides) {
      d.block(revealXc, doorH / 2, cz + s * (DOOR_HALF - 0.012), revealDepth, doorH - 0.012, 0.022, 0xd8dce0, pbr.brushedAluminum)
    }
    d.block(revealXc, doorH + 0.01, cz, revealDepth, 0.02, DOOR_HALF * 2 - 0.006, 0xd8dce0, pbr.brushedAluminum)
    d.block(-46.895, doorH - 0.008, cz, 0.056, 0.012, 0.09, 0xfff3d8, glow)

    // Crisp white No. A–E plaque & brushed-chrome arrival lantern bar on right (+Z) black jamb
    d.block(-46.831, 2.16, rightZc, 0.014, 0.256, 0.256, 0xd4d8dc, pbr.brushedAluminum)
    atlas.stamp(`no1f_${car.id}`, -46.82, 2.16, rightZc, pi / 2)
    d.block(-46.828, 1.62, rightZc, 0.02, 0.66, 0.048, 0xd8dce0, pbr.brushedAluminum)
    d.block(-46.814, 1.62, rightZc, 0.008, 0.58, 0.018, 0xfff2d6, glow)

    // Live floor LED indicator centered on black marble lintel
    d.block(-46.83, 2.572, cz, 0.018, 0.206, 0.404, 0x22201e, pbr.darkCharcoalFrame)
    d.wall(-46.817, 2.572, cz, 0.36, 0.17, pi / 2, ledMat)

    // Pale-beige travertine transom fascia above black marble portal
    const transomW = rightZ1 - leftZ0
    const transomZc = (leftZ0 + rightZ1) / 2
    b.block(-47.005, 3.645, transomZc, 0.31, 1.794, transomW, 0xf3ebe0, pbr.travertine)
    atlas.stamp('transom1f', -46.842, 3.24, cz, pi / 2)

    // Decorative closed doors for Cars A, B, D, E (recessed cleanly at x = -46.97)
    if (!car.live) {
      for (const s of sides) {
        b.block(-46.97, doorH / 2 - 0.004, cz + s * 0.28, 0.042, doorH - 0.018, DOOR_HALF - 0.006, 0xffffff, doorMat)
      }
    }
  }

  // 3. Four Inter-Bay Travertine Piers + Flanking Staggered 4-Niche Dark Walnut Light Strips
  for (const midZ of PIER_MIDS) {
    const nearCarC = midZ === 87.925 || midZ === 90.575
    // Left (-Z) walnut strip
    const leftBack = nearCarC && midZ === 90.575 ? -46.928 : -47.15
    addWalnutNicheStrip(b, d, pbr, midZ - 0.41, leftBack, -46.845, false)
    // Right (+Z) walnut strip (staggered up by half-pitch, matching 1f_granvia_express_lifts_ae_2023.jpg!)
    const rightBack = nearCarC && midZ === 87.925 ? -46.928 : -47.15
    addWalnutNicheStrip(b, d, pbr, midZ + 0.41, rightBack, -46.845, true)

    // Central pale-beige travertine pier (keep Car C pocket hollow behind x = -46.93)
    const pierX0 = nearCarC ? -46.93 : -47.16
    const pierDepth = -46.84 - pierX0
    b.block(pierX0 + pierDepth / 2, 2.274, midZ, pierDepth, 4.536, 0.668, 0xf3ebe0, pbr.travertine)
    // Vertical dark-charcoal & Royal Purple bilingual pier directory plaque
    d.block(-46.832, 1.98, midZ, 0.014, 1.15, 0.59, 0x22201e, pbr.darkCharcoalFrame)
    atlas.stamp('pierDir1f', -46.821, 1.98, midZ, pi / 2)
    // Hall call button panel below directory
    d.block(-46.83, 1.12, midZ, 0.018, 0.28, 0.11, 0x22201e, pbr.darkCharcoalFrame)
    d.block(-46.816, 1.12, midZ, 0.01, 0.048, 0.048, 0xffe298, glow)
  }

  // 4. South Directory Return Wall (z ∈ [95.39, 97.42]) with Grand Royal Granvia Purple Plaque
  addWalnutNicheStrip(b, d, pbr, 95.465, -47.15, -46.845, false)
  b.block(-47.0, 2.274, 96.48, 0.32, 4.536, 1.88, 0xf3ebe0, pbr.travertine)
  d.block(-46.828, 0.08, 96.48, 0.02, 0.148, 1.84, 0x262220, pbr.darkCharcoalFrame)
  d.block(-46.83, 1.96, 96.48, 0.018, 1.24, 1.62, 0xffffff, pbr.brushedBronze)
  atlas.stamp('returnDir1f', -46.817, 1.96, 96.48, pi / 2)

  // High Royal Granvia Purple Express Bank Frieze Header centered over Car C
  d.block(-46.829, 4.06, 89.25, 0.018, 0.62, 4.68, 0xffffff, pbr.brushedBronze)
  atlas.stamp('header1f', -46.816, 4.06, 89.25, pi / 2)

  // 5. Tactile Warning Pad & Ribbed Guide Strip at 1F Landing (-45.30, 0, 89.25).
  //    Elevated cleanly above southGate.ts liftLobby() marble tile top (y = 0.047) so zero z-fighting!
  const tactile = jrPbr().tactilePbr
  d.block(-45.3, 0.056, 89.25, 0.36, 0.014, 1.2, 0xe1aa30, tactile)
  for (let i = -2; i <= 2; i++) {
    for (let j = -6; j <= 6; j++) {
      d.block(-45.3 + i * 0.068, 0.067, 89.25 + j * 0.084, 0.024, 0.008, 0.024, 0xffdd51, tactile)
    }
  }
  for (const dz of [-0.11, -0.055, 0, 0.055, 0.11]) {
    d.block(-46.13, 0.055, 89.25 + dz, 1.26, 0.012, 0.024, 0xf4bb42, tactile)
  }

  b.finish(95)
  d.finish(58)
  const signMesh = atlas.flush(detail, 58)
  if (signMesh) onResetArt(() => signMesh.geometry.dispose())

  // Live animated center-parting Car C landing door leaves (x = -46.97, sliding along Z)
  const leafGeo = new T.BoxGeometry(0.042, doorH - 0.018, DOOR_HALF - 0.006)
  onResetArt(() => leafGeo.dispose())
  const leaves = sides.map((s) => {
    const mesh = new T.Mesh(leafGeo, doorMat)
    mesh.position.set(-46.97, doorH / 2 - 0.004, granviaExpressLift.z + s * (DOOR_HALF / 2))
    mesh.userData.slideClosedZ = granviaExpressLift.z + s * (DOOR_HALF / 2)
    mesh.userData.slideOpenZ = granviaExpressLift.z + s * (DOOR_HALF / 2 + DOOR_HALF * 0.94)
    main.add(mesh)
    return mesh
  })

  const updateVis = oscFloorVisibility({
    floorY: 0,
    x0: -58.46,
    x1: -45.0,
    z0: 83.2,
    z1: 97.42,
    pad: 72,
    dy: 5.4,
    detailPad: 48,
    detailDy: 4.2,
  }).attach(main, detail)

  return {
    main,
    detail,
    y: 0,
    updateVis,
    slide: (open: number) => {
      const shift = Math.max(0, Math.min(1, open)) * (DOOR_HALF * 0.94)
      leaves[0].position.z = granviaExpressLift.z - (DOOR_HALF / 2 + shift)
      leaves[1].position.z = granviaExpressLift.z + (DOOR_HALF / 2 + shift)
    },
  }
}

function build19fHall(
  scene: T.Scene,
  atlas: OscSignAtlas,
  doorMat: T.Material,
  ledMat: T.Material,
) {
  const pbr = oscRetailPbr()
  const main = new T.Group()
  main.name = 'Granvia Express Lift Bank 19F'
  main.position.set(0, 76, 0)
  const detail = new T.Group()
  detail.name = 'Granvia Express Lift Bank 19F Detail'
  detail.position.set(0, 76, 0)
  scene.add(main, detail)

  const b = new Batch(main)
  const d = new Batch(detail)

  const h = 5.5
  const doorH = 2.42

  // 1. 19F Express Bank Housing Core strictly inside GRANVIA_19F_LIFT_HOUSING_BOX
  //    [-54.80, -46.80] × [83.20, 95.60], h = 5.50 m, carved open around Car C recess.
  b.block(-52.105, h / 2, 89.41, 5.33, h - 0.008, 12.36, 0xede5d8, pbr.travertine)
  // North-East wing (Cars A & B) & South-East wing (Cars D & E)
  b.block(-48.305, h / 2, 85.58, 2.25, h - 0.008, 4.72, 0xede5d8, pbr.travertine)
  b.block(-48.305, h / 2, 93.075, 2.25, h - 0.008, 5.03, 0xede5d8, pbr.travertine)
  // Upper shaft cap over Car C recess
  b.block(-48.305, 4.058, 89.25, 2.25, 2.876, 2.6, 0x1d1e20, pbr.darkCharcoalFrame)

  // Exterior West (-X) & North (-Z) architectural travertine shadow reveals, dark baseboards & cove crown
  // (strictly inside [-54.80, -46.80] × [83.20, 95.60] so zero protrusion into 19F corridors!)
  b.block(-54.784, 0.09, 89.41, 0.02, 0.168, 12.32, 0x22201e, pbr.darkCharcoalFrame)
  b.block(-54.784, 5.34, 89.41, 0.02, 0.3, 12.32, 0x22201e, pbr.darkCharcoalFrame)
  d.block(-54.784, 2.58, 89.41, 0.016, 0.026, 12.22, 0xffffff, pbr.brushedBronze)
  b.block(-50.8, 0.09, 83.216, 7.92, 0.168, 0.02, 0x22201e, pbr.darkCharcoalFrame)
  b.block(-50.8, 5.34, 83.216, 7.92, 0.3, 0.02, 0x22201e, pbr.darkCharcoalFrame)
  d.block(-50.8, 2.58, 83.216, 7.82, 0.026, 0.016, 0xffffff, pbr.brushedBronze)

  // Continuous obsidian-bronze top soffit channel & linear warm cove wash (19f_granvia_elevator_hall_lifts_2022.jpg)
  b.block(-46.985, 5.328, 89.41, 0.35, 0.336, 12.36, 0x22201e, pbr.darkCharcoalFrame)
  d.block(-46.826, 5.145, 89.41, 0.022, 0.024, 12.28, WARM_NICHE_GLOW, glow)

  // 2. Five Tall Matte-Black Door Bays (No. A–E) with Glowing 19F Transoms & Live LEDs
  for (const [idx, car] of GRANVIA_EXPRESS_CARS.entries()) {
    const cz = car.z
    const frameHalf = DOOR_HALF + 0.072
    const jambX0 = car.live ? -46.93 : -47.16
    const jambX1 = -46.84
    const jambXc = (jambX0 + jambX1) / 2
    const jambDepth = jambX1 - jambX0

    // Dark obsidian-bronze doorway jamb surround
    for (const s of sides) {
      b.block(jambXc, doorH / 2 + 0.036, cz + s * (DOOR_HALF + 0.036), jambDepth, doorH + 0.064, 0.068, 0x1e1d1c, pbr.darkCharcoalFrame)
    }
    b.block(jambXc, doorH + 0.048, cz, jambDepth, 0.088, frameHalf * 2, 0x1e1d1c, pbr.darkCharcoalFrame)
    // Recessed soffit downlight above doorway
    d.block(-46.895, doorH - 0.008, cz, 0.056, 0.012, 0.09, 0xfff3d8, glow)

    // Pale travertine transom fascia above doorway with crisp glowing 19F numeral + live LED
    const transZ0 = idx === 0 ? 83.204 : cz - frameHalf
    const transZ1 = idx === 4 ? 95.596 : cz + frameHalf
    const transW = transZ1 - transZ0
    const transZc = (transZ0 + transZ1) / 2
    b.block(-47.005, 3.83, transZc, 0.31, 2.636, transW, 0xf2eae0, pbr.travertine)
    // Live floor LED display just above dark doorway lintel
    d.block(-46.83, 2.62, cz, 0.018, 0.196, 0.384, 0x201e1c, pbr.darkCharcoalFrame)
    d.wall(-46.817, 2.62, cz, 0.34, 0.16, pi / 2, ledMat)
    // Glowing 19F transom numeral directly above LED
    atlas.stamp('transom19f', -46.842, 2.96, cz, pi / 2)

    // Car A–E dark-bronze jamb plaque on right (+Z) side of doorway
    const plaqueZ = cz + DOOR_HALF + 0.19
    if (plaqueZ + 0.12 < 95.58) {
      d.block(-46.832, 2.24, plaqueZ, 0.014, 0.214, 0.214, 0xffffff, pbr.brushedBronze)
      atlas.stamp(`no19f_${car.id}`, -46.821, 2.24, plaqueZ, pi / 2)
    }

    // End travertine returns at far North (Car A) and far South (Car E)
    if (idx === 0) {
      const endW = cz - frameHalf - 83.204
      if (endW > 0.02) {
        b.block(-47.0, 1.256, 83.204 + endW / 2, 0.32, 2.5, endW, 0xf2eae0, pbr.travertine)
      }
    }
    if (idx === 4) {
      const endW = 95.596 - (cz + frameHalf)
      if (endW > 0.02) {
        b.block(-47.0, 1.256, cz + frameHalf + endW / 2, 0.32, 2.5, endW, 0xf2eae0, pbr.travertine)
      }
    }

    // Decorative closed matte-black doors for Cars A, B, D, E
    if (!car.live) {
      for (const s of sides) {
        b.block(-46.97, doorH / 2 - 0.004, cz + s * 0.28, 0.042, doorH - 0.018, DOOR_HALF - 0.006, 0xffffff, doorMat)
      }
    }
  }

  // 3. Four Inter-Bay Travertine Piers Split by Sleek Vertical Dark-Bronze Call/Lantern Channels
  for (const midZ of PIER_MIDS) {
    const nearCarC = midZ === 87.925 || midZ === 90.575
    const halfSpan = 0.69
    const chHalf = 0.075
    const cheekW = halfSpan - chHalf - 0.006 // 0.609 m each cheek

    for (const s of sides) {
      const cheekZc = midZ + s * (chHalf + 0.004 + cheekW / 2)
      const isCarCAdj = (midZ === 87.925 && s === 1) || (midZ === 90.575 && s === -1)
      const x0 = isCarCAdj ? -46.928 : -47.16
      const depth = -46.84 - x0
      b.block(x0 + depth / 2, 2.576, cheekZc, depth, 5.14, cheekW, 0xf2eae0, pbr.travertine)
      // Horizontal travertine stone-course reveal grooves (19f_granvia_elevator_hall_lifts_2022.jpg)
      for (const gy of [0.64, 1.28, 1.92, 2.56, 3.2, 3.84, 4.48]) {
        d.block(-46.835, gy, cheekZc, 0.008, 0.012, cheekW - 0.016, 0xa89f92, steel)
      }
    }

    // Full-height dark-bronze central vertical call-button & arrival-lantern column
    const colX0 = nearCarC ? -46.93 : -47.16
    const colDepth = -46.848 - colX0
    b.block(colX0 + colDepth / 2, 2.576, midZ, colDepth, 5.14, chHalf * 2 - 0.004, 0x201f22, pbr.darkCharcoalFrame)
    // Vertical arrival lantern glow bar + illuminated down call button
    d.block(-46.838, 2.08, midZ, 0.014, 0.56, 0.026, 0xfff2d6, glow)
    d.block(-46.836, 1.12, midZ, 0.018, 0.24, 0.09, 0x2a282c, pbr.darkCharcoalFrame)
    d.block(-46.822, 1.12, midZ, 0.008, 0.046, 0.046, 0xffe298, glow)

    // Compact 19F directory plaque mounted on wider travertine cheek (midZ 85.275 & 93.225)
    if (!nearCarC) {
      const dirZ = midZ + 0.36
      d.block(-46.828, 1.56, dirZ, 0.014, 0.91, 0.55, 0x201e23, pbr.darkCharcoalFrame)
      atlas.stamp('pierDir19f', -46.817, 1.56, dirZ, pi / 2)
    }
  }

  // High 19F Express Bank architectural header centered over Car C
  d.block(-46.829, 4.18, 89.25, 0.018, 0.58, 4.68, 0xffffff, pbr.brushedBronze)
  atlas.stamp('header19f', -46.816, 4.18, 89.25, pi / 2)

  // 4. Tactile Warning Pad & Ribbed Guide Strip at 19F Landing (-45.30, 76, 89.25)
  //    Elevated cleanly at y = +0.026 (strictly above decorative 19F stone floor inlays)
  const tactile = jrPbr().tactilePbr
  d.block(-45.3, 0.026, 89.25, 0.36, 0.014, 1.2, 0xe1aa30, tactile)
  for (let i = -2; i <= 2; i++) {
    for (let j = -6; j <= 6; j++) {
      d.block(-45.3 + i * 0.068, 0.037, 89.25 + j * 0.084, 0.024, 0.008, 0.024, 0xffdd51, tactile)
    }
  }
  for (const dz of [-0.11, -0.055, 0, 0.055, 0.11]) {
    d.block(-46.13, 0.025, 89.25 + dz, 1.26, 0.012, 0.024, 0xf4bb42, tactile)
  }

  b.finish(105)
  d.finish(62)
  const signMesh = atlas.flush(detail, 62)
  if (signMesh) onResetArt(() => signMesh.geometry.dispose())

  // Live animated center-parting Car C landing door leaves on 19F
  const leafGeo = new T.BoxGeometry(0.042, doorH - 0.018, DOOR_HALF - 0.006)
  onResetArt(() => leafGeo.dispose())
  const leaves = sides.map((s) => {
    const mesh = new T.Mesh(leafGeo, doorMat)
    mesh.position.set(-46.97, doorH / 2 - 0.004, granviaExpressLift.z + s * (DOOR_HALF / 2))
    mesh.userData.slideClosedZ = granviaExpressLift.z + s * (DOOR_HALF / 2)
    mesh.userData.slideOpenZ = granviaExpressLift.z + s * (DOOR_HALF / 2 + DOOR_HALF * 0.94)
    main.add(mesh)
    return mesh
  })

  const updateVis = oscFloorVisibility({
    floorY: 76,
    x0: -54.8,
    x1: -45.0,
    z0: 83.2,
    z1: 95.6,
    pad: 80,
    dy: 6.4,
    detailPad: 55,
    detailDy: 5.2,
  }).attach(main, detail)

  return {
    main,
    detail,
    y: 76,
    updateVis,
    slide: (open: number) => {
      const shift = Math.max(0, Math.min(1, open)) * (DOOR_HALF * 0.94)
      leaves[0].position.z = granviaExpressLift.z - (DOOR_HALF / 2 + shift)
      leaves[1].position.z = granviaExpressLift.z + (DOOR_HALF / 2 + shift)
    },
  }
}

function buildCabin(
  scene: T.Scene,
  atlas: OscSignAtlas,
  neroMat: T.Material,
  doorMat: T.Material,
  ledMat: T.Material,
) {
  const pbr = oscRetailPbr()
  const g = new T.Group()
  g.name = 'Granvia Express Lift Cabin C'
  g.visible = false
  g.position.set(granviaExpressLift.x, granviaExpressLift.levels[0], granviaExpressLift.z)
  g.rotation.y = granviaExpressLift.shaft.yaw // +PI/2 -> local +Z opens East (+X)
  scene.add(g)

  const b = new Batch(g)
  // Cabin dimensions strictly inside 2.60 × 2.60 m shaft cavity (leaving >= 0.09 m before
  // portal sliding doors at x = -46.97 and >= 0.25 m clearance on all closed walls).
  const cw = 2.08
  const cd = 2.08
  const ch = 2.42
  const chw = cw / 2
  const chd = cd / 2
  const doorHalf = 0.556
  const doorH = 2.18

  // 1. Nero Marquina dark marble floor + pale champagne-travertine central carpet inlay + brass sill
  b.block(0, -0.04, 0, cw, 0.068, cd, 0xffffff, neroMat)
  b.block(0, 0.002, -0.04, 1.56, 0.01, 1.52, 0xddd3c2, pbr.travertine)
  b.block(0, 0.008, chd - 0.06, cw - 0.08, 0.014, 0.11, 0xffffff, pbr.brushedBronze)

  // 2. Backlit Coffered Ceiling Tray (warm walnut perimeter + 2×2 luminous skylight diffuser + brass mullions)
  b.block(0, ch + 0.042, 0, cw, 0.072, cd, 0x221d1a, pbr.darkCharcoalFrame)
  for (const s of sides) {
    b.block(s * (chw - 0.14), ch - 0.016, 0, 0.26, 0.028, cd - 0.06, 0xffffff, pbr.walnut)
    b.block(0, ch - 0.016, s * (chd - 0.14), cw - 0.56, 0.028, 0.26, 0xffffff, pbr.walnut)
  }
  for (const sx of [-0.36, 0.36]) {
    for (const sz of [-0.36, 0.36]) {
      b.block(sx, ch - 0.012, sz, 0.64, 0.016, 0.64, 0xfff3db, glow)
    }
  }
  b.block(0, ch - 0.02, 0, 0.036, 0.022, 1.44, 0xffffff, pbr.brushedBronze)
  b.block(0, ch - 0.02, 0, 1.44, 0.022, 0.036, 0xffffff, pbr.brushedBronze)

  // 3. Warm Walnut & Champagne-Travertine Side Walls + Brushed-Brass Handrails
  for (const s of sides) {
    b.block(s * (chw + 0.022), ch / 2, 0, 0.04, ch - 0.02, cd - 0.02, 0xffffff, pbr.walnut)
    b.block(s * (chw - 0.008), 1.44, -0.14, 0.014, 1.56, 1.18, 0xf2eae0, pbr.champagneLimestone)
    b.block(s * (chw - 0.01), 0.1, 0, 0.018, 0.18, cd - 0.14, 0xffffff, pbr.brushedBronze)
    b.pipe(
      s * (chw - 0.076),
      0.9,
      -chd + 0.2,
      s * (chw - 0.076),
      0.9,
      chd - 0.2,
      0.034,
      0xffffff,
      pbr.brushedBronze,
    )
  }

  // 4. Rear (-Z) Nero Marquina & Travertine Feature Wall, Vanity Mirror & Brass Handrail
  b.block(0, ch / 2, -chd - 0.022, cw - 0.04, ch - 0.02, 0.04, 0xffffff, neroMat)
  b.block(0, 1.44, -chd + 0.008, 1.48, 1.54, 0.014, 0xf2eae0, pbr.champagneLimestone)
  b.block(0, 1.44, -chd + 0.022, 1.16, 1.24, 0.012, 0x9aa6ac, steel)
  b.pipe(-chw + 0.18, 0.9, -chd + 0.086, chw - 0.18, 0.9, -chd + 0.086, 0.034, 0xffffff, pbr.brushedBronze)

  // 5. Front (+Z) Door Returns & Live Overhead Floor Indicator facing inward (-Z)
  const retW = chw - doorHalf
  for (const sx of sides) {
    b.block(sx * (doorHalf + retW / 2), ch / 2, chd - 0.024, retW - 0.008, ch - 0.04, 0.044, 0xffffff, neroMat)
  }
  b.block(0, doorH + (ch - doorH) / 2, chd - 0.024, cw - 0.04, ch - doorH - 0.01, 0.048, 0x22201e, pbr.darkCharcoalFrame)
  b.wall(0, doorH + (ch - doorH) / 2, chd - 0.056, 0.36, 0.17, pi, ledMat)

  // 6. Car Operating Panel (COP) on +X Wall: 1F / 19F Buttons, Card-Key Tap Pad & Bilingual Directory
  const copZ = chd - 0.44
  b.block(chw - 0.016, 1.28, copZ, 0.026, 1.32, 0.5, 0x1e1c20, pbr.darkCharcoalFrame)
  const buttonYs = [0.78, 0.9] as const // index 0 = 1F, index 1 = 19F
  for (const by of buttonYs) {
    b.block(chw - 0.035, by, copZ, 0.014, 0.056, 0.16, 0xcab998, pbr.brushedBronze)
  }
  // Card-key security reader pad above 1F/19F buttons (for 20F–27F guest access)
  b.block(chw - 0.034, 1.06, copZ, 0.014, 0.11, 0.14, 0x2b2435, pbr.darkCharcoalFrame)
  b.block(chw - 0.044, 1.09, copZ, 0.006, 0.016, 0.042, 0x5fe29b, glow)

  b.finish()

  // Place COP directory panel from shared sign atlas inside cabin group
  const copMesh = atlas.place(g, 'cabinCop', chw - 0.035, 1.56, copZ, -pi / 2)
  onResetArt(() => copMesh.geometry.dispose())

  // Active selected destination floor glow highlight
  const activeBtnGeo = new T.BoxGeometry(0.018, 0.064, 0.172)
  const activeBtnMat = new T.MeshBasicMaterial({ color: 0xffd56a, side: T.FrontSide, toneMapped: false })
  onResetArt(() => {
    activeBtnGeo.dispose()
    activeBtnMat.dispose()
  })
  const activeBtn = new T.Mesh(activeBtnGeo, activeBtnMat)
  activeBtn.visible = false
  g.add(activeBtn)

  // Inner cabin sliding doors (synchronized with landing doors)
  const innerGeo = new T.BoxGeometry(doorHalf - 0.008, doorH - 0.02, 0.034)
  onResetArt(() => innerGeo.dispose())
  const innerDoors = sides.map((sx) => {
    const m = new T.Mesh(innerGeo, doorMat)
    m.position.set(sx * (doorHalf / 2), doorH / 2, chd - 0.058)
    g.add(m)
    return { m, sx }
  })

  // Cabin renders exclusively on cabinLayer (layer 1) during rides
  g.traverse((o) => o.layers.set(cabinLayer))

  return {
    g,
    slide: (open: number) => {
      const shift = Math.max(0, Math.min(1, open)) * (doorHalf * 0.92)
      for (const { m, sx } of innerDoors) {
        m.position.x = sx * (doorHalf / 2 + shift)
      }
    },
    select: (to: number, active: boolean) => {
      const idx = granviaExpressLift.levels.indexOf(to)
      activeBtn.visible = active && idx >= 0
      if (idx >= 0) {
        activeBtn.position.set(chw - 0.039, buttonYs[idx], copZ)
      }
    },
  }
}

export function granviaExpressLiftArt(scene: T.Scene) {
  const neroMat = makeNeroMarquinaMaterial()
  const door1fMat = makeBrushedCharcoalDoorMaterial('Granvia 1F Express Door', '#34373c', 0.28, 0.66)
  const door19fMat = makeBrushedCharcoalDoorMaterial('Granvia 19F Express Door', '#1d1e22', 0.36, 0.42)
  const led = floorIndicator(liftFloor(granviaExpressLift.numbers[0]))
  const atlas = buildGranviaSignAtlas()

  const hall1f = build1fHall(scene, atlas, neroMat, door1fMat, led.material)
  const hall19f = build19fHall(scene, atlas, door19fMat, led.material)
  const cabin = buildCabin(scene, atlas, neroMat, door1fMat, led.material)
  const halls = [hall1f, hall19f] as const

  return (_time: number, p: Pos, ride?: LiftRide) => {
    const active = ride?.lift === granviaExpressLift ? ride : undefined
    const docked = active && (active.y === active.from || active.y === active.to)
    const open = docked ? active.open : 0
    let anyVisible = false

    for (const hall of halls) {
      hall.updateVis(p)
      if (hall.main.visible) anyVisible = true
      hall.slide(docked && active.y === hall.y ? open : 0)
    }

    cabin.g.visible = !!active
    if (!active) {
      if (anyVisible) {
        const best = Math.abs(p.y - 76) < Math.abs(p.y - 0) ? 1 : 0
        led.draw(liftFloor(granviaExpressLift.numbers[best]), 0)
      }
      return
    }

    const dir: -1 | 0 | 1 = active.moving ? (active.to > active.from ? 1 : -1) : 0
    led.draw(liftFloor(active.floor), dir)
    cabin.g.position.set(granviaExpressLift.x, active.y, granviaExpressLift.z)
    cabin.slide(open)
    cabin.select(active.to, active.y !== active.to)
  }
}

export type { GranviaExpressCarSpec }
