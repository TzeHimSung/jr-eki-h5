import { label } from '../../../core/canvas.ts'
import type { DepartureBoard, Place, Pos } from '../../../core/world.ts'
import { drawArrow, drawJrMonogram } from '../../../kit/signage/glyphs.ts'
import { registerRailHooks, type TokyoTrainAudioSample } from '../world.ts'
import {
  nearestOnTrack,
  platforms,
  trackAt,
  trackProfile,
  trackProfiles,
  type Platform,
  type TrackProfile,
} from './railProfiles.ts'
import {
  formatDepClock,
  nextTokyoDepartures,
  surroundingTokyoDepartures,
  tokyoClockText,
  tokyoTimetable,
  tokyoVariants,
  type TokyoConsistVariant,
  type TokyoOccurrence,
  type TokyoStockId,
  type TokyoTrip,
} from './timetable.ts'

export {
  nearestOnTrack,
  platforms,
  trackAt,
  trackProfile,
  trackProfiles,
  type Platform,
  type TrackProfile,
} from './railProfiles.ts'
export {
  formatDepClock,
  nextTokyoDepartures,
  surroundingTokyoDepartures,
  tokyoClockText,
  tokyoTimetable,
  tokyoVariants,
  type TokyoConsistVariant,
  type TokyoOccurrence,
  type TokyoStockId,
  type TokyoTrip,
} from './timetable.ts'

export type StationNeighbor = {
  readonly jp: string
  readonly reading: string
  readonly en: string
  readonly code?: string
}

export type TokyoTrack = TrackProfile & {
  readonly stock: TokyoStockId
  readonly visualCars: number
  readonly doors: readonly number[]
  readonly dwell: number
  readonly lineCode: string
  readonly stationCode: string
  readonly operator: 'jr-east' | 'jr-central'
  readonly northNeighbor?: StationNeighbor
  readonly southNeighbor?: StationNeighbor
}

export type TokyoTrainState = {
  readonly phase: 'approach' | 'stopped' | 'depart' | 'away'
  readonly offset: number
  readonly speed: number
  readonly doors: number
  readonly departure: number
  readonly nextTrip: TokyoTrip
  readonly activeTrip: TokyoTrip
  readonly fade: number
}

// Local door center offsets along car X (20 m conventional, 25 m Shinkansen).
export function stockDoors(stock: TokyoStockId): readonly number[] {
  if (stock === 'e5' || stock === 'e7' || stock === 'n700s') return [-9.1, 9.1]
  if (stock === 'e257') return [-7.4, 7.4]
  return [-7.0, -2.35, 2.35, 7.0]
}

// Contact wire underside relative to platform stepping plane y.
export function contactHeight(shinkansen: boolean) {
  return shinkansen ? 4.05 : 3.95
}

const KANDA: StationNeighbor = { jp: '神田', reading: 'かんだ', en: 'Kanda' }
const YURAKUCHO: StationNeighbor = { jp: '有楽町', reading: 'ゆうらくちょう', en: 'Yūrakuchō' }
const UENO: StationNeighbor = { jp: '上野', reading: 'うえの', en: 'Ueno' }
const SHIMBASHI: StationNeighbor = { jp: '新橋', reading: 'しんばし', en: 'Shimbashi' }
const SHINAGAWA: StationNeighbor = { jp: '品川', reading: 'しながわ', en: 'Shinagawa' }

function trackMetadata(t: TrackProfile): Pick<
  TokyoTrack,
  'stock' | 'visualCars' | 'doors' | 'dwell' | 'lineCode' | 'stationCode' | 'operator' | 'northNeighbor' | 'southNeighbor'
> {
  const n = t.number
  if (n === 1 || n === 2) {
    return {
      stock: 'e233-0',
      visualCars: 10,
      doors: stockDoors('e233-0'),
      dwell: 36,
      lineCode: 'JC',
      stationCode: 'JC 01',
      operator: 'jr-east',
      northNeighbor: { ...KANDA, code: 'JC 02' },
    }
  }
  if (n === 3 || n === 6) {
    return {
      stock: 'e233-1000',
      visualCars: 10,
      doors: stockDoors('e233-1000'),
      dwell: 30,
      lineCode: 'JK',
      stationCode: 'JK 26',
      operator: 'jr-east',
      northNeighbor: { ...KANDA, code: 'JK 27' },
      southNeighbor: { ...YURAKUCHO, code: 'JK 25' },
    }
  }
  if (n === 4 || n === 5) {
    return {
      stock: 'e235',
      visualCars: 11,
      doors: stockDoors('e235'),
      dwell: 28,
      lineCode: 'JY',
      stationCode: 'JY 01',
      operator: 'jr-east',
      northNeighbor: { ...KANDA, code: 'JY 02' },
      southNeighbor: { ...YURAKUCHO, code: 'JY 30' },
    }
  }
  if (n >= 7 && n <= 10) {
    return {
      stock: n === 10 ? 'e257' : 'e233-3000',
      visualCars: n === 10 ? 10 : 14,
      doors: stockDoors(n === 10 ? 'e257' : 'e233-3000'),
      dwell: 38,
      lineCode: n <= 8 ? 'JU' : 'JT',
      stationCode: n <= 8 ? 'JU 01' : 'JT 01',
      operator: 'jr-east',
      northNeighbor: { ...UENO, code: 'JU 02' },
      southNeighbor: { ...SHIMBASHI, code: 'JT 02' },
    }
  }
  if (n === 20 || n === 21) {
    return {
      stock: 'e5',
      visualCars: 10,
      doors: stockDoors('e5'),
      dwell: 48,
      lineCode: 'SHK-E',
      stationCode: 'TYO',
      operator: 'jr-east',
      northNeighbor: UENO,
    }
  }
  if (n === 22 || n === 23) {
    return {
      stock: 'e7',
      visualCars: 12,
      doors: stockDoors('e7'),
      dwell: 48,
      lineCode: 'SHK-E',
      stationCode: 'TYO',
      operator: 'jr-east',
      northNeighbor: UENO,
    }
  }
  return {
    stock: 'n700s',
    visualCars: 12,
    doors: stockDoors('n700s'),
    dwell: 48,
    lineCode: 'SHK-C',
    stationCode: 'TYO',
    operator: 'jr-central',
    southNeighbor: SHINAGAWA,
  }
}

export const tracks: readonly TokyoTrack[] = trackProfiles.map((p) => ({
  ...p,
  ...trackMetadata(p),
}))

const trackByNumber = new Map<number, TokyoTrack>(tracks.map((t) => [t.number, t]))

export function tokyoTrack(number: number): TokyoTrack {
  const found = trackByNumber.get(number)
  if (!found) throw Error(`Unknown Tokyo track number: ${number}`)
  return found
}

export function doorCenters(t: TokyoTrack): number[] {
  const doors = stockDoors(t.stock)
  const cars = t.visualCars
  const out: number[] = []
  for (let i = 0; i < cars; i++) {
    const cx = (i - (cars - 1) / 2) * t.carLength
    if (t.shinkansen && i === 0) {
      out.push(cx + doors[1])
      continue
    }
    if (t.shinkansen && i === cars - 1) {
      out.push(cx + doors[0])
      continue
    }
    for (const dx of doors) out.push(cx + dx)
  }
  return out
}

export function barrierExtent(t: TokyoTrack): number {
  return (t.visualCars * t.carLength) / 2
}

const ACCEL_TIME = 34
const COAST_TIME = 28

// Realistic train kinematics supporting BOTH through-running tracks (3-10) and
// dead-end turnback tracks (1-2 & 20-23 south buffer departing -Z North; 14-19
// north buffer departing +Z South). Dead-end trains strictly approach from and
// depart back out their open throat so they NEVER cross bufferZ!
export function trainState(trackOrNumber: TokyoTrack | number, time: number): TokyoTrainState {
  const t = typeof trackOrNumber === 'number' ? tokyoTrack(trackOrNumber) : trackOrNumber
  const { prev, next } = surroundingTokyoDepartures(t.number, time)
  const until = next.departure - time
  const elapsed = time - prev.departure
  const dwell = t.dwell
  const accel = t.shinkansen ? 0.56 : 0.72

  if (until <= dwell) {
    // Smooth door opening & closing envelope (doors open 1.5 s after stop, close 1.5 s before depart).
    const u = Math.min(1, Math.max(0, (Math.min(dwell - until, until) - 1.5) / 2.2))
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

  const travel = ACCEL_TIME + COAST_TIME
  const free = Math.max(0, next.departure - dwell - prev.departure)
  const limit = free >= 2 * travel ? travel : Math.max(12, Math.min(travel, free / 2))

  if (elapsed >= 0 && elapsed < limit) {
    const ramp = Math.min(ACCEL_TIME, elapsed)
    const speed = accel * ramp
    const dist = speed * (elapsed - ramp / 2)
    const fade = Math.min(1, Math.max(0, (limit - elapsed) / 3))
    return {
      phase: 'depart',
      offset: t.direction * dist,
      speed,
      doors: 0,
      departure: next.departure,
      nextTrip: next.trip,
      activeTrip: prev.trip,
      fade,
    }
  }

  const seconds = until - dwell
  if (seconds > 0 && seconds <= limit) {
    const ramp = Math.min(ACCEL_TIME, seconds)
    const speed = accel * ramp
    const dist = speed * (seconds - ramp / 2)
    // Dead-end turnback: approach from the SAME side as departure (t.direction),
    // stopping cleanly at offset = 0 well ahead of bufferZ.
    // Through-running: approach from -t.direction and depart toward +t.direction.
    const approachSign = t.endType === 'through' ? -t.direction : t.direction
    const fade = Math.min(1, Math.max(0, (limit - seconds) / 3))
    return {
      phase: 'approach',
      offset: approachSign * dist,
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

// Which end (+1 = South/+Z, -1 = North/-Z) currently shows white headlights vs red taillights.
export function headlightEnd(t: TokyoTrack, time: number): 1 | -1 {
  if (t.endType === 'through') return t.direction
  const state = trainState(t, time)
  if (state.phase === 'approach') return (-t.direction) as 1 | -1
  if (state.phase === 'stopped') {
    return (state.departure - time > t.dwell * 0.55 ? -t.direction : t.direction) as 1 | -1
  }
  return t.direction
}

export function consistOpacity(t: TokyoTrack, offset: number, visualCars = t.visualCars) {
  const rear = Math.abs(offset) - (visualCars * t.carLength) / 2
  const u = Math.max(0, Math.min(1, (rear - 420) / 140))
  return 1 - u * u * (3 - 2 * u)
}

function formatRow(occ: TokyoOccurrence, locale: 'zh-CN' | 'en') {
  const { trip } = occ
  const serviceLabel =
    locale === 'zh-CN'
      ? trip.trainNumber
        ? `${trip.serviceZh} ${trip.trainNumber}`
        : trip.serviceZh
      : trip.trainNumberEn
        ? `${trip.serviceEn} ${trip.trainNumberEn}`
        : trip.serviceEn
  return {
    track: String(trip.track),
    time: formatDepClock(trip.depSec),
    service: serviceLabel,
    destination: locale === 'zh-CN' ? trip.destinationZh : trip.english,
    cars: trip.cars,
    color: '#' + trip.color.toString(16).padStart(6, '0'),
  }
}

export function departures(
  place: Place,
  time: number,
  locale: 'zh-CN' | 'en',
): DepartureBoard | undefined {
  if (place.id.startsWith('track')) {
    const num = Number(place.id.slice(5))
    const t = trackByNumber.get(num)
    if (!t) return undefined
    const rows = nextTokyoDepartures(num, time, 4).map((occ) => formatRow(occ, locale))
    return {
      heading:
        locale === 'zh-CN'
          ? `${t.number} 番线 · ${t.lineZh}`
          : `Platform ${t.number} · ${t.lineEn}`,
      rows,
    }
  }
  if (
    place.id === 'shinkansenCentralTransfer' ||
    place.id === 'shinkansenNorthTransfer' ||
    place.id === 'shinkansenSouthTransfer'
  ) {
    const shinkansenNums = [14, 15, 16, 17, 18, 19, 20, 21, 22, 23]
    const all = shinkansenNums
      .flatMap((n) => nextTokyoDepartures(n, time, 2))
      .sort((a, b) => a.departure - b.departure || a.trip.track - b.trip.track)
      .slice(0, 6)
    return {
      heading:
        locale === 'zh-CN'
          ? '新干线 14–23 番线 · 近期发车'
          : 'Shinkansen Platforms 14–23 · Next Departures',
      rows: all.map((occ) => formatRow(occ, locale)),
    }
  }
  if (place.id === 'centralPassage' || place.id === 'northPassage' || place.id === 'southPassage') {
    const convNums = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
    const all = convNums
      .flatMap((n) => nextTokyoDepartures(n, time, 1))
      .sort((a, b) => a.departure - b.departure || a.trip.track - b.trip.track)
      .slice(0, 6)
    return {
      heading:
        locale === 'zh-CN'
          ? 'JR 在来线 1–10 番线 · 近期发车'
          : 'JR Conventional Lines 1–10 · Next Departures',
      rows: all.map((occ) => formatRow(occ, locale)),
    }
  }
  return undefined
}

export function trainAudio(trackNumber: number, time: number): TokyoTrainAudioSample
export function trainAudio(pos: Pos, time: number): TokyoTrainAudioSample & { readonly track?: number }
export function trainAudio(
  target: number | Pos,
  time: number,
): TokyoTrainAudioSample & { readonly track?: number } {
  if (typeof target === 'number') {
    const t = trackByNumber.get(target)
    if (!t) return { speed: 0, doors: 0, offset: 0 }
    const s = trainState(t, time)
    return {
      speed: s.speed,
      doors: s.doors,
      offset: s.offset,
      destination: s.activeTrip.destination,
    }
  }
  let bestTrack: TokyoTrack | undefined
  let bestDist = 14
  for (const t of tracks) {
    if (Math.abs(t.y - target.y) > 3.2) continue
    const q = nearestOnTrack(t, target.x, target.z)
    if (q.along < t.start - 20 || q.along > t.end + 20) continue
    const d = Math.abs(q.cross) + Math.abs(t.y - target.y) * 2
    if (d < bestDist) {
      bestDist = d
      bestTrack = t
    }
  }
  if (!bestTrack) return { speed: 0, doors: 0, offset: 0 }
  const s = trainState(bestTrack, time)
  return {
    track: bestTrack.number,
    speed: s.speed,
    doors: s.doors,
    offset: s.offset,
    destination: s.activeTrip.destination,
  }
}

let hooksInstalled = false
export function installTokyoRailHooks() {
  if (hooksInstalled) return
  hooksInstalled = true
  registerRailHooks({
    departures,
    trainAudio: (trackNumber, time) => trainAudio(trackNumber, time),
  })
}

// =============================================================================
// PURE 2D CANVAS / OFFSCREENCANVAS ELECTRONIC DEPARTURE BOARD PAINTER
// Shared by workers/boards.worker.ts (zero Three.js) and signage/index.ts fallback.
// =============================================================================
export type TokyoBoardKind = 'jreast-island' | 'shinkansen-east' | 'shinkansen-central' | 'concourse-conv' | 'concourse-shk'

export type TokyoBoardFace = {
  readonly id: string
  readonly kind: TokyoBoardKind
  readonly tracks: readonly number[]
  readonly face: 1 | -1
  readonly time: number
}

export function tokyoBoardSize(kind: TokyoBoardKind): { readonly w: number; readonly h: number } {
  if (kind === 'concourse-conv' || kind === 'concourse-shk') return { w: 1280, h: 640 }
  if (kind === 'shinkansen-east' || kind === 'shinkansen-central') return { w: 1280, h: 512 }
  return { w: 1152, h: 480 }
}

type BoardInk = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D

function drawAnalogClock(c: BoardInk, cx: number, cy: number, r: number, elapsedSeconds: number, accent: string) {
  c.save()
  c.fillStyle = '#f5f6f8'
  c.beginPath()
  c.arc(cx, cy, r, 0, Math.PI * 2)
  c.fill()
  c.strokeStyle = '#1b2028'
  c.lineWidth = Math.max(2, r * 0.08)
  c.stroke()
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6
    const inner = i % 3 === 0 ? r * 0.72 : r * 0.82
    c.beginPath()
    c.moveTo(cx + Math.sin(a) * inner, cy - Math.cos(a) * inner)
    c.lineTo(cx + Math.sin(a) * r * 0.9, cy - Math.cos(a) * r * 0.9)
    c.strokeStyle = '#181c22'
    c.lineWidth = i % 3 === 0 ? Math.max(2.5, r * 0.07) : Math.max(1.5, r * 0.04)
    c.stroke()
  }
  const totalMin = ((18 * 60 + 18 + elapsedSeconds / 60) % 720 + 720) % 720
  const hourAngle = (totalMin / 720) * Math.PI * 2
  const minAngle = ((totalMin % 60) / 60) * Math.PI * 2
  c.lineCap = 'round'
  c.strokeStyle = '#14181e'
  c.lineWidth = Math.max(3, r * 0.11)
  c.beginPath()
  c.moveTo(cx, cy)
  c.lineTo(cx + Math.sin(hourAngle) * r * 0.52, cy - Math.cos(hourAngle) * r * 0.52)
  c.stroke()
  c.lineWidth = Math.max(2.2, r * 0.075)
  c.beginPath()
  c.moveTo(cx, cy)
  c.lineTo(cx + Math.sin(minAngle) * r * 0.76, cy - Math.cos(minAngle) * r * 0.76)
  c.stroke()
  c.fillStyle = accent
  c.beginPath()
  c.arc(cx, cy, r * 0.1, 0, Math.PI * 2)
  c.fill()
  c.restore()
}

function drawScanlines(c: BoardInk, x: number, y: number, w: number, h: number, pitch = 5) {
  c.save()
  c.fillStyle = 'rgba(0, 0, 0, 0.28)'
  for (let py = y; py < y + h; py += pitch) c.fillRect(x, py, w, 1.2)
  c.fillStyle = 'rgba(0, 0, 0, 0.14)'
  for (let px = x; px < x + w; px += pitch) c.fillRect(px, y, 1, h)
  c.restore()
}

function serviceLedColor(trip: TokyoTrip): string {
  if (trip.kind === 'shinkansen') return '#' + trip.color.toString(16).padStart(6, '0')
  if (trip.kind === 'express') return '#ff524a'
  if (trip.kind === 'specialRapid') return '#48b0ff'
  if (trip.kind === 'rapid') return '#ff9c33'
  return '#74e66c'
}

export function paintTokyoBoard(c: BoardInk, data: TokyoBoardFace) {
  const { w, h } = tokyoBoardSize(data.kind)
  const en = Math.floor((data.time + data.tracks[0] * 0.7) / 6) % 2 === 1
  const clock = tokyoClockText(data.time)
  c.save()
  c.clearRect(0, 0, w, h)

  if (data.kind === 'shinkansen-central') {
    // Authentic JR Central Tokaido Shinkansen departure board (dark charcoal + white analog clock + JR orange accent).
    c.fillStyle = '#14171d'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#0066cc'
    c.fillRect(0, 0, w, 10)
    c.fillStyle = '#f36c21'
    c.fillRect(0, h - 8, w, 8)
    const [leftNum, rightNum] = data.face > 0 ? [data.tracks[0], data.tracks[1]] : [data.tracks[1], data.tracks[0]]
    // Center analog clock bay
    c.fillStyle = '#1e232c'
    c.fillRect(w * 0.445, 14, w * 0.11, h - 26)
    drawAnalogClock(c, w * 0.5, 96, 56, data.time, '#f36c21')
    drawJrMonogram(c, w * 0.5 - 22, 168, 0.5, '#f36c21')
    label(c, clock, w * 0.5, 232, 34, '#f8fafc', 780, 'center', 120)
    label(c, '東海道新幹線', w * 0.5, 290, 20, '#8cc8ff', 700, 'center', 124)
    label(c, 'Tokaido', w * 0.5, 318, 17, '#c2d4e8', 580, 'center', 124)
    label(c, 'Shinkansen', w * 0.5, 340, 17, '#c2d4e8', 580, 'center', 124)

    for (const [sideIdx, trackNum] of [leftNum, rightNum].entries()) {
      const x0 = sideIdx === 0 ? 12 : w * 0.562
      const pw = w * 0.43
      // Header bar with track number & directional arrow
      c.fillStyle = '#202631'
      c.fillRect(x0, 14, pw, 72)
      const numBoxX = sideIdx === 0 ? x0 + 8 : x0 + pw - 92
      c.fillStyle = '#f8fafc'
      c.fillRect(numBoxX, 20, 84, 60)
      label(c, String(trackNum), numBoxX + 42, 52, 46, '#14171d', 840, 'center', 76)
      const arrowX = sideIdx === 0 ? numBoxX + 112 : numBoxX - 28
      drawArrow(c, arrowX, 50, 40, sideIdx === 0 ? 'left' : 'right', '#ffffff')
      const titleX = sideIdx === 0 ? x0 + 150 : x0 + 16
      label(c, '発車ご案内', titleX, 38, 26, '#ffffff', 760, 'left', 260)
      label(c, 'Train Departures', titleX, 68, 18, '#cfd8e4', 560, 'left', 260)

      const upcoming = nextTokyoDepartures(trackNum, data.time, 3)
      const state = trainState(trackNum, data.time)
      for (let i = 0; i < 3; i++) {
        const occ = upcoming[i]
        const ry = 96 + i * 132
        c.fillStyle = i % 2 === 0 ? '#111419' : '#181c23'
        c.fillRect(x0, ry, pw, 124)
        if (!occ) continue
        const { trip } = occ
        const col = serviceLedColor(trip)
        const svc = en ? `${trip.serviceEn} ${trip.trainNumberEn}` : `${trip.service} ${trip.trainNumber}`
        label(c, svc, x0 + 14, ry + 34, 34, col, 760, 'left', 210)
        label(c, formatDepClock(trip.depSec), x0 + 240, ry + 34, 36, '#ffffff', 780, 'left', 110)
        label(c, en ? trip.english : trip.destination, x0 + 360, ry + 34, 34, '#ffffff', 760, 'left', pw - 372)
        const status =
          i === 0 && state.phase === 'stopped'
            ? en
              ? 'Boarding · 16 Cars'
              : '停車中・16両編成'
            : en
              ? `${trip.nonReservedEn} · ${trip.cars} Cars`
              : `${trip.nonReserved}・${trip.cars}両編成`
        label(c, status, x0 + 14, ry + 78, 22, i === 0 && state.phase === 'stopped' ? '#5cff9d' : '#ffcf54', 660, 'left', pw - 28)
        const stopsTxt = en ? trip.stopsEn : `停車駅：${trip.stops}`
        label(c, stopsTxt, x0 + 14, ry + 106, 18, '#c8d2de', 520, 'left', pw - 28)
      }
      drawScanlines(c, x0, 96, pw, 396, 5)
    }
    c.restore()
    return
  }

  if (data.kind === 'shinkansen-east') {
    // Authentic JR East Tohoku / Joetsu / Hokuriku Shinkansen double board with center clock & emerald stripe.
    c.fillStyle = '#181b20'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#00805a'
    c.fillRect(0, 0, w, 10)
    const [leftNum, rightNum] = data.face > 0 ? [data.tracks[0], data.tracks[1]] : [data.tracks[1], data.tracks[0]]
    c.fillStyle = '#242932'
    c.fillRect(w * 0.445, 14, w * 0.11, h - 22)
    drawAnalogClock(c, w * 0.5, 118, 56, data.time, '#00805a')
    label(c, clock, w * 0.5, 212, 36, '#7ef5a8', 780, 'center', 124)
    label(c, 'JR東日本', w * 0.5, 272, 22, '#62e096', 720, 'center', 120)
    label(c, '新幹線', w * 0.5, 304, 24, '#ffffff', 760, 'center', 120)
    label(c, 'Shinkansen', w * 0.5, 336, 18, '#cfd6de', 580, 'center', 124)

    for (const [sideIdx, trackNum] of [leftNum, rightNum].entries()) {
      const x0 = sideIdx === 0 ? 12 : w * 0.562
      const pw = w * 0.43
      c.fillStyle = '#242a32'
      c.fillRect(x0, 14, pw, 68)
      drawArrow(c, sideIdx === 0 ? x0 + 30 : x0 + pw - 30, 48, 36, sideIdx === 0 ? 'left' : 'right', '#62e096')
      label(c, `${trackNum}番線  今度の電車`, sideIdx === 0 ? x0 + 60 : x0 + 16, 36, 26, '#ffffff', 760, 'left', pw - 110)
      label(c, `Track ${trackNum} · Next Departure`, sideIdx === 0 ? x0 + 60 : x0 + 16, 64, 18, '#cfd6de', 540, 'left', pw - 110)

      const upcoming = nextTokyoDepartures(trackNum, data.time, 3)
      const state = trainState(trackNum, data.time)
      for (let i = 0; i < 3; i++) {
        const occ = upcoming[i]
        const ry = 90 + i * 134
        c.fillStyle = i % 2 === 0 ? '#111418' : '#171b21'
        c.fillRect(x0, ry, pw, 126)
        if (!occ) continue
        const { trip } = occ
        label(c, formatDepClock(trip.depSec), x0 + 14, ry + 34, 34, '#7cf28f', 780, 'left', 102)
        const svc = en ? `${trip.serviceEn} ${trip.trainNumberEn}` : `${trip.service} ${trip.trainNumber}`
        label(c, svc, x0 + 124, ry + 34, 30, '#ffbd45', 740, 'left', 228)
        label(c, en ? trip.english : trip.destination, x0 + 358, ry + 34, 30, '#ffffff', 740, 'left', pw - 368)
        const info =
          i === 0 && state.phase === 'stopped'
            ? en
              ? `Boarding Now · ${trip.cars} Cars`
              : `ただいま停車中・${trip.cars}両編成`
            : en
              ? `${trip.nonReservedEn} · ${trip.cars} Cars`
              : `${trip.nonReserved}・${trip.cars}両編成`
        label(c, info, x0 + 14, ry + 78, 22, i === 0 && state.phase === 'stopped' ? '#62f5a5' : '#ffcf54', 640, 'left', pw - 28)
        label(c, en ? trip.stopsEn : `停車駅：${trip.stops}`, x0 + 14, ry + 108, 18, '#c6d0db', 520, 'left', pw - 28)
      }
      drawScanlines(c, x0, 90, pw, 402, 5)
    }
    c.restore()
    return
  }

  if (data.kind === 'concourse-conv' || data.kind === 'concourse-shk') {
    const isShk = data.kind === 'concourse-shk'
    c.fillStyle = '#14171c'
    c.fillRect(0, 0, w, h)
    c.fillStyle = isShk ? '#0066cc' : '#008c45'
    c.fillRect(0, 0, w, 78)
    label(
      c,
      isShk ? '新幹線 発車ご案内  Shinkansen Departures' : 'JR線 発車ご案内  JR Conventional Departures',
      28,
      40,
      36,
      '#ffffff',
      780,
      'left',
      w - 220,
    )
    label(c, clock, w - 28, 40, 42, '#fff5c8', 800, 'right', 160)

    c.fillStyle = '#1e232b'
    c.fillRect(0, 78, w, 40)
    for (const [x, txt] of [
      [78, '番線 Track'],
      [250, '路線・列車 Line / Train'],
      [560, '時刻 Time'],
      [810, '行先 Destination'],
      [1130, '両数 / 状態'],
    ] as const) {
      label(c, txt, x, 98, 20, '#cfd6de', 640, 'center', 240)
    }

    const rows = data.tracks
      .flatMap((n) => nextTokyoDepartures(n, data.time, 1))
      .sort((a, b) => a.departure - b.departure || a.trip.track - b.trip.track)
      .slice(0, 6)

    for (let i = 0; i < rows.length; i++) {
      const occ = rows[i]
      const { trip } = occ
      const t = tokyoTrack(trip.track)
      const ry = 124 + i * 84
      c.fillStyle = i % 2 === 0 ? '#111419' : '#181d24'
      c.fillRect(10, ry, w - 20, 78)
      c.fillStyle = '#' + t.color.toString(16).padStart(6, '0')
      c.fillRect(18, ry + 10, 96, 58)
      label(c, String(t.number), 66, ry + 40, 40, t.color === 0x9acd32 || t.color === 0xf5c400 ? '#14171c' : '#ffffff', 840, 'center', 86)
      const svc = en
        ? `${trip.serviceEn}${trip.trainNumberEn ? ' ' + trip.trainNumberEn : ''}`
        : `${trip.service}${trip.trainNumber}`
      label(c, svc, 134, ry + 28, 30, serviceLedColor(trip), 760, 'left', 340)
      label(c, en ? t.lineEn : t.line, 134, ry + 60, 18, '#c8d0da', 560, 'left', 340)
      label(c, formatDepClock(trip.depSec), 560, ry + 40, 40, '#ffcf54', 800, 'center', 140)
      label(c, en ? trip.english : trip.destination, 650, ry + 40, 36, '#7cf28f', 760, 'left', 390)
      const st = trainState(t, data.time)
      const note =
        st.phase === 'stopped'
          ? en
            ? 'Boarding'
            : '停車中'
          : st.phase === 'approach'
            ? en
              ? 'Arriving'
              : 'まもなく到着'
            : `${trip.cars}${en ? ' cars' : '両'}`
      label(c, note, 1140, ry + 40, 26, st.phase === 'stopped' ? '#5effa0' : '#ffcf54', 700, 'center', 200)
    }
    drawScanlines(c, 10, 124, w - 20, h - 130, 5)
    c.restore()
    return
  }

  // Default: JR East Conventional Platform Island ATOS LED Board (Tracks 1-10)
  c.fillStyle = '#15181d'
  c.fillRect(0, 0, w, h)
  const [leftNum, rightNum] = data.face > 0 ? [data.tracks[0], data.tracks[1]] : [data.tracks[1], data.tracks[0]]
  const leftTrack = tokyoTrack(leftNum)
  const rightTrack = tokyoTrack(rightNum)

  // Header band with track numbers & line colors
  c.fillStyle = '#22262f'
  c.fillRect(0, 0, w, 78)
  c.fillStyle = '#008c45'
  c.fillRect(0, 0, w, 6)
  for (const [sideIdx, tr] of [leftTrack, rightTrack].entries()) {
    const bx = sideIdx === 0 ? 14 : w - 102
    c.fillStyle = '#' + tr.color.toString(16).padStart(6, '0')
    c.fillRect(bx, 14, 88, 56)
    const darkInk = tr.color === 0x9acd32 || tr.color === 0x00b2e5
    label(c, String(tr.number), bx + 44, 43, 44, darkInk ? '#14171c' : '#ffffff', 840, 'center', 78)
    const tx = sideIdx === 0 ? 116 : w - 116
    const align: CanvasTextAlign = sideIdx === 0 ? 'left' : 'right'
    label(c, tr.line, tx, 30, 26, '#ffffff', 760, align, 340)
    label(c, tr.lineEn, tx, 58, 18, '#cfd6de', 560, align, 340)
  }
  label(c, clock, w * 0.5, 42, 42, '#fff5c8', 800, 'center', 150)

  // Two side-by-side platform departure panels (3 rows each)
  for (const [sideIdx, tr] of [leftTrack, rightTrack].entries()) {
    const x0 = sideIdx === 0 ? 12 : w * 0.5 + 6
    const pw = w * 0.5 - 18
    const upcoming = nextTokyoDepartures(tr.number, data.time, 3)
    const state = trainState(tr, data.time)
    c.fillStyle = '#1c2028'
    c.fillRect(x0, 84, pw, 34)
    label(c, `${tr.number}番線  ${en ? 'Next Trains' : '発車時刻'}`, x0 + 12, 101, 20, '#dbe2ea', 680, 'left', pw - 24)
    for (let i = 0; i < 3; i++) {
      const occ = upcoming[i]
      const ry = 124 + i * 114
      c.fillStyle = i % 2 === 0 ? '#0f1216' : '#161a20'
      c.fillRect(x0, ry, pw, 106)
      if (!occ) continue
      const { trip } = occ
      const svc = en ? trip.serviceEn : trip.service
      label(c, svc, x0 + 12, ry + 34, 30, serviceLedColor(trip), 760, 'left', 176)
      label(c, formatDepClock(trip.depSec), x0 + 202, ry + 34, 36, '#ffcf54', 800, 'left', 112)
      label(c, en ? trip.english : trip.destination, x0 + 324, ry + 34, 32, '#7cf28f', 760, 'left', pw - 334)
      const status =
        i === 0 && state.phase === 'stopped'
          ? en
            ? `Boarding · ${trip.cars} Cars`
            : `ただいま停車中・${trip.cars}両編成`
          : i === 0 && state.phase === 'approach'
            ? en
              ? 'Train Approaching'
              : 'まもなく電車がまいります'
            : `${trip.cars}${en ? ' Cars' : '両編成'}`
      label(
        c,
        status,
        x0 + 12,
        ry + 80,
        24,
        i === 0 && state.phase !== 'away' ? '#5effa0' : '#ffb84d',
        680,
        'left',
        pw - 24,
      )
    }
    drawScanlines(c, x0, 124, pw, 342, 5)
  }
  c.restore()
}
