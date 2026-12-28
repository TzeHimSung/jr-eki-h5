import { localPoint, orientedRect, type Rect } from '../../../core/world.ts'

export const umekitaFrame = { x: -184, z: -169, yaw: 0.54 } as const

// The public restaurants sit in a recess of the paid hall. The return
// meets the west end of South Gate, not the north end of East Passage.
export const midoCorner = { x0:53, x1:61.965, z0:15.734, z1:46, y:0 }
// Underside of flight 45 limits both the ticket partition and the cafe
// lining inside it. Neither may rise into the M2 stair or belt.
export const midoNorthRecess = { x0:midoCorner.x0, x1:78.083, z0:-60, z1:-49.674, y:0, height:2.603 }
const southAxis=79

// Local +v follows the line of cases. Widths are centre-to-centre and
// allow for the walking capsule; these are not measured ticket-gate gauges.
type Arrangement = {
  count: number
  wide: number[]
  mixed: number[]
  gapAfter?: Record<number, number>
  pitch?: number
  revised?: { index: number; number: number }
  qr?: number
}

const caseWidth = 0.32
export type Passage = {
  v: number
  width: number
  clearWidth: number
  wide: boolean
  ic: boolean
  camera?: number
  qr: boolean
}

function line(
  id: string,
  plan: Arrangement,
  y: number,
  x: number,
  z: number,
  name: string,
  en: string,
  sign: 1 | -1,
  min: number,
  max: number,
  yaw = 0,
) {
  const passages: Passage[] = []
  const cabinets: number[] = []
  const barriers: { v: number; width: number }[] = []
  const widths = Array.from({ length: plan.count }, (_, i) => plan.wide.includes(i) ? 1.72 : (plan.pitch ?? 1.4))
  const span = widths.reduce((w, pitch, i) => w + pitch + (plan.gapAfter?.[i] ?? 0), 0)
  const edge = Math.max(6.48, span / 2)
  const pierV = edge + 0.79
  const counterV = pierV + 3.9
  const endV = counterV + 3.27
  let cursor = -span / 2
  cabinets.push(cursor)
  for (const [i, width] of widths.entries()) {
    passages.push({
      v: cursor + width / 2,
      width,
      clearWidth: width - caseWidth,
      wide: plan.wide.includes(i),
      ic: !plan.mixed.includes(i),
      camera: i === plan.revised?.index ? plan.revised.number : undefined,
      qr: i === plan.qr,
    })
    cursor += width
    cabinets.push(cursor)
    const gap = plan.gapAfter?.[i]
    if (gap) {
      barriers.push({ v: cursor + gap / 2, width: gap - caseWidth })
      cursor += gap
      cabinets.push(cursor)
    }
  }
  if (edge > span / 2) {
    for (const side of [-1, 1]) {
      const width = edge - span / 2
      barriers.push({ v: side * (edge - width / 2 + caseWidth / 2), width })
    }
  }
  const guidance = passages[plan.wide[0]]
  return { id, x, y, z, yaw, name, en, sign, min, max, passages, cabinets, pierV, counterV, endV, barriers, guidance }
}

// JR West's 2026 trial drawings supersede the old overhead arches.
// At the Bridge, the two groups flank the west escalator to 5/6.
// The new low modules are on the second case pair in the southern group.
export const bridgeLine = line('bridge', {
  count: 10, wide: [8, 1], mixed: [0, 1, 4, 8, 9], gapAfter: { 4: 5.2 }, revised: { index: 6, number: 7 },
}, 12, 6, 2.46, '連絡橋口', 'Bridge Gate', -1, -61.46, 43.54)
const { x: ux, z: uz, yaw: uy } = umekitaFrame
export const umekitaLine = line('umekita', {
  count: 5, wide: [4], mixed: [1, 4], gapAfter: { 3: 1.68 }, revised: { index: 0, number: 5 },
}, -6, ux, uz, 'うめきた地下口', 'Umekita Gate', 1, -24, 40, uy)

// Positions in each group are zero-based, not public machine numbers.
// A wide passage remains open in both directions, regardless of rush-hour signs.
export const gates = [
  bridgeLine,
  line('central', {
    count: 16, wide: [0, 8], mixed: [0, 7], qr: 0, gapAfter: { 7: 4.3 },
  }, 0, -17, 1, '中央口', 'Central Gate', 1, -61, 45),
  line('midosuji', {
    count: 24, pitch: 1.34, wide: [4, 19], mixed: [0, 1, 3, 4, 6], gapAfter: { 11: 2.6 },
  }, 0, 108, -9, '御堂筋口', 'Midosuji Gate', 1, -51, 55),
  line('sakurabashi', {
    count: 17, wide: [16], mixed: [0, 1, 5, 7, 14, 15, 16], pitch: 1.36,
  }, 0, -102, 37, '桜橋口', 'Sakurabashi Gate', 1, -20, 20, -Math.PI / 2),
  line('west', {
    count: 7, wide: [6, 0], mixed: [0, 3, 6], gapAfter: { 1: 1.26, 4: 1.26 },
  }, 0, -201, -5, '西口', 'West Gate', -1, -55, 45.8),
  line('ekiMarche', { count: 2, wide: [0], mixed: [] }, 0, -48, 4, 'エキマルシェ大阪口', 'Eki Marche Osaka Gate', -1, -64, 42),
  line('south', { count: 11, wide: [10], mixed: [], gapAfter: { 8: 1.65 } }, 0, southAxis, midoCorner.z1, '南口', 'South Gate', 1, -29, southAxis - midoCorner.x1, -Math.PI / 2),
  umekitaLine,
]

export type TicketLine = (typeof gates)[number]
export const centralLine = gates.find((g) => g.id === 'central')!
export const midosujiLine = gates.find((g) => g.id === 'midosuji')!
export const southLine = gates.find((g) => g.id === 'south')!

export const gateFixtures: Rect[] = []
for (const g of gates) {
  const part = (v: number, w: number, d: number, height: number, offset = 0) => {
    const [x, z] = localPoint(g.x, g.z, g.yaw, offset, v)
    gateFixtures.push({ ...orientedRect(g.y, x, z, w, d, g.yaw), height })
  }
  for (const v of g.cabinets) part(v, 1.64, caseWidth, 1.11)
  for (const panel of g.barriers) part(panel.v, 0.37, panel.width, 1.23)
  for (const side of [-1, 1]) {
    part(g.pierV * side, 1.5, 1.26, g.id === 'sakurabashi' || (g.id === 'ekiMarche' && side > 0) ? 2.82 : 4)
    part(g.counterV * side, 0.9, 6.54, 2.19, 0.25 * g.sign)
    const end = side < 0 ? g.min : g.max
    part((g.endV * side + end) / 2, 0.4, Math.abs(end) - g.endV, 2.23)
  }
}

export const faceRecognitionGates = [bridgeLine, umekitaLine].map((g) => {
  const lane = g.passages.find((p) => p.camera !== undefined)!
  return {
    id: g.id + 'FaceGate' + lane.camera,
    gateX: g.x,
    gateY: g.y,
    gateZ: g.z,
    yaw: g.yaw,
    sign: g.sign,
    laneV: lane.v,
    noticePillarV: Math.sign(lane.v) * g.pierV,
    noticeU: g.sign * (g === umekitaLine ? 0.64 : 0.76),
    machineLabelJp: '顔認証改札機（' + lane.camera + '号機）',
    machineLabelEn: 'Face Recognition Gate · Lane ' + lane.camera,
  }
})
