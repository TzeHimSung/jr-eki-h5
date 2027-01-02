import * as T from 'three'
import { applyInstancedWorldUv, Batch, canvas, label, moduleCanvas, onResetArt, rod16, steel } from '../../../core/art.ts'
import { ARCH_GLASS_COLOR } from './portalKit.ts'
import { localPoint, rampPoint, type Pos } from '../../../core/world.ts'
import { drawArrow } from '../signage/glyphs.ts'
import { akatsukiDoors, akatsukiPortal } from './akatsukiLayout.ts'
import { centralSouthBays, centralSouthDoorOpening } from './centralSouthDoorLayout.ts'
import { cheeks } from './eastCourtLayout.ts'
import { umekitaFrame } from './jrGateLayout.ts'
import { mezzanineBanks } from './jrMezzanine.ts'
import { atriumStorefronts } from './midoSouthDetailsLayout.ts'
import { sakuraSpine } from './perimeter1fLayout.ts'
import { upper as southDeck } from './southGateLayout.ts'
import { passages } from './stationEntrances.ts'
import { southEscalatorWell, TOKI_Y } from './tokiPlazaLayout.ts'
import { umekitaExits } from './umekitaExits.ts'

const pi = Math.PI, side = pi / 2
const nickel = 0xb3bbbd, graphite = 0x444c50
const soffit = 4.05 - 0.113 / 2
const servicePitch = 2 * 106 / 27 // alternate bays of the north-south panel grid
type Face = 'left' | 'right' | 'exit'

// Two directional cells and one full-width door cell. The knockout in the
// doorway changes from green to white as the leading foot crosses the jamb.
function paintExit(c: CanvasRenderingContext2D, face: Face) {
  const green = '#00bf21', white = '#edfff4'
  c.fillStyle = green
  c.fillRect(0, 0, 256, 128)
  c.save()
  c.translate(face === 'left' ? 196 : 60, 64)
  if (face === 'right') c.scale(-1, 1)
  c.fillStyle = white
  c.fillRect(-34, -48, 56, 94)
  c.fillRect(-48, 43, 96, 5)
  const runner = () => {
    c.beginPath()
    c.arc(-8, -30, 9, 0, 2 * pi)
    c.fill()
    c.beginPath()
    c.moveTo(-5, -18)
    c.lineTo(9, -16)
    c.lineTo(22, 7)
    c.lineTo(12, 14)
    c.lineTo(-13, 2)
    c.closePath()
    c.fill()
    c.lineJoin = 'round'
    c.lineCap = 'round'
    c.lineWidth = 8
    c.beginPath()
    c.moveTo(-27, 1)
    c.lineTo(-23, -14)
    c.lineTo(14, -18)
    c.lineTo(31, -7)
    c.lineTo(41, -9)
    c.stroke()
    c.lineWidth = 11
    c.beginPath()
    c.moveTo(-40, 37)
    c.lineTo(-17, 26)
    c.lineTo(-5, 2)
    c.lineTo(19, 12)
    c.lineTo(35, 33)
    c.stroke()
  }
  c.fillStyle = c.strokeStyle = white
  runner()
  c.beginPath()
  c.rect(-34, -48, 56, 91)
  c.clip()
  c.fillStyle = c.strokeStyle = green
  runner()
  c.restore()
  const x = face === 'left' ? 78 : 178
  if (face === 'exit') label(c, 'EXIT', x, 88, 37, white, 800, 'center')
  else drawArrow(c, x, 87, 53, face, white)
  label(c, '非常口', x, 39, 39, white, 800, 'center', 122)
}

const atlas = moduleCanvas(512, 256, c => {
  paintExit(c, 'left')
  c.save()
  c.translate(256, 0)
  paintExit(c, 'right')
  c.restore()
  c.translate(0, 128)
  c.scale(2, 1)
  paintExit(c, 'exit')
})
// Opaque two-colour print, painted in linear values. RGB5_A1 costs 341 KiB
// including mip levels; the three UV windows never clone the canvas texture.
atlas.colorSpace = T.NoColorSpace
atlas.type = T.UnsignedShort5551Type
const print = new T.MeshBasicMaterial({
  name: 'JR emergency exit', map: atlas, toneMapped: false, color: new T.Color(1.28, 1.38, 1.28),
})
function windowUV(x: number, y: number, w: number) {
  const plane = new T.PlaneGeometry()
  const uv = plane.getAttribute('uv')
  for (let i = 0; i < uv.count; i++)
    uv.setXY(i, (x + (4 + uv.getX(i) * 248) * w / 256) / 512, (y + 2 + uv.getY(i) * 124) / 256)
  return plane
}
const windows = { left: windowUV(0, 128, 256), right: windowUV(256, 128, 256), exit: windowUV(0, 0, 512) }

function exitLamp(b: Batch, x: number, y: number, z: number, yaw: number, ceiling?: number, face: Face = 'exit') {
  b.block(x, y, z, 0.42, 0.21, 0.055, 0xd9ddd7, steel, yaw)
  if (ceiling !== undefined) {
    const top = y + 0.105
    b.block(x, (ceiling + top) / 2, z, 0.035, ceiling - top, 0.029, nickel, steel, yaw)
    b.block(x, ceiling - 0.009, z, 0.118, 0.018, 0.064, nickel, steel, yaw)
  }
  function panel(heading: number, cell: Face) {
    const [X, Z] = localPoint(x, z, heading, 0, 0.029)
    b.block(X, y, Z, 0.401, 0.195, 1, 0xffffff, print, heading, 0, 0, windows[cell])
  }
  panel(yaw, face)
  if (face !== 'exit') panel(yaw + pi, face === 'left' ? 'right' : 'left')
  else if (ceiling !== undefined) panel(yaw + pi, 'exit')
}

// All four folds stay inside the existing plinth, including the 8 mm return.
export function cornerGuards(b: Batch, x: number, z: number, w: number, d: number, plinth: number) {
  const height = 1.35, width = 0.055, sheet = 0.008
  const y = plinth + height / 2
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const u = x + sx * w / 2, v = z + sz * d / 2
    b.block(u + sx * sheet / 2, y, v + sz * (sheet - width / 2), sheet, height, width, nickel, steel)
    b.block(u - sx * (width - sheet) / 2, y, v + sz * sheet / 2, width - sheet, height, sheet, 0xcad0cd, steel)
  }
}

function sprinkler(b: Batch, x: number, y: number, z: number) {
  const disc = (drop: number, width: number, height: number, color: number) =>
    b.block(x, y - drop, z, width, height, width, color, steel, 0, 0, 0, rod16)
  disc(0.005, 0.06, 0.012, nickel)
  disc(0.011, 0.041, 0.005, graphite)
  disc(0.02, 0.014, 0.017, 0xa77454)
  disc(0.03, 0.032, 0.005, 0xc7cccc)
}

function hatch(b: Batch, x: number, y: number, z: number, yaw: number) {
  b.block(x, y - 0.007, z, 0.6, 0.016, 0.6, graphite, steel, yaw)
  b.block(x, y - 0.014, z, 0.555, 0.006, 0.555, 0xd4d3cb, steel, yaw)
  for (const s of [-1, 1]) {
    const [a, c] = localPoint(x, z, yaw, s * 0.292, 0)
    const [X, Z] = localPoint(x, z, yaw, 0, s * 0.292)
    b.block(a, y - 0.017, c, 0.014, 0.009, 0.6, nickel, steel, yaw, 0, s * 0.18)
    b.block(X, y - 0.017, Z, 0.568, 0.009, 0.014, nickel, steel, yaw, -s * 0.18)
  }
  const [u, v] = localPoint(x, z, yaw, 0.23, 0)
  b.block(u, y - 0.018, v, 0.017, 0.005, 0.048, graphite, steel, yaw)
}

// The service lane runs between the spotlights and the reveal of each bay.
function serviceRow(b: Batch, x: number, z: number, yaw: number, pitch: number, n: number, ceiling = soffit) {
  for (let i = 0; i < n; i++) {
    const [u, v] = localPoint(x, z, yaw, i * pitch, 0)
    sprinkler(b, u, ceiling, v)
    if (i % 3 === 1) {
      const [a, c] = localPoint(u, v, yaw, 0.86, 0)
      hatch(b, a, ceiling, c, yaw)
    }
  }
}

const smokeGlass = new T.MeshStandardMaterial({
  name: 'JR smoke curtain', transparent: true, opacity: 0.16, depthWrite: false,
  roughness: 0.13, metalness: 0.3, side: T.DoubleSide, userData: { glazing: true },
})
smokeGlass.forceSinglePass = true

function smokeCurtain(b: Batch, x: number, z: number, width: number, yaw = 0, ceiling = soffit) {
  const n = Math.ceil(width / 1.75), pitch = width / n
  const top = ceiling - 0.065
  b.block(x, ceiling - 0.03, z, width, 0.071, 0.118, graphite, steel, yaw)
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) * pitch - width / 2
    const [X, Z] = localPoint(x, z, yaw, u, 0)
    b.wall(X, top - 0.24, Z, pitch - 0.007, 0.48, yaw, smokeGlass, ARCH_GLASS_COLOR)
    b.block(X, top - 0.48, Z, pitch - 0.006, 0.009, 0.012, 0xa6aeb0, steel, yaw)
    for (const s of [-1, 1]) {
      const [a, c] = localPoint(X, Z, yaw, s * (pitch / 2 - 0.132), 0)
      b.block(a, top - 0.029, c, 0.089, 0.066, 0.04, nickel, steel, yaw)
      b.block(a, top - 0.038, c, 0.014, 0.014, 0.044, graphite, steel, yaw)
    }
  }
}

// Slots repeat every 45 mm. Both maps use the same four bevel edges,
// so the gratings need no geometry per slot or texture per run length.
let grate: T.MeshStandardMaterial | undefined
onResetArt(() => { grate = undefined })
function grateFinish() {
  if (grate) return grate
  function strip(normal: boolean) {
    const map = canvas(256, 64, c => {
      c.fillStyle = normal ? '#8080ff' : '#596267'
      c.fillRect(0, 0, 256, 64)
      for (let x = 10; x < 256; x += 32) {
        c.fillStyle = normal ? '#da80da' : '#313c40'
        c.fillRect(x - 2, 5, 2, 54)
        c.fillStyle = normal ? '#2680da' : '#9ca4a6'
        c.fillRect(x + 12, 5, 2, 54)
        for (const y of [5, 34]) {
          c.fillStyle = normal ? '#8026da' : '#30393b'
          c.fillRect(x, y, 12, 1)
          c.fillStyle = normal ? '#80dada' : '#899092'
          c.fillRect(x, y + 24, 12, 1)
          if (!normal) {
            c.fillStyle = '#101419'
            c.fillRect(x, y + 1, 12, 23)
          }
        }
      }
    })
    map.wrapS = map.wrapT = T.RepeatWrapping
    map.repeat.x = 0.5
    if (normal) map.colorSpace = T.NoColorSpace
    return map
  }
  grate = applyInstancedWorldUv(new T.MeshStandardMaterial({
    name: 'JR trench grate', map: strip(false), normalMap: strip(true), metalness: 0.68, roughness: 0.39,
  }), 0.18)
  return grate
}

function drain(b: Batch, x: number, z: number, width: number, yaw = 0) {
  b.block(x, 0.007, z, width, 0.0096, 0.18, 0xffffff, grateFinish(), yaw)
}

function joint(b: Batch, x: number, z: number, width: number, yaw = 0) {
  b.block(x, 0.006, z, width, 0.0088, 0.14, nickel, steel, yaw)
  b.block(x, 0.0098, z, width - 0.004, 0.003, 0.031, 0x33393a, steel, yaw)
  b.block(x, 0.0113, z, width - 0.008, 0.002, 0.012, 0x919b9d, steel, yaw)
}

function central(b: Batch) {
  const north = akatsukiPortal, south = centralSouthDoorOpening
  // Flank the highway bus lightbox rather than obscuring its central print.
  for (const door of akatsukiDoors) {
    if (door.x !== north.x) exitLamp(b, door.x, 2.65, door.z + 0.1725, 0)
  }
  for (const bay of centralSouthBays)
    if (bay.x !== south.x) exitLamp(b, bay.x, south.head + 0.086, south.z - 0.119, pi)
  exitLamp(b, -5.6, 3.13, -47.5, -side, soffit, 'left')
  exitLamp(b, -5.6, 3.13, 39.3, -side, soffit, 'right')
  exitLamp(b, -54.8, 3.16, -72.6, 0, soffit)
  smokeCurtain(b, -2.4, 16.3, 15.2)
  for (const x of [-8.91, 2.74]) serviceRow(b, x, -53.2, -side, servicePitch, 13)
  // Split at the north stair void; stop west of the south court canopy.
  serviceRow(b, -105.4, -64.9, 0, 6, 13)
  serviceRow(b, -105.4, -73.1, 0, 6, 5)
  serviceRow(b, -57.4, -73.1, 0, 6, 5)
  for (const z of [48.9, 56.9]) serviceRow(b, -73.4, z, 0, 6, 10)
  // South Gate's taller colonnade has a separate 3.86 m ceiling module.
  serviceRow(b, -7.78, 64.1, -side, 7.72, 3, 4.922)
  serviceRow(b, -3, 64.1, -side, 7.72, 5, 4.922)
  joint(b, north.x, north.z + 1.15, north.pitch * 3)
  drain(b, north.x, north.z - 1.14, north.pitch * 3)
  joint(b, south.x, south.z - 1.18, south.outerHinge * 2)
  joint(b, 8.88, -2, 19.5, side)
}

function west(b: Batch) {
  exitLamp(b, -216, 3.21, 50.56, pi, soffit)
  exitLamp(b, -211.76, 3.16, -54.3, 0, soffit)
  exitLamp(b, sakuraSpine, 3.08, 43.35, pi, soffit)
  exitLamp(b, -98.63, 3.08, 42.15, pi, soffit, 'right')
  smokeCurtain(b, -211, 17.3, 10.2)
  for (const x of [-221.37, -213.01]) serviceRow(b, x, -53.2, -side, servicePitch, 13)
  // The viaduct here is on five-metre centres, unlike the rest of JR.
  for (const x of [-135.95, -126.85]) serviceRow(b, x, -53.5, -side, 5, 20)
  joint(b, -216, 45.72, 16.6)
  joint(b, sakuraSpine, 45.68, 15.6)
  drain(b, -231.52, -7, 104, side)
}

function east(b: Batch) {
  exitLamp(b, 120, 3.18, -56.3, 0, soffit)
  exitLamp(b, 155.26, 2.96, 39.3, -side, 3.6295)
  smokeCurtain(b, 120, -40.9, 18.4)
  for (const x of [111.55, 120.14, 128.71]) serviceRow(b, x, -54.4, -side, servicePitch, 12)
  // The granite cheeks step back 18.5 mm from each solid face. Retain
  // the wider kick plate and the full width of the Metro 9 opening.
  for (const [lo, hi] of cheeks) for (const s of [-1, 1]) {
    const x = s > 0 ? hi : lo
    b.block(x - s * 0.013, 0.82, 22.183, 0.012, 0.085, 11.99, graphite, steel)
    b.block(x - s * 0.006, 0.82, 22.183, 0.006, 0.061, 11.93, nickel, steel)
  }
  joint(b, 120, -59.76, 19.32)
  drain(b, 156.28, 40.13, 6.6, side)
  drain(b, 163.48, -54.41, 5.95, side)
}

function mezzanine(b: Batch) {
  // Only the stair recess has room above the landing. Use the high stair
  // lid, off the centre light strip, not the 2.43 m M2 corridor ceiling.
  for (const [ref, [r]] of mezzanineBanks) {
    if (r.to.y !== 3) continue
    const p = rampPoint(r, r.length - 1.18, 0.74)
    // Flight 55 starts under the mezzanine itself, inside the lower grid.
    const lid = ref === 55 ? 2.428 : 2.677
    exitLamp(b, p.x, lid - 0.13, p.z, Math.atan2(r.dx, r.dz), lid)
  }
}

function umekita(b: Batch) {
  for (const { r, yaw, no } of umekitaExits) {
    const p = rampPoint(r, 0.047)
    exitLamp(b, p.x, 2.79, p.z, yaw + pi, no === 1 ? 2.945 : 2.916)
  }
  const { x, z, yaw } = umekitaFrame
  // Reserve the acoustic islands at the ticket line and the two exit wells.
  const [u, v] = localPoint(x, z, yaw, 10.48, 39.62)
  smokeCurtain(b, u, v, 18.4, yaw, 4.285)
  for (const offset of [-23.04, 39.04]) {
    const [X, Z] = localPoint(x, z, yaw, 1.61, offset)
    serviceRow(b, X, Z, yaw, 5.85, 6, 4.285)
  }
  for (const offset of [-59.61, 34.84]) {
    const [X, Z] = localPoint(x, z, yaw, offset, -18.36)
    serviceRow(b, X, Z, yaw - side, 6, 10, 4.285)
  }
}

const atriumDoorIds = new Set<string>(atriumStorefronts.map(a => a.id))

function transferDeck(b: Batch) {
  for (const p of passages) {
    if (p.y !== 6 || !atriumDoorIds.has(p.id)) continue
    const [x, z] = localPoint(p.x, p.z, p.yaw, 0, 0.86)
    joint(b, x, z, p.width, p.yaw)
  }
  const [left, z] = southDeck[2], [right] = southDeck[3]
  joint(b, (left + right) / 2, z + 0.86, right - left - 0.45)
}

function bridge(b: Batch) {
  for (const p of passages) {
    if (p.id !== 'jrBridgeEast3f' && p.id !== 'jrBridgeWest3f') continue
    const [x, z] = localPoint(p.x, p.z, p.yaw, p.width * 0.31, 0.113)
    exitLamp(b, x, p.height + 0.083, z, p.yaw)
  }
}

function toki(b: Batch) {
  drain(b, 0, 36.16, 36.32)
  joint(b, 0, -40.42, 36.24)
  const well = southEscalatorWell
  for (const [a, c] of [[-18.08, well.x0 - 0.12], [well.x1 + 0.12, 18.08]])
    joint(b, (a + c) / 2, well.z0 - 0.34, c - a)
}

export function microDetails(scene: T.Scene) {
  const root = new T.Group()
  root.name = 'JR micro details'
  scene.add(root)
  function zone(name: string, level: number, draw: (b: Batch) => void) {
    const g = new T.Group()
    g.position.y = level
    g.name = name
    root.add(g)
    const b = new Batch(g)
    draw(b)
    b.finish(42)
  }
  zone('Central and north-south halls', 0, central)
  zone('West and Sakurabashi', 0, west)
  zone('Midosuji', 0, east)
  zone('M2 stairheads', 3, mezzanine)
  zone('Umekita exits', -6, umekita)
  zone('Atrium and South Gate deck', 6, transferDeck)
  zone('Bridge doors', 12, bridge)
  zone('Toki deck', TOKI_Y, toki)
  return (p: Pos) => {
    for (const g of root.children) g.visible = Math.abs(p.y - g.position.y) < 3
  }
}
