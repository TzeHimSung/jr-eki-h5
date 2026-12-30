import * as T from 'three'
import { Batch, canvas, contact, dark, glass, glow, label, solid, steel, steelGray, warm } from '../../../core/art.ts'
import { context2D } from '../../../core/canvas.ts'
import type { Pos } from '../../../core/world.ts'
import { windowGlass, wood } from '../districts/interiors/interiorArt.ts'
import { clockText, localMinutes } from '../rail/rail.ts'
import { signMaterial, umedaFaceMaterial } from '../signage/index.ts'
import {
  BUS_CENTER_BOUNDS,
  busBenchNorth,
  busBenchSouth,
  busCenterDoors,
  busCenterNorthDoor,
  busCounterX,
  busDrinkZ,
  busEastWallX,
  busMachineFrontX,
  busMachineZs,
} from './busTicketCenterLayout.ts'
import { drinkDisplay } from './drinkDisplay.ts'
import { automaticDoor } from './publicDoor.ts'
import { servicePanel } from './serviceScreens.ts'

const pi = Math.PI
const halfPi = pi / 2
const charcoal = 0x2a3038
const busBlue = 0x0f5396
const champagne = 0xb5a48a
const warmStone = 0xe5e0d4
const oak = 0xa97d50
const ivory = 0xf2eee4

type BusRun = {
  readonly min: number
  readonly bay: string
  readonly serviceJp: string
  readonly serviceEn: string
  readonly destJp: string
  readonly destEn: string
}

// Representative West Japan JR Bus departures from Osaka Station JR Highway Bus Terminal.
const BUS_SCHEDULE: readonly BusRun[] = [
  { min: 18 * 60 + 20, bay: '1', serviceJp: '有馬エクスプレス', serviceEn: 'Arima Express', destJp: '有馬温泉', destEn: 'Arima Onsen' },
  { min: 18 * 60 + 30, bay: '3', serviceJp: '阿波エクスプレス', serviceEn: 'Awa Express', destJp: '徳島駅', destEn: 'Tokushima' },
  { min: 18 * 60 + 40, bay: '2', serviceJp: '高松エクスプレス', serviceEn: 'Takamatsu Exp.', destJp: '高松駅', destEn: 'Takamatsu' },
  { min: 18 * 60 + 50, bay: '5', serviceJp: '中国ハイウェイ', serviceEn: 'Chugoku Hwy', destJp: '津山駅', destEn: 'Tsuyama' },
  { min: 19 * 60 + 0, bay: '4', serviceJp: '北陸道昼特急', serviceEn: 'Hokuriku Exp.', destJp: '金沢駅', destEn: 'Kanazawa' },
  { min: 19 * 60 + 15, bay: '6', serviceJp: 'グラン昼特急', serviceEn: 'Gran Express', destJp: '広島駅', destEn: 'Hiroshima' },
  { min: 19 * 60 + 30, bay: '2', serviceJp: '松山エクスプレス', serviceEn: 'Matsuyama Exp.', destJp: '松山駅', destEn: 'Matsuyama' },
  { min: 20 * 60 + 0, bay: '1', serviceJp: '有馬エクスプレス', serviceEn: 'Arima Express', destJp: '有馬温泉', destEn: 'Arima Onsen' },
  { min: 21 * 60 + 10, bay: '1', serviceJp: 'グランドリーム', serviceEn: 'Gran Dream', destJp: '東京・バスタ新宿', destEn: 'Tokyo / Shinjuku' },
  { min: 21 * 60 + 40, bay: '4', serviceJp: '青春エコドリーム', serviceEn: 'Seishun Dream', destJp: '東京駅日本橋口', destEn: 'Tokyo Station' },
  { min: 22 * 60 + 10, bay: '3', serviceJp: '北陸ドリーム', serviceEn: 'Hokuriku Dream', destJp: '金沢・富山', destEn: 'Kanazawa / Toyama' },
  { min: 22 * 60 + 40, bay: '1', serviceJp: 'グランドリーム', serviceEn: 'Gran Dream', destJp: '東京駅・新宿', destEn: 'Tokyo / Shinjuku' },
  { min: 7 * 60 + 0, bay: '1', serviceJp: 'グラン昼特急', serviceEn: 'Gran Daytime', destJp: 'バスタ新宿・東京', destEn: 'Shinjuku / Tokyo' },
  { min: 8 * 60 + 10, bay: '4', serviceJp: '北陸道グラン昼特急', serviceEn: 'Hokuriku Gran', destJp: '金沢駅', destEn: 'Kanazawa' },
  { min: 9 * 60 + 30, bay: '1', serviceJp: '有馬エクスプレス', serviceEn: 'Arima Express', destJp: '有馬温泉', destEn: 'Arima Onsen' },
  { min: 12 * 60 + 0, bay: '2', serviceJp: '高松エクスプレス', serviceEn: 'Takamatsu Exp.', destJp: '高松駅', destEn: 'Takamatsu' },
  { min: 15 * 60 + 10, bay: '3', serviceJp: '阿波エクスプレス', serviceEn: 'Awa Express', destJp: '徳島駅', destEn: 'Tokushima' },
  { min: 17 * 60 + 30, bay: '1', serviceJp: '有馬エクスプレス', serviceEn: 'Arima Express', destJp: '有馬温泉', destEn: 'Arima Onsen' },
]

function busDepartureBoard() {
  const W = 512,
    H = 176
  const map = canvas(W, H, () => {})
  map.generateMipmaps = false
  map.minFilter = T.LinearFilter
  map.anisotropy = 1
  const c = context2D(map.image)
  const material = new T.MeshBasicMaterial({ map, toneMapped: false, name: 'JR Highway Bus departures LED' })
  material.userData.reactive = 0.8

  let lastStamp = -1
  function draw(time: number) {
    const stamp = Math.floor(time / 10)
    if (stamp === lastStamp) return
    lastStamp = stamp
    const en = stamp % 2 === 1
    const minute = localMinutes(time)
    c.fillStyle = '#0d141c'
    c.fillRect(0, 0, W, H)
    // Header band
    c.fillStyle = '#0f5396'
    c.fillRect(0, 0, W, 30)
    c.fillStyle = '#5bb8ff'
    c.fillRect(0, 29, W, 2)
    label(
      c,
      en ? 'JR HIGHWAY BUS DEPARTURES' : 'JR 高速バス発車案内',
      12,
      15,
      16,
      '#ffffff',
      760,
      'left',
      380,
    )
    label(c, clockText(time), W - 12, 15, 17, '#ffe788', 780, 'right', 90)

    // Pick next 4 upcoming departures relative to simulated clock
    const upcoming = BUS_SCHEDULE.map((r) => {
      let delta = r.min - minute
      if (delta < -2) delta += 1440
      return { r, delta }
    })
      .sort((a, b) => a.delta - b.delta)
      .slice(0, 4)

    for (const [i, { r, delta }] of upcoming.entries()) {
      const y0 = 34 + i * 34
      c.fillStyle = i % 2 === 0 ? '#131d28' : '#182433'
      c.fillRect(4, y0, W - 8, 31)
      const hh = String(Math.floor(r.min / 60)).padStart(2, '0')
      const mm = String(r.min % 60).padStart(2, '0')
      // Bay badge
      c.fillStyle = '#1c6ab5'
      c.fillRect(8, y0 + 4, 42, 23)
      label(c, en ? `B${r.bay}` : `${r.bay}番`, 29, y0 + 16, 14, '#ffffff', 780, 'center', 38)
      // Departure time
      label(c, `${hh}:${mm}`, 86, y0 + 16, 16, '#ffe478', 780, 'center', 60)
      // Service & destination
      label(c, en ? r.serviceEn : r.serviceJp, 124, y0 + 16, 14, '#bce2ff', 680, 'left', 142)
      label(c, en ? r.destEn : r.destJp, 272, y0 + 16, 15, '#ffffff', 740, 'left', 144)
      // Status pill
      const boarding = delta <= 5
      const gateOpen = delta > 5 && delta <= 15
      const pillBg = boarding ? '#1e8a52' : gateOpen ? '#b66c14' : '#25394d'
      const statusText = boarding
        ? en
          ? 'Boarding'
          : '乗車中'
        : gateOpen
          ? en
            ? 'Gate Open'
            : '改札中'
          : en
            ? 'On Time'
            : '定刻'
      c.fillStyle = pillBg
      c.fillRect(W - 86, y0 + 5, 76, 21)
      label(c, statusText, W - 48, y0 + 16, 12, '#ffffff', 720, 'center', 70)
    }
    map.needsUpdate = true
  }
  draw(0)
  return { material, draw }
}

function busDrinkMaterial() {
  return signMaterial(
    'jr-bus-center-drink-vendor',
    0.88,
    1.16,
    (c, w, h) => {
      c.fillStyle = '#1b4776'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#0f5396'
      c.fillRect(0, 0, w, h * 0.14)
      label(c, 'DRINKS', w * 0.5, h * 0.072, h * 0.08, '#ffffff', 780, 'center', w * 0.84)
      drinkDisplay(c, w * 0.05, h * 0.16, w * 0.9, h * 0.78, 1)
    },
    { pxPerMeter: 360, maxW: 384, maxH: 512, name: 'JR Bus Waiting Room drink vendor', theme: 'bus' },
  )
}

function busMachineHeader() {
  return signMaterial(
    'jr-bus-ticket-machine-header',
    0.62,
    0.22,
    (c, w, h) => {
      c.fillStyle = '#0f5396'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#5bb8ff'
      c.fillRect(0, h - 5, w, 5)
      label(c, '高速バス自動券売機', w * 0.5, h * 0.36, h * 0.34, '#ffffff', 760, 'center', w * 0.9)
      label(c, 'Highway Bus Tickets · IC', w * 0.5, h * 0.74, h * 0.22, '#cfe8ff', 600, 'center', w * 0.9)
    },
    { pxPerMeter: 320, maxW: 256, maxH: 96, name: 'JR Bus ticket machine header', theme: 'bus' },
  )
}

function counterWindowHeader() {
  return signMaterial(
    'jr-bus-counter-header',
    3.6,
    0.38,
    (c, w, h) => {
      c.fillStyle = '#0f5396'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#ffd56a'
      c.fillRect(0, h - 5, w, 5)
      label(c, 'きっぷうりば  ·  JR Highway Bus Counter', w * 0.38, h * 0.48, h * 0.41, '#ffffff', 760, 'center', w * 0.69)
      c.fillStyle = '#5bb8ff66'
      c.fillRect(w * 0.76, h * 0.18, 2, h * 0.6)
      label(c, '07:00–21:30', w * 0.88, h * 0.48, h * 0.36, '#ffe588', 740, 'center', w * 0.2)
    },
    { pxPerMeter: 220, maxW: 768, maxH: 96, name: 'JR Bus staffed counter header', theme: 'bus' },
  )
}

function windowNumberPlaque(n: number) {
  return signMaterial(
    `jr-bus-counter-win-${n}`,
    0.36,
    0.22,
    (c, w, h) => {
      c.fillStyle = '#153b66'
      c.fillRect(0, 0, w, h)
      label(c, `窓口 ${n}`, w * 0.5, h * 0.52, h * 0.56, '#ffffff', 760, 'center', w * 0.86)
    },
    { pxPerMeter: 260, maxW: 128, maxH: 80, name: `JR Bus window ${n}`, theme: 'bus' },
  )
}

function buildShell(b: Batch) {
  const { x0, x1, z0, z1, height: H } = BUS_CENTER_BOUNDS
  const cx = (x0 + x1) / 2
  const cz = (z0 + z1) / 2
  const W = x1 - x0
  const D = z1 - z0
  const doorL = busCenterNorthDoor.x - busCenterNorthDoor.width / 2
  const doorR = busCenterNorthDoor.x + busCenterNorthDoor.width / 2

  // Interior warm limestone tile floor (strictly above gallery y=0) + dark entry walk-off mats
  b.block((busCounterX + busEastWallX) / 2, 0.015, cz, busEastWallX - busCounterX, 0.014, D - 0.38, warmStone, solid)
  for (const dz of [-1, 1]) {
    b.block(busCenterNorthDoor.x, 0.023, cz + dz * (D / 2 - 0.55), 2.18, 0.008, 0.86, 0x3b4046, solid)
  }

  // Interior acoustic white ceiling + pale oak slats + twin linear recessed warm LED coves
  const ceilW = busEastWallX - busCounterX - 0.06
  const ceilCx = (busCounterX + busEastWallX) / 2
  b.block(ceilCx, 3.68, cz, ceilW, 0.08, D - 0.42, ivory, solid)
  for (let x = busCounterX + 0.35; x < busEastWallX - 0.25; x += 0.46) {
    b.block(x, 3.59, cz, 0.065, 0.09, D - 0.56, oak, wood)
  }
  for (const lz of [-80.95, -78.75]) {
    b.block(ceilCx, 3.57, lz, ceilW - 0.5, 0.055, 0.16, charcoal, steel)
    b.block(ceilCx, 3.535, lz, ceilW - 0.62, 0.018, 0.09, 0xfff7e4, glow)
  }

  // Exterior architectural fascia crown (HOLLOW perimeter framing y∈[3.18, 4.00] + thin roof cap
  // at y=3.92 so the interior stays completely open up to the y=3.68 acoustic ceiling & oak slats!)
  b.block(cx, 3.59, z0 + 0.1, W, 0.82, 0.2, charcoal, steel)
  b.block(cx, 3.59, z1 - 0.1, W, 0.82, 0.2, charcoal, steel)
  b.block(x0 + 0.1, 3.59, cz, 0.2, 0.82, D - 0.42, charcoal, steel)
  b.block(x1 - 0.1, 3.59, cz, 0.2, 0.82, D - 0.42, charcoal, steel)
  b.block(cx, H + 0.01, cz, W + 0.08, 0.05, D + 0.08, champagne, steel)
  b.block(cx, 3.92, cz, W - 0.44, 0.12, D - 0.44, 0x565c62, solid)

  // Illuminated JR Highway Bus Ticket Center & Waiting Room signs on BOTH north (bus bays) & south (1F concourse)
  const mainSign = umedaFaceMaterial(
    {
      jp: 'JR 高速バスチケットセンター',
      en: 'JR Highway Bus Ticket Center',
      badges: ['JR'],
      icons: ['ticket', 'bus'],
    },
    9.4,
    0.7,
    'bus',
    'JR Highway Bus Ticket Center fascia',
  )
  const loungeSign = umedaFaceMaterial(
    {
      jp: '待合室 · きっぷうりば',
      en: 'Waiting Room · 06:15–23:50',
      icons: ['bus'],
      align: 'center',
    },
    6.2,
    0.7,
    'bus',
    'JR Highway Bus Waiting Room fascia',
  )
  for (const s of [-1, 1]) {
    const faceZ = s < 0 ? z0 - 0.014 : z1 + 0.014
    const yaw = s < 0 ? pi : 0
    b.wall(-111.1, 3.59, faceZ, 9.4, 0.7, yaw, mainSign)
    b.wall(-102.9, 3.59, faceZ, 6.2, 0.7, yaw, loungeSign)
    // Continuous warm soffit downlight strip under north & south canopies
    b.block(cx, 3.165, s < 0 ? z0 + 0.08 : z1 - 0.08, W - 0.24, 0.028, 0.1, warm, glow)
  }

  // East solid end wall (warm stone inside, architectural stone + champagne pilasters + directional sign outside)
  const eastW = x1 - busEastWallX
  b.block((busEastWallX + x1) / 2, 1.59, cz, eastW, 3.18, D - 0.04, 0xd8d3c7, solid)
  b.block(x1 - 0.01, 0.14, cz, 0.04, 0.28, D - 0.04, charcoal, steel)
  for (const ez of [z0 + 0.18, z1 - 0.18]) {
    b.block(x1 + 0.01, 1.59, ez, 0.06, 3.18, 0.16, champagne, steel)
  }
  const eastReturnSign = umedaFaceMaterial(
    {
      jp: 'JR 高速バス待合室',
      en: 'Bus Waiting Room / Tickets',
      badges: ['JR'],
      icons: ['bus'],
      arrow: 'left',
    },
    3.1,
    0.62,
    'bus',
    'JR Bus Center east return',
  )
  b.wall(x1 + 0.016, 2.52, cz, 3.1, 0.62, halfPi, eastReturnSign)

  // North & south full-height storefront glazing flanking the automatic doors.
  // Fixed glazing sits 9 cm inside the outer automatic sliding door track so sliding leaves never coplanar-clip.
  const wallRuns: readonly [number, number][] = [
    [busCounterX, doorL],
    [doorR, busEastWallX],
  ]
  for (const s of [-1, 1]) {
    const gz = s < 0 ? z0 + 0.15 : z1 - 0.15
    // Transom glass above automatic sliding door (door track top is y=2.521)
    b.block(busCenterNorthDoor.x, 2.86, gz, busCenterNorthDoor.width, 0.62, 0.024, 0xc7e0e6, windowGlass)
    b.block(busCenterNorthDoor.x, 2.55, gz, busCenterNorthDoor.width + 0.12, 0.06, 0.12, charcoal, steel)
    for (const [xa, xb] of wallRuns) {
      const span = xb - xa
      const mx = (xa + xb) / 2
      b.block(mx, 0.08, gz, span, 0.16, 0.12, charcoal, steel)
      b.block(mx, 3.14, gz, span, 0.08, 0.12, charcoal, steel)
      b.block(mx, 1.63, gz, span - 0.04, 2.94, 0.024, 0xc7e0e6, windowGlass)
      // Subtle blue safety decal band at eye/waist height
      b.block(mx, 1.06, gz, span - 0.08, 0.042, 0.032, busBlue, solid)
      const bays = Math.max(1, Math.round(span / 1.68))
      for (let i = 0; i <= bays; i++) {
        const mxPos = xa + (i / bays) * span
        b.block(mxPos, 1.61, gz, i === 0 || i === bays ? 0.11 : 0.055, 3.14, 0.12, charcoal, steel)
      }
    }
  }
}

function buildTicketOffice(b: Batch) {
  const { x0, z0, z1 } = BUS_CENTER_BOUNDS
  const cz = (z0 + z1) / 2
  const D = z1 - z0
  const officeW = busCounterX - x0

  // West solid wall, office interior floor/ceiling, warm back wall & soft light
  b.block(x0 + 0.12, 1.59, cz, 0.24, 3.18, D - 0.04, 0xd8d3c7, solid)
  b.block(x0 + 0.01, 0.14, cz, 0.04, 0.28, D - 0.04, charcoal, steel)
  for (const ez of [z0 + 0.18, z1 - 0.18]) {
    b.block(x0 - 0.01, 1.59, ez, 0.06, 3.18, 0.16, champagne, steel)
  }
  const westSign = umedaFaceMaterial(
    {
      jp: 'JR 高速バス',
      en: 'JR Highway Bus',
      badges: ['JR'],
      icons: ['bus'],
      align: 'center',
    },
    3.1,
    0.62,
    'bus',
    'JR Bus Center west return',
  )
  b.wall(x0 - 0.016, 2.52, cz, 3.1, 0.62, -halfPi, westSign)

  // Office floor, rear cabinet wall & overhead fluorescent strip visible behind counter glass
  b.block((x0 + 0.24 + busCounterX) / 2, 0.015, cz, officeW - 0.28, 0.014, D - 0.36, 0x7a7f84, solid)
  b.block((x0 + 0.24 + busCounterX) / 2, 3.46, cz, officeW - 0.28, 0.08, D - 0.36, ivory, solid)
  b.block((x0 + 0.24 + busCounterX) / 2, 3.39, cz, officeW - 0.8, 0.03, 0.38, 0xfff8e6, glow)
  // Rear office credenza & lockers along x0+0.48
  b.block(x0 + 0.56, 0.95, cz, 0.56, 1.88, D - 0.72, 0xced3d6, steel)
  b.block(x0 + 0.86, 1.15, cz, 0.04, 1.48, D - 1.1, 0xe8edf0, solid)

  // North & south office exterior walls: slate lower dado + softly glazed upper window into ticket office
  for (const s of [-1, 1]) {
    const wz = s < 0 ? z0 + 0.1 : z1 - 0.1
    const mx = (x0 + busCounterX) / 2
    b.block(mx, 0.54, wz, officeW, 1.08, 0.18, 0x454d54, steel)
    b.block(mx, 2.12, wz, officeW - 0.24, 2.08, 0.028, 0x99b8c4, windowGlass)
    b.block(mx, 1.1, wz, officeW, 0.06, 0.19, champagne, steel)
    b.block(mx, 3.14, wz, officeW, 0.08, 0.19, charcoal, steel)
    for (let i = 0; i <= 2; i++) {
      b.block(x0 + 0.12 + (i / 2) * (officeW - 0.18), 1.61, wz, 0.09, 3.14, 0.19, charcoal, steel)
    }
  }

  // East-facing 3-window staffed JR Highway Bus ticket counter (facing +X at x = busCounterX)
  b.block(busCounterX - 0.32, 0.43, cz, 0.62, 0.86, D - 0.4, 0x434b54, solid)
  b.block(busCounterX - 0.01, 0.1, cz, 0.05, 0.18, D - 0.42, charcoal, steel)
  // Warm ivory counter ledge
  b.block(busCounterX - 0.28, 0.885, cz, 0.72, 0.055, D - 0.38, ivory, solid)
  b.block(busCounterX - 0.36, 0.84, cz, 0.68, 0.03, D - 0.42, oak, wood)
  // Glazed upper counter partition (y∈[0.91, 2.16]) + 3 window bays + acoustic grilles + POS terminals
  const winZs = [-80.95, -79.85, -78.75] as const
  for (const [idx, wz] of winZs.entries()) {
    // Protective counter glass with speak-through cutout band
    b.block(busCounterX - 0.08, 1.54, wz, 0.024, 1.24, 1.02, 0xcbe3ea, windowGlass)
    // Speak-through stainless acoustic ring
    b.block(busCounterX - 0.06, 1.38, wz, 0.028, 0.16, 0.16, steelGray, steel)
    // Cash & ticket tray on ledge
    b.block(busCounterX - 0.06, 0.922, wz, 0.2, 0.016, 0.28, 0x1e4c7a, solid)
    // Staff POS monitor behind glass
    b.block(busCounterX - 0.5, 1.13, wz + 0.24, 0.06, 0.3, 0.42, 0x20262d, steel)
    b.block(busCounterX - 0.46, 1.13, wz + 0.24, 0.016, 0.24, 0.36, 0x5ea6d8, glow)
    // Window number plaque on header rail
    b.wall(busCounterX + 0.015, 2.07, wz, 0.36, 0.22, halfPi, windowNumberPlaque(idx + 1))
  }
  // Vertical counter mullions between windows
  for (const mz of [-81.55, -80.4, -79.3, -78.15]) {
    b.block(busCounterX - 0.06, 1.54, mz, 0.08, 1.28, 0.07, charcoal, steel)
  }
  // Upper fascia wall above counter (y∈[2.16, 3.62]) + backlit counter header
  b.block(busCounterX - 0.1, 2.9, cz, 0.2, 1.48, D - 0.4, 0xdedad0, solid)
  b.block(busCounterX - 0.02, 2.18, cz, 0.12, 0.05, D - 0.42, warm, glow)
  b.wall(busCounterX + 0.012, 2.34, cz, 3.6, 0.38, halfPi, counterWindowHeader())
}

function buildLoungeAndMachines(b: Batch, depBoardMat: T.Material) {
  const cz = (BUS_CENTER_BOUNDS.z0 + BUS_CENTER_BOUNDS.z1) / 2

  // 1. Live JR Highway Bus Departure LED mounted above staffed counter (facing east across lounge)
  b.block(busCounterX + 0.04, 3.06, cz, 0.1, 0.9, 2.92, 0x1d2228, steel)
  b.wall(busCounterX + 0.096, 3.06, cz, 2.82, 0.84, halfPi, depBoardMat)

  // 2. Second double-sided live JR Highway Bus Departure LED centered cleanly inside one north window bay
  // (bay 2: x∈[-106.224, -104.568]) so zero vertical mullion splits the text and waiting guests read it too.
  const bay2X = -105.396
  b.block(bay2X, 2.52, BUS_CENTER_BOUNDS.z0 + 0.34, 1.56, 0.62, 0.1, 0x1d2228, steel)
  b.wall(bay2X, 2.52, BUS_CENTER_BOUNDS.z0 + 0.284, 1.48, 0.54, pi, depBoardMat)
  b.wall(bay2X, 2.52, BUS_CENTER_BOUNDS.z0 + 0.396, 1.48, 0.54, 0, depBoardMat)
  for (const dx of [-0.54, 0.54]) {
    b.pipe(bay2X + dx, 2.83, BUS_CENTER_BOUNDS.z0 + 0.34, bay2X + dx, 3.62, BUS_CENTER_BOUNDS.z0 + 0.34, 0.028, steelGray, steel)
  }

  // 3. Comfortable waiting benches (2 x 4-seat benches along north & south glazing, inset legs for legroom)
  for (const [bench, facingSouth] of [
    [busBenchNorth, true],
    [busBenchSouth, false],
  ] as const) {
    const bx = (bench.x0 + bench.x1) / 2
    const bz = (bench.z0 + bench.z1) / 2
    const bw = bench.x1 - bench.x0
    const backOffset = facingSouth ? -0.22 : 0.22
    // Sculpted oak seat deck + backrest
    b.block(bx, 0.435, bz, bw - 0.06, 0.065, 0.48, oak, wood)
    b.block(bx, 0.72, bz + backOffset, bw - 0.06, 0.36, 0.055, oak, wood)
    // Recessed charcoal steel underframe & legs (clear of calves/shoes)
    b.block(bx, 0.36, bz + backOffset * 0.35, bw - 0.36, 0.075, 0.26, charcoal, steel)
    for (const lx of [bench.x0 + 0.32, bx, bench.x1 - 0.32]) {
      b.block(lx, 0.18, bz + backOffset * 0.35, 0.09, 0.36, 0.28, charcoal, steel)
    }
    // Stainless steel armrests at ends & midpoints
    for (const ax of [bench.x0 + 0.08, bx, bench.x1 - 0.08]) {
      b.block(ax, 0.59, bz + backOffset * 0.15, 0.045, 0.04, 0.42, steelGray, steel)
      b.block(ax, 0.51, bz + backOffset * 0.6, 0.04, 0.18, 0.05, steelGray, steel)
    }
    contact(b, bx, 0.024, bz, bw + 0.35, 0.78)
  }

  // 4. East equipment bay: 2 Automatic JR Bus Ticket Vending Machines + 1 Beverage Vending Machine
  const machX = (busMachineFrontX + busEastWallX) / 2 // -99.96
  const machHeader = busMachineHeader()
  for (const mz of busMachineZs) {
    b.block(machX, 0.94, mz, 0.68, 1.88, 0.74, 0xd4d9dc, steel)
    // Deep JR Bus blue top header canopy + crisp header graphic
    b.block(machX, 1.78, mz, 0.7, 0.26, 0.76, busBlue, steel)
    b.wall(machX - 0.358, 1.78, mz, 0.62, 0.22, -halfPi, machHeader)
    // Recessed screen bezel & live servicePanel('busTicket') with automatic protective glass
    b.block(busMachineFrontX + 0.015, 1.32, mz, 0.02, 0.34, 0.44, dark, steel)
    servicePanel(b, 'busTicket', busMachineFrontX - 0.002, 1.32, mz, 0.36, 0.275, -halfPi)
    // IC card pad & ticket dispenser recess
    b.block(busMachineFrontX - 0.006, 1.0, mz + 0.18, 0.03, 0.13, 0.14, 0x164f8a, solid)
    b.block(busMachineFrontX + 0.01, 0.76, mz, 0.04, 0.16, 0.38, 0x20262c, steel)
    b.block(machX, 0.08, mz, 0.68, 0.16, 0.74, charcoal, steel)
    contact(b, machX, 0.024, mz, 0.92, 0.96)
  }

  // Beverage vending machine south of ticket machines (display showcase on +Z side, ICOCA reader column on -Z side)
  const drinkMat = busDrinkMaterial()
  b.block(machX, 0.96, busDrinkZ, 0.68, 1.92, 1.06, 0x224c78, steel)
  b.wall(machX - 0.346, 1.24, busDrinkZ + 0.1, 0.68, 1.16, -halfPi, drinkMat)
  b.block(machX - 0.356, 1.24, busDrinkZ + 0.1, 0.012, 1.18, 0.7, 0xd4e8ee, glass)
  // Dedicated ICOCA contactless reader column cleanly clear of the drink showcase glass
  b.block(busMachineFrontX + 0.014, 1.08, busDrinkZ - 0.38, 0.02, 0.16, 0.2, dark, steel)
  servicePanel(b, 'reader', busMachineFrontX - 0.002, 1.08, busDrinkZ - 0.38, 0.15, 0.11, -halfPi)
  // Dispensing bin
  b.block(machX - 0.33, 0.34, busDrinkZ, 0.04, 0.26, 0.76, 0x1a2026, steel)
  contact(b, machX, 0.024, busDrinkZ, 0.96, 1.28)

  // Compact timetable & highway bus brochure rack at south-east corner
  b.block(-99.96, 0.72, -78.1, 0.34, 1.4, 0.42, charcoal, steel)
  for (const py of [0.58, 0.86, 1.14]) {
    b.block(-100.12, py, -78.1, 0.05, 0.2, 0.34, 0xf2f0e6, solid)
  }
}

export function busTicketCenterArt(scene: T.Scene) {
  const root = new T.Group()
  root.name = 'JR Highway Bus Ticket Center'
  scene.add(root)

  const depBoard = busDepartureBoard()
  const b = new Batch(root)
  buildShell(b)
  buildTicketOffice(b)
  buildLoungeAndMachines(b, depBoard.material)
  b.finish(125)

  const doors = busCenterDoors.map((spec) => automaticDoor(root, spec))
  const cx = (BUS_CENTER_BOUNDS.x0 + BUS_CENTER_BOUNDS.x1) / 2
  const cz = (BUS_CENTER_BOUNDS.z0 + BUS_CENTER_BOUNDS.z1) / 2

  return (time: number, p: Pos) => {
    const dist = Math.hypot(p.x - cx, p.z - cz)
    root.visible = p.y >= -2 && p.y <= 14 && dist < 145
    if (!root.visible) return
    for (const tick of doors) tick(p)
    if (dist < 48 && p.y <= 7) depBoard.draw(time)
  }
}
