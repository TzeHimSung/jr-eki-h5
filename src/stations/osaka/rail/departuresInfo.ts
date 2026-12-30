import type { DepartureBoard, DepartureRow, Place } from '../../../core/world.ts'
import type { Locale } from '../../../i18n/index.ts'
import { clockText, dwell } from './rail.ts'
import { mezzanine } from '../station/jrMezzanine.ts'
import { benchStops } from './platformSeating.ts'
import { platformAccess } from '../station/platformAccess.ts'
import { DEPARTURE_SECOND, nextDepartures, nextHankyuDepartures } from './timetable.ts'
import { interchangeService, interchangeTracks } from '../districts/underground/transferLayout.ts'

const JR_TRACK_BY_PLACE: Record<string, number> = {
  track1: 1,
  track2: 2,
  track3: 3,
  track4: 4,
  track5: 5,
  track6: 6,
  track7: 7,
  track8: 8,
  track9: 9,
  track10: 10,
  track11: 11,
  waitingRoom11: 11,
  track21: 21,
  track22: 22,
  track23: 23,
  track24: 24,
}

const ELEVATED_GATE_IDS = new Set([
  ...mezzanine.pins.map((p) => p.id),
  ...platformAccess.pins.map((p) => p.id),
  'centralGate',
  'midosujiGate',
  'sakurabashiGate',
  'westGate',
  'southGate',
  'southTicketGate',
  'bridgeGate',
  'bridgeHall3f',
  'midoLoopM2',
  'ekiMarcheGate',
  'midoPlatforms',
  'midoEleven',
  'sakurabashiM2',
  'westTransfer',
])

const HANKYU_PLACE_IDS = new Set(['hankyuStation', 'hankyuThird', 'chayamachiGate'])

const INTERCHANGE_CODE_BY_PLACE: Record<string, keyof typeof interchangeService> = {
  metroUmeda: 'M16',
  metroNorth: 'M16',
  metroSouth: 'M16',
  higashi: 'T20',
  higashiNorth: 'T20',
  higashiSouth: 'T20',
  nishi: 'Y11',
  nishiSouth: 'Y11',
  hanshinStation: 'HS01',
  hanshinWest: 'HS01',
  hanshinEast: 'HS01',
  kitashinchi: 'JR-H44',
  kitashinchiWest: 'JR-H44',
}

const HANKYU_TYPE_EN: Record<string, string> = {
  特急: 'Ltd. Exp.',
  準特急: 'Semi-Ltd. Exp.',
  通勤特急: 'Commuter Ltd. Exp.',
  直通特急: 'Direct Ltd. Exp.',
  急行: 'Express',
  通勤急行: 'Commuter Exp.',
  快速: 'Rapid',
  準急: 'Semi-Exp.',
  普通: 'Local',
}

const HANKYU_DEST_EN: Record<string, string> = {
  京都河原町: 'Kyoto-kawaramachi',
  北千里: 'Kita-senri',
  宝塚: 'Takarazuka',
  川西能勢口: 'Kawanishi-noseguchi',
  新開地: 'Shinkaichi',
  日生中央: 'Nissei-chuo',
  桂: 'Katsura',
  正雀: 'Shojaku',
  池田: 'Ikeda',
  神戸三宮: 'Kobe-sannomiya',
  茨木市: 'Ibaraki-shi',
  西宮北口: 'Nishinomiya-kitaguchi',
  豊中: 'Toyonaka',
  雲雀丘花屋敷: 'Hibarigaoka-hanayashiki',
  高槻市: 'Takatsuki-shi',
  高速神戸: 'Kosoku-kobe',
}

function hankyuColor(type: string) {
  if (type.includes('特急')) return '#b8252a'
  if (type.includes('急行') || type === '快速') return '#c76818'
  if (type === '準急') return '#1f8750'
  return '#475569'
}

function hexColor(c: number) {
  return '#' + c.toString(16).padStart(6, '0')
}

function jrRows(tracks: readonly number[], time: number, locale: Locale, limit: number): DepartureRow[] {
  const perTrack = tracks.length === 1 ? limit : 2
  const all = tracks.flatMap((n) => nextDepartures(n, time, perTrack))
  all.sort((a, b) => a.departure - b.departure || a.trip.track - b.trip.track)
  return all.slice(0, limit).map(({ trip, departure }) => {
    const until = Math.max(0, departure - time)
    const serviceBase = locale === 'en' ? trip.serviceEn : trip.service
    const trainName = locale === 'en' ? trip.trainNameEn : trip.trainName
    return {
      track: locale === 'en' ? `Tr. ${trip.track}` : `${trip.track}番`,
      service: trainName ? `${serviceBase} ${trainName}` : serviceBase,
      destination: locale === 'en' ? trip.english : trip.destination,
      time: clockText(departure),
      cars: trip.cars,
      color: hexColor(trip.color),
      boarding: until <= dwell,
      minutes: Math.max(1, Math.round((until - DEPARTURE_SECOND) / 60)),
    }
  })
}

function hankyuRows(time: number, locale: Locale, limit: number): DepartureRow[] {
  const lines = [0, 1, 2]
  const all = lines.flatMap((line) => nextHankyuDepartures(line, time, 3))
  all.sort((a, b) => a.time - b.time || a.track - b.track)
  return all.slice(0, limit).map((d) => {
    const until = Math.max(0, d.time - time)
    return {
      track: locale === 'en' ? `Tr. ${d.track}` : `${d.track}号線`,
      service: locale === 'en' ? (HANKYU_TYPE_EN[d.type] ?? 'Local') : d.type,
      destination: locale === 'en' ? (HANKYU_DEST_EN[d.destination] ?? d.destination) : d.destination,
      time: clockText(d.time),
      color: hankyuColor(d.type),
      boarding: until <= 45,
      minutes: Math.max(1, Math.round((until - DEPARTURE_SECOND) / 60)),
    }
  })
}

export function osakaDepartures(place: Place, time: number, locale: Locale): DepartureBoard | undefined {
  const island = benchStops.get(place.id)
  if (island !== undefined && island !== 11) {
    const pair = island + '・' + (island + 1)
    return {
      heading: locale === 'en' ? 'Next JR Departures · Platforms ' + pair : 'JR 近期发车 · ' + pair + ' 番站台',
      rows: jrRows([island, island + 1], time, locale, 4),
    }
  }
  const singleTrack = island ?? JR_TRACK_BY_PLACE[place.id]
  if (singleTrack !== undefined) {
    return {
      heading:
        locale === 'en'
          ? `Next JR Departures · Platform ${singleTrack}`
          : `JR 实时发车时刻 · ${singleTrack} 番站台`,
      rows: jrRows([singleTrack], time, locale, 4),
    }
  }
  if (ELEVATED_GATE_IDS.has(place.id)) {
    return {
      heading: locale === 'en' ? 'Next JR Osaka Departures (Tracks 1–11)' : 'JR 大阪站近期发车（1–11 番）',
      rows: jrRows([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], time, locale, 5),
    }
  }
  if (place.id === 'umekitaGate') {
    return {
      heading: locale === 'en' ? 'Next JR Umekita Departures (Tracks 21–24)' : 'JR 梅北地下站台近期发车（21–24 番）',
      rows: jrRows([21, 22, 23, 24], time, locale, 4),
    }
  }
  if (HANKYU_PLACE_IDS.has(place.id)) {
    return {
      heading: locale === 'en' ? 'Next Hankyu Departures (Kobe / Takarazuka / Kyoto)' : '阪急大阪梅田近期发车（神户 / 宝冢 / 京都线）',
      rows: hankyuRows(time, locale, 5),
    }
  }
  const code = INTERCHANGE_CODE_BY_PLACE[place.id]
  if (code) {
    const svc = interchangeService[code]
    const heading =
      locale === 'en'
        ? `${svc.lineEn} · Platform Directions (${code})`
        : `${svc.lineZh} · 站台方向指引（${code}）`
    const rows: DepartureRow[] = interchangeTracks[code].map(([track, , zh, en]) => ({
      track: locale === 'en' ? `Tr. ${track}` : `${track}番`,
      service: locale === 'en' ? code : `${svc.lineZh} ${code}`,
      destination: locale === 'en' ? en : zh,
      color: svc.color,
    }))
    return { heading, rows }
  }
  return undefined
}
