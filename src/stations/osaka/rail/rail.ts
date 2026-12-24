import { profile, trackAt, type Profile } from './railProfiles.ts'
import {
  jrTimetable,
  jrVariants,
  nextDepartures,
  surroundingDepartures,
  type ConsistVariant,
  type ScheduledOccurrence,
  type ScheduledTrip,
  type StockId,
} from './timetable.ts'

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

export {
  jrTimetable,
  jrVariants,
  nextDepartures,
  surroundingDepartures,
  type ConsistVariant,
  type ScheduledOccurrence,
  type ScheduledTrip,
  type StockId,
} from './timetable.ts'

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
}

export type TrainState = {
  readonly phase: 'approach' | 'stopped' | 'depart' | 'away'
  readonly offset: number
  readonly speed: number
  readonly doors: number
  readonly departure: number
  readonly nextTrip: ScheduledTrip
  readonly activeTrip: ScheduledTrip
  readonly fade: number
}

// Dwell and acceleration/coasting profile for Osaka Station arrivals and
// departures. After the 35 s acceleration / braking ramp, elevated services
// coast for another 35 s each way (capped symmetrically on 2-minute Loop peak
// headways so the leaving train always clears before its successor enters).
export const dwell = 32
const accelerationTime = 35
const coast = 35

export function isExpressStock(stock: StockId) {
  return (
    stock === '287-red' ||
    stock === '287-ocean' ||
    stock === '289-blue' ||
    stock === '683' ||
    stock === '281' ||
    stock === 'hot7000' ||
    stock === 'kiha189' ||
    stock === '285'
  )
}

export function stockDoors(stock: StockId): number[] {
  if (isExpressStock(stock)) return [-7.3, 7.3]
  if (stock === '321') return [-7, -2.35, 2.35, 7]
  return [-6.35, 0, 6.35]
}

function track(
  number: number,
  line: string,
  stock: Track['stock'],
  cars: number,
  color: number,
): Track {
  const route = profile(number)
  const { x, z } = trackAt(route, 0)
  const express = stock === 'express' || stock === 'haruka'
  const first = jrTimetable.get(number)![0]
  return {
    ...route,
    x,
    z,
    direction: number === 2 || number >= 22 || (number >= 7 && number <= 11) ? 1 : -1,
    barrier: [1, 2, 6, 7].includes(number)
      ? 'sliding'
      : [3, 4, 5, 8].includes(number)
        ? 'rope'
        : number === 21
          ? 'screen'
          : 'paint',
    line,
    service: first.trainName ? first.service + first.trainName : first.service,
    destination: first.destination,
    english: first.english,
    stock,
    cars,
    color,
    firstDeparture: first.relSec,
    doors: express ? [-7.3, 7.3] : stock === 'local' ? [-7, -2.35, 2.35, 7] : [-6.35, 0, 6.35],
  }
}

// Platform baseline definitions paired with the real 2026-12-15 weekday
// timetable in timetable.ts. `cars`, `doors` and `stock` represent each
// platform's fixed barrier/boarding geometry; actual incoming consists and
// departure rows follow `jrTimetable`.
export const tracks: Track[] = [
  track(1, '大阪環状線', 'loop', 8, 0xd62a20),
  track(2, '大阪環状線', 'loop', 8, 0xd62a20),
  track(3, 'JR宝塚線', 'express', 7, 0xf3c11d),
  track(4, 'JR宝塚線', 'rapid', 8, 0xf3c11d),
  track(5, 'JR神戸線', 'rapid', 12, 0x0072bc),
  track(6, 'JR神戸線', 'local', 7, 0x0072bc),
  track(7, 'JR京都線', 'local', 7, 0x0072bc),
  track(8, 'JR京都線', 'rapid', 12, 0x0072bc),
  track(9, 'JR京都線', 'rapid', 8, 0x0072bc),
  track(10, 'JR京都線', 'rapid', 12, 0x0072bc),
  track(11, '北陸方面', 'express', 9, 0x0072bc),
  track(21, '関西空港方面', 'haruka', 9, 0xd62a20),
  track(22, 'おおさか東線', 'east', 6, 0x476f8f),
  track(23, 'おおさか東線', 'east', 6, 0x476f8f),
  track(24, '京都方面', 'haruka', 9, 0x0072bc),
]

type StopSpec = {
  readonly code: string
  readonly line: 'O' | 'G' | 'A' | 'F'
  readonly next: string
  readonly english: string
  readonly reading: string
  readonly previous?: { readonly next: string; readonly english: string; readonly reading: string }
}

const FUKUSHIMA = { next: '福島', english: 'Fukushima', reading: 'ふくしま' } as const
const TEMMA = { next: '天満', english: 'Temma', reading: 'てんま' } as const
const TSUKAMOTO = { next: '塚本', english: 'Tsukamoto', reading: 'つかもと' } as const
const SHIN_OSAKA = { next: '新大阪', english: 'Shin-Osaka', reading: 'しんおおさか' } as const
const NISHIKUJO = { next: '西九条', english: 'Nishikujō', reading: 'にしくじょう' } as const

// Real-world Osaka Station neighbor stations and line codes per platform track
// as of 2026-12-15. Tracks 22-23 (JR-F01) terminate at Osaka so their west
// side is blank; Track 21 (red) and Track 24 (blue) traverse the Umeda Freight
// Line between Nishikujo and Shin-Osaka.
const trackSignSpecs: Record<number, StopSpec> = {
  1: { code: 'JR-O11', line: 'O', ...FUKUSHIMA, previous: TEMMA },
  2: { code: 'JR-O11', line: 'O', ...TEMMA, previous: FUKUSHIMA },
  3: { code: 'JR-G47', line: 'G', ...TSUKAMOTO, previous: SHIN_OSAKA },
  4: { code: 'JR-G47', line: 'G', ...TSUKAMOTO, previous: SHIN_OSAKA },
  5: { code: 'JR-A47', line: 'A', ...TSUKAMOTO, previous: SHIN_OSAKA },
  6: { code: 'JR-A47', line: 'A', ...TSUKAMOTO, previous: SHIN_OSAKA },
  7: { code: 'JR-A47', line: 'A', ...SHIN_OSAKA, previous: TSUKAMOTO },
  8: { code: 'JR-A47', line: 'A', ...SHIN_OSAKA, previous: TSUKAMOTO },
  9: { code: 'JR-A47', line: 'A', ...SHIN_OSAKA, previous: TSUKAMOTO },
  10: { code: 'JR-A47', line: 'A', ...SHIN_OSAKA, previous: TSUKAMOTO },
  11: { code: 'JR-A47', line: 'A', ...SHIN_OSAKA, previous: TSUKAMOTO },
  21: { code: 'JR-O11', line: 'O', ...NISHIKUJO, previous: SHIN_OSAKA },
  22: { code: 'JR-F01', line: 'F', ...SHIN_OSAKA },
  23: { code: 'JR-F01', line: 'F', ...SHIN_OSAKA },
  24: { code: 'JR-A47', line: 'A', ...SHIN_OSAKA, previous: NISHIKUJO },
}

export function stationSign(t: Track) {
  const spec = trackSignSpecs[t.number] ?? { code: 'JR-A47', line: 'A' as const, ...SHIN_OSAKA, previous: TSUKAMOTO }
  return {
    ...spec,
    right: -t.side * t.direction > 0,
  }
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
// Kyoto on HARUKA/Kuroshio, regardless of which way the train is moving.
export function carNumber(t: Track, index: number) {
  return t.number === 11 || t.stock === 'haruka' ? t.cars - index : index + 1
}

export function variantCarNumber(t: Track, stock: StockId, cars: number, index: number) {
  return t.number === 11 || stock === '683' || stock === '281' || stock === '287-ocean' || stock === '285'
    ? cars - index
    : index + 1
}

// Representative 287 (4+3 / 6), 683-4000, 281 (6+3), 289, HOT7000, KiHa 189
// and 285 vestibule layouts scaled to the shared 20 m body.
export function variantCarDoors(t: Track, stock: StockId, cars: number, index: number) {
  const doors = stockDoors(stock)
  const n = variantCarNumber(t, stock, cars, index)
  if (stock === '287-red' && n !== 2 && n !== 6) return [doors[0]]
  if ((stock === '287-ocean' || stock === '289-blue') && n !== 2 && n !== 5) return [doors[0]]
  if (stock === '683' && n !== 3 && n !== 4) return [doors[1]]
  if (stock === '281' && (n === 1 || n === 6)) return [doors[n === 1 ? 0 : 1]]
  if (stock === 'hot7000' && n !== 3) return [doors[0]]
  if (stock === 'kiha189' && n !== 2 && n !== 5) return [doors[0]]
  if (stock === '285' && n !== 3 && n !== 9) return [doors[1]]
  return doors
}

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
  return (((18 * 60 + 18 + Math.floor(time / 60)) % (24 * 60)) + 24 * 60) % (24 * 60)
}
export function clockText(time: number) {
  const minutes = localMinutes(time)
  const pad = (n: number) => String(n).padStart(2, '0')
  return pad(Math.floor(minutes / 60) % 24) + ':' + pad(minutes % 60)
}

// Beyond the walkable district, blend distant rolling stock into the haze.
// Measure from the trailing car, so a long consist never loses its tail in view.
export function consistOpacity(t: Track, offset: number, cars = t.cars) {
  if (t.y < 0) return 1
  const rear = Math.abs(offset) - (cars * carLength) / 2
  const u = Math.max(0, Math.min(1, (rear - 975) / 305))
  return 1 - u * u * (3 - 2 * u)
}

export function headlightEnd(t: Track, time: number) {
  if (t.stock !== 'east') return t.direction
  const state = trainState(t, time)
  if (state.phase === 'approach') return -t.direction
  if (state.phase === 'stopped') return state.departure - time > dwell / 2 ? -t.direction : t.direction
  return t.direction
}

export function trainState(t: Track, time: number): TrainState {
  const { prev, next } = surroundingDepartures(t.number, time)
  const until = next.departure - time
  const elapsed = time - prev.departure
  if (until <= dwell) {
    const u = Math.min(1, Math.max(0, (Math.min(dwell - until, until) - 1) / 2))
    return {
      phase: 'stopped',
      offset: 0,
      speed: 0,
      doors: u * u * (3 - 2 * u),
      departure: next.departure,
      nextTrip: next.trip,
      activeTrip: next.trip,
      fade: 1,
    }
  }
  const travel = accelerationTime + (t.y > 0 ? coast : 0)
  const free = next.departure - dwell - prev.departure
  const limit = free >= 2 * travel ? travel : Math.max(accelerationTime, free / 2)

  if (elapsed < limit) {
    const ramp = Math.min(accelerationTime, elapsed)
    const speed = 0.78 * ramp
    const fade = limit < travel ? Math.min(1, Math.max(0, (limit - elapsed) / 3)) : 1
    return {
      phase: 'depart',
      offset: t.direction * speed * (elapsed - ramp / 2),
      speed,
      doors: 0,
      departure: next.departure,
      nextTrip: next.trip,
      activeTrip: prev.trip,
      fade,
    }
  }

  const seconds = until - dwell
  if (seconds <= limit) {
    const ramp = Math.min(accelerationTime, seconds)
    const speed = 0.78 * ramp
    // Osaka Higashi services reverse at the underground stub-end; all others pass through.
    const sign = t.stock !== 'east' ? -t.direction : t.direction
    const fade = limit < travel ? Math.min(1, Math.max(0, (limit - seconds) / 3)) : 1
    return {
      phase: 'approach',
      offset: sign * speed * (seconds - ramp / 2),
      speed,
      doors: 0,
      departure: next.departure,
      nextTrip: next.trip,
      activeTrip: next.trip,
      fade,
    }
  }

  return {
    phase: 'away',
    offset: 0,
    speed: 0,
    doors: 0,
    departure: next.departure,
    nextTrip: next.trip,
    activeTrip: next.trip,
    fade: 1,
  }
}
