import type { Object3D } from 'three'
import { Batch, glow, label, railing, steel, steelGray, warm } from '../../../core/art.ts'
import { jrPbr } from './jrPbrPalette.ts'
import { archPlasterMat } from './plenumKit.ts'
import type { Ramp } from '../../../core/world.ts'
import { signMaterial, umedaHangingSign } from '../signage/index.ts'
import { escalator62, escalator62Spec } from './midoSouthDetailsLayout.ts'
import { innerStairs, plaza61, plaza73, plazaTurns } from './southPlazaLayout.ts'

const pi = Math.PI
const level = (y: number) => y === 6 ? '2F' : y === 0 ? '1F' : 'B1'

// The yellow roundels sit on the sides of the handrail returns. Keep the
// red/green entry lamps on the ends readable from both sides of the bank.
function roundel(stop: string) {
  return signMaterial('south-plaza-level-' + stop, 0.496, 0.496, (c, w, h) => {
    c.beginPath()
    c.arc(w / 2, h / 2, w * 0.486, 0, 2 * pi)
    c.fillStyle = '#ffda48'
    c.fill()
    label(c, stop, w / 2, h * 0.438, h * 0.57, '#242425', 800, 'center', w * 0.79)
    label(c, 'サウスゲートビル', w / 2, h * 0.794, h * 0.077, '#282427', 700, 'center', w * 0.66)
  }, { name: 'South Gate ' + stop, texts: [stop], role: 'directory', theme: 'osc', lit: true, pxPerMeter: 420, transparent: true })
}

function aprons(b: Batch, bank: Ramp) {
  for (const top of [false, true]) {
    const { x, y, z } = top ? bank.to : bank.from
    const outward = top ? -1 : 1
    const marker = roundel(level(y))
    for (const side of [-1, 1]) {
      for (const face of [-1, 1]) {
        b.wall(x + side * bank.w + face * 0.081, y + 0.61, z + outward * 0.292,
          0.496, 0.496, face * pi / 2, marker)
      }
    }
    const warning = z + outward * 1.16
    b.block(x, y + 0.019, warning, 2 * bank.w - 0.12, 0.026, 0.36, 0xffffff, jrPbr().tactilePbr)
    for (let i = -bank.w + 0.133; i < bank.w - 0.116; i += 0.092)
      for (const offset of [-0.099, 0, 0.099])
        b.block(x + i, y + 0.038, warning + offset, 0.026, 0.012, 0.025, 0xffffff, jrPbr().tactilePbr)
    for (const side of [-1, 1])
      b.block(x + side * (bank.w - 0.04), y + 0.061, z + outward * 0.38, 0.16, 0.096, 0.66, 0x798082, steel)
  }
}

function elbow(b: Batch, turn: (typeof plazaTurns)[number]) {
  const { lower, upper, landing: pad, opening: well, side } = turn
  const x = lower.to.x, z = upper.from.z, w = lower.w
  const inner = x - side * w, outer = x + side * w
  const rear = z - w

  // The standard flight guard ends where the steps turn the corner.
  // Return the glass across the open landing, not across the upper flight.
  railing(b, pad.x0, 0, rear, pad.x1, rear)
  railing(b, inner, 0, rear + 0.034, inner, well.z1 - 0.034)
  railing(b, pad.x0, 0, well.z1, pad.x1, well.z1)
  railing(b, outer, 0, pad.z1 + 0.034, outer, well.z1 - 0.034)

  const h = pad.y
  const plaster = archPlasterMat()
  const stoneMat = jrPbr().honedMarble
  b.block(x, h - 0.12, z, 2 * w, 0.23, 2 * w, 0xa19b8b, plaster)
  b.block(x, h / 2, rear - 0.032, 2 * w + 0.13, -h, 0.078, 0xe8e2d6, stoneMat)
  b.block(inner - side * 0.04, h / 2, z, 0.079, -h, 2 * w, 0xf2ede4, stoneMat)
  const middle = (upper.from.x + upper.to.x) / 2
  for (const d of [-1, 1]) {
    const edge = z + d * (w + 0.044)
    b.block(middle, h / 2 - 0.051, edge, upper.length, -h + 0.122, 0.091, 0xe4dfd2, stoneMat)
    b.block(middle, -0.093, edge - d * 0.05, upper.length, 0.14, 0.032, steelGray, steel)
    b.block(middle, -0.198, edge - d * 0.05, upper.length, 0.032, 0.024, warm, glow)
  }
  const len = lower.from.z - pad.z1
  for (const edge of [pad.x0,pad.x1]) {
    const u = edge + Math.sign(edge - x) * 0.041
    b.block(u, -1.19, pad.z1 + len / 2, 0.08, 2.35, len, 0xe2dbd0, stoneMat)
    b.block(u, -2.311, pad.z1 + len / 2, 0.105, 0.036, len, steelGray, steel)
  }
  b.block(x, -0.09, well.z1 + 0.05, 2*w, 0.171, 0.09, steelGray, steel)
  b.block(x, -0.158, well.z1 + 0.12, 2*w-0.07, 0.03, 0.052, warm, glow)
  for (const dy of [0.71, 0.96]) {
    b.pipe(inner + side * 0.085, h + dy, pad.z1, inner + side * 0.085, h + dy, rear + 0.085, 0.046, steelGray, steel)
    b.pipe(inner + side * 0.085, h + dy, rear + 0.085, outer, h + dy, rear + 0.085, 0.046, steelGray, steel)
  }
  for (const d of [-1, 1]) {
    b.pipe(x + d * (w - 0.067), -5.16, lower.from.z, x + d * (w - 0.067), h + 0.84, pad.z1, 0.042, steelGray, steel)
  }
  umedaHangingSign(b, {
    x, y: -3.073, z: lower.from.z + 1.1, w: 2.29, h: 0.49, rot: 0, theme: 'osc',
    ceilingY: -2.36, name: 'Plaza step ' + side + ' B1 approach',
    front: { jp: '南ゲート広場', en: 'South Gate Plaza', floor: '1F', icons: ['stairs'], arrow: 'up' },
    back: { jp: '阪神・地下鉄', en: 'Hanshin / Subway', arrow: 'up', floor: 'B1' },
  })
  umedaHangingSign(b, {
    x: upper.to.x + side * 0.52, y: 2.86, z, w: 2.21, h: 0.51, rot: side * pi/2,
    ceilingY: 4.92, theme: 'osc', name: 'Plaza step ' + side + ' street approach',
    front: { jp: '地下通路', en: 'Underground passage', floor: 'B1', icons: ['stairs'], arrow: 'down' },
    back: { jp: '南ゲート広場', en: 'South Gate Plaza', floor: '1F' },
  })
}

export function southPlazaArt(parent: Object3D) {
  const b = new Batch(parent)
  for (const turn of plazaTurns) elbow(b, turn)
  for (const {r} of innerStairs) {
    const west = r.dx < 0
    const x = r.to.x + 1.18 * r.dx
    const z = r.to.z + 1.33
    umedaHangingSign(b, {
      x, y: 2.98, z, w: 2.24, h: 0.59, rot: 0,
      theme: 'osc', ceilingY: 4.85, name: 'Central South steps to B1 ' + r.dx,
      front: { jp: '地下中央通路', en: 'Central passage', floor: 'B1', icons: ['stairs'], arrow: 'down' },
      back: { jp: '南ゲート広場', en: 'South Gate Plaza', floor: '1F' },
    })
    umedaHangingSign(b, {
      x: r.from.x - r.dx * 0.63, y: -3.05, z: r.from.z, w: 2.14, h: 0.59,
      rot: -r.dx * pi/2, ceilingY: -2.29, theme: 'osc', name: 'Central South steps from B1 ' + r.dx,
      front: {
        jp: west ? 'ホテルグランヴィア大阪' : '水の時計・南ゲート広場',
        en: west ? 'Hotel Granvia Osaka' : 'Water Clock / South Plaza',
        floor: '1F', icons: ['stairs'], arrow: 'up',
      },
      back: { jp: '地下中央通路', en: 'Central passage', floor: 'B1' },
    })
    b.block(x, 0.023, z + 0.37, 0.323, 0.029, 2.8, 0xffffff, jrPbr().tactilePbr)
    for(const i of [-0.104, -0.036, 0.036, 0.104])
      b.block(x + i, 0.045, z + 0.37, 0.025, 0.02, 2.8, 0xffffff, jrPbr().tactilePbr)
  }
  const enc = escalator62Spec.groundEnclosure
  for (const d of [-1,1]) {
    const z = enc.z + d * enc.d / 2
    railing(b, enc.x - enc.w/2 + 0.09, 0, z, enc.x + enc.w/2 - 0.09, z)
  }
  for (const bank of [plaza61, plaza73, escalator62]) aprons(b, bank)
  for (const bank of [plaza61, plaza73]) {
    const plaza = bank === plaza61
    const { from, to } = bank
    umedaHangingSign(b, {
      x: from.x, y: from.y + 2.97, z: from.z + 0.94, w: 3.48, h: 0.67, rot: 0,
      ceilingY: from.y + (plaza ? 4.95 : 3.66), theme: 'osc', name: 'South ascent to ' + level(to.y),
      front: {
        jp: plaza ? '南北連絡橋・キッテ大阪' : 'JR大阪駅 中央口・南ゲート広場',
        en: plaza ? 'North-South Bridge / KITTE Osaka' : 'JR Central Gate / South Gate Plaza',
        arrow: 'up', floor: level(to.y), icons: ['escalatorUp'], badges: ['JR'],
      },
      back: {
        jp: plaza ? 'バスのりば・阪神方面' : '阪神電車・北新地方面',
        en: plaza ? 'City buses / Hanshin' : 'Hanshin / Kitashinchi',
        arrow: 'up', badges: ['HS'],
      },
    })
    umedaHangingSign(b, {
      x: to.x, y: to.y + 3.02, z: to.z - 0.97, w: 3.48, h: 0.67, rot: pi,
      ceilingY: to.y + 4.94, theme: 'osc', name: 'South descent to ' + level(from.y),
      front: {
        jp: plaza ? '南ゲート広場・水の時計' : '阪神電車・地下鉄・北新地方面',
        en: plaza ? 'South Gate Plaza / Water Clock' : 'Hanshin / Subway / Kitashinchi',
        arrow: 'down', floor: level(from.y), icons: ['escalatorDown'],
      },
      back: {
        jp: plaza ? '連絡橋口・時空の広場' : 'JR大阪駅 中央口',
        en: plaza ? 'Bridge Gate / Toki-no-Hiroba' : 'JR Lines / Central Gate',
        arrow: 'up', badges: ['JR'],
      },
    })
  }
  b.finish(95)
}
