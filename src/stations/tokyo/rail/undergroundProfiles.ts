import type { DepartureBoard, Place, Pos } from '../../../core/world.ts'

// Deep Underground JR Rail System for Tokyo Station (pure data & kinematics — safe for Node/Worker/Browser):
// - Yokosuka · Sobu Rapid Line B5F (y = -24, N-S through tracks: Sobu 1-4, E235-1000 & N'EX E259!)
// - Keiyo · Musashino Line B4F (y = -18, E-W dead-end west tracks: Keiyo 1-4, E233-5000 & E231!)
export type UndergroundTrackSpec = {
  readonly placeId: string
  readonly trackLabel: string
  readonly group: 'sobu' | 'keiyo'
  readonly axis: 'z' | 'x'
  readonly y: number
  readonly fixedCoord: number // X for Sobu (axis='z'), Z for Keiyo (axis='x')
  readonly platformSide: 1 | -1 // direction from track center toward platform edge
  readonly direction: 1 | -1 // departure direction along axis (+1 = +Z/+X, -1 = -Z/-X)
  readonly deadEnd: boolean // Keiyo is dead-end west (departing +X East)
  readonly lineJp: string
  readonly lineZh: string
  readonly lineEn: string
  readonly service: string
  readonly destinationJp: string
  readonly destinationZh: string
  readonly destinationEn: string
  readonly cars: number
  readonly colorHex: string
  readonly livery: 'e235-sobu' | 'e259-nex' | 'e233-keiyo' | 'e231-musashino'
  readonly cycleSec: number
  readonly phaseOffset: number
}

export const undergroundTracks: readonly UndergroundTrackSpec[] = [
  // Yokosuka · Sobu Rapid Line B5F (y = -24, running North-South)
  {
    placeId: 'sobuTrack1',
    trackLabel: '地下1',
    group: 'sobu',
    axis: 'z',
    y: -24,
    fixedCoord: -26.55,
    platformSide: 1,
    direction: 1,
    deadEnd: false,
    lineJp: '横須賀線',
    lineZh: '横须贺线',
    lineEn: 'Yokosuka Line',
    service: '普通',
    destinationJp: '品川・横浜・久里浜',
    destinationZh: '品川·横滨·久里滨',
    destinationEn: 'Shinagawa / Yokohama / Kurihama',
    cars: 11,
    colorHex: '#0066cc',
    livery: 'e235-sobu',
    cycleSec: 210,
    phaseOffset: 25,
  },
  {
    placeId: 'sobuTrack2',
    trackLabel: '地下2',
    group: 'sobu',
    axis: 'z',
    y: -24,
    fixedCoord: -13.45,
    platformSide: -1,
    direction: 1,
    deadEnd: false,
    lineJp: '横須賀・総武快速線',
    lineZh: '横须贺·总武快速线',
    lineEn: 'Yokosuka / Sobu Rapid',
    service: '快速',
    destinationJp: '大船・逗子',
    destinationZh: '大船·逗子',
    destinationEn: 'Ofuna / Zushi',
    cars: 11,
    colorHex: '#0066cc',
    livery: 'e235-sobu',
    cycleSec: 240,
    phaseOffset: 110,
  },
  {
    placeId: 'sobuTrack3',
    trackLabel: '地下3',
    group: 'sobu',
    axis: 'z',
    y: -24,
    fixedCoord: -7.55,
    platformSide: 1,
    direction: -1,
    deadEnd: false,
    lineJp: '総武快速線',
    lineZh: '总武快速线',
    lineEn: 'Sobu Rapid Line',
    service: '快速',
    destinationJp: '船橋・千葉・成田空港',
    destinationZh: '船桥·千叶·成田机场',
    destinationEn: 'Funabashi / Chiba / Narita Airport',
    cars: 11,
    colorHex: '#0066cc',
    livery: 'e235-sobu',
    cycleSec: 200,
    phaseOffset: 40,
  },
  {
    placeId: 'sobuTrack4',
    trackLabel: '地下4',
    group: 'sobu',
    axis: 'z',
    y: -24,
    fixedCoord: 5.55,
    platformSide: -1,
    direction: -1,
    deadEnd: false,
    lineJp: '成田エクスプレス',
    lineZh: '成田特快 N’EX',
    lineEn: 'Narita Express (N’EX)',
    service: '特急 N’EX',
    destinationJp: '成田空港（第1・第2ビル）',
    destinationZh: '成田机场（第1·2航站楼）',
    destinationEn: 'Narita Airport Terminals 1 & 2',
    cars: 6,
    colorHex: '#e60012',
    livery: 'e259-nex',
    cycleSec: 260,
    phaseOffset: 15,
  },

  // Keiyo · Musashino Line B4F (y = -18, running East-West, dead-end West departing +X East!)
  {
    placeId: 'keiyoTrack1',
    trackLabel: '京葉1',
    group: 'keiyo',
    axis: 'x',
    y: -18,
    fixedCoord: 209.45,
    platformSide: 1,
    direction: 1,
    deadEnd: true,
    lineJp: '京葉線',
    lineZh: '京叶线快速',
    lineEn: 'Keiyo Line Rapid',
    service: '快速',
    destinationJp: '舞浜・海浜幕張・蘇我',
    destinationZh: '舞滨·海滨幕张·苏我',
    destinationEn: 'Maihama / Kaihimmakuhari / Soga',
    cars: 10,
    colorHex: '#c9252f',
    livery: 'e233-keiyo',
    cycleSec: 210,
    phaseOffset: 20,
  },
  {
    placeId: 'keiyoTrack2',
    trackLabel: '京葉2',
    group: 'keiyo',
    axis: 'x',
    y: -18,
    fixedCoord: 222.55,
    platformSide: -1,
    direction: 1,
    deadEnd: true,
    lineJp: '京葉線',
    lineZh: '京叶线',
    lineEn: 'Keiyo Line',
    service: '各駅停車',
    destinationJp: '新木場・舞浜・蘇我',
    destinationZh: '新木场·舞滨·苏我',
    destinationEn: 'Shin-Kiba / Maihama / Soga',
    cars: 10,
    colorHex: '#c9252f',
    livery: 'e233-keiyo',
    cycleSec: 230,
    phaseOffset: 120,
  },
  {
    placeId: 'keiyoTrack3',
    trackLabel: '京葉3',
    group: 'keiyo',
    axis: 'x',
    y: -18,
    fixedCoord: 229.45,
    platformSide: 1,
    direction: 1,
    deadEnd: true,
    lineJp: '武蔵野線',
    lineZh: '武藏野线',
    lineEn: 'Musashino Line',
    service: '各駅停車',
    destinationJp: '舞浜・西船橋・府中本町',
    destinationZh: '舞滨·西船桥·府中本町',
    destinationEn: 'Maihama / Nishi-Funabashi / Fuchuhommachi',
    cars: 8,
    colorHex: '#e85d22',
    livery: 'e231-musashino',
    cycleSec: 220,
    phaseOffset: 30,
  },
  {
    placeId: 'keiyoTrack4',
    trackLabel: '京葉4',
    group: 'keiyo',
    axis: 'x',
    y: -18,
    fixedCoord: 242.55,
    platformSide: -1,
    direction: 1,
    deadEnd: true,
    lineJp: '京葉線',
    lineZh: '京叶线',
    lineEn: 'Keiyo Line',
    service: '各駅停車',
    destinationJp: '舞浜・海浜幕張',
    destinationZh: '舞滨·海滨幕张',
    destinationEn: 'Maihama / Kaihimmakuhari',
    cars: 10,
    colorHex: '#c9252f',
    livery: 'e233-keiyo',
    cycleSec: 240,
    phaseOffset: 95,
  },
]

const trackById = new Map(undergroundTracks.map((t) => [t.placeId, t]))

export type UndergroundTrainKinematics = {
  readonly offset: number
  readonly speed: number
  readonly doors: number
  readonly phase: 'approach' | 'stopped' | 'depart' | 'away'
}

export function undergroundTrainState(spec: UndergroundTrackSpec, time: number): UndergroundTrainKinematics {
  const t = (((time + spec.phaseOffset) % spec.cycleSec) + spec.cycleSec) % spec.cycleSec
  const dwell = 68
  const move = 26
  const travel = 210
  if (t < dwell) {
    const doors = t > 4 && t < dwell - 5 ? 1 : 0
    return { offset: 0, speed: 0, doors, phase: 'stopped' }
  }
  if (t < dwell + move) {
    const u = (t - dwell) / move
    return { offset: spec.direction * travel * u * u, speed: (2 * travel * u) / move, doors: 0, phase: 'depart' }
  }
  if (t > spec.cycleSec - move) {
    const u = (spec.cycleSec - t) / move
    // Dead-end Keiyo trains arrive from +X East (same throat they depart from) and stop cleanly before the West buffer!
    const fromSign = spec.deadEnd ? spec.direction : -spec.direction
    return { offset: fromSign * travel * u * u, speed: (2 * travel * u) / move, doors: 0, phase: 'approach' }
  }
  return { offset: spec.direction * (travel + 60), speed: 0, doors: 0, phase: 'away' }
}

function formatClock(secFrom1818: number): string {
  const total = Math.floor(18 * 60 + 18 + secFrom1818 / 60) % (24 * 60)
  const h = Math.floor(total / 60)
  const m = total % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}

export function undergroundDepartures(
  place: Place,
  time: number,
  locale: 'zh-CN' | 'en',
): DepartureBoard | undefined {
  const spec = trackById.get(place.id)
  if (spec) {
    const rows = [0, 1, 2, 3].map((k) => {
      const rem = spec.cycleSec - ((((time + spec.phaseOffset) % spec.cycleSec) + spec.cycleSec) % spec.cycleSec)
      const depSec = Math.max(0, (rem > spec.cycleSec - 68 ? 68 - (spec.cycleSec - rem) : rem + 68) + k * spec.cycleSec)
      return {
        track: spec.trackLabel,
        service: spec.service,
        destination: locale === 'zh-CN' ? spec.destinationZh : spec.destinationEn,
        time: formatClock(time + depSec),
        cars: spec.cars,
        color: spec.colorHex,
      }
    })
    return {
      heading:
        locale === 'zh-CN'
          ? `${spec.trackLabel} 番线 · ${spec.lineZh}`
          : `${spec.lineEn} · Track ${spec.trackLabel}`,
      rows,
    }
  }
  if (place.id === 'sobuB4Concourse' || place.id === 'sobuB2Hall' || place.id === 'sobuGateLobby') {
    const group = undergroundTracks.filter((t) => t.group === 'sobu')
    return {
      heading: locale === 'zh-CN' ? '横须贺·总武快速线 / 成田特快 B5F 发车' : 'Yokosuka / Sobu Rapid & N’EX B5F Departures',
      rows: group.map((t, i) => ({
        track: t.trackLabel,
        service: t.service,
        destination: locale === 'zh-CN' ? t.destinationZh : t.destinationEn,
        time: formatClock(time + (i + 1) * 180),
        cars: t.cars,
        color: t.colorHex,
      })),
    }
  }
  if (place.id === 'keiyoB2Concourse' || place.id === 'keiyoMovingWalkway') {
    const group = undergroundTracks.filter((t) => t.group === 'keiyo')
    return {
      heading: locale === 'zh-CN' ? '京叶线 / 武藏野线 B4F 发车' : 'Keiyo & Musashino Line B4F Departures',
      rows: group.map((t, i) => ({
        track: t.trackLabel,
        service: t.service,
        destination: locale === 'zh-CN' ? t.destinationZh : t.destinationEn,
        time: formatClock(time + (i + 1) * 150),
        cars: t.cars,
        color: t.colorHex,
      })),
    }
  }
  return undefined
}

export function nearestUndergroundTrack(p: Pos) {
  let best: { spec: UndergroundTrackSpec; along: number } | undefined
  let bestDist = 11
  for (const spec of undergroundTracks) {
    if (Math.abs(spec.y - p.y) > 2.2) continue
    const cross = spec.axis === 'z' ? p.x - spec.fixedCoord : p.z - spec.fixedCoord
    const along = spec.axis === 'z' ? p.z : p.x
    if (cross * spec.platformSide < 0) continue
    if (spec.axis === 'z' && (along < -102 || along > 102)) continue
    if (spec.axis === 'x' && (along < -58 || along > 116)) continue
    const d = Math.abs(cross) + Math.abs(spec.y - p.y) * 2
    if (d < bestDist) {
      bestDist = d
      best = { spec, along }
    }
  }
  return best
}
