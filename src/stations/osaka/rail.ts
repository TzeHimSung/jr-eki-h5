import { profile, trackAt, type Profile } from './railProfiles.ts'

export {
  nearestOnTrack,
  platformAt,
  platformFixtures,
  platformPosts,
  platforms,
  trackAt,
  type Platform,
  type Point,
} from './railProfiles.ts'

export type Track = Profile & {
  x: number
  z: number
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

// One consist per track. After the 35 s acceleration / braking section,
// elevated services coast for another 35 s each way. Add both sections to the
// headway so that the previous service clears before its successor enters.
const dwell = 32
const accelerationTime = 35
const coast = 35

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
  const route = profile(number)
  const { x, z } = trackAt(route, 0)
  const express = stock === 'express' || stock === 'haruka'
  return {
    ...route,
    x,
    z,
    direction: number === 2 || number >= 22 || (number >= 7 && number <= 11) ? 1 : -1,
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
    period: period + (route.y > 0 ? 2 * coast : 0),
    doors: express ? [-7.3, 7.3] : stock === 'local' ? [-7, -2.35, 2.35, 7] : [-6.35, 0, 6.35],
  }
}

// Illustrative evening headways in seconds, not a live timetable. The first
// column of times deliberately staggers the approaches at the start of a visit.
export const tracks: Track[] = [
  track(1, '大阪環状線', '普通', '西九条・新今宮', 'Nishikujo / Shin-Imamiya', 'loop', 8, 0xea4623, 19, 106),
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

const nextStops: Record<number, [string, string, string, string?]> = {
  1: ['JR-O11', '福島', 'Fukushima', 'ふくしま'],
  2: ['JR-O11', '天満', 'Temma', 'てんま'],
  3: ['JR-G47', '尼崎', 'Amagasaki'],
  4: ['JR-G47', '尼崎', 'Amagasaki'],
  5: ['JR-A47', '尼崎', 'Amagasaki'],
  6: ['JR-A47', '塚本', 'Tsukamoto'],
  21: ['JR-O11', '天王寺', 'Tennoji'],
  22: ['JR-F01', '新大阪', 'Shin-Osaka'],
  23: ['JR-F01', '新大阪', 'Shin-Osaka'],
}

export function stationSign(t: Track) {
  const [code, next, english, reading = next] = nextStops[t.number] ?? ['JR-A47', '新大阪', 'Shin-Osaka']
  return { code, next, english, reading, right: -t.side * t.direction > 0 }
}

export const carLength = 20
export const bogieOffset = 6.85
// Underside of the contact wire, measured from the platform datum.
export const contactHeight = 3.9515

// A rigid car spans the chord between the trucks, not the tangent at the
// midpoint of the consist. This keeps all the wheelsets on the Umekita arc.
export function carAt(t: Track, along: number) {
  const a = trackAt(t, along - bogieOffset)
  const b = trackAt(t, along + bogieOffset)
  return { x: (a.x + b.x) / 2, y: t.y, z: (a.z + b.z) / 2, yaw: Math.atan2(a.z - b.z, b.x - a.x) }
}

// Cars are drawn west to east. No. 1 faces Tsuruga on Thunderbird and
// Kyoto on HARUKA, regardless of which way the train is currently moving.
export function carNumber(t: Track, index: number) {
  return t.number === 11 || t.stock === 'haruka' ? t.cars - index : index + 1
}

// Representative 287 (4+3), 683-4000 and 281 (6+3) vestibule layouts.
// The door offsets are scaled to the shared 20 m body, not survey dimensions.
export function carDoors(t: Track, index: number) {
  const n = carNumber(t, index)
  if (t.number === 3 && n !== 2 && n !== 6) return [t.doors[0]]
  if (t.number === 11 && n !== 3 && n !== 4) return [t.doors[1]]
  if (t.stock === 'haruka' && (n === 1 || n === 6)) return [t.doors[n === 1 ? 0 : 1]]
  return t.doors
}

export function doorCenters(t: Track) {
  return Array.from({ length: t.cars }, (_, i) =>
    carDoors(t, i).map((x) => (i - (t.cars - 1) / 2) * carLength + x),
  ).flat()
}

export function barrierExtent(t: Track) {
  return t.barrier === 'screen' ? t.halfLength : (t.cars * carLength) / 2
}

export function ropePosts(t: Track) {
  // Three spans per car put the uprights between, not across, its three doors.
  return Array.from({ length: t.cars * 3 + 1 }, (_, i) => (i * carLength) / 3 - barrierExtent(t))
}

export function localMinutes(time: number) {
  return (18 * 60 + 18 + Math.floor(time / 60)) % (24 * 60)
}
export function clockText(time: number) {
  const minutes = localMinutes(time)
  const pad = (n: number) => String(n).padStart(2, '0')
  return pad(Math.floor(minutes / 60) % 24) + ':' + pad(minutes % 60)
}

// Beyond the walkable district, blend distant rolling stock into the haze.
// Measure from the trailing car, so a long consist never loses its tail in view.
export function consistOpacity(t: Track, offset: number) {
  if (t.y < 0) return 1
  const rear = Math.abs(offset) - (t.cars * carLength) / 2
  const u = Math.max(0, Math.min(1, (rear - 975) / 305))
  return 1 - u * u * (3 - 2 * u)
}

export function headlightEnd(t: Track, time: number) {
  if (t.stock !== 'east') return t.direction
  const sinceApproach = time - t.firstDeparture + dwell + accelerationTime
  const elapsed = sinceApproach - Math.floor(sinceApproach / t.period) * t.period
  return elapsed < accelerationTime + dwell / 2 ? -t.direction : t.direction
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
  const travel = accelerationTime + (t.y > 0 ? coast : 0)
  const inbound = until <= dwell + travel
  if (!inbound && elapsed > travel)
    return { phase: 'away' as const, offset: 0, speed: 0, doors: 0, departure }

  // Osaka Higashi services reverse here; all other trains pass through.
  const sign = inbound && t.stock !== 'east' ? -t.direction : t.direction
  const seconds = inbound ? until - dwell : elapsed
  const ramp = Math.min(accelerationTime, seconds)
  const speed = 0.78 * ramp
  return {
    phase: inbound ? ('approach' as const) : ('depart' as const),
    offset: sign * speed * (seconds - ramp / 2),
    speed,
    doors: 0,
    departure,
  }
}
