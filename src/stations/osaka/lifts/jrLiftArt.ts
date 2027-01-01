import * as T from 'three'
import { Batch, canvas, glow, label, onResetArt, random, solid, steel } from '../../../core/art.ts'
import { jrPbr } from '../station/jrPbrPalette.ts'
import { herbisPortal, herbisCabin } from './herbisPortal.ts'
import { herbisLift } from './herbisLiftLayout.ts'
import { liftFloor as title, type LiftRide } from '../../../core/lift.ts'
import type { Pos } from '../../../core/world.ts'
import { jrLifts, type JRLift } from './jrLiftLayout.ts'
import { westLifts, type WestLift } from './westLiftLayout.ts'
import { bridgeLifts, type BridgeLift } from './bridgeLiftLayout.ts'
import { transferLifts, seesWestHall, type TransferLift } from '../station/westTransferLayout.ts'
import { jrLiftCabin } from './jrLiftCabin.ts'
import { hallCalls, hallIndicator, liftFrame } from './liftLandingArt.ts'
import { southLiftArt } from './southLiftArt.ts'
import { southExpress } from '../districts/south/sunLayout.ts'
import { atriumLift } from './atriumLiftLayout.ts'
import { atriumLiftArt } from './atriumLiftArt.ts'
import { carillonLift } from './carillonLiftLayout.ts'
import { carillonLiftArt } from './carillonLiftArt.ts'
import { cinemaLift } from './cinemaLiftLayout.ts'
import { cinemaLiftArt } from './cinemaLiftArt.ts'
import { kitteLifts } from './kitteLiftLayout.ts'
import { kitteLiftArt } from './kitteLiftArt.ts'
import { linksLifts } from './linksLiftLayout.ts'
import { linksLiftArt } from './linksLiftArt.ts'
import { sanbangaiLift } from './sanbangaiLiftLayout.ts'
import { sanbangaiLiftArt } from './sanbangaiLiftArt.ts'
import { inogateLifts } from './inogateLiftLayout.ts'
import { inogateLiftArt } from './inogateLiftArt.ts'
import { ggoLifts } from './ggoLiftLayout.ts'
import { ggoLiftArt } from './ggoLiftArt.ts'
import { grandFrontLifts } from './grandFrontLiftLayout.ts'
import { grandFrontLiftArt } from './grandFrontLiftArt.ts'
import { umekitaNorthLifts } from './umekitaNorthLiftLayout.ts'
import { umekitaNorthLiftArt } from './umekitaNorthLiftArt.ts'
import { deptStoreLifts } from './deptStoreLiftLayout.ts'
import { deptStoreLiftArt } from './deptStoreLiftArt.ts'
import { terminalLifts } from './terminalLiftLayout.ts'
import { terminalLiftArt } from './terminalLiftArt.ts'
import { westCorridorLift } from '../station/skyCorridorLayout.ts'
import { westCorridorLiftArt } from '../station/skyCorridorArt.ts'
import { southGateBridgeLift } from './southGateBridgeLiftLayout.ts'
import { southGateBridgeLiftArt } from './southGateBridgeLiftArt.ts'
import { southGateLiftU } from './southGateLiftULayout.ts'
import { southGateLiftUArt } from './southGateLiftUArt.ts'
import { southLocalLift } from './southLocalLiftLayout.ts'
import { southLocalLiftArt } from './southLocalLiftArt.ts'
import { lucuaInteriorLifts } from './lucuaInteriorLiftsLayout.ts'
import { lucuaInteriorLiftsArt } from './lucuaInteriorLiftsArt.ts'
import { daimaruInteriorLifts } from './daimaruInteriorLiftsLayout.ts'
import { daimaruInteriorLiftsArt } from './daimaruInteriorLiftsArt.ts'
import { granviaExpressLift } from './granviaExpressLiftLayout.ts'
import { granviaExpressLiftArt } from './granviaExpressLiftArt.ts'
import { undergroundPublicLifts } from './undergroundPublicLiftLayout.ts'
import { undergroundPublicLiftArt } from './undergroundPublicLiftArt.ts'
import { eastLandmarkLifts } from './eastLandmarkLiftLayout.ts'
import { eastLandmarkLiftArt } from './eastLandmarkLiftArt.ts'
import {
  JR,
  JR_LINES,
  drawFloorCircle,
  drawPictogram,
  type JrLineCode,
} from '../signage/index.ts'

const ink = 0x23282b,
  trim = 0x9b9fa2,
  silver = 0xd0d1cf,
  ivory = 0xebe9e4
const pi = Math.PI
const sides = [-1, 1]
const jrLeaf = new T.BoxGeometry(0.5842, 2.198, 0.047)
const finishes = new Map<string, T.MeshStandardMaterial>()
const plaques = new Map<string, T.MeshBasicMaterial>()
onResetArt(() => {
  finishes.clear()
  plaques.clear()
})

// Separate banks author some identical stone and metal finishes. Compare
// complete stock material settings, including emissive colour and intensity.
function shareFinishes(roots: T.Object3D[]) {
  const seen = new Map<T.MeshStandardMaterial, T.MeshStandardMaterial>()
  function visit(object: T.Object3D) {
    if (!(object instanceof T.Mesh)) return
    const mat = object.material
    if (!(mat instanceof T.MeshStandardMaterial) || mat === steel || mat === solid ||
        mat.name || mat.transparent || mat.map || mat.type !== 'MeshStandardMaterial') return
    let finish = seen.get(mat)
    if (!finish) {
      if (mat.onBeforeCompile !== T.Material.prototype.onBeforeCompile ||
          mat.onBeforeRender !== T.Material.prototype.onBeforeRender ||
          Object.values(mat).some(value => value instanceof T.Texture)) return
      const key = JSON.stringify({ ...mat.toJSON(), uuid: undefined })
      finish = finishes.get(key) ?? mat
      finishes.set(key, finish)
      seen.set(mat, finish)
    }
    object.material = finish
  }
  for (const root of roots) root.traverse(visit)
}

function artwork() {
  const rng = random(231811)
  // Vertical brushed panels with the recessed sight glass, stainless
  // surround, ribbed lower kick plate and safety marks painted together.
  const metal = new T.MeshStandardMaterial({
    roughness: 0.318,
    metalness: 0.44,
    map: canvas(423, 1505, (c) => {
      const s = c.createLinearGradient(0, 0, 423, 0)
      for (const [p, col] of [
        [0, '#979c9e'],
        [0.17, '#d9d8cf'],
        [0.565, '#b8b9b6'],
        [0.97, '#a5a5a1'],
        [1, '#828384'],
      ] as const)
        s.addColorStop(p, col)
      c.fillStyle = s
      c.fillRect(0, 0, 423, 1505)
      for (let j = 0; j < 2808; j++) {
        c.fillStyle = rng() < 0.48 ? '#faf3ea24' : '#2a333718'
        c.fillRect(0, rng() * 1505, rng() * 423, 0.42 + rng() * 0.85)
      }
      for (let i = 0; i < 14; i++) {
        c.fillStyle = i % 2 ? '#686e70' : '#b2b4b8'
        c.fillRect(8, 1392 + i * 7, 407, 6)
      }
      for (const [x, color] of [
        [109, '#727b7c'],
        [113, '#f6f5e9'],
        [120, '#22272c'],
        [132, '#31414a'],
      ] as const) {
        c.fillStyle = color
        c.beginPath()
        c.roundRect(x, 203 + x - 109, 423 - 2 * x, 948 - (x - 109) * 2, 33)
        c.fill()
      }
      c.fillStyle = '#b6e3fa20'
      c.beginPath()
      c.moveTo(132, 433)
      c.lineTo(291, 277)
      c.lineTo(291, 512)
      c.lineTo(132, 688)
      c.fill()
      for (let j = 0; j < 6; j++) c.fillRect(145, 746 + 18 * j, 134, 7)
      c.fillStyle = '#fbce3a'
      c.fillRect(122, 1183, 178, 68)
      label(c, 'ドアに注意', 211, 1216, 31, '#16181a', 700, 'center', 163)
    }),
  })
  const symbol = new T.MeshBasicMaterial({
    map: canvas(192, 194, (c) => {
      c.fillStyle = '#1e3d72'
      c.fillRect(0, 0, 192, 194)
      c.strokeStyle = '#fff'
      c.lineWidth = 13
      c.beginPath()
      c.arc(69, 108, 47, 0.33, 4.152)
      c.stroke()
      c.beginPath()
      c.moveTo(75, 52)
      c.lineTo(80, 97)
      c.lineTo(127, 97)
      c.lineTo(148, 145)
      c.lineTo(171, 140)
      c.stroke()
      c.beginPath()
      c.moveTo(78, 73)
      c.lineTo(118, 73)
      c.stroke()
      c.fillStyle = '#fff'
      c.beginPath()
      c.arc(77, 27, 15, 0, 2 * pi)
      c.fill()
    }),
  })
  const notice = new T.MeshBasicMaterial({
    map: canvas(334, 578, (c) => {
      c.fillStyle = '#faf6ec'
      c.fillRect(0, 0, 334, 578)
      c.fillStyle = '#225088'
      c.fillRect(0, 0, 334, 84)
      label(c, '優先のお願い', 167, 42, 43, '#fff', 730, 'center', 302)
      c.fillStyle = '#24538d'
      for (const x of [87, 238]) {
        c.beginPath()
        c.arc(x, 157, 32, 0, pi * 2)
        c.fill()
        c.beginPath()
        c.roundRect(x - 42, 193, 84, 109, 20)
        c.fill()
        for (const d of sides) c.fillRect(x + d * 32 - 11, 268, 22, 91)
      }
      c.strokeStyle = '#24538d'
      c.lineWidth = 9
      c.beginPath()
      c.moveTo(31, 227)
      c.lineTo(21, 360)
      c.stroke()
      c.fillStyle = '#faf6ec'
      c.beginPath()
      c.arc(239, 231, 21, 0, 2 * pi)
      c.fill()
      label(c, 'おゆずりください', 167, 437, 39, '#152a3b', 710, 'center', 301)
      label(c, 'PRIORITY USE', 167, 516, 33, '#314964', 670, 'center', 308)
    }),
  })
  return { metal, symbol, notice }
}

function platformLegend(b: JRLift, y: number) {
  const n = b.platform,
    no = n === 11 ? '11' : n + '・' + (n + 1)
  const platforms = n === 11 ? 'Platform 11' : 'Platforms ' + n + ' & ' + (n + 1)
  const transfer = n === 1
  const upper = y === 6
  const jp = upper
    ? n === 1
      ? '御堂筋口・南口（乗継）'
      : '御堂筋口・南口'
    : no + ' 番のりば' + (n === 3 ? (y === 3 ? ' ・ 改札' : ' ／ 1・2番連絡通路') : '')
  const en = upper
    ? transfer
      ? 'Midosuji / South Gate · Transfer at M2'
      : 'Midosuji Gate / South Gate'
    : platforms + (n === 3 ? (y === 3 ? ' / Gates' : ' · Change at M2 for Loop Line') : '')
  return { jp, en, upper }
}

function plaque(b: JRLift | TransferLift | WestLift | BridgeLift, y: number) {
  const i = b.levels.indexOf(y) === 0 ? 1 : 0
  const { jp, en, upper } =
    'area' in b
      ? {
          jp: b.signs[i],
          en: b.stops[i].en,
          // Heading toward gates/exits uses JR exit yellow; heading toward train platforms uses dark JR signage.
          upper: b.area === 'west' ? i === 0 : i === 1,
        }
      : 'platform' in b
        ? platformLegend(b, y)
        : {
            jp: b.signs[i],
            en: b.stops[i].en,
            upper: i === 1,
          }
  const targetFloor = title(b.numbers[i])
  const lineCode: JrLineCode | undefined =
    'area' in b
      ? b.area === 'umekita'
        ? 'F'
        : b.platform === 1
          ? 'O'
          : b.platform === 3
            ? 'G'
            : 'A'
      : 'platform' in b
        ? b.platform === 1
          ? 'O'
          : b.platform === 3
            ? 'G'
            : 'A'
        : b.ref === 'AC'
          ? 'F'
          : undefined
  const key = JSON.stringify([jp, en, upper, targetFloor, upper ? undefined : lineCode])
  const existing = plaques.get(key)
  if (existing) return existing
  const material = new T.MeshBasicMaterial({
    toneMapped: false,
    map: canvas(906, 155, (c) => {
      const bg = upper ? JR.exitBg : JR.darkBg,
        fg = upper ? JR.exitInk : JR.darkInk
      c.fillStyle = bg
      c.fillRect(0, 0, 906, 155)
      drawPictogram(c, 66, 78, 96, 'elevator', fg, bg)
      let x = 132
      drawFloorCircle(c, x + 40, 78, 76, targetFloor, fg, bg)
      x += 96
      if (lineCode && !upper) {
        c.fillStyle = JR_LINES[lineCode].bg
        c.fillRect(0, 0, 18, 155)
      }
      const avail = 886 - x
      label(c, jp, x, 51, 48, fg, 760, 'left', avail)
      label(c, en, x, 112, 32, upper ? '#24272e' : JR.darkMuted, 560, 'left', avail)
    }),
  })
  plaques.set(key, material)
  return material
}

const jrFrame = liftFrame(0.592, 2.221, 0.124)

function herbisIndicator(initial: string) {
  const map = canvas(252, 94, () => {})
  const material = new T.MeshBasicMaterial({ map })
  material.userData.reactive = 0.8
  const c = map.image.getContext('2d')!
  let last = ''
  function draw(floor: string, arrow: number) {
    const text = floor + (arrow > 0 ? ' ↑' : arrow < 0 ? ' ↓' : '')
    if (text === last) return
    last = text
    c.fillStyle = '#171d20'
    c.fillRect(0, 0, 252, 94)
    label(c, text, 126, 49, 68, '#ffb956', 690, 'center', 227)
    map.needsUpdate = true
  }
  draw(initial, 0)
  return { material, draw }
}

function portal(
  scene: T.Scene,
  lift: JRLift | TransferLift | WestLift | BridgeLift,
  index: number,
  finish: ReturnType<typeof artwork>,
  led: T.MeshBasicMaterial,
) {
  const g = new T.Group()
  const { shaft, levels } = lift
  const w = shaft.width * 0.5,
    d = shaft.depth * 0.5,
    y = levels[index]
  const h =
    y === 12
      ? 5.35
      : y === 6
        ? levels.includes(12)
          ? 5.22
          : 3.658
        : y === 3
          ? 2.636
          : y === -12
            ? 4.62
            : levels[index + 1] === 3
              ? 2.82
              : 4.051
  g.name = 'JR lift ' + lift.ref + ' ' + y
  g.position.set(lift.x, y, lift.z)
  g.rotation.y = shaft.yaw + (shaft.sides[index] === 1 ? 0 : pi)
  scene.add(g)
  const b = new Batch(g)
  const platform = y === 6,
    dark = platform ? 0x424b51 : 0x776f65
  const mast = plaque(lift, y)
  // Side walls and the unserved face close the complete shaft on this
  // floor. Only the docked, signed face has sliding doors.
  b.block(0, h * 0.5, -d + 0.047, w * 2, h, 0.091, platform ? 0xbcc4c6 : ivory, steel)
  b.block(0, h - 0.061, 0, w * 2, 0.114, d * 2, silver, steel)
  for (const s of sides) {
    const x = s * (w - 0.038)
    b.block(x, h * 0.5, 0, 0.075, h, d * 2 - 0.049, platform ? 0x98a4aa : 0xe3dfd7, steel)
    for (let k = -2; k <= 2; k++) b.block(x, h * 0.5, k * 0.596, 0.083, h - 0.084, 0.014, dark, steel)
    for (const level of [0.132, 2.31, h - 0.121]) b.block(x, level, 0, 0.09, 0.082, 2 * d, ink, steel)
    b.wall(s * (w + 0.019), 1.619, 0.229, 0.474, 0.814, s * pi * 0.5, finish.notice)
    b.wall(s * (w + 0.021), 2.441, 0, 2.466, 0.37, s * pi * 0.5, mast)
    b.block(s * (w - 0.022), h * 0.5, d - 0.057, 0.053, h - 0.041, 0.104, trim, steel)
    b.block(s * 0.923, 1.166, d - 0.036, 0.641, 2.328, 0.072, platform ? 0x606870 : 0xb8b4aa, steel)
    b.block(s * 0.985, 0.098, d + 0.006, 0.548, 0.171, 0.068, dark, steel)
    b.block(s * 1.178, 1.164, d + 0.008, 0.041, 2.086, 0.023, 0xffffee, glow)
  }
  b.block(0, (h + 2.235) / 2, d - 0.054, w * 2, h - 2.235, 0.107, dark, steel)
  jrFrame(b, d, led)
  // Leave the directional glass below the JR sign even at the low M2 soffit.
  b.block(0, 2.487, d + 0.006, 2.478, 0.276, 0.067, ink, steel)
  b.wall(0, 2.487, d + 0.046, 2.441, 0.252, 0, mast)
  b.wall(-0.936, 1.723, d + 0.011, 0.387, 0.387, 0, finish.symbol)
  b.wall(-0.934, 1.032, d + 0.011, 0.409, 0.706, 0, finish.notice)
  hallCalls(b, 0.944, d, levels, y)
  b.block(0.944, 1.762, d + 0.014, 0.405, 0.171, 0.046, ink, steel)
  b.wall(0.944, 1.762, d + 0.043, 0.372, 0.139, 0, led)
  if (h > 3) {
    b.block(0, 2.931, d - 0.06, w * 2, 0.502, 0.111, 0x535962, steel)
    b.block(0, 3.207, d - 0.024, w * 2, 0.048, 0.091, 0xdfeff7, glow)
    for (let k = -4; k <= 4; k++)
      b.block(0, 2.937 + 0.047 * k, d - 0.006, w * 2 - 0.095, 0.025, 0.03, trim, steel)
  }
  // On 3F Bridge Gate paid concourse (y=12), extend the shaft cleanly up to the
  // ceiling beams (y=17.25..17.35) with non-coplanar metallic horizontal fascia
  // and top ceiling-collar trim (and an extra collar just under B11's y=16.85 soffit).
  if (y === 12) {
    b.block(0, 4.22, 0, w * 2 + 0.05, 0.072, d * 2 + 0.05, trim, steel)
    b.block(0, 4.165, 0, w * 2 + 0.036, 0.03, d * 2 + 0.036, ink, steel)
    b.block(0, 4.275, 0, w * 2 + 0.036, 0.03, d * 2 + 0.036, ink, steel)
    const collarY = lift.z < -42 ? 4.74 : 5.12
    b.block(0, collarY, 0, w * 2 + 0.08, 0.24, d * 2 + 0.08, 0x3b4249, steel)
    b.block(0, collarY - 0.145, 0, w * 2 + 0.06, 0.042, d * 2 + 0.06, silver, steel)
  }
  b.block(0, 0.144, -d + 0.041, w * 2, 0.233, 0.129, ink, steel)
  b.wall(0, 1.698, -d - 0.014, 0.492, 0.863, pi, finish.notice)
  // Ribbed threshold with the warning dots outside the sliding leaves.
  const v = d + shaft.approach
  b.block(0, 0.021, v, 1.616, 0.029, 0.44, 0xede730, jrPbr().tactilePbr)
  for (let i = -9; i <= 9; i++)
    for (let j = -2; j <= 2; j++) b.block(i * 0.083, 0.043, v + 0.078 * j, 0.031, 0.017, 0.031, 0xffff51, jrPbr().tactilePbr)
  for (const u of [-0.12, -0.06, 0, 0.06, 0.12])
    b.block(u, 0.018, d + shaft.approach / 2, 0.033, 0.022, shaft.approach - 0.41, 0xfffe42, jrPbr().tactilePbr)
  b.finish()
  const doors = sides.map((s) => {
    const door = new T.Mesh(jrLeaf, finish.metal)
    door.position.set(0.292 * s, 1.118, d - 0.058)
    door.userData.slideClosedX = 0.292 * s
    door.userData.slideOpenX = 0.873 * s
    g.add(door)
    return door
  })
  return {
    g,
    y,
    slide: (open: number) => {
      const q = 0.292 + 0.581 * open
      doors[0].position.x = -q
      doors[1].position.x = q
    },
  }
}

function throughLifts(scene: T.Scene) {
  const finish = artwork()
  const jr = jrLiftCabin(),
    ent = jrLiftCabin(herbisCabin)
  // Start the two independent prefabs in their own wells, not superimposed
  // at the world origin before their first ride.
  for (const [car, bank] of [[jr.group, jrLifts[0]], [ent.group, herbisLift]] as const) {
    car.visible = false
    car.position.set(bank.x, bank.levels[0], bank.z)
    car.rotation.y = bank.shaft.yaw
    scene.add(car)
  }
  const banks = [...jrLifts, ...westLifts, ...bridgeLifts, ...transferLifts, herbisLift].map((lift) => {
    const stops = lift.numbers.map(title)
    const led = lift === herbisLift ? herbisIndicator(stops[0]) : hallIndicator(stops[0], true)
    const levels = lift.levels.map((y, i) =>
      lift.ref !== '6-71'
        ? portal(scene, lift, i, finish, led.material)
        : { y, ...herbisPortal(scene, lift, i, led.material) },
    )
    return { lift, led, stops, levels, cabin: lift === herbisLift ? ent : jr }
  })
  return (p: Pos, ride?: LiftRide) => {
    jr.group.visible = ent.group.visible = false
    for (const { lift, led, stops, levels, cabin } of banks) {
      const car = cabin.group
      const active = ride?.lift === lift ? ride : undefined
      const range = Math.hypot(p.x - lift.x, p.z - lift.z)
      const docked = active && (active.y === active.from || active.y === active.to)
      let anyVisible = false
      for (const { g, y, slide } of levels) {
        g.visible =
          lift === herbisLift
            ? y < 0
              ? p.y < 0 && range < 90
              : p.y > -5.95 && range < 245
            : range < 76 && (Math.abs(p.y - y) < 4.95 || (y === 0 && range < 40 && seesWestHall(p)))
        if (g.visible) anyVisible = true
        slide(docked && active.y === y ? active.open : 0)
      }
      if (!active) {
        if (anyVisible) {
          let best = 0
          for (let i = 1; i < lift.levels.length; i++) {
            if (Math.abs(lift.levels[i] - p.y) < Math.abs(lift.levels[best] - p.y)) best = i
          }
          led.draw(stops[best], 0)
        }
        continue
      }
      const end = active.y === active.from ? active.from : active.to
      const side = lift.shaft.sides[lift.levels.indexOf(end)]
      const motion = active.moving ? (active.to > active.from ? 1 : -1) : 0
      const floorText = title(active.floor)
      led.draw(floorText, motion)
      car.visible = true
      car.rotation.y = lift.shaft.yaw
      car.position.set(lift.x, active.y, lift.z)
      const subtitle: readonly [string, string] | undefined =
        'area' in lift && lift.area === 'umekita' && floorText === 'B2'
          ? ['地下ホーム', 'Underground Platforms']
          : undefined
      cabin.set(
        side,
        docked ? active.open : 0,
        floorText,
        stops[lift.levels.indexOf(active.to)],
        motion,
        stops,
        subtitle,
      )
    }
  }
}

export function stationLifts(scene: T.Scene) {
  const first = scene.children.length
  const express = southLiftArt(scene),
    compact = throughLifts(scene),
    observation = atriumLiftArt(scene),
    midoSide = carillonLiftArt(scene),
    cinema = cinemaLiftArt(scene),
    kitte = kitteLiftArt(scene),
    links = linksLiftArt(scene),
    sanbangai = sanbangaiLiftArt(scene),
    inogate = inogateLiftArt(scene),
    ggo = ggoLiftArt(scene),
    grandFront = grandFrontLiftArt(scene),
    umekitaNorth = umekitaNorthLiftArt(scene),
    deptStore = deptStoreLiftArt(scene),
    terminal = terminalLiftArt(scene),
    westCorridor = westCorridorLiftArt(scene),
    southGateBridge = southGateBridgeLiftArt(scene),
    southGatePlaza = southGateLiftUArt(scene),
    southLocal = southLocalLiftArt(scene),
    lucuaInterior = lucuaInteriorLiftsArt(scene),
    daimaruInterior = daimaruInteriorLiftsArt(scene),
    granviaExpress = granviaExpressLiftArt(scene),
    undergroundPublic = undergroundPublicLiftArt(scene),
    eastLandmarks = eastLandmarkLiftArt(scene)
  shareFinishes(scene.children.slice(first))
  return (time: number, p: Pos, ride?: LiftRide) => {
    express(time, p, ride?.lift === southExpress ? ride : undefined)
    compact(p, ride)
    observation(time, p, ride?.lift === atriumLift ? ride : undefined)
    midoSide(time, p, ride?.lift === carillonLift ? ride : undefined)
    cinema(time, p, ride?.lift === cinemaLift ? ride : undefined)
    kitte(time, p, ride && (kitteLifts as readonly unknown[]).includes(ride.lift) ? ride : undefined)
    links(time, p, ride && (linksLifts as readonly unknown[]).includes(ride.lift) ? ride : undefined)
    sanbangai(time, p, ride?.lift === sanbangaiLift ? ride : undefined)
    inogate(time, p, ride && (inogateLifts as readonly unknown[]).includes(ride.lift) ? ride : undefined)
    ggo(time, p, ride && (ggoLifts as readonly unknown[]).includes(ride.lift) ? ride : undefined)
    grandFront(time, p, ride && (grandFrontLifts as readonly unknown[]).includes(ride.lift) ? ride : undefined)
    umekitaNorth(time, p, ride && (umekitaNorthLifts as readonly unknown[]).includes(ride.lift) ? ride : undefined)
    deptStore(time, p, ride && (deptStoreLifts as readonly unknown[]).includes(ride.lift) ? ride : undefined)
    terminal(time, p, ride && (terminalLifts as readonly unknown[]).includes(ride.lift) ? ride : undefined)
    westCorridor(time, p, ride?.lift === westCorridorLift ? ride : undefined)
    southGateBridge(time, p, ride?.lift === southGateBridgeLift ? ride : undefined)
    southGatePlaza(time, p, ride?.lift === southGateLiftU ? ride : undefined)
    southLocal(time, p, ride?.lift === southLocalLift ? ride : undefined)
    lucuaInterior(time, p, ride && (lucuaInteriorLifts as readonly unknown[]).includes(ride.lift) ? ride : undefined)
    daimaruInterior(time, p, ride && (daimaruInteriorLifts as readonly unknown[]).includes(ride.lift) ? ride : undefined)
    granviaExpress(time, p, ride?.lift === granviaExpressLift ? ride : undefined)
    undergroundPublic(
      time,
      p,
      ride && (undergroundPublicLifts as readonly unknown[]).includes(ride.lift) ? ride : undefined,
    )
    eastLandmarks(
      time,
      p,
      ride && (eastLandmarkLifts as readonly unknown[]).includes(ride.lift) ? ride : undefined,
    )
  }
}
