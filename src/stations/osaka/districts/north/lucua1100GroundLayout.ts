import { floorplan } from '../../../../kit/floorplan.ts'

export const lucua1100GroundPlan = floorplan()
const ground = lucua1100GroundPlan.at()

export type Lucua1100Shop = {
  readonly name: string
  readonly sub: string
  readonly accent: string
  readonly tint: string
}

export type Lucua1100Pavilion = {
  readonly id: string
  readonly x0: number
  readonly x1: number
  readonly z0: number
  readonly z1: number
  readonly height: number
  readonly shops: readonly Lucua1100Shop[]
}

// Two symmetrical double-sided glass retail pavilions along the 1F ground spine
// of LUCUA 1100 (isetan Seasonal Selection), aligned with the JR Highway Bus
// Ticket Center (-116.6..-99.4) and cleanly clear of both the z=-77 colonnade
// pillars and the z=-84 bus boarding lane. A 5.6 m central arcade at x∈[-71.8,-66.2]
// links the JR North Concourse directly to JR Bus Bay 3.
export const lucua1100Pavilions: readonly Lucua1100Pavilion[] = [
  {
    id: 'lucua1100-west',
    x0: -95.2,
    x1: -74.3,
    z0: -81.35,
    z1: -77.55,
    height: 4.02,
    shops: [
      { name: 'isetan Seasonal Selection', sub: 'GIFT & FASHION', accent: '#232328', tint: '#e7d7bf' },
      { name: 'サンリオ', sub: 'SANRIO GIFT GATE', accent: '#c9436e', tint: '#f7d9e4' },
      { name: 'SHOLAYERED', sub: 'FRAGRANCE', accent: '#2c3138', tint: '#e4e7ec' },
      { name: 'LeSportsac', sub: 'BAGS & TRAVEL', accent: '#26466d', tint: '#d8e3ef' },
    ],
  },
  {
    id: 'lucua1100-east',
    x0: -69.1,
    x1: -43.4,
    z0: -81.35,
    z1: -77.55,
    height: 4.02,
    shops: [
      { name: 'よーじや', sub: 'KYOTO COSMETICS', accent: '#7a2f32', tint: '#f2dfd8' },
      { name: 'AYANOKOJI', sub: 'GAMA-GUCHI CRAFT', accent: '#5c4033', tint: '#eadcc8' },
      { name: 'THE BODY SHOP', sub: 'SKINCARE', accent: '#1d563c', tint: '#d8eae0' },
      { name: 'FamilyMart', sub: '24H CONVENIENCE', accent: '#008c4f', tint: '#e2f2ea' },
    ],
  },
]

for (const p of lucua1100Pavilions) {
  ground.block(0, (p.x0 + p.x1) / 2, (p.z0 + p.z1) / 2, p.x1 - p.x0, p.z1 - p.z0, 0, p.height)
}

ground.pin(
  0,
  -71.7,
  -75.2,
  'lucua1100_1f',
  'mall',
  'LUCUA 1100 1F · 伊势丹精选',
  'LUCUA 1100 1F · isetan',
  'ルクア イーレ 1F イセタン シーズナル セレクション',
  'JR 大阪站北侧 1F 的 LUCUA 1100 一楼商业带，汇集 isetan Seasonal Selection、三丽鸥、よーじや 等精选店，中央穿廊直通 JR 高速巴士站台。',
  'LUCUA 1100 ground-floor arcade along the 1F north concourse with isetan Seasonal Selection, Sanrio and Yojiya, linking directly to the JR Highway Bus bays.',
)
