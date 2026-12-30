// Single source of truth for JR Osaka Station train side/front service signs,
// coupled-consist car splits, corridor line symbols, pictograms and UI badges.
// Pure Canvas2D + TypeScript (zero Three.js imports) so Node tests and workers
// can import it directly.
import { label } from '../../../core/canvas.ts'
import { JR_LINES, type JrLineCode } from '../signage/palette.ts'
import { drawLineBadge, drawPictogram } from '../signage/glyphs.ts'
import { isExpressStock, seatClass, variantCarNumber, type ScheduledTrip, type StockId, type Track } from './rail.ts'

export type SignStyle = 'jrWhiteBand' | 'jrSolid' | 'jrLocal' | 'jrExpress' | 'jrSunrise'

export type TrainSignSlot = {
  readonly style: SignStyle
  readonly lineCode?: JrLineCode
  readonly airplane: boolean
  readonly serviceJp: string
  readonly serviceEn: string
  readonly destJp: string
  readonly destEn: string
  readonly subDestJp?: string
  readonly viaJp?: string
  readonly viaEn?: string
  readonly seatJp?: string
  readonly primaryColor: string
  readonly secondaryColor?: string
  readonly textColor: string
  readonly badgeTagJp?: string
}

export type TrainSignPlan = {
  /** Side slot 0 (west/primary unit, or express standard/reserved) */
  readonly slot0: TrainSignSlot
  /** Side slot 1 (east/split unit, or express alternate/non-reserved/green) */
  readonly slot1: TrainSignSlot
  /** Slot 2: west cab front on commuters / express west cab headmark / 281 Green Car side */
  readonly slot2: TrainSignSlot
  /** Slot 3: east cab front on commuters / express east cab headmark */
  readonly slot3: TrainSignSlot
  /** Whether the consist actually splits into two distinct destinations/services */
  readonly split: boolean
  /** Departure badge CSS background for the live `E` UI popup */
  readonly uiBadgeBg: string
  /** Departure badge foreground text color for the live `E` UI popup */
  readonly uiBadgeFg: string
  /** Platform overhead LED service column color */
  readonly boardLedColor: string
  /** Optional split second LED color (for Kanku/Kishuji Rapid on Loop boards) */
  readonly boardLedSplitColor?: string
}

const TAKARAZUKA_DESTS = new Set(['宝塚', '新三田', '篠山口', '福知山'])

const DEST_EN_MAP: Record<string, string> = {
  関西空港: 'Kansai-airport',
  和歌山: 'Wakayama',
  御坊: 'Gobo',
  海南: 'Kainan',
  加茂: 'Kamo',
  奈良: 'Nara',
  五条: 'Gojo',
  高田: 'Takada',
  米原: 'Maibara',
  敦賀: 'Tsuruga',
  近江今津: 'Omi-Imazu',
  大阪環状線: 'Osaka Loop Line',
  京橋: 'Kyobashi',
  天王寺: 'Tennoji',
  'ユニバーサルシティ・桜島': 'Universal-city / Sakurajima',
  東京: 'Tokyo',
}

function splitDest(dest: string, en: string): readonly [readonly [string, string], readonly [string, string]] | undefined {
  if (!dest.includes('／')) return undefined
  const [d0, d1] = dest.split('／')
  const [e0, e1] = en.includes(' / ') ? en.split(' / ') : [DEST_EN_MAP[d0] ?? en, DEST_EN_MAP[d1] ?? en]
  return [
    [d0, DEST_EN_MAP[d0] ?? e0],
    [d1, DEST_EN_MAP[d1] ?? e1],
  ]
}

function expressAccent(stock: StockId, name: string): readonly [string, string] {
  if (stock === '281' || name.startsWith('はるか')) return ['#1c52a8', '#d4a437']
  if (stock === '683' || name.startsWith('サンダーバード')) return ['#0072bc', '#d4a437']
  if (stock === '287-ocean' || name.startsWith('くろしお') || name.startsWith('らくラクやまと'))
    return ['#008b9e', '#32b8c9']
  if (stock === '287-red' || name.startsWith('こうのとり')) return ['#942a44', '#c95c77']
  if (stock === '289-blue' || name.startsWith('らくラクはりま')) return ['#2851a6', '#942a44']
  if (stock === 'hot7000' || name.startsWith('スーパーはくと')) return ['#1e60a6', '#d8332c']
  if (stock === 'hc85' || name.startsWith('ひだ')) return ['#f37021', '#ffffff']
  if (stock === 'kiha189' || name.startsWith('はまかぜ')) return ['#9e253b', '#c6cdd1']
  if (stock === '285' || name.startsWith('サンライズ')) return ['#a83834', '#d9a845']
  return ['#d62a20', '#ffffff']
}

function baseTrainName(name: string) {
  return name.replace(/\d+号$/, '')
}

function baseTrainNameEn(nameEn: string) {
  return nameEn.replace(/\s+\d+$/, '')
}

function commuterLineCode(trip: ScheduledTrip): JrLineCode {
  if (trip.destination === '桜島') return 'P'
  if (trip.track === 2) return 'O'
  if (trip.track === 1) {
    if (trip.service === '関空快速') return 'S'
    if (trip.service === '快速') return 'R'
    if (trip.service === '大和路快速' || trip.service === '区間快速') return 'Q'
    return 'O'
  }
  if (trip.track === 22 || trip.track === 23) return 'F'
  if (trip.track === 3 || trip.track === 4) {
    if (trip.kind === 'specialRapid') return 'A'
    return 'G'
  }
  if (trip.track === 6 && TAKARAZUKA_DESTS.has(trip.destination)) return 'G'
  if (trip.via === '湖西経由') return 'B'
  return 'A'
}

export function resolveTrainSigns(trip: ScheduledTrip): TrainSignPlan {
  // 1. Sunrise Seto / Izumo sleeper express (285 series, 12 modeled cars: west 6 = Izumo, east 6 = Seto)
  if (trip.stock === '285' || trip.trainName.includes('サンライズ')) {
    const izumo: TrainSignSlot = {
      style: 'jrSunrise',
      airplane: false,
      serviceJp: 'サンライズ出雲',
      serviceEn: 'Sunrise Izumo',
      badgeTagJp: '寝台特急',
      destJp: trip.destination,
      destEn: trip.english,
      primaryColor: '#a83834',
      secondaryColor: '#d9a845',
      textColor: '#1b2028',
    }
    const seto: TrainSignSlot = {
      ...izumo,
      serviceJp: 'サンライズ瀬戸',
      serviceEn: 'Sunrise Seto',
    }
    const cab: TrainSignSlot = {
      ...izumo,
      serviceJp: 'サンライズ瀬戸・出雲',
      serviceEn: 'SUNRISE EXPRESS',
    }
    return {
      slot0: izumo,
      slot1: seto,
      slot2: cab,
      slot3: cab,
      split: true,
      uiBadgeBg: '#a83834',
      uiBadgeFg: '#ffffff',
      boardLedColor: '#ff4b45',
    }
  }

  // 2. All other Limited Express trains
  if (trip.kind === 'express' || isExpressStock(trip.stock)) {
    const [primary, secondary] = expressAccent(trip.stock, trip.trainName)
    const cleanJp = baseTrainName(trip.trainName) || trip.service
    const cleanEn = baseTrainNameEn(trip.trainNameEn) || trip.serviceEn
    const isAirport = trip.destination === '関西空港'
    const baseSlot: TrainSignSlot = {
      style: 'jrExpress',
      lineCode: isAirport ? 'S' : undefined,
      airplane: isAirport,
      badgeTagJp: trip.service,
      serviceJp: cleanJp,
      serviceEn: cleanEn,
      destJp: trip.destination,
      destEn: trip.english,
      viaJp: trip.via || undefined,
      viaEn: trip.viaEn || undefined,
      seatJp: '指定席',
      primaryColor: primary,
      secondaryColor: secondary,
      textColor: '#ffffff',
    }
    const greenSlot: TrainSignSlot = { ...baseSlot, seatJp: 'グリーン車' }
    const freeSlot: TrainSignSlot = { ...baseSlot, seatJp: '自由席' }
    const cabSlot: TrainSignSlot = { ...baseSlot, seatJp: undefined }
    const hasGreenCar =
      trip.stock === '281' || trip.stock === '683' || trip.stock === '287-red' || trip.stock === '287-ocean'

    return {
      slot0: baseSlot,
      // 281 Haruka: Cars 5-7 are Non-Reserved (slot1), Car 1 is Green (slot2, since 281 omits top cab banner).
      // Other expresses with Green Car: Car 1 uses slot1 (Green Car), others use slot0 (Reserved).
      slot1: trip.stock === '281' ? freeSlot : hasGreenCar ? greenSlot : baseSlot,
      slot2: trip.stock === '281' ? greenSlot : cabSlot,
      slot3: cabSlot,
      split: false,
      uiBadgeBg: primary,
      uiBadgeFg: '#ffffff',
      boardLedColor: '#ff4b45',
    }
  }

  // 3. Coupled Kanku / Kishuji Rapid (関空・紀州路快速) — Cars 1-4 Kanku, Cars 5-8 Kishuji
  if (trip.service === '関空・紀州路快速') {
    const isOuterLoop = trip.track === 2
    if (isOuterLoop) {
      const loopDest = trip.destination === '京橋' ? '京橋' : '大阪環状線'
      const loopEn = trip.destination === '京橋' ? 'Kyobashi' : 'Osaka Loop Line'
      const subDest = trip.destination === '京橋' ? undefined : '京橋・鶴橋・天王寺方面'
      const kankuLoop: TrainSignSlot = {
        style: 'jrWhiteBand',
        lineCode: 'O',
        airplane: false,
        serviceJp: '関空快速',
        serviceEn: 'Kansai Airport Rapid',
        destJp: loopDest,
        destEn: loopEn,
        subDestJp: subDest,
        primaryColor: '#0068b7',
        secondaryColor: '#d62a20',
        textColor: '#00569c',
      }
      const kishujiLoop: TrainSignSlot = {
        style: 'jrWhiteBand',
        lineCode: 'O',
        airplane: false,
        serviceJp: '紀州路快速',
        serviceEn: 'Kishuji Rapid',
        destJp: loopDest,
        destEn: loopEn,
        subDestJp: subDest,
        primaryColor: '#e86c16',
        secondaryColor: '#d62a20',
        textColor: '#c9560a',
      }
      return {
        slot0: kankuLoop,
        slot1: kishujiLoop,
        slot2: kankuLoop,
        slot3: kishujiLoop,
        split: true,
        uiBadgeBg: 'linear-gradient(105deg, #0068b7 0 50%, #e86c16 50% 100%)',
        uiBadgeFg: '#ffffff',
        boardLedColor: '#35a3ff',
        boardLedSplitColor: '#ffa033',
      }
    }

    const parts = splitDest(trip.destination, trip.english)
    const [kankuDest, kankuEn] = parts ? parts[0] : ['関西空港', 'Kansai-airport']
    const [kishuDest, kishuEn] = parts ? parts[1] : ['和歌山', 'Wakayama']
    const kanku: TrainSignSlot = {
      style: 'jrWhiteBand',
      lineCode: 'S',
      airplane: true,
      serviceJp: '関空快速',
      serviceEn: 'Kansai Airport Rapid',
      destJp: kankuDest,
      destEn: kankuEn,
      primaryColor: '#0068b7',
      secondaryColor: '#008fd4',
      textColor: '#00569c',
    }
    const kishuji: TrainSignSlot = {
      style: 'jrWhiteBand',
      lineCode: 'R',
      airplane: false,
      serviceJp: '紀州路快速',
      serviceEn: 'Kishuji Rapid',
      destJp: kishuDest,
      destEn: kishuEn,
      primaryColor: '#e86c16',
      secondaryColor: '#f39800',
      textColor: '#c9560a',
    }
    return {
      slot0: kanku,
      slot1: kishuji,
      slot2: kanku,
      slot3: kishuji,
      split: true,
      uiBadgeBg: 'linear-gradient(105deg, #0068b7 0 50%, #e86c16 50% 100%)',
      uiBadgeFg: '#ffffff',
      boardLedColor: '#35a3ff',
      boardLedSplitColor: '#ffa033',
    }
  }

  // 4. Solo Kanku Rapid (関空快速 8 cars all for Kansai Airport)
  if (trip.service === '関空快速') {
    const kanku: TrainSignSlot = {
      style: 'jrWhiteBand',
      lineCode: 'S',
      airplane: trip.destination === '関西空港',
      serviceJp: '関空快速',
      serviceEn: 'Kansai Airport Rapid',
      destJp: trip.destination,
      destEn: trip.english,
      primaryColor: '#0068b7',
      secondaryColor: '#008fd4',
      textColor: '#00569c',
    }
    return {
      slot0: kanku,
      slot1: kanku,
      slot2: kanku,
      slot3: kanku,
      split: false,
      uiBadgeBg: '#0068b7',
      uiBadgeFg: '#ffffff',
      boardLedColor: '#35a3ff',
    }
  }

  // 5. Special Rapid (新快速) — including 12-car split (Cars 1-8 Maibara/Omi-Imazu, Cars 9-12 Tsuruga)
  if (trip.kind === 'specialRapid') {
    const isKosei = trip.via === '湖西経由'
    const lineCode: JrLineCode = isKosei ? 'B' : 'A'
    const parts = splitDest(trip.destination, trip.english)
    const isKoseiTsuruga12 = isKosei && trip.cars >= 12 && trip.destination === '敦賀'
    const base: TrainSignSlot = {
      style: 'jrSolid',
      lineCode,
      airplane: false,
      serviceJp: '新快速',
      serviceEn: 'Special Rapid',
      destJp: trip.destination,
      destEn: trip.english,
      viaJp: trip.via || undefined,
      viaEn: trip.viaEn || undefined,
      primaryColor: '#0072bc',
      secondaryColor: isKosei ? '#00acd1' : '#005896',
      textColor: '#ffffff',
    }
    if (parts) {
      // Cars 1-8 (west) terminate at Maibara; Cars 9-12 (east lead) continue to Tsuruga.
      const west: TrainSignSlot = { ...base, destJp: parts[0][0], destEn: parts[0][1] }
      const east: TrainSignSlot = { ...base, destJp: parts[1][0], destEn: parts[1][1] }
      return {
        slot0: west,
        slot1: east,
        slot2: west,
        slot3: east,
        split: true,
        uiBadgeBg: isKosei ? '#008fb8' : '#0072bc',
        uiBadgeFg: '#ffffff',
        boardLedColor: '#35a3ff',
      }
    }
    if (isKoseiTsuruga12) {
      // Kosei Line 12-car Tsuruga Special Rapid decouples rear 8 cars at Omi-Imazu.
      const west: TrainSignSlot = { ...base, destJp: '近江今津', destEn: 'Omi-Imazu' }
      const east: TrainSignSlot = { ...base, destJp: '敦賀', destEn: 'Tsuruga' }
      return {
        slot0: west,
        slot1: east,
        slot2: west,
        slot3: east,
        split: true,
        uiBadgeBg: '#008fb8',
        uiBadgeFg: '#ffffff',
        boardLedColor: '#35a3ff',
      }
    }
    return {
      slot0: base,
      slot1: base,
      slot2: base,
      slot3: base,
      split: false,
      uiBadgeBg: isKosei ? '#008fb8' : '#0072bc',
      uiBadgeFg: '#ffffff',
      boardLedColor: '#35a3ff',
    }
  }

  // 6. Regional Rapid (区間快速) — Loop/Yamatoji (including 4+4 split at Oji) vs Takarazuka Track 4
  if (trip.service === '区間快速') {
    if (trip.track === 4) {
      const takarazuka: TrainSignSlot = {
        style: 'jrWhiteBand',
        lineCode: 'G',
        airplane: false,
        serviceJp: '区間快速',
        serviceEn: 'Regional Rapid',
        destJp: trip.destination,
        destEn: trip.english,
        primaryColor: '#e59400',
        secondaryColor: '#f3c11d',
        textColor: '#b56300',
      }
      return {
        slot0: takarazuka,
        slot1: takarazuka,
        slot2: takarazuka,
        slot3: takarazuka,
        split: false,
        uiBadgeBg: '#d98a00',
        uiBadgeFg: '#ffffff',
        boardLedColor: '#ffa033',
      }
    }
    const isOuter = trip.track === 2
    const parts = splitDest(trip.destination, trip.english)
    if (parts) {
      // Cars 1-4 (west/front) continue on Yamatoji Line [Q]; Cars 5-8 (east/rear) split at Oji onto Wakayama Line [T].
      const front: TrainSignSlot = {
        style: 'jrWhiteBand',
        lineCode: 'Q',
        airplane: false,
        serviceJp: '区間快速',
        serviceEn: 'Regional Rapid',
        destJp: parts[0][0],
        destEn: parts[0][1],
        primaryColor: '#00a650',
        textColor: '#007e3c',
      }
      const rear: TrainSignSlot = {
        style: 'jrWhiteBand',
        lineCode: 'T',
        airplane: false,
        serviceJp: '区間快速',
        serviceEn: 'Regional Rapid',
        destJp: parts[1][0],
        destEn: parts[1][1],
        primaryColor: '#00a650',
        secondaryColor: '#d87a96',
        textColor: '#007e3c',
      }
      return {
        slot0: front,
        slot1: rear,
        slot2: front,
        slot3: rear,
        split: true,
        uiBadgeBg: '#00a569',
        uiBadgeFg: '#ffffff',
        boardLedColor: '#7be06b',
      }
    }
    const slot: TrainSignSlot = {
      style: 'jrWhiteBand',
      lineCode: isOuter ? 'O' : 'Q',
      airplane: false,
      serviceJp: '区間快速',
      serviceEn: 'Regional Rapid',
      destJp: isOuter ? '大阪環状線' : trip.destination,
      destEn: isOuter ? 'Osaka Loop Line' : trip.english,
      subDestJp: isOuter ? '京橋・鶴橋・天王寺方面' : undefined,
      primaryColor: '#00a650',
      textColor: '#007e3c',
    }
    return {
      slot0: slot,
      slot1: slot,
      slot2: slot,
      slot3: slot,
      split: false,
      uiBadgeBg: '#00a569',
      uiBadgeFg: '#ffffff',
      boardLedColor: '#7be06b',
    }
  }

  // 7. Yamatoji Rapid (大和路快速)
  if (trip.service === '大和路快速') {
    const isOuter = trip.track === 2
    const slot: TrainSignSlot = {
      style: 'jrSolid',
      lineCode: isOuter ? 'O' : 'Q',
      airplane: false,
      serviceJp: '大和路快速',
      serviceEn: 'Yamatoji Rapid',
      destJp: isOuter ? '大阪環状線' : trip.destination,
      destEn: isOuter ? 'Osaka Loop Line' : trip.english,
      subDestJp: isOuter ? '京橋・鶴橋・天王寺方面' : undefined,
      primaryColor: '#00984a',
      textColor: '#ffffff',
    }
    return {
      slot0: slot,
      slot1: slot,
      slot2: slot,
      slot3: slot,
      split: false,
      uiBadgeBg: '#00984a',
      uiBadgeFg: '#ffffff',
      boardLedColor: '#7be06b',
    }
  }

  // 8. Tambaji Rapid (丹波路快速)
  if (trip.service === '丹波路快速') {
    const slot: TrainSignSlot = {
      style: 'jrWhiteBand',
      lineCode: 'G',
      airplane: false,
      serviceJp: '丹波路快速',
      serviceEn: 'Tambaji Rapid',
      destJp: trip.destination,
      destEn: trip.english,
      primaryColor: '#e59400',
      secondaryColor: '#f3c11d',
      textColor: '#b85b00',
    }
    return {
      slot0: slot,
      slot1: slot,
      slot2: slot,
      slot3: slot,
      split: false,
      uiBadgeBg: '#d97b00',
      uiBadgeFg: '#ffffff',
      boardLedColor: '#ffa033',
    }
  }

  // 9. Direct Rapid (直通快速, Track 22 Osaka Higashi Line)
  if (trip.service === '直通快速') {
    const slot: TrainSignSlot = {
      style: 'jrWhiteBand',
      lineCode: 'F',
      airplane: false,
      serviceJp: '直通快速',
      serviceEn: 'Direct Rapid',
      destJp: trip.destination,
      destEn: trip.english,
      subDestJp: 'おおさか東線経由',
      primaryColor: '#476f8f',
      secondaryColor: '#e86c16',
      textColor: '#2c5373',
    }
    return {
      slot0: slot,
      slot1: slot,
      slot2: slot,
      slot3: slot,
      split: false,
      uiBadgeBg: '#476f8f',
      uiBadgeFg: '#ffffff',
      boardLedColor: '#ffa033',
    }
  }

  // 10. Rapid (快速 — Kobe/Kyoto [A], Takarazuka [G], Hanwa [R])
  if (trip.kind === 'rapid') {
    const lineCode = commuterLineCode(trip)
    const slot: TrainSignSlot = {
      style: 'jrWhiteBand',
      lineCode,
      airplane: false,
      serviceJp: '快速',
      serviceEn: 'Rapid',
      destJp: trip.destination,
      destEn: trip.english,
      primaryColor: '#e86c16',
      secondaryColor: JR_LINES[lineCode].bg,
      textColor: '#cf5a0a',
    }
    return {
      slot0: slot,
      slot1: slot,
      slot2: slot,
      slot3: slot,
      split: false,
      uiBadgeBg: '#d96b1f',
      uiBadgeFg: '#ffffff',
      boardLedColor: '#ffa033',
    }
  }

  // 11. Local (普通 — Loop [O], Yumesaki [P], Kobe/Kyoto [A], Takarazuka [G], Higashi [F])
  const lineCode = commuterLineCode(trip)
  const line = JR_LINES[lineCode]
  const isLoopOrbit =
    lineCode === 'O' && (trip.destination === '西九条・新今宮' || trip.destination === '京橋・鶴橋')
  const isSakurajima = lineCode === 'P'
  const destJp = isLoopOrbit ? '大阪環状線' : isSakurajima ? 'ユニバーサルシティ・桜島' : trip.destination
  const destEn = isLoopOrbit
    ? trip.track === 1
      ? 'Osaka Loop Line (Inner)'
      : 'Osaka Loop Line (Outer)'
    : isSakurajima
      ? 'Universal-city / Sakurajima'
      : trip.english
  const subDestJp = isLoopOrbit ? trip.destination + '方面' : undefined
  const localSlot: TrainSignSlot = {
    style: 'jrLocal',
    lineCode,
    airplane: false,
    serviceJp: '普通',
    serviceEn: 'Local',
    destJp,
    destEn,
    subDestJp,
    primaryColor: line.bg,
    textColor: '#141820',
  }
  return {
    slot0: localSlot,
    slot1: localSlot,
    slot2: localSlot,
    slot3: localSlot,
    split: false,
    uiBadgeBg: lineCode === 'G' ? '#cc9200' : line.bg,
    uiBadgeFg: '#ffffff',
    boardLedColor: '#7be06b',
  }
}

/**
 * Returns which atlas row (0, 1, or 2) a specific coach side display reads from.
 * Strictly matches `variantCarNumber` (west = index 0, east = index cars - 1).
 */
export function carSignSlot(t: Track, stock: StockId, cars: number, index: number): 0 | 1 | 2 {
  if (stock === '225-loop' && cars >= 8) return index < 4 ? 0 : 1
  if (stock === '221' && cars >= 8 && t.number === 1) return index < 4 ? 0 : 1
  if (stock === '225-main' && cars >= 12) return index < 8 ? 0 : 1
  if (stock === '285') return index < Math.floor(cars / 2) ? 0 : 1
  if (isExpressStock(stock)) {
    const car = variantCarNumber(t, stock, cars, index)
    const cls = seatClass(stock, car)
    if (stock === '281') {
      if (cls === 'グリーン車') return 2
      if (cls === '自由席') return 1
      return 0
    }
    if (cls === 'グリーン車') return 1
    return 0
  }
  return 0
}

type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D

function drawGreenClover(c: Ctx, cx: number, cy: number, r: number, color: string) {
  c.fillStyle = color
  const d = r * 0.42
  const rad = r * 0.36
  for (const [dx, dy] of [
    [-d, -d],
    [d, -d],
    [-d, d],
    [d, d],
  ]) {
    c.beginPath()
    c.arc(cx + dx, cy + dy, rad, 0, Math.PI * 2)
    c.fill()
  }
  c.fillRect(cx - r * 0.1, cy + d * 0.6, r * 0.2, r * 0.55)
}

/**
 * Paints one 640 × 140 slot of a track's 4-slot dynamic train destination LED/rollsign atlas.
 */
export function paintTrainSignSlot(
  c: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  spec: TrainSignSlot,
  compactExpressCab = false,
) {
  c.save()
  c.beginPath()
  c.rect(x, y, w, h)
  c.clip()

  // Dark metallic display bezel
  c.fillStyle = '#090e15'
  c.fillRect(x, y, w, h)

  // Compact centered front headmark LED for streamlined Limited Express noses
  if (compactExpressCab && (spec.style === 'jrExpress' || spec.style === 'jrSunrise')) {
    const pad = 6
    const bx = x + pad,
      by = y + pad,
      bw = w - pad * 2,
      bh = h - pad * 2
    if (spec.style === 'jrSunrise') {
      c.fillStyle = '#f8f5ec'
      c.fillRect(bx, by, bw, bh)
      c.fillStyle = spec.primaryColor
      c.fillRect(bx, by, bw, 14)
      c.fillRect(bx, by + bh - 14, bw, 14)
      c.fillStyle = spec.secondaryColor ?? '#d9a845'
      c.fillRect(bx, by + 14, bw, 5)
      c.fillRect(bx, by + bh - 19, bw, 5)
      label(c, spec.serviceJp, x + w * 0.5, y + h * 0.44, 48, '#7a1f1c', 820, 'center', bw - 28)
      label(c, spec.serviceEn, x + w * 0.5, y + h * 0.78, 22, '#3a2b1c', 700, 'center', bw - 28)
    } else {
      c.fillStyle = '#0b121c'
      c.fillRect(bx, by, bw, bh)
      c.fillStyle = spec.primaryColor
      c.fillRect(bx, by, bw, 12)
      c.fillRect(bx, by + bh - 10, bw, 10)
      // Red 特急 tag on left
      c.fillStyle = '#d62a20'
      c.beginPath()
      c.roundRect(bx + 14, by + 24, 108, 48, 6)
      c.fill()
      label(c, spec.badgeTagJp ?? '特急', bx + 68, by + 48, 34, '#ffffff', 820, 'center', 96)
      if (spec.airplane) {
        drawPictogram(c, bx + bw - 48, by + bh * 0.5, 48, 'airplane', '#ffffff', spec.primaryColor)
      }
      const textRight = spec.airplane ? bx + bw - 88 : bx + bw - 18
      const textCenter = (bx + 132 + textRight) * 0.5
      const textMax = textRight - (bx + 132)
      label(c, spec.serviceJp, textCenter, by + 50, 50, '#fff7e0', 800, 'center', textMax)
      label(c, spec.serviceEn.toUpperCase(), textCenter, by + 95, 24, '#ffd784', 650, 'center', textMax)
    }
    // Subtle LED scanlines
    c.fillStyle = 'rgba(8, 12, 18, 0.24)'
    for (let sy = y + 2; sy < y + h; sy += 4) c.fillRect(x, sy, w, 1)
    c.restore()
    return
  }

  // Standard split side / commuter cab display: LEFT (Service) + RIGHT (Destination)
  const pad = 6
  const gap = 8
  const leftW = spec.style === 'jrExpress' || spec.style === 'jrSunrise' ? 274 : 264
  const lx = x + pad
  const ly = y + pad
  const bh = h - pad * 2
  const rx = lx + leftW + gap
  const rw = w - pad * 2 - leftW - gap

  // --- LEFT WINDOW: Service / Type / Line Symbol / Pictogram ---
  if (spec.style === 'jrSunrise') {
    c.fillStyle = '#f8f5ec'
    c.fillRect(lx, ly, leftW, bh)
    c.fillStyle = spec.primaryColor
    c.fillRect(lx, ly, leftW, 11)
    c.fillRect(lx, ly + bh - 11, leftW, 11)
    c.fillStyle = spec.secondaryColor ?? '#d9a845'
    c.fillRect(lx, ly + 11, leftW, 4)
    c.fillRect(lx, ly + bh - 15, leftW, 4)
    c.fillStyle = '#b82520'
    c.beginPath()
    c.roundRect(lx + 10, ly + 20, 74, 24, 4)
    c.fill()
    label(c, '寝台特急', lx + 47, ly + 32, 16, '#ffffff', 780, 'center', 68)
    label(c, spec.serviceJp, lx + leftW * 0.5, ly + 68, 34, '#7a1f1c', 820, 'center', leftW - 16)
    label(c, spec.serviceEn, lx + leftW * 0.5, ly + 100, 18, '#3d3024', 660, 'center', leftW - 16)
  } else if (spec.style === 'jrExpress') {
    c.fillStyle = '#f6f7f9'
    c.fillRect(lx, ly, leftW, bh)
    // Signature express top & bottom bars
    c.fillStyle = spec.primaryColor
    c.fillRect(lx, ly, leftW, 12)
    c.fillRect(lx, ly + bh - 10, leftW, 10)
    if (spec.secondaryColor && spec.secondaryColor !== '#ffffff') {
      c.fillStyle = spec.secondaryColor
      c.fillRect(lx, ly + 12, leftW, 4)
    }
    // Red 特急 badge at top-left
    c.fillStyle = '#d62a20'
    c.beginPath()
    c.roundRect(lx + 10, ly + 22, 58, 28, 4)
    c.fill()
    label(c, spec.badgeTagJp ?? '特急', lx + 39, ly + 36, 22, '#ffffff', 820, 'center', 52)
    if (spec.airplane) {
      c.fillStyle = spec.primaryColor
      c.beginPath()
      c.roundRect(lx + leftW - 45, ly + 19, 34, 34, 5)
      c.fill()
      drawPictogram(c, lx + leftW - 28, ly + 36, 26, 'airplane', '#ffffff', spec.primaryColor)
    }
    label(c, spec.serviceJp, lx + leftW * 0.5, ly + 74, 38, '#141a24', 820, 'center', leftW - 18)
    label(c, spec.serviceEn, lx + leftW * 0.5, ly + 105, 19, spec.primaryColor === '#f37021' ? '#c2520e' : spec.primaryColor, 700, 'center', leftW - 18)
  } else if (spec.style === 'jrSolid') {
    // Solid JR West color (新快速 blue / 大和路快速 green)
    c.fillStyle = spec.primaryColor
    c.fillRect(lx, ly, leftW, bh)
    let textX0 = lx + 12
    if (spec.lineCode) {
      const sz = 54
      const bx = lx + 10
      const by = ly + (bh - sz) * 0.5
      c.fillStyle = '#ffffff'
      c.fillRect(bx - 3, by - 3, sz + 6, sz + 6)
      drawLineBadge(c, bx + sz * 0.5, by + sz * 0.5, sz, spec.lineCode)
      textX0 = bx + sz + 10
    }
    const cx = (textX0 + lx + leftW - 8) * 0.5
    const mw = lx + leftW - 8 - textX0
    const jpSize = spec.serviceJp.length <= 3 ? 50 : spec.serviceJp.length === 4 ? 42 : 36
    label(c, spec.serviceJp, cx, ly + 46, jpSize, spec.textColor, 820, 'center', mw)
    label(c, spec.serviceEn, cx, ly + 96, 21, '#f3f7ff', 660, 'center', mw)
  } else {
    // Authentic JR West white-ground rollsign / full-color LED ('jrWhiteBand' & 'jrLocal')
    c.fillStyle = '#fafaf5'
    c.fillRect(lx, ly, leftW, bh)
    const bandH = spec.style === 'jrLocal' ? 9 : 12
    c.fillStyle = spec.primaryColor
    c.fillRect(lx, ly, leftW, bandH)
    c.fillRect(lx, ly + bh - bandH, leftW, bandH)
    if (spec.style === 'jrWhiteBand' && spec.secondaryColor && spec.secondaryColor !== spec.primaryColor) {
      c.fillStyle = spec.secondaryColor
      c.fillRect(lx, ly + bandH, leftW, 3)
      c.fillRect(lx, ly + bh - bandH - 3, leftW, 3)
    }

    let textX0 = lx + 12
    if (spec.lineCode && spec.airplane) {
      // Kanku Rapid iconic stacked [S] + [✈] blue badge column on left
      const colCx = lx + 35
      drawLineBadge(c, colCx, ly + 39, 42, spec.lineCode)
      c.fillStyle = spec.primaryColor
      c.beginPath()
      c.roundRect(colCx - 21, ly + 68, 42, 42, 5)
      c.fill()
      drawPictogram(c, colCx, ly + 89, 32, 'airplane', '#ffffff', spec.primaryColor)
      textX0 = lx + 64
    } else if (spec.lineCode) {
      const sz = 54
      const colCx = lx + 37
      drawLineBadge(c, colCx, ly + bh * 0.5, sz, spec.lineCode)
      textX0 = lx + 70
    }
    const cx = (textX0 + lx + leftW - 8) * 0.5
    const mw = lx + leftW - 8 - textX0
    const len = spec.serviceJp.length
    const jpSize = len <= 2 ? 56 : len <= 4 ? 44 : 36
    label(c, spec.serviceJp, cx, ly + 48, jpSize, spec.textColor, 840, 'center', mw)
    label(
      c,
      spec.serviceEn,
      cx,
      ly + 95,
      spec.serviceEn.length > 16 ? 18 : 21,
      spec.style === 'jrLocal' ? '#3a424d' : spec.textColor,
      680,
      'center',
      mw,
    )
  }

  // --- RIGHT WINDOW: Destination LED (or Sunrise white rollsign) ---
  if (spec.style === 'jrSunrise') {
    c.fillStyle = '#f8f5ec'
    c.fillRect(rx, ly, rw, bh)
    c.fillStyle = spec.primaryColor
    c.fillRect(rx, ly, rw, 11)
    c.fillRect(rx, ly + bh - 11, rw, 11)
    label(c, spec.destJp, rx + rw * 0.5, ly + 48, 60, '#141a24', 820, 'center', rw - 24)
    label(c, spec.destEn, rx + rw * 0.5, ly + 98, 26, '#464d59', 640, 'center', rw - 24)
  } else {
    c.fillStyle = '#0c121b'
    c.fillRect(rx, ly, rw, bh)
    const hasTopStrip = Boolean(spec.seatJp || spec.viaJp)
    if (hasTopStrip) {
      // Top info strip for Express seat class & Kosei via badge
      let px = rx + 10
      if (spec.seatJp) {
        const isGreen = spec.seatJp === 'グリーン車'
        const isFree = spec.seatJp === '自由席'
        const pillW = isGreen ? 128 : 88
        c.fillStyle = isGreen ? '#1b7a43' : isFree ? '#007d94' : '#1b5da3'
        c.beginPath()
        c.roundRect(px, ly + 6, pillW, 28, 4)
        c.fill()
        if (isGreen) {
          drawGreenClover(c, px + 18, ly + 20, 12, '#f5d24c')
          label(c, spec.seatJp, px + 76, ly + 20, 19, '#ffffff', 760, 'center', 94)
        } else {
          label(c, spec.seatJp, px + pillW * 0.5, ly + 20, 20, '#ffffff', 760, 'center', pillW - 10)
        }
        px += pillW + 8
      }
      if (spec.viaJp) {
        const viaW = 94
        c.fillStyle = '#008fb8'
        c.beginPath()
        c.roundRect(px, ly + 6, viaW, 28, 4)
        c.fill()
        label(c, spec.viaJp, px + viaW * 0.5, ly + 20, 19, '#ffffff', 760, 'center', viaW - 10)
      }
      label(c, spec.destJp, rx + rw * 0.5, ly + 64, 52, '#fff7e0', 780, 'center', rw - 20)
      label(c, spec.destEn, rx + rw * 0.5, ly + 108, 25, '#ffd784', 620, 'center', rw - 20)
    } else if (spec.subDestJp) {
      label(c, spec.destJp, rx + rw * 0.5, ly + 40, 48, '#fff7e0', 780, 'center', rw - 20)
      label(c, spec.subDestJp, rx + rw * 0.5, ly + 80, 22, '#a7e8a0', 640, 'center', rw - 20)
      label(c, spec.destEn, rx + rw * 0.5, ly + 109, 21, '#ffd784', 600, 'center', rw - 20)
    } else {
      const jpSize = spec.destJp.length <= 4 ? 64 : spec.destJp.length <= 6 ? 54 : 42
      label(c, spec.destJp, rx + rw * 0.5, ly + 48, jpSize, '#fff7e0', 780, 'center', rw - 20)
      label(c, spec.destEn, rx + rw * 0.5, ly + 102, 28, '#ffd784', 620, 'center', rw - 20)
    }
  }

  // Subtle LED matrix scanlines over the dark LED region (keep white rollsign crisp)
  c.fillStyle = 'rgba(8, 12, 18, 0.22)'
  for (let sy = y + 2; sy < y + h; sy += 4) c.fillRect(rx, sy, rw, 1)
  c.restore()
}
