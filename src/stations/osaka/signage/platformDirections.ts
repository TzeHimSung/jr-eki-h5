import type { JrLineCode } from './palette.ts'

type Direction = {
  readonly lineJp?: string
  readonly extraLine?: JrLineCode
  readonly to: readonly [jp: string, en: string]
}

// Fixed stairhead copy follows JR's Osaka platform guide (station 0610130).
// The first departure at 18:18 is not representative of the whole line.
const westbound: Direction = {
  lineJp: 'JR宝塚線・JR神戸線',
  extraLine: 'A',
  to: ['宝塚・三ノ宮・姫路方面', 'Takarazuka, Sannomiya, Himeji'],
}
const kyoto: Direction = { to: ['新大阪・高槻・京都方面', 'Shin-Osaka, Takatsuki, Kyoto'] }
const higashi: Direction = { to: ['新大阪・放出・久宝寺 方面', 'Shin-Osaka, Hanaten, Kyuhoji'] }
const airportExpress = '特急はるか・くろしお'

// A shared island header lists routes, unlike the single-track panels.
// On the 5/6 island only track 6 also serves local Takarazuka trains.
const kobe = { code: 'A', to: ['三ノ宮・姫路方面', 'Sannomiya, Himeji'] } as const
export const westboundBranches = {
  3: [
    { code: 'G', to: ['宝塚・篠山口・福知山方面', 'Takarazuka, Sasayamaguchi, Fukuchiyama'] },
    kobe,
  ],
  5: [kobe, { code: 'G', only: 6, to: ['宝塚・三田方面', 'Takarazuka, Sanda'] }],
} as const

const directions: Partial<Record<number, Direction>> = {
  1: { lineJp: '大阪環状線（内回り）', to: ['西九条・弁天町方面', 'Nishikujo, Bentencho'] },
  2: { lineJp: '大阪環状線（外回り）', to: ['京橋・鶴橋方面', 'Kyobashi, Tsuruhashi'] },
  3: westbound,
  4: westbound,
  5: { to: kobe.to },
  6: {
    lineJp: 'JR神戸線・JR宝塚線',
    extraLine: 'G',
    to: ['三ノ宮・宝塚・三田方面', 'Sannomiya, Takarazuka, Sanda'],
  },
  7: kyoto,
  8: kyoto,
  9: kyoto,
  10: kyoto,
  11: { lineJp: '特急サンダーバード ほか', to: ['敦賀・北陸方面', 'Tsuruga / Hokuriku'] },
  21: { lineJp: airportExpress, to: ['関西空港・和歌山 方面', 'Kansai-airport, Wakayama'] },
  22: higashi,
  23: higashi,
  24: { lineJp: airportExpress, to: ['新大阪・京都 方面', 'Shin-Osaka, Kyoto'] },
}

export function platformDirection(number: number) {
  const direction = directions[number]
  if (!direction) throw new RangeError('Missing Osaka platform direction: ' + number)
  return direction
}
