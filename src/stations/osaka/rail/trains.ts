import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { Batch, canvas, glass, glow, label, random, solid, steel, type Color } from '../../../core/art.ts'
import { contains, onRamp, type Pos } from '../../../core/world.ts'
import { carriages } from './carriages.ts'
import { approachPortals, overheadLine, signalLateralOffset, signalPortalX, umekitaMedian } from './overheadLine.ts'
import { areas, ramps } from '../layout.ts'
import { boardingMarks, numberAtlas } from './platformMarkers.ts'
import { gateNotice } from './loopDetails.ts'
import { bindGates, type bindCars } from './railMotion.ts'
import { betweenRails, distantDecks, ribbon, sectionAtX, viaductWidth } from './railSurfaces.ts'
import {
  barrierExtent,
  carLength,
  clockText,
  doorCenters,
  headlightEnd,
  nextDepartures,
  ropePosts,
  nearestOnTrack,
  trackAt,
  tracks,
  trainState,
  type Track,
  type TrainState,
} from './rail.ts'
import { drawLedGrid, drawPictogram, signMaterial } from '../signage/index.ts'

const dark = 0x212b33
const aluminum = 0xb3c0c4
const porcelain = 0xe1e4df
const yellow = 0xffbc2f

function ballast() {
  const rand = random(733)
  const map = canvas(512, 512, (c) => {
    c.fillStyle = '#524e4d'
    c.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 21600; i++) {
      const x = rand() * 512
      const y = rand() * 512
      const w = rand() * 7 + 2
      c.fillStyle = ['#716e66', '#4f4845', '#7b7871', '#3b3936', '#5e5652'][i % 5]
      c.beginPath()
      c.moveTo(x - w / 2, y)
      c.lineTo(x, y - 0.7 * w)
      c.lineTo(x + w, y - 2)
      c.lineTo(x + 0.5 * w, y + 0.5 * w)
      c.fill()
      c.fillStyle = '#24262a'
      c.fillRect(x, y + 0.4 * w, w / 2, 1)
    }
  })
  map.wrapS = T.RepeatWrapping
  return new T.MeshStandardMaterial({ map, roughness: 0.98 })
}

function platformStrip() {
  const rand = random(103)
  const map = canvas(1024, 512, (c) => {
    c.fillStyle = '#838483'
    c.fillRect(0, 0, 1024, 512)
    for (let i = 0; i < 4; i++) {
      c.fillStyle = i % 2 ? '#c6c5bc' : '#c9cbc5'
      c.fillRect(i * 256 + 2, 0, 252, 512)
    }
    c.fillStyle = '#ecebe3'
    c.fillRect(0, 16, 1024, 29)
    c.fillStyle = '#a34a38'
    c.fillRect(0, 49, 1024, 46)
    for (let i = 0; i < 14500; i++) {
      c.fillStyle = i % 2 ? '#29252227' : '#ffffff40'
      c.fillRect(rand() * 1024, rand() * 512, rand() * 4, 2)
    }
    c.fillStyle = '#ede9d6'
    c.fillRect(0, 279, 1024, 34)
    for (let i = 0; i < 6; i++) {
      const x = (i * 1024) / 6
      c.fillStyle = '#ffbd26'
      c.fillRect(x + 1, 321, 168, 187)
      for (let j = 0; j < 20; j++) {
        const X = x + 18 + (j % 5) * 34
        const Y = 342 + Math.floor(j / 5) * 35
        for (const [dy, color] of [
          [3, '#b87618'],
          [-2, '#ffe184'],
          [0, '#ffd44d'],
        ] as const) {
          c.fillStyle = color
          c.beginPath()
          c.arc(X, Y + dy, 8.5, 0, 2 * Math.PI)
          c.fill()
        }
      }
      c.fillStyle = '#af721e'
      c.fillRect(x + 6, 481, 158, 13)
      c.fillStyle = '#ffe07b'
      c.fillRect(x + 6, 478, 158, 11)
    }
  })
  map.wrapS = T.RepeatWrapping
  map.anisotropy = 8
  return new T.MeshStandardMaterial({ map, roughness: 0.79 })
}

// Author in track coordinates, but batch in world X/Z. Stretch long rails
// between adjacent samples instead of rotating the whole railway around zero.
class TrackBatch extends Batch {
  track: Track
  constructor(parent: T.Group, track: Track) {
    super(parent)
    this.track = track
  }

  override block(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: Color,
    m?: T.Material,
    ry = 0,
    rx = 0,
    rz = 0,
    geo?: T.BufferGeometry,
  ) {
    if (w > 2 && !ry && !rx && !rz && !geo) {
      const end = x + w / 2
      let start = x - w / 2
      let a = trackAt(this.track, start, z)
      while (start < end - 0.0001) {
        let step = Math.min(end - start, this.track.y < 0 ? 6 : 28)
        let b = trackAt(this.track, start + step, z)
        // Straight approaches need only a handful of members. On curves
        // shorten the chord until its midpoint is within 18 mm of the arc.
        while (step > 3) {
          const mid = trackAt(this.track, start + step / 2, z)
          if (Math.hypot(mid.x - (a.x + b.x) / 2, mid.z - (a.z + b.z) / 2) < 0.018) break
          step /= 2
          b = mid
        }
        const yaw = Math.atan2(a.z - b.z, b.x - a.x)
        const length = Math.hypot(b.x - a.x, a.z - b.z)
        const overlap = 0.002 + d * Math.abs(b.yaw - a.yaw)
        super.block((a.x + b.x) / 2, y, (a.z + b.z) / 2, length + overlap, h, d, color, m, yaw)
        start += step
        a = b
      }
    } else {
      const p = trackAt(this.track, x, z)
      super.block(p.x, y, p.z, w, h, d, color, m, p.yaw + ry, rx, rz, geo)
    }
  }
}

// The linked girders carry the line outside the station envelope. No opaque
// tube on the open-air approaches, no slab across the station's stair wells.
// Pale, weathered twin plate girders above the crossing to Hankyu.
// All members follow the curved southern edge, outside track 1.
function crossingGirder(b: Batch, x: number, z: number, yaw: number, length: number) {
  const cream = 0xd2c9b3,
    rust = 0x865442,
    edge = 0xbcb29b
  const bay = (
    u: number,
    y: number,
    v: number,
    w: number,
    h: number,
    d: number,
    ink: number,
    m: T.Material = steel,
  ) => {
    b.block(
      x + u * Math.cos(yaw) + v * Math.sin(yaw),
      y,
      z - u * Math.sin(yaw) + v * Math.cos(yaw),
      w,
      h,
      d,
      ink,
      m,
      yaw,
    )
  }
  const l = length + 0.022
  bay(0, 4.683, 0.175, l, 1.283, 0.231, cream, solid)
  for (const h of [4.034, 5.337]) {
    bay(0, h, 0.244, l, 0.116, 0.589, edge)
    bay(0, h + 0.054, 0.494, l, 0.035, 0.126, cream)
  }
  bay(0, 5.874, 0.106, l, 0.916, 0.143, cream, solid)
  bay(0, 6.338, 0.113, l, 0.06, 0.211, edge)
  bay(0, 5.252, 0.357, l, 0.073, 0.121, 0x5a504a)
  const weather = random(119 + x)
  for (const side of [-1, 1]) {
    const u = side * length * 0.25
    bay(u, 4.686, 0.411, 0.136, 1.215, 0.287, edge)
    bay(u, 4.677, 0.53, 0.18, 1.19, 0.084, cream)
    bay(u, 5.862, 0.188, 0.058, 0.851, 0.07, edge)
    for (let i = 0; i < 7; i++) {
      bay(u, 4.157 + i * 0.172, 0.579, 0.046, 0.046, 0.022, i % 3 ? edge : rust)
      const drip = weather() * 0.497 + 0.071
      const offset = (weather() - 0.5) * 0.66
      bay(
        u + offset,
        5.235 - drip / 2,
        0.293,
        weather() * 0.035 + 0.009,
        drip,
        0.004,
        i % 3 ? 0xbba48a : 0xa8886b,
        solid,
      )
    }
    bay(u, 4.24, 0.446, 0.303, 0.104, 0.344, 0x89827a)
    bay(u + 0.044, 5.481, 0.182, 0.008, 0.172, 0.014, rust)
  }
}

function viaduct(scene: T.Scene) {
  const group = new T.Group()
  group.name = 'jr-viaduct'
  approachPortals(group)
  scene.add(group)
  const detail = new T.Group()
  group.add(
    detail,
    new T.Mesh(distantDecks(), new T.MeshStandardMaterial({ color: 0x525c62, flatShading: true })),
  )
  const b = new Batch(detail)
  for (const [start, end] of [
    [-600, -196],
    [116, 600],
  ]) {
    for (let x = start; x < end; x += 4) {
      const a = viaductWidth(x),
        c = viaductWidth(x + 4)
      const z = (a.north + a.south + c.north + c.south) * 0.25
      const span = (a.south + c.south - a.north - c.north) * 0.5
      b.block(x + 2, 4.28, z, 4, 0.15, span, 0x555f63)
      if ((x - start) % 8 === 0) {
        b.block(x + 2, 4.12, z, 0.24, 0.25, span, 0x374349, steel)
        b.block(x + 2, 3.98, z, 0.64, 0.06, span, 0x718084, steel)
        for (let u = -span / 2 + 4; u < span / 2 - 2; u += 7.5) {
          b.block(x + 2.42, 4.062, z + u, 0.29, 0.136, 2.44, 0x202c33)
          b.block(x + 2.42, 3.99, z + u, 0.23, 0.03, 2.26, 0xffebcd, glow)
        }
      }
      for (const side of ['north', 'south'] as const) {
        const sign = side === 'south' ? 1 : -1
        const center = (a[side] + c[side]) / 2
        const length = Math.hypot(4, a[side] - c[side])
        const yaw = Math.atan2(a[side] - c[side], 4)
        if (side === 'south' && x >= 152 && x < 204) {
          crossingGirder(b, x + 2, center, yaw, length)
          continue
        }
        b.block(x + 2, 4.68, center, length + 0.012, 1.43, 0.35, 0x757f82, steel, yaw)
        for (const y of [4, 4.93, 5.4]) {
          b.block(x + 2, y, center, length + 0.012, 0.093, 0.55, 0xa6afb0, steel, yaw)
        }
        b.block(x + 2, 4.61, center + sign * 0.19, 0.152, 1.33, 0.18, 0x44535a, steel, yaw)
        b.block(x + 2, 5.814, center, 0.102, 0.93, 0.091, 0x879194, steel, yaw)
        for (const y of [5.7, 6.23]) b.block(x + 2, y, center, length, 0.053, 0.063, aluminum, steel, yaw)
        for (const y of [4.22, 4.37])
          b.block(x + 2, y, center + sign * 0.267, length, 0.061, 0.051, 0x303c42, steel, yaw)
        // Acoustic noise-barrier parapet panels & maintenance rail flanking the station approaches.
        if ((x >= -320 && x < -196) || (x >= 116 && x < 280)) {
          b.block(x + 2, 5.96, center + sign * 0.095, length - 0.14, 0.92, 0.066, 0x9aa3a8, steel, yaw)
          b.block(x + 2, 6.475, center + sign * 0.075, length + 0.01, 0.082, 0.155, 0x5c666c, steel, yaw)
          b.block(x + 2, 6.62, center - sign * 0.145, length, 0.044, 0.044, 0xc4cccf, steel, yaw)
        }
      }
    }
  }
  b.finish()
  return { group, detail }
}

type SignalAspect = 'R' | 'Y' | 'G'

const signalLensOff: Record<SignalAspect, T.Color> = {
  G: new T.Color(0x0a1c14),
  Y: new T.Color(0x1f1908),
  R: new T.Color(0x1f0b0b),
}
const signalLensOn: Record<SignalAspect, T.Color> = {
  G: new T.Color(0.16, 2.35, 0.8),
  Y: new T.Color(2.4, 1.85, 0.14),
  R: new T.Color(2.4, 0.22, 0.16),
}
const signalPlaqueOrder = [
  ...tracks.map((t) => `${t.number}出`),
  ...tracks.map((t) => `${t.number}場`),
]

function signalPlaqueAtlas() {
  // 5 x 6 grid = 30 plaques on 1024 x 768 (4:3, worldW=1.60, worldH=1.20 -> 0% aspect error).
  return signMaterial(
    'jr-signal-plaques-atlas',
    1.6,
    1.2,
    (c, w, h) => {
      c.fillStyle = '#181c20'
      c.fillRect(0, 0, w, h)
      const cols = 5,
        rows = 6
      const cw = w / cols,
        ch = h / rows
      for (let i = 0; i < signalPlaqueOrder.length; i++) {
        const col = i % cols
        const row = Math.floor(i / cols)
        const x0 = col * cw
        const y0 = row * ch
        const code = signalPlaqueOrder[i]
        const isDeparture = code.endsWith('出')
        c.fillStyle = '#f6f5ee'
        c.fillRect(x0 + 6, y0 + 6, cw - 12, ch - 12)
        c.strokeStyle = isDeparture ? '#181c20' : '#005e9c'
        c.lineWidth = 6
        c.strokeRect(x0 + 10, y0 + 10, cw - 20, ch - 20)
        label(c, code, x0 + cw * 0.5, y0 + ch * 0.53, ch * 0.58, '#14161a', 840, 'center', cw - 28)
      }
    },
    {
      pxPerMeter: 640,
      maxW: 1024,
      maxH: 768,
      name: 'JR West rail signal ID plaques',
      theme: 'jrWhite',
      texts: signalPlaqueOrder,
      role: 'jr-rail-signal-plaque',
    },
  )
}

function kmPostAtlas() {
  const labels = ['0.0', '556.3', '556.4', '556.5']
  return signMaterial(
    'jr-trackbed-km-posts',
    0.8,
    0.4,
    (c, w, h) => {
      c.fillStyle = '#f6f5ef'
      c.fillRect(0, 0, w, h)
      const cw = w / 2,
        ch = h / 2
      for (let i = 0; i < labels.length; i++) {
        const x0 = (i % 2) * cw
        const y0 = Math.floor(i / 2) * ch
        c.fillStyle = '#f6f5ef'
        c.fillRect(x0 + 4, y0 + 4, cw - 8, ch - 8)
        c.strokeStyle = '#181b20'
        c.lineWidth = 6
        c.strokeRect(x0 + 8, y0 + 8, cw - 16, ch - 16)
        label(c, labels[i], x0 + cw * 0.5, y0 + ch * 0.46, ch * 0.44, '#14161a', 840, 'center', cw - 26)
        label(c, 'km', x0 + cw * 0.5, y0 + ch * 0.8, ch * 0.22, '#3a4046', 700, 'center')
      }
    },
    {
      pxPerMeter: 640,
      maxW: 512,
      maxH: 256,
      name: 'JR West trackbed km posts',
      theme: 'jrWhite',
      texts: labels,
      role: 'jr-km-post',
    },
  )
}

function resolveSignalAspect(
  t: Track,
  state: TrainState,
  time: number,
  kind: 'departure' | 'home',
  signalDist: number,
): SignalAspect {
  const halfConsist = (state.activeTrip.cars * carLength) * 0.5
  const until = state.departure - time
  if (kind === 'departure') {
    if (state.phase === 'stopped') {
      if (until > 18) return 'R'
      if (until > 10) return 'Y'
      return 'G'
    }
    if (state.phase === 'depart') {
      const lead = Math.abs(state.offset) + halfConsist
      if (lead < signalDist) return 'G'
      if (lead < signalDist + halfConsist * 2 + 160) return 'R'
      return 'Y'
    }
    if (state.phase === 'approach') return 'Y'
    return 'G'
  }
  // Home / Approach signal (場内信号機)
  if (state.phase === 'stopped') return 'R'
  if (state.phase === 'approach') {
    const noseDist = Math.abs(state.offset) - halfConsist
    return noseDist <= signalDist ? 'R' : 'Y'
  }
  if (state.phase === 'depart') {
    return Math.abs(state.offset) < halfConsist + 95 ? 'R' : 'Y'
  }
  return 'G'
}

function railSignals(scene: T.Scene) {
  const plaqueMat = signalPlaqueAtlas()
  const lensGeo = new T.CylinderGeometry(0.5, 0.5, 1, 14)
  const lensMat = new T.MeshBasicMaterial({ color: 0xffffff, toneMapped: false })
  const hoodGeo = new T.CylinderGeometry(0.5, 0.5, 1, 14, 1, true, 0, Math.PI)
  const hoodMat = new T.MeshStandardMaterial({ color: 0x161b20, roughness: 0.42, metalness: 0.48, side: T.DoubleSide })

  type SignalSlot = {
    readonly track: Track
    readonly kind: 'departure' | 'home'
    readonly dist: number
    readonly lensIdx: readonly [g: number, y: number, r: number]
    readonly pilotIdx: number
    last?: SignalAspect
  }

  function buildLayer(name: string, underground: boolean) {
    const group = new T.Group()
    group.name = name
    group.position.y = underground ? -12 : 6
    scene.add(group)
    const b = new Batch(group)
    const plaqueGeos: T.BufferGeometry[] = []
    const lensMatrices: T.Matrix4[] = []
    const slots: SignalSlot[] = []
    const obj = new T.Object3D()

    const addPlaque = (
      plaqueIndex: number,
      wx: number,
      wy: number,
      wz: number,
      pw: number,
      ph: number,
      rotY: number,
    ) => {
      const g = new T.PlaneGeometry(pw, ph)
      const col = plaqueIndex % 5
      const row = Math.floor(plaqueIndex / 5)
      const uv = g.attributes.uv
      for (let i = 0; i < uv.count; i++) {
        const u = (col + 0.02 + uv.getX(i) * 0.96) / 5
        const v = (5 - row + 0.02 + uv.getY(i) * 0.96) / 6
        uv.setXY(i, u, v)
      }
      plaqueGeos.push(g.rotateY(rotY).translate(wx, wy, wz))
    }

    const pushLens = (wx: number, wy: number, wz: number, diam: number, yaw: number) => {
      const idx = lensMatrices.length
      obj.position.set(wx, wy, wz)
      obj.rotation.set(0, yaw, Math.PI / 2, 'YXZ')
      obj.scale.set(diam, 0.032, diam)
      obj.updateMatrix()
      lensMatrices.push(obj.matrix.clone())
      return idx
    }

    for (const [trackIdx, t] of tracks.entries()) {
      if ((t.y < 0) !== underground) continue
      for (const end of ['west', 'east'] as const) {
        const isDeparture = (end === 'east' && t.direction > 0) || (end === 'west' && t.direction < 0)
        const kind: 'departure' | 'home' = isDeparture ? 'departure' : 'home'
        const plaqueIndex = (isDeparture ? 0 : tracks.length) + trackIdx

        // Facing direction along track tangent (+1 = East/+s, -1 = West/-s).
        // Stub-end Umekita 22/23 west-end signals face East (+1) toward platform behind buffer stops.
        const faceSign: 1 | -1 =
          underground && (t.number === 22 || t.number === 23) && end === 'west'
            ? 1
            : end === 'west'
              ? isDeparture
                ? 1
                : -1
              : isDeparture
                ? -1
                : 1

        const lat = signalLateralOffset(t)
        let sPos: number
        let baseX: number
        let baseZ: number
        let yaw: number
        if (underground) {
          sPos = end === 'west' ? t.start - 4.5 : t.end + 4.5
          const p = trackAt(t, sPos, lat)
          baseX = p.x
          baseZ = p.z
          yaw = p.yaw
        } else {
          const px = signalPortalX(t.number, end)
          const sec = sectionAtX(t, px)
          sPos = sec.along
          const p = trackAt(t, sec.along, 0)
          baseX = px
          baseZ = sec.z + lat
          yaw = p.yaw
        }

        const cos = Math.cos(yaw),
          sin = Math.sin(yaw)
        const toWorld = (alongOff: number, crossOff: number) => [
          baseX + alongOff * cos + crossOff * sin,
          baseZ - alongOff * sin + crossOff * cos,
        ] as const

        const headY = underground ? 3.44 : 5.26
        const headH = underground ? 0.84 : 1.06
        const headD = underground ? 0.34 : 0.42
        const backH = underground ? 0.94 : 1.2
        const backD = underground ? 0.44 : 0.56
        const lensStep = underground ? 0.22 : 0.29
        const lensDiam = underground ? 0.145 : 0.195
        const housingShift = underground ? 0 : faceSign * 0.21

        // Mounting hardware: underground wall/ceiling cantilever or elevated gantry clamp bolts.
        if (underground) {
          const wallAnchor = trackAt(t, sPos, -t.side * 1.82)
          const [mx, mz] = toWorld(0, 0)
          b.pipe(wallAnchor.x, headY + 0.14, wallAnchor.z, mx, headY + 0.14, mz, 0.068, 0x363e45, steel, true)
          b.pipe(wallAnchor.x, headY - 0.18, wallAnchor.z, mx, headY - 0.18, mz, 0.056, 0x363e45, steel, true)
          b.pipe(mx, headY + headH * 0.5, mz, mx, 4.4, mz, 0.054, 0x454e56, steel, true)
        } else {
          for (const dy of [-0.34, 0.34]) {
            const [bx, bz] = toWorld(faceSign * 0.075, 0)
            b.block(bx, headY + dy, bz, 0.08, 0.08, 0.34, 0x475158, steel, yaw)
          }
        }

        // Matte-black signal housing + ovalized target backplate with crisp white edge border.
        const [hx, hz] = toWorld(housingShift, 0)
        b.block(hx, headY, hz, 0.24, headH, headD, 0x1e2328, steel, yaw)
        const [bx, bz] = toWorld(housingShift + faceSign * 0.138, 0)
        b.block(bx, headY, bz, 0.026, backH + 0.04, backD + 0.04, 0xeaece7, solid, yaw)
        const [fx, fz] = toWorld(housingShift + faceSign * 0.156, 0)
        b.block(fx, headY, fz, 0.024, backH - 0.03, backD - 0.03, 0x161a1e, steel, yaw)

        // 3 vertical JR West LED aspects (TOP = Green, MIDDLE = Yellow, BOTTOM = Red) + matte-black hoods.
        const aspectYs = [headY + lensStep, headY, headY - lensStep] as const
        const idxs: number[] = []
        for (const ay of aspectYs) {
          const [lx, lz] = toWorld(housingShift + faceSign * 0.18, 0)
          idxs.push(pushLens(lx, ay, lz, lensDiam, yaw))
          // Deep matte-black open tubular optical visor hood arching over the top of each LED lens.
          const [vx, vz] = toWorld(housingShift + faceSign * 0.28, 0)
          b.block(
            vx,
            ay,
            vz,
            lensDiam * 1.18,
            0.22,
            lensDiam * 1.18,
            0xffffff,
            hoodMat,
            yaw,
            0,
            Math.PI / 2,
            hoodGeo,
          )
        }
        // Subtle rear pilot indicator lamp on back of housing so home signals show live state from platform ends.
        const [rx, rz] = toWorld(housingShift - faceSign * 0.135, 0)
        const pilotIdx = pushLens(rx, headY, rz, underground ? 0.075 : 0.095, yaw)

        // Crisp white/black JR West signal ID plaque ("1出", "2出", ..., "24場") on both faces.
        const plaqueY = underground ? 4.02 : 4.48
        const plaqueW = underground ? 0.34 : 0.42
        const plaqueH = underground ? 0.21 : 0.26
        const pCenterAlong = underground ? 0 : 0
        const [pcx, pcz] = toWorld(pCenterAlong, 0)
        b.block(pcx, plaqueY, pcz, 0.06, plaqueH + 0.03, plaqueW + 0.03, 0x22272c, steel, yaw)
        for (const sideDir of [-1, 1]) {
          const [px, pz] = toWorld(pCenterAlong + sideDir * 0.044, 0)
          addPlaque(plaqueIndex, px, plaqueY, pz, plaqueW, plaqueH, yaw + (sideDir * Math.PI) / 2)
        }

        slots.push({
          track: t,
          kind,
          dist: Math.abs(sPos),
          lensIdx: [idxs[0], idxs[1], idxs[2]],
          pilotIdx,
        })
      }
    }

    b.finish()
    if (plaqueGeos.length) {
      const plaqueMesh = new T.Mesh(mergeGeometries(plaqueGeos), plaqueMat)
      plaqueMesh.name = name + '-plaques'
      group.add(plaqueMesh)
    }
    const lenses = new T.InstancedMesh(lensGeo, lensMat, lensMatrices.length)
    lenses.name = name + '-lenses'
    lenses.frustumCulled = false
    for (let i = 0; i < lensMatrices.length; i++) {
      lenses.setMatrixAt(i, lensMatrices[i])
      lenses.setColorAt(i, signalLensOff.R)
    }
    lenses.instanceMatrix.needsUpdate = true
    if (lenses.instanceColor) lenses.instanceColor.needsUpdate = true
    group.add(lenses)

    const update = (time: number, visible: boolean) => {
      group.visible = visible
      if (!visible) return
      let dirty = false
      for (const slot of slots) {
        const state = trainState(slot.track, time)
        const aspect = resolveSignalAspect(slot.track, state, time, slot.kind, slot.dist)
        if (slot.last === aspect) continue
        slot.last = aspect
        const [gIdx, yIdx, rIdx] = slot.lensIdx
        lenses.setColorAt(gIdx, aspect === 'G' ? signalLensOn.G : signalLensOff.G)
        lenses.setColorAt(yIdx, aspect === 'Y' ? signalLensOn.Y : signalLensOff.Y)
        lenses.setColorAt(rIdx, aspect === 'R' ? signalLensOn.R : signalLensOff.R)
        lenses.setColorAt(slot.pilotIdx, signalLensOn[aspect])
        dirty = true
      }
      if (dirty && lenses.instanceColor) lenses.instanceColor.needsUpdate = true
    }
    update(0, true)
    return update
  }

  const updateElevated = buildLayer('jr-signals-elevated', false)
  const updateUnderground = buildLayer('jr-signals-umekita', true)
  return (time: number, elevated: boolean, underground: boolean) => {
    updateElevated(time, elevated)
    updateUnderground(time, underground)
  }
}

function tracksideHardware(b: TrackBatch, t: Track, kmGeos: T.BufferGeometry[]) {
  const { side, start, end } = t
  const underground = t.y < 0
  const shoulderZ = -side * 1.48

  // 1. Electric switch point machines (転てつ機) strictly in outer throat ballast shoulders (top <= -0.96 m).
  const pointPositions = underground
    ? t.number === 22 || t.number === 23
      ? [end + 18]
      : [start - 18, end + 18]
    : [start - 18, start - 42, end + 18, end + 42]
  for (const s of pointPositions) {
    // Twin extended switch timbers & cast-iron point-machine drive cabinet
    for (const ds of [-0.26, 0.26]) {
      b.block(s + ds, -1.317, -side * 0.56, 0.2, 0.145, 2.55, 0x5c5852)
    }
    b.block(s, -1.14, shoulderZ, 0.86, 0.3, 0.5, 0x3b4349, steel)
    b.block(s, -0.975, shoulderZ, 0.78, 0.036, 0.42, 0xe2b426)
    b.block(s + 0.54, -1.19, shoulderZ, 0.2, 0.22, 0.24, 0x899296, steel)
    // Twin transverse throw rods connecting drive box to both rail webs (below rail top -1.075 m)
    for (const ds of [-0.14, 0.14]) {
      b.block(s + ds, -1.21, -side * 0.48, 0.042, 0.036, 1.92, 0x697176, steel)
    }
  }

  // 2. Track-circuit impedance bonds (インピーダンスボンド) centered between rails (top -1.15 m < -1.075 m).
  const bondPositions = underground
    ? [start + 22, end - 16]
    : [start - 8, start + 14, end - 14, end + 8]
  for (const s of bondPositions) {
    b.block(s, -1.275, 0, 0.52, 0.17, 0.46, 0x343c42, steel)
    for (let k = -1.5; k <= 1.5; k += 1) {
      b.block(s + k * 0.11, -1.178, 0, 0.036, 0.032, 0.42, 0x4c565d, steel)
    }
    for (const ds of [-0.12, 0.12]) {
      b.block(s + ds, -1.185, 0, 0.038, 0.028, 1.06, 0x704a36, steel)
    }
  }

  // 3. Authentic Tokaido Main Line (556.3–556.5 km) & Osaka Loop Line (0.0 km) kilometer posts (キロポスト).
  if (!underground && (t.number === 1 || t.number === 2 || t.number === 6 || t.number === 8 || t.number === 11)) {
    const kmList: readonly [s: number, cell: number][] =
      t.number <= 2
        ? [
            [0, 0],
            [-112, 0],
          ]
        : [
            [0, 2],
            [-104, 3],
            [96, 1],
          ]
    const kz = -side * 1.72
    for (const [s, cell] of kmList) {
      if (s < start - 6 || s > end + 6) continue
      b.block(s, -1.06, kz, 0.068, 0.68, 0.068, 0x7e878b, steel)
      b.block(s, -0.74, kz, 0.044, 0.24, 0.34, 0x262c31, steel)
      const p = trackAt(t, s, kz)
      const col = cell % 2
      const row = Math.floor(cell / 2)
      for (const d of [-1, 1]) {
        const g = new T.PlaneGeometry(0.32, 0.2)
        const uv = g.attributes.uv
        for (let i = 0; i < uv.count; i++) {
          const u = (col + 0.03 + uv.getX(i) * 0.94) / 2
          const v = (1 - row + 0.03 + uv.getY(i) * 0.94) / 2
          uv.setXY(i, u, v)
        }
        const fx = p.x + Math.cos(p.yaw) * d * 0.03
        const fz = p.z - Math.sin(p.yaw) * d * 0.03
        kmGeos.push(g.rotateY(p.yaw + (d * Math.PI) / 2).translate(fx, -0.74, fz))
      }
    }
  }

  // 4. Track 1 elevated south outer noise-barrier parapet & guardrail (strictly outside train & column envelopes).
  if (t.number === 1) {
    const pStart = start - 18
    const pEnd = end + 11
    const pMid = (pStart + pEnd) * 0.5
    const pLen = pEnd - pStart
    const oz = 1.84
    b.block(pMid, -0.78, oz, pLen, 1.24, 0.22, 0x6b7377)
    b.block(pMid, 0.34, oz + 0.04, pLen, 0.9, 0.072, 0x9aa3a7, steel)
    b.block(pMid, 0.84, oz, pLen, 0.076, 0.16, aluminum, steel)
    for (let s = pStart; s <= pEnd; s += 4) {
      b.block(s, 0.35, oz - 0.02, 0.11, 1.02, 0.12, 0x4c565c, steel)
    }
  }
}

function trackBed(b: TrackBatch, ties: TrackBatch, t: Track, gravel: T.Material, strip: T.Material) {
  const { side, start, end } = t
  const underground = t.y < 0
  const from = underground ? start - 92 : -595
  const to = underground ? end + 92 : 630
  const bed = (from + to) / 2
  const mid = (start + end) / 2
  const length = end - start
  b.block(bed, -1.52, 0, to - from, 0.265, 3.64, 0x4d5054)
  b.parent.add(new T.Mesh(ribbon(t, from, to, -1.625, 1.625, -1.381, 3.4), gravel))
  b.parent.add(new T.Mesh(ribbon(t, start, end, side * 1.596, side * 2.642, 0.017, 2), strip))
  b.block(mid, -0.151, side * 1.609, length, 0.32, 0.056, 0xadada4)
  b.block(mid, -0.288, side * 1.617, length, 0.039, 0.11, dark)
  b.block(mid, -0.907, side * 1.767, length, 1.261, 0.239, 0x5c5b59)
  if (t.number === 24) {
    // Guide channels were in construction on the Kyoto side in autumn 2026:
    // twin brushed-steel rails flanking a dark recessed track-door slot with
    // periodic anchor plates and caution end caps.
    const guideLen = length - 8
    b.block(mid, 0.021, 1.872, guideLen, 0.006, 0.088, 0x1e2429)
    for (const z of [1.822, 1.922]) b.block(mid, 0.023, z, guideLen, 0.01, 0.044, 0x9aa4a8, steel)
    for (let x = start + 6; x < end - 6; x += 2.4)
      b.block(x, 0.025, 1.872, 0.16, 0.006, 0.162, 0x7b8589, steel)
    for (const endX of [start + 4.15, end - 4.15])
      b.block(endX, 0.025, 1.872, 0.32, 0.008, 0.17, 0xd8a82e)
  }
  if (t.number === 22 || t.number === 23) {
    // Crimson-red platform edge safety stripe outside yellow tactile blocks
    // (matches Umekita B2 22/23-track Osaka Higashi Line edge marking).
    b.block(mid, 0.021, side * 1.69, length - 1.2, 0.006, 0.16, 0xd9383a)
    // West-end steel track buffer stop (車止め) with hydraulic buffers,
    // yellow/black hazard beam & glowing crimson-red stop marker lamp.
    // Positioned at start + 9.6 m (strictly >= 17 m west of any 6/8-car train).
    const bufS = start + 9.6
    const hazardMat = signMaterial(
      `umekita-buffer-hazard-${t.number}`,
      1.86,
      0.42,
      (c, w, h) => {
        c.fillStyle = '#f2c318'
        c.fillRect(0, 0, w, h)
        c.fillStyle = '#1a1d22'
        for (let x = -h; x < w + h; x += h * 0.72) {
          c.beginPath()
          c.moveTo(x, h)
          c.lineTo(x + h * 0.36, h)
          c.lineTo(x + h * 0.86, 0)
          c.lineTo(x + h * 0.5, 0)
          c.closePath()
          c.fill()
        }
        c.strokeStyle = '#1a1d22'
        c.lineWidth = 6
        c.strokeRect(3, 3, w - 6, h - 6)
      },
      {
        pxPerMeter: 240,
        maxW: 512,
        maxH: 128,
        name: `Track ${t.number} buffer stop hazard beam`,
        theme: 'jrExit',
        texts: [],
        role: 'track-buffer-stop',
      },
    )
    // Heavy steel ballast sill & twin rail-clamping anchor beams
    b.block(bufS - 0.85, -1.16, 0, 2.6, 0.2, 1.96, 0x3b4148, steel)
    for (const rz of [-0.566, 0.566]) {
      b.block(bufS - 0.85, -1.08, rz, 2.7, 0.14, 0.22, 0x2a3036, steel)
      // Front inclined steel compression leg & rear raking tension strut
      b.block(bufS + 0.16, -0.64, rz, 0.16, 1.06, 0.16, 0x4b535c, steel, 0, 0, 0.42)
      b.block(bufS - 1.18, -0.64, rz, 0.16, 1.38, 0.16, 0x4b535c, steel, 0, 0, -0.68)
      // Horizontal hydraulic shock buffer cylinder & curved impact shoe
      b.block(bufS + 0.58, -0.22, rz, 0.48, 0.24, 0.24, 0x252a30, steel)
      b.block(bufS + 0.84, -0.22, rz, 0.08, 0.34, 0.34, 0x5d6670, steel)
    }
    // Cross-braced horizontal impact beam with yellow/black hazard face facing East (+s)
    b.block(bufS + 0.24, -0.22, 0, 0.3, 0.44, 1.92, 0x2d333a, steel)
    b.wall(bufS + 0.415, -0.22, 0, 1.86, 0.42, Math.PI / 2, hazardMat)
    // Central stop-marker lamp mast + hooded glowing red buffer stop lamp (車止め標識灯)
    b.block(bufS + 0.12, 0.24, 0, 0.1, 0.68, 0.1, 0x363c42, steel)
    b.block(bufS + 0.14, 0.56, 0, 0.22, 0.38, 0.38, 0x1a1e24, steel)
    b.block(bufS + 0.26, 0.56, 0, 0.04, 0.3, 0.3, 0xf2f4f6)
    b.block(bufS + 0.29, 0.56, 0, 0.03, 0.24, 0.075, 0xff2828, glow)
    b.block(bufS + 0.29, 0.56, 0, 0.03, 0.075, 0.24, 0xff2828, glow)
  }
  for (const z of [-0.566, 0.566]) {
    b.block(bed, -1.166, z, to - from, 0.147, 0.055, 0x70503e, steel)
    b.block(bed, -1.227, z, to - from, 0.03, 0.154, 0x634b40)
    b.block(bed, -1.097, z, to - from, 0.043, 0.079, 0xbabbb7, steel)
  }
  for (let x = start - 24; x < end + 24; x += 0.64) {
    ties.block(x, -1.317, 0, 0.225, 0.151, 2.126, underground ? 0x696c70 : 0x817c73)
    for (const z of [-0.566, 0.566]) ties.block(x, -1.221, z, 0.154, 0.067, 0.324, 0x554b41, steel)
  }
  overheadLine(b.parent, t, from, to)
  for (let x = start; x < end - 1; x += 10) {
    b.block(x, -0.171, 1.574 * side, 0.046, 0.29, 0.061, dark)
    b.block(x + 1, -0.358, side * 1.562, 0.716, 0.043, 0.112, 0xffdf9e, glow)
  }
  if (underground) {
    // Only the two outside walls bound the cavern. Tracks 22 and 23 share
    // the central void, giving sight lines to the opposite island.
    if (t.number === 21 || t.number === 24) {
      const wall = -side * 2.59
      b.block(mid, 1.56, wall, length, 6.28, 0.28, 0x2a323b)
      // Upper architectural dark valance and cool-white Umekita indirect cove light
      b.block(mid, 4.28, wall + side * 0.18, length, 0.14, 0.11, 0x455059, steel)
      b.block(mid, 4.19, wall + side * 0.165, length - 4, 0.036, 0.038, 0xa8e0f5, glow)
      for (const y of [0.15, 1.11, 2.35, 3.18])
        b.block(mid, y, wall + side * 0.18, length, 0.092, 0.122, 0x5c6770, steel)
      for (let x = start; x < end; x += 3) {
        const major = (x - start) % 6 === 0
        b.block(
          x,
          1.59,
          wall + side * (major ? 0.145 : 0.155),
          major ? 0.216 : 0.068,
          6.09,
          major ? 0.24 : 0.072,
          major ? 0x586670 : 0x3f4a53,
          steel,
        )
        if (major && x + 3 < end) {
          b.block(x + 3, 0.56, wall + side * 0.165, 0.58, 0.045, 0.03, 0xcbe8f5, glow)
        }
      }
    }
    for (const [a, c] of [
      [from, start],
      [end, to],
    ]) {
      const center = (a + c) / 2,
        span = c - a
      b.block(center, 4.511, 0, span, 0.211, 4.04, 0x272d32)
      b.block(a === from ? a : c, 1.576, 0, 0.27, 5.942, 3.91, 0x090e15)
      for (const z of [-1.94, 1.94]) {
        b.block(center, 1.56, z, span, 5.99, 0.207, 0x272d32)
        for (let x = a; x < c; x += 8) {
          b.block(x, 1.54, z * 0.925, 0.38, 5.77, 0.11, 0x41464a)
          b.block(x, 2.715, z * 0.895, 0.493, 0.068, 0.094, 0xd6e8e8, glow)
        }
      }
    }
  }
}

function track21DigitalPsd() {
  // Dynamic full-color LED header ribbon (5.40 x 0.68 m -> 1024 x 128, aspect err < 1%)
  const hdrW = 1024,
    hdrH = 128
  const hdrMap = canvas(hdrW, hdrH, () => {})
  const hdrCtx = hdrMap.image.getContext('2d')!
  const headerMat = new T.MeshBasicMaterial({ map: hdrMap, toneMapped: false, side: T.FrontSide })
  headerMat.name = 'Umekita Track 21 dynamic PSD header'
  headerMat.userData.signMeta = {
    key: 'umekita-21-psd-dynamic-header',
    name: headerMat.name,
    role: 'umekita-psd-header',
    worldW: 5.4,
    worldH: 0.68,
    canvasW: hdrW,
    canvasH: hdrH,
    texts: ['はるか', 'くろしお', '指定席', '自由席'],
  }

  // Dynamic 65" portrait LCD display embedded in Track 21 PSD mullions (0.86 x 1.54 m -> 384 x 688)
  const lcdW = 384,
    lcdH = 688
  const lcdMap = canvas(lcdW, lcdH, () => {})
  const lcdCtx = lcdMap.image.getContext('2d')!
  const portraitMat = new T.MeshBasicMaterial({ map: lcdMap, toneMapped: false, side: T.FrontSide })
  portraitMat.name = 'Umekita Track 21 PSD 65-inch portrait LCD'
  portraitMat.userData.signMeta = {
    key: 'umekita-21-psd-portrait-lcd',
    name: portraitMat.name,
    role: 'umekita-psd-portrait',
    worldW: 0.86,
    worldH: 1.54,
    canvasW: lcdW,
    canvasH: lcdH,
    texts: ['先発', '特急はるか', '関西空港 行'],
  }

  // Dynamic door-status indicator lamp material (red closed / amber moving / green open)
  const lampMat = new T.MeshBasicMaterial({ color: 0xe8342e, toneMapped: false })
  lampMat.name = 'Umekita Track 21 PSD door status lamp'

  let lastKey = ''
  function update(state: TrainState, time: number) {
    const lampHex = state.doors > 0.45 ? 0x2be888 : state.doors > 0.01 ? 0xffb224 : 0xe8342e
    lampMat.color.setHex(lampHex)
    const upcoming = nextDepartures(21, time, 2)
    const boarding = state.phase === 'stopped' && state.doors > 0.1
    const key = upcoming.map((u) => u.trip.id + '@' + u.departure).join('|') + '|' + (boarding ? 'B' : 'W')
    if (key === lastKey) return
    lastKey = key

    const first = upcoming[0]
    const second = upcoming[1] ?? first
    const t1 = first.trip
    const t2 = second.trip

    // 1. Paint dynamic full-color LED header ribbon matching b2_umekita_21_fullscreen_psd_header_led.jpg
    hdrCtx.clearRect(0, 0, hdrW, hdrH)
    hdrCtx.fillStyle = '#141922'
    hdrCtx.fillRect(0, 0, hdrW, hdrH)
    // Cyan lower edge accent ribbon
    hdrCtx.fillStyle = boarding ? '#38eb9a' : '#48c9e8'
    hdrCtx.fillRect(0, hdrH - 12, hdrW, 12)
    // Center divider separating next & following train blocks
    hdrCtx.fillStyle = '#313a48'
    hdrCtx.fillRect(510, 8, 4, hdrH - 26)

    // Left panel: Second / Following departure (Reserved car guidance)
    label(hdrCtx, clockText(second.departure), 66, 56, 36, '#f6f8fc', 740, 'center', 112)
    label(hdrCtx, t2.trainName || t2.service, 206, 40, 31, '#ffffff', 760, 'center', 165)
    label(hdrCtx, t2.trainNameEn || t2.serviceEn, 206, 78, 20, '#cfd8e4', 560, 'center', 165)
    // Green Reserved pill + white square car number box
    hdrCtx.fillStyle = '#1c7c48'
    hdrCtx.beginPath()
    hdrCtx.roundRect(298, 16, 122, 82, 8)
    hdrCtx.fill()
    label(hdrCtx, '指定席', 359, 44, 28, '#ffffff', 780, 'center', 110)
    label(hdrCtx, 'Reserved', 359, 78, 19, '#d8f7e4', 600, 'center', 110)
    hdrCtx.fillStyle = '#f8f9fb'
    hdrCtx.beginPath()
    hdrCtx.roundRect(430, 14, 68, 86, 8)
    hdrCtx.fill()
    label(hdrCtx, '2', 464, 58, 62, '#18202a', 820, 'center')

    // Right panel: Primary / Next departure (Non-Reserved or Boarding status)
    label(hdrCtx, clockText(first.departure), 584, 56, 38, '#ffea80', 780, 'center', 116)
    label(hdrCtx, t1.trainName || t1.service, 728, 40, 32, '#ffffff', 780, 'center', 170)
    label(hdrCtx, boarding ? 'Boarding Now' : t1.trainNameEn || t1.serviceEn, 728, 78, 20, boarding ? '#5effb0' : '#cfd8e4', 600, 'center', 170)
    // Blue Non-Reserved pill + white square car number box
    hdrCtx.fillStyle = boarding ? '#178c52' : '#1b66b5'
    hdrCtx.beginPath()
    hdrCtx.roundRect(820, 16, 118, 82, 8)
    hdrCtx.fill()
    label(hdrCtx, boarding ? '乗車中' : '自由席', 879, 44, 28, '#ffffff', 780, 'center', 108)
    label(hdrCtx, boarding ? 'Open' : 'Non-Res.', 879, 78, 19, '#dceeff', 600, 'center', 108)
    hdrCtx.fillStyle = '#f8f9fb'
    hdrCtx.beginPath()
    hdrCtx.roundRect(946, 14, 66, 86, 8)
    hdrCtx.fill()
    label(hdrCtx, '5', 979, 58, 62, '#18202a', 820, 'center')
    drawLedGrid(hdrCtx, 0, 0, hdrW, hdrH - 12, 5)
    hdrMap.needsUpdate = true

    // 2. Paint 65" portrait LCD display matching b2_umekita_21_fullscreen_psd_header_led.jpg
    lcdCtx.clearRect(0, 0, lcdW, lcdH)
    lcdCtx.fillStyle = '#12161e'
    lcdCtx.fillRect(0, 0, lcdW, lcdH)
    // Top header band
    lcdCtx.fillStyle = '#f3f5f8'
    lcdCtx.fillRect(0, 0, lcdW, 66)
    label(lcdCtx, '先発　Next Train', 24, 34, 26, '#171b22', 760, 'left', 336)
    // Train type badge + name
    lcdCtx.fillStyle = '#d62a20'
    lcdCtx.beginPath()
    lcdCtx.roundRect(22, 90, 118, 52, 8)
    lcdCtx.fill()
    label(lcdCtx, t1.service, 81, 116, 30, '#ffffff', 800, 'center', 108)
    label(lcdCtx, t1.trainName || 'はるか', 156, 108, 34, '#ffffff', 780, 'left', 210)
    label(lcdCtx, t1.trainNameEn || 'Haruka', 156, 142, 20, '#c8d2de', 560, 'left', 210)
    // Bold yellow departure time
    label(lcdCtx, clockText(first.departure), 192, 224, 92, '#ffe84d', 820, 'center', 340)
    // Destination + airplane icon for Kansai-airport
    const isAirport = t1.destination.includes('空港')
    if (isAirport) {
      drawPictogram(lcdCtx, 52, 326, 48, 'airplane', '#12161e', '#ffffff')
      label(lcdCtx, t1.destination + ' 行', 88, 322, 40, '#ffffff', 780, 'left', 278)
    } else {
      label(lcdCtx, t1.destination + ' 行', 192, 322, 42, '#ffffff', 780, 'center', 344)
    }
    label(lcdCtx, 'For ' + t1.english, 192, 372, 26, '#d4dce6', 600, 'center', 344)
    // Cyan status separator bar
    lcdCtx.fillStyle = boarding ? '#36e896' : '#48c9e8'
    lcdCtx.fillRect(22, 412, lcdW - 44, 8)
    label(
      lcdCtx,
      boarding ? 'ただいま乗車できます · Boarding' : `${t1.cars}両編成 · Full-Screen PSD`,
      192,
      454,
      24,
      boarding ? '#5cffb2' : '#9ee5f8',
      680,
      'center',
      340,
    )
    // Following train footer section
    lcdCtx.fillStyle = '#1e2430'
    lcdCtx.fillRect(18, 502, lcdW - 36, 162)
    lcdCtx.fillStyle = '#f2f4f8'
    lcdCtx.fillRect(18, 502, lcdW - 36, 36)
    label(lcdCtx, '次発　Following', 32, 520, 20, '#181c22', 740, 'left', 300)
    label(lcdCtx, clockText(second.departure), 82, 582, 38, '#ffe84d', 760, 'center', 110)
    label(lcdCtx, t2.trainName || t2.service, 152, 578, 28, '#ffffff', 740, 'left', 200)
    label(lcdCtx, t2.destination + ' 行', 152, 626, 26, '#c8d6e4', 660, 'left', 200)
    lcdMap.needsUpdate = true
  }

  return { headerMat, portraitMat, lampMat, update }
}

function barriers(parent: T.Group, b: Batch, t: Track, side: number, notice: T.Material) {
  const z = side * 1.804
  const full = t.barrier === 'screen'
  const extent = barrierExtent(t)
  if (t.barrier === 'paint') return
  if (!full) {
    for (const s of [-1, 1]) {
      const limit = s < 0 ? -t.start : t.end
      const span = limit - extent
      for (const h of [0.268, 0.627, 1.128])
        b.block(s * (extent + span / 2), h, z, span, 0.075, 0.069, aluminum, steel)
      for (let x = extent; x <= limit; x += 2.5) b.block(s * x, 0.566, z, 0.079, 1.13, 0.089, aluminum, steel)
    }
  }
  if (t.barrier === 'rope') {
    const lift = new T.Group()
    const sleeve = new T.Group()
    const stroke = 1.953
    lift.userData.liftOpenY = stroke
    sleeve.userData.liftOpenY = stroke / 2
    parent.add(lift, sleeve)
    const moving = new TrackBatch(lift, t)
    const supports = new TrackBatch(sleeve, t)
    for (const x of ropePosts(t)) {
      b.block(x, 0.724, z, 0.437, 1.449, 0.25, aluminum, steel)
      b.block(x, 0.722, z + side * 0.133, 0.287, 1.313, 0.032, porcelain)
      b.block(x, 1.434, z, 0.457, 0.1, 0.27, dark)
      b.block(x, 1.118, z + side * 0.165, 0.134, 0.06, 0.025, 0x4cffb8, glow)
      supports.block(x, 0.726, z - side * 0.078, 0.2, 1.447, 0.123, aluminum, steel)
      moving.block(x, 0.766, z - side * 0.131, 0.101, 1.162, 0.084, yellow)
    }
    for (let i = 0; i < 5; i++)
      moving.block(0, 0.29 + i * 0.238, z - side * 0.123, extent * 2, 0.021, 0.021, i % 2 ? dark : yellow)
    moving.finish()
    supports.finish()
    return (state: TrainState) => {
      lift.position.y = state.doors * stroke
      sleeve.position.y = lift.position.y / 2
    }
  }
  const gates = [-1, 1].map((dir) => {
    const group = new T.Group()
    parent.add(group)
    return { group, dir, batch: new TrackBatch(group, t) }
  })
  const half = full ? 0.818 : 0.941
  const height = full ? 2.522 : 1.284
  const doors = doorCenters(t)
  let start = -extent
  for (const x of [...doors, extent + half]) {
    const width = x - half - start
    const mid = start + width / 2
    if (full) {
      b.block(mid, 1.271, z, width, 2.509, 0.037, 0x90b1bd, glass)
      b.block(mid, 0.115, z, width, 0.223, 0.197, dark)
      const posts = Math.ceil(width / 1.61)
      for (let i = 0; i <= posts; i++)
        b.block(start + (width * i) / posts, 1.262, z, 0.065, 2.52, 0.148, aluminum, steel)
    } else {
      b.block(mid, 0.638, z, width, 1.276, 0.243, porcelain)
      b.block(mid, 1.265, z, width, 0.041, 0.253, aluminum, steel)
      b.block(mid, 0.083, z, width, 0.164, 0.254, dark)
      for (const d of [-1, 1]) {
        const edge = mid + d * (width / 2 - 0.145)
        b.block(edge, 1.229, z, 0.29, 0.091, 0.267, yellow)
        b.block(edge, 1.068, z + side * 0.125, 0.155, 0.145, 0.024, dark)
        b.block(edge, 1.091, z + side * 0.144, 0.076, 0.041, 0.021, 0x57e4ae, glow)
        b.block(edge - d * 0.852, 0.669, z + side * 0.126, 0.027, 1.173, 0.023, 0x808a89)
      }
    }
    b.block(mid, 0.824, z + 0.13 * side, width, 0.121, 0.021, full ? 0x425b6d : t.color)
    start = x + half
    if (x >= extent) break
    if (t.stock === 'loop') {
      for (const d of [-1, 1]) {
        const u = x + d * (half + 0.588)
        b.wall(u, 1.049, z + side * 0.132, 0.472, 0.202, side < 0 ? Math.PI : 0, notice)
        const hinge = x + d * (half + 0.038)
        b.block(hinge, 0.684, z + side * 0.133, 0.056, 1.034, 0.027, 0x9b9c96, steel)
        for (const h of [0.263, 0.733, 0.916])
          b.block(hinge, h, z + side * 0.152, 0.023, 0.022, 0.012, 0x4d4c47, steel)
      }
    }
    for (const { batch, dir } of gates) {
      const X = x + (dir * half) / 2
      batch.block(X, height / 2, z, half, height - 0.076, 0.039, 0x87b7bf, glass)
      batch.block(X, 0.184, z, half, 0.266, 0.082, porcelain)
      batch.block(X, height - 0.088, z, half, 0.103, 0.086, aluminum, steel)
      batch.block(X, 0.824, z, half, 0.122, 0.059, t.color)
      batch.block(x + dir * 0.032, height / 2, z, 0.057, height - 0.077, 0.086, full ? dark : yellow)
    }
  }
  const digitalPsd = full ? track21DigitalPsd() : undefined
  if (full && digitalPsd) {
    digitalPsd.update(trainState(t, 0), 0)
    const faceYaw = side > 0 ? 0 : Math.PI
    b.block(0, 3.282, z, extent * 2, 1.537, 0.292, dark)
    // Continuous glowing cyan lower LED edge bar along the full-height PSD header
    b.block(0, 2.584, z + side * 0.156, extent * 2, 0.064, 0.044, 0x48c9e8, glow)
    for (const x of doors) {
      // Dynamic red/amber/green door-status indicator lamp bar centered above each sliding door
      b.block(x, 2.742, z + side * 0.168, 1.62, 0.082, 0.046, 0xffffff, digitalPsd.lampMat)
      for (const d of [-1, 1]) {
        b.block(x + d * half, 1.76, z + side * 0.063, 0.041, 1.377, 0.045, dark)
        // Compact yellow door-pinch caution stickers flanking the clear glass pocket
        b.block(x + d * (half + 0.16), 1.48, z + side * 0.032, 0.14, 0.18, 0.012, 0xf2cb24)
      }
    }
    for (let x = -extent; x < extent; x += 2.1)
      b.block(x, 3.36, z + side * 0.157, 0.019, 1.297, 0.031, 0x61717c)
    // Inter-car dynamic full-color LED header projections (strictly inside the 11.8 m gaps
    // between platformMarkers car-center headers, proud at z + side * 0.185 for zero z-fighting!)
    for (let i = 0; i < t.cars; i++) {
      const carX = (i - (t.cars - 1) / 2) * 20
      if (i < t.cars - 1) {
        const gapX = carX + 10
        b.block(gapX, 3.315, z + side * 0.162, 5.54, 0.76, 0.04, 0x14181e, steel)
        b.wall(gapX, 3.315, z + side * 0.204, 5.4, 0.68, faceYaw, digitalPsd.headerMat)
      }
      // Embedded 65" portrait LCD departure signage centered in each car's fixed glass pocket
      // (strictly 3.6+ m clear of sliding doors at ±7.3 m)
      b.block(carX, 1.36, z + side * 0.075, 0.96, 1.7, 0.11, 0x15191f, steel)
      b.block(carX, 0.28, z + side * 0.075, 0.96, 0.46, 0.11, 0x20252c, steel)
      b.wall(carX, 1.36, z + side * 0.152, 0.86, 1.54, faceYaw, digitalPsd.portraitMat)
    }
  }
  const leaves = gates.map((g) => {
    g.batch.finish()
    return { dir: g.dir, move: bindGates(g.group, half) }
  })
  return (state: TrainState, time: number) => {
    for (const leaf of leaves) leaf.move(state.doors * half * leaf.dir)
    digitalPsd?.update(state, time)
  }
}

export function trains(scene: T.Scene, bind?: typeof bindCars) {
  const concourses = areas.filter((a) => a.y === 0 && ['hall', 'paid', 'mall'].includes(a.style))
  const mezzanines = areas.filter((a) => a.y === 3)
  const lowerFlights = ramps.filter((r) => r.to.y === 3)
  const islands = areas.filter((a) => a.y < 0 && a.style === 'platform')
  const stairs = ramps.filter((r) => islands.some((a) => a.y === r.from.y && contains(a, r.from.x, r.from.z)))
  const bridge = viaduct(scene)
  const gravel = ballast()
  const strip = platformStrip()
  const numbers = numberAtlas()
  const notice = gateNotice()
  const kmMat = kmPostAtlas()
  const updateSignals = railSignals(scene)
  const drainage = new T.MeshStandardMaterial({ color: 0x494c50, roughness: 0.87 })
  const units = tracks.map((t, index) => {
    const group = new T.Group()
    group.name = 'track-' + t.number
    group.position.y = t.y
    scene.add(group)
    const bed = new T.Group(),
      sleepers = new T.Group()
    group.add(bed)
    bed.add(sleepers)
    const base = new TrackBatch(bed, t)
    const ties = new TrackBatch(sleepers, t)
    const kmGeos: T.BufferGeometry[] = []
    trackBed(base, ties, t, gravel, strip)
    tracksideHardware(base, t, kmGeos)
    if (t.side === 1 && t.number !== 24) {
      bed.add(new T.Mesh(betweenRails(t, tracks[index + 1]), drainage))
      for (const z of [-1.745, -1.858])
        base.block((t.end + t.start) / 2, -1.354, z, t.end - t.start, 0.078, 0.076, 0x444d4f, steel)
    }
    if (t.number === 22) umekitaMedian(bed, t, tracks[index + 1])
    ties.finish()
    base.finish()
    if (kmGeos.length) {
      const kmMesh = new T.Mesh(mergeGeometries(kmGeos), kmMat)
      kmMesh.name = 'km-posts-' + t.number
      bed.add(kmMesh)
    }
    bed.traverse((m) => {
      m.castShadow = false
    })
    const platform = new T.Group()
    group.add(platform)
    const edge = new TrackBatch(platform, t)
    const updateSeats = boardingMarks(edge, t, numbers)
    const gates = barriers(platform, edge, t, t.side, notice)
    edge.finish()
    const move = carriages(group, t, bind)
    return { group, bed, sleepers, platform, t, move, gates, updateSeats }
  })
  return (time: number, p: Pos) => {
    // Warm up a level on its stairway, while the slab still obscures the platform.
    const indoor =
      p.y === 0 && Math.abs(p.x) < 177 && Math.abs(p.z) < 66 && concourses.some((a) => contains(a, p.x, p.z))
    const mezzanine =
      p.y <= 3 &&
      (mezzanines.some((a) => contains(a, p.x, p.z, 0.2)) ||
        lowerFlights.some((r) => onRamp(r, p.x, p.z, 0.2)))
    const elevated = p.y >= 0 && !indoor && !mezzanine
    bridge.group.visible = p.y >= -1 && !indoor && !mezzanine
    bridge.detail.visible = Math.abs(p.z) < 340 && (p.x < -118 || p.x > 62 || Math.abs(p.z) > 65)
    const underground =
      p.y <= -6 &&
      ((p.y < -6 && islands.some((a) => contains(a, p.x, p.z, 1))) ||
        stairs.some((r) => onRamp(r, p.x, p.z, 2)))
    updateSignals(time, elevated, underground)
    for (const { group, bed, sleepers, platform, t, move, gates, updateSeats } of units) {
      group.visible = t.y < 0 ? underground : elevated
      if (!group.visible) continue
      const { along, cross } = nearestOnTrack(t, p.x, p.z)
      const lateral = Math.hypot(cross, p.y - t.y)
      group.visible = lateral < (t.y < 0 ? 65 : 235)
      if (!group.visible) continue
      bed.visible = lateral < (p.y === 6 ? 39 : 130)
      sleepers.visible = p.y !== 0 && lateral < 28 && along > t.start - 40 && along < t.end + 40
      platform.visible = lateral < 51 && along > t.start - 65 && along < t.end + 65
      const state = trainState(t, time)
      if (platform.visible) {
        gates?.(state, time)
        updateSeats?.(state, time)
      }
      move(state, headlightEnd(t, time), along, lateral, Math.abs(p.y - t.y) < 3.5)
    }
  }
}
