export type Track = {
  number: number
  x: number
  y: number
  z: number
  axis: 'x' | 'z'
  side: 1 | -1
  halfLength: number
  line: string
  service: string
  destination: string
  english: string
  color: number
  stock: 'loop' | 'local' | 'rapid' | 'east' | 'express' | 'haruka'
  cars: number
  doors: number[]
  direction: 1 | -1
  barrier: 'sliding' | 'rope' | 'screen' | 'paint'
  firstDeparture: number
  period: number
}

function track(
  number: number,
  line: string,
  service: string,
  destination: string,
  english: string,
  stock: Track['stock'],
  cars: number,
  color: number,
  firstDeparture: number,
  period: number,
): Track {
  const underground = number >= 21
  const express = stock === 'express' || stock === 'haruka'
  return {
    number,
    x: underground ? [-128, -140, -144, -156][number - 21] : 0,
    z: underground ? -160 : [48, 36, 32, 20, 16, 4, 0, -12, -16, -28, -32][number - 1],
    y: underground ? -12 : 6,
    axis: underground ? 'z' : 'x',
    halfLength: underground ? 120 : 150,
    side: number % 2 ? -1 : 1,
    direction: number === 2 || number === 21 || (number >= 7 && number <= 11) ? 1 : -1,
    barrier: [1, 2, 6, 7].includes(number)
      ? 'sliding'
      : number === 5 || number === 8
        ? 'rope'
        : number === 21
          ? 'screen'
          : 'paint',
    line,
    service,
    destination,
    english,
    stock,
    cars,
    color,
    firstDeparture,
    period,
    doors: express ? [-7.3, 7.3] : stock === 'local' ? [-7, -2.35, 2.35, 7] : [-6.35, 0, 6.35],
  }
}

// Illustrative evening headways in seconds, not a live timetable. The first
// column of times deliberately staggers the approaches at the start of a visit.
export const tracks: Track[] = [
  track(1, '大阪環状線', '普通', '西九条・弁天町', 'Nishikujo / Bentencho', 'loop', 8, 0xea4623, 19, 106),
  track(2, '大阪環状線', '普通', '京橋・鶴橋', 'Kyobashi / Tsuruhashi', 'loop', 8, 0xea4623, 43, 109),
  track(3, 'JR宝塚線', '特急こうのとり', '城崎温泉', 'Kinosakionsen', 'express', 7, 0xf2bc17, 75, 162),
  track(4, 'JR宝塚線', '丹波路快速', '篠山口', 'Sasayamaguchi', 'rapid', 8, 0xf2bc17, 6, 134),
  track(5, 'JR神戸線', '新快速', '姫路', 'Himeji', 'rapid', 12, 0x168bdd, 36, 114),
  track(6, 'JR神戸線', '普通', '西明石', 'Nishi-Akashi', 'local', 7, 0x168bdd, 68, 104),
  track(7, 'JR京都線', '普通', '高槻', 'Takatsuki', 'local', 7, 0x168bdd, 14, 113),
  track(8, 'JR京都線', '新快速', '米原', 'Maibara', 'rapid', 12, 0x168bdd, 99, 119),
  track(9, 'JR京都線', '快速', '野洲', 'Yasu', 'rapid', 8, 0x168bdd, 53, 139),
  track(10, 'JR京都線', '新快速', '長浜', 'Nagahama', 'rapid', 12, 0x168bdd, 114, 147),
  track(11, '北陸方面', '特急サンダーバード', '敦賀', 'Tsuruga', 'express', 9, 0x3269bd, 25, 172),
  track(21, '関西空港方面', '特急はるか', '関西空港', 'Kansai-airport', 'haruka', 9, 0x385aca, 23, 142),
  track(22, 'おおさか東線', '普通', '久宝寺', 'Kyuhoji', 'east', 6, 0x19a8c5, 52, 133),
  track(23, 'おおさか東線', '普通', '久宝寺', 'Kyuhoji', 'east', 6, 0x19a8c5, 112, 133),
  track(24, '京都方面', '特急はるか', '京都', 'Kyoto', 'haruka', 9, 0x385aca, 40, 151),
]

export const carLength = 20

// All geometry is authored longitudinally along local +X. Rotating it to
// face south maps local +Z to west, so the door side must flip as well.
export function trackFrame(t: Track) {
  return t.axis === 'x' ? { yaw: 0, side: t.side } : { yaw: -Math.PI / 2, side: -t.side }
}

export function doorCenters(t: Track) {
  return Array.from({ length: t.cars }, (_, i) =>
    t.doors.map((x) => (i - (t.cars - 1) / 2) * carLength + x),
  ).flat()
}

export function barrierExtent(t: Track) {
  return t.barrier === 'screen' ? t.halfLength : (t.cars * carLength) / 2
}

export function ropePosts(t: Track) {
  // Three spans per car put the uprights between, not across, its three doors.
  return Array.from({ length: t.cars * 3 + 1 }, (_, i) => (i * carLength) / 3 - barrierExtent(t))
}

export function clockText(time: number) {
  const minutes = 18 * 60 + 18 + Math.floor(time / 60)
  const pad = (n: number) => String(n).padStart(2, '0')
  return pad(Math.floor(minutes / 60) % 24) + ':' + pad(minutes % 60)
}

const dwell = 32
const travel = 35

export function headlightEnd(t: Track, time: number) {
  if (t.stock !== 'east') return t.direction
  const sinceApproach = time - t.firstDeparture + dwell + travel
  const elapsed = sinceApproach - Math.floor(sinceApproach / t.period) * t.period
  return elapsed < travel + dwell / 2 ? -t.direction : t.direction
}

export function trainState(t: Track, time: number) {
  const trip = Math.floor((time - t.firstDeparture) / t.period)
  const departure = t.firstDeparture + (trip + 1) * t.period
  const until = departure - time
  const elapsed = t.period - until
  if (until <= dwell) {
    const u = Math.min(1, Math.max(0, (Math.min(dwell - until, until) - 1) / 2))
    return { phase: 'stopped' as const, offset: 0, speed: 0, doors: u * u * (3 - 2 * u), departure }
  }
  const inbound = until <= dwell + travel
  if (!inbound && elapsed > travel)
    return { phase: 'away' as const, offset: 0, speed: 0, doors: 0, departure }

  // Osaka Higashi services reverse here; all other trains pass through.
  const sign = inbound && t.stock !== 'east' ? -t.direction : t.direction
  const seconds = inbound ? until - dwell : elapsed
  const speed = 0.78 * seconds
  return {
    phase: inbound ? ('approach' as const) : ('depart' as const),
    offset: (sign * speed * seconds) / 2,
    speed,
    doors: 0,
    departure,
  }
}
