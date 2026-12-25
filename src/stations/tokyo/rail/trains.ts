import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { Batch, canvas, glass, glow, label, onResetArt, random, solid, steel } from '../../../core/art.ts'
import type { Pos } from '../../../core/world.ts'
import { bindGates } from '../../../kit/rail/motion.ts'
import { signMaterial } from '../../../kit/signage/canvas.ts'
import { buildTrainActor, createTokyoCarPool } from './carriages.ts'
import {
  barrierExtent,
  contactHeight,
  doorCenters,
  headlightEnd,
  installTokyoRailHooks,
  nearestOnTrack,
  platforms,
  tracks,
  trainState,
  type Platform,
  type TokyoTrack,
} from './rail.ts'

const DARK = 0x202831
const ALUMINUM = 0xb9c3c8
const PORCELAIN = 0xe7eae6
const YELLOW = 0xffbe2e
const CONCRETE = 0x62676c
const VIADUCT_SLAB = 0x565c62

let ballastMatCache: T.MeshStandardMaterial | undefined
let slabTrackMatCache: T.MeshStandardMaterial | undefined
let tactileMatCache: T.MeshStandardMaterial | undefined
let kioskMatCache: T.MeshBasicMaterial | undefined
let plustaMatCache: T.MeshBasicMaterial | undefined
let hazardMatCache: T.MeshBasicMaterial | undefined

onResetArt(() => {
  for (const m of [ballastMatCache, slabTrackMatCache, tactileMatCache, kioskMatCache, plustaMatCache, hazardMatCache]) {
    if (!m) continue
    m.map?.dispose()
    m.dispose()
  }
  ballastMatCache =
    slabTrackMatCache =
    tactileMatCache =
    kioskMatCache =
    plustaMatCache =
    hazardMatCache =
      undefined
})

function ballastMaterial(): T.MeshStandardMaterial {
  if (ballastMatCache) return ballastMatCache
  const rand = random(7319)
  const map = canvas(512, 512, (c) => {
    c.fillStyle = '#4e4b49'
    c.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 16000; i++) {
      const x = rand() * 512
      const y = rand() * 512
      const w = rand() * 6.5 + 2
      c.fillStyle = ['#6e6a63', '#494440', '#79756d', '#3a3734', '#5c5550'][i % 5]
      c.fillRect(x, y, w, w * 0.72)
    }
  })
  map.wrapS = T.RepeatWrapping
  map.wrapT = T.RepeatWrapping
  ballastMatCache = new T.MeshStandardMaterial({ map, roughness: 0.96, metalness: 0.04 })
  return ballastMatCache
}

function slabTrackMaterial(): T.MeshStandardMaterial {
  if (slabTrackMatCache) return slabTrackMatCache
  const rand = random(4211)
  const map = canvas(512, 512, (c) => {
    // Modern JR Shinkansen precast concrete slab track (スラブ軌道)
    c.fillStyle = '#7e8388'
    c.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 4000; i++) {
      c.fillStyle = i % 2 ? 'rgba(255,255,255,0.08)' : 'rgba(20,24,28,0.1)'
      c.fillRect(rand() * 512, rand() * 512, rand() * 5 + 1, 2)
    }
    // Precast slab panel expansion joints & cylindrical grout pockets
    c.fillStyle = '#4b5056'
    c.fillRect(0, 250, 512, 10)
    c.fillStyle = '#5c6268'
    for (const x of [92, 420]) {
      c.fillRect(x - 16, 0, 32, 512)
    }
    // Elastic fastener pad rows along standard gauge rails
    c.fillStyle = '#2d3238'
    for (let y = 16; y < 512; y += 64) {
      c.fillRect(102, y, 54, 24)
      c.fillRect(356, y, 54, 24)
    }
  })
  map.wrapS = T.RepeatWrapping
  map.wrapT = T.RepeatWrapping
  slabTrackMatCache = new T.MeshStandardMaterial({ map, roughness: 0.84, metalness: 0.06 })
  return slabTrackMatCache
}

function platformTactileMaterial(): T.MeshStandardMaterial {
  if (tactileMatCache) return tactileMatCache
  const rand = random(881)
  const map = canvas(512, 1024, (c) => {
    // Platform edge runs along V (vertical axis in UV = along Z); U=0 is track lip, U=1 is inward
    c.fillStyle = '#c4c5be'
    c.fillRect(0, 0, 512, 1024)
    // Stone coping tiles
    for (let y = 0; y < 1024; y += 256) {
      c.fillStyle = (y / 256) % 2 ? '#c2c3bb' : '#c8c9c2'
      c.fillRect(0, y + 2, 512, 252)
    }
    // Subtle surface grain
    for (let i = 0; i < 9000; i++) {
      c.fillStyle = i % 2 ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.12)'
      c.fillRect(rand() * 512, rand() * 1024, 3, 3)
    }
    // White edge band + subtle dark warning groove near track lip
    c.fillStyle = '#ecebe2'
    c.fillRect(18, 0, 36, 1024)
    c.fillStyle = '#5e5d59'
    c.fillRect(58, 0, 22, 1024)
    // Bright JIS yellow tactile warning blocks (点字ブロック)
    c.fillStyle = '#f6bd1a'
    c.fillRect(290, 0, 182, 1024)
    for (let block = 0; block < 6; block++) {
      const y0 = (block * 1024) / 6
      c.fillStyle = '#c48f0e'
      c.fillRect(290, y0, 182, 3)
      for (let r = 0; r < 5; r++) {
        for (let col = 0; col < 4; col++) {
          const cx = 315 + col * 38
          const cy = y0 + 20 + r * 32
          c.fillStyle = '#b87f0c'
          c.beginPath()
          c.arc(cx, cy + 2.5, 8.2, 0, Math.PI * 2)
          c.fill()
          c.fillStyle = '#ffda54'
          c.beginPath()
          c.arc(cx, cy, 8.0, 0, Math.PI * 2)
          c.fill()
        }
      }
    }
    // White inner safety stripe next to tactile line
    c.fillStyle = '#ece9da'
    c.fillRect(256, 0, 28, 1024)
  })
  map.wrapS = T.ClampToEdgeWrapping
  map.wrapT = T.RepeatWrapping
  map.anisotropy = 8
  tactileMatCache = new T.MeshStandardMaterial({ map, roughness: 0.78 })
  return tactileMatCache
}

function acureVendingMaterial(): T.MeshBasicMaterial {
  if (kioskMatCache) return kioskMatCache
  const map = canvas(384, 512, (c) => {
    c.fillStyle = '#eef4f8'
    c.fillRect(0, 0, 384, 512)
    // Signature JR East acure cyan-blue header
    c.fillStyle = '#0095d9'
    c.fillRect(0, 0, 384, 72)
    label(c, 'acure', 192, 36, 42, '#ffffff', 820, 'center', 340)
    // Illuminated drink bottle showcase rows
    const rowColors = ['#2e8b57', '#d9483b', '#1e78c8', '#e6a817', '#4a6e38']
    for (let r = 0; r < 4; r++) {
      const y0 = 86 + r * 66
      c.fillStyle = '#dce8f0'
      c.fillRect(16, y0, 352, 54)
      for (let col = 0; col < 8; col++) {
        c.fillStyle = rowColors[(r * 3 + col) % rowColors.length]
        c.fillRect(24 + col * 42, y0 + 8, 28, 36)
        c.fillStyle = '#ffffff'
        c.fillRect(28 + col * 42, y0 + 18, 20, 12)
      }
      // Hot/Cold bar
      c.fillStyle = r < 2 ? '#1a75d2' : '#d6362c'
      c.fillRect(16, y0 + 46, 352, 8)
    }
    // Suica IC reader & dispensing slot
    c.fillStyle = '#182430'
    c.fillRect(26, 372, 332, 114)
    c.fillStyle = '#00a0e9'
    c.fillRect(256, 386, 86, 48)
    label(c, 'Suica', 299, 410, 22, '#ffffff', 780, 'center', 76)
    c.fillStyle = '#0b1016'
    c.fillRect(42, 412, 194, 58)
  })
  kioskMatCache = new T.MeshBasicMaterial({ map, toneMapped: false })
  return kioskMatCache
}

function plustaKioskMaterial(): T.MeshBasicMaterial {
  if (plustaMatCache) return plustaMatCache
  const map = canvas(512, 320, (c) => {
    // Authentic JR Central Tokaido Shinkansen orange PLUSTA upper shopfront
    // (mounted above y + 1.18 m so the 1.12 m glass stairwell rail never cuts across text!)
    c.fillStyle = '#f2efe6'
    c.fillRect(0, 0, 512, 320)
    c.fillStyle = '#f05a1a'
    c.fillRect(0, 0, 512, 82)
    label(c, 'PLUSTA', 256, 43, 52, '#ffffff', 860, 'center', 440)
    // Crisp dark bilingual ribbon directly under the orange fascia (well above rail height)
    c.fillStyle = '#262b32'
    c.fillRect(0, 82, 512, 42)
    label(c, '駅弁・お飲み物・お土産  Ekiben & Drinks', 256, 103, 21, '#f8f4e8', 680, 'center', 476)
    // Illuminated bento / coffee / souvenir window display
    c.fillStyle = '#24303c'
    c.fillRect(20, 134, 472, 174)
    const cg = c.createLinearGradient(0, 140, 0, 302)
    cg.addColorStop(0, '#fff4dc')
    cg.addColorStop(1, '#e8d7b8')
    c.fillStyle = cg
    c.fillRect(28, 142, 456, 158)
    // Shelf lines & colorful Ekiben packages
    const boxColors = ['#c93b2b', '#2266a8', '#2a7d4a', '#d9961e', '#784830']
    for (let r = 0; r < 3; r++) {
      const ry = 152 + r * 48
      c.fillStyle = '#827362'
      c.fillRect(36, ry + 34, 440, 5)
      for (let col = 0; col < 7; col++) {
        c.fillStyle = boxColors[(r * 2 + col) % boxColors.length]
        c.fillRect(46 + col * 61, ry + 6, 48, 26)
      }
    }
  })
  plustaMatCache = new T.MeshBasicMaterial({ map, toneMapped: false })
  return plustaMatCache
}

function bufferHazardMaterial(): T.MeshBasicMaterial {
  if (hazardMatCache) return hazardMatCache
  hazardMatCache = signMaterial(
    'tokyo-buffer-hazard',
    2.1,
    0.46,
    (c, w, h) => {
      c.fillStyle = '#f2c318'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#d62828'
      for (let x = -h; x < w + h; x += h * 0.72) {
        c.beginPath()
        c.moveTo(x, h)
        c.lineTo(x + h * 0.36, h)
        c.lineTo(x + h * 0.86, 0)
        c.lineTo(x + h * 0.5, 0)
        c.closePath()
        c.fill()
      }
      c.strokeStyle = '#181c20'
      c.lineWidth = 6
      c.strokeRect(3, 3, w - 6, h - 6)
    },
    { pxPerMeter: 240, maxW: 512, maxH: 128, name: 'Tokyo buffer stop hazard beam', role: 'buffer-hazard' },
  )
  return hazardMatCache
}

function buildFlatStrip(
  x0: number,
  x1: number,
  y: number,
  z0: number,
  z1: number,
  u0: number,
  u1: number,
  repeatPerMeter: number,
) {
  const g = new T.BufferGeometry()
  const len = z1 - z0
  const vMax = len / repeatPerMeter
  const positions = new Float32Array([
    x0, y, z0,
    x1, y, z0,
    x1, y, z1,
    x0, y, z1,
  ])
  const normals = new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0])
  const uvs = new Float32Array([u0, 0, u1, 0, u1, vMax, u0, vMax])
  g.setAttribute('position', new T.BufferAttribute(positions, 3))
  g.setAttribute('normal', new T.BufferAttribute(normals, 3))
  g.setAttribute('uv', new T.BufferAttribute(uvs, 2))
  // Winding facing +Y upward: (0, 3, 2) and (0, 2, 1)
  g.setIndex([0, 3, 2, 0, 2, 1])
  return g
}

function trackExtent(t: TokyoTrack): readonly [zFrom: number, zTo: number] {
  const zFrom = t.endType === 'dead-end-north' && t.bufferZ !== undefined ? t.bufferZ - 5 : -460
  const zTo = t.endType === 'dead-end-south' && t.bufferZ !== undefined ? t.bufferZ + 5 : 460
  return [zFrom, zTo]
}

function addBufferStop(b: Batch, t: TokyoTrack) {
  if (t.bufferZ === undefined) return
  const bz = t.bufferZ
  // openDir = direction facing approaching trains (-1 North for dead-end-south, +1 South for dead-end-north)
  const openDir = t.direction
  const gaugeHalf = t.shinkansen ? 0.718 : 0.534
  const spanW = t.shinkansen ? 2.28 : 1.94
  const y = t.y

  // Heavy steel sill & rail clamp beams anchored into trackbed
  b.block(t.x, y - 1.18, bz - openDir * 0.9, spanW, 0.22, 2.7, 0x3b424a, steel)
  for (const dx of [-gaugeHalf, gaugeHalf]) {
    const rx = t.x + dx
    b.block(rx, y - 1.09, bz - openDir * 0.9, 0.24, 0.14, 2.8, 0x2c3238, steel)
    // Inclined compression leg & rear raking tension strut
    b.pipe(rx, y - 1.04, bz + openDir * 0.22, rx, y - 0.18, bz - openDir * 0.28, 0.18, 0x4b545d, steel, true)
    b.pipe(rx, y - 1.04, bz - openDir * 1.9, rx, y - 0.18, bz - openDir * 0.28, 0.17, 0x4b545d, steel, true)
    // Hydraulic shock absorber cylinder & curved bumper shoe facing openDir
    b.block(rx, y - 0.22, bz + openDir * 0.42, 0.26, 0.26, 0.68, 0x252b32, steel)
    b.block(rx, y - 0.22, bz + openDir * 0.8, 0.36, 0.36, 0.1, 0x67707a, steel)
  }
  // Cross-braced red/yellow hazard impact beam facing openDir
  b.block(t.x, y - 0.22, bz + openDir * 0.16, spanW, 0.46, 0.3, 0x2a3038, steel)
  b.wall(
    t.x,
    y - 0.22,
    bz + openDir * 0.33,
    spanW - 0.04,
    0.44,
    openDir > 0 ? 0 : Math.PI,
    bufferHazardMaterial(),
  )
  // Illuminated crimson cross stop-marker lamp (車止め標識灯)
  b.block(t.x, y + 0.26, bz + openDir * 0.08, 0.1, 0.72, 0.1, 0x363d44, steel)
  b.block(t.x, y + 0.58, bz + openDir * 0.1, 0.4, 0.4, 0.22, 0x1a1f26, steel)
  b.block(t.x, y + 0.58, bz + openDir * 0.23, 0.3, 0.3, 0.03, 0xf2f4f6)
  b.block(t.x, y + 0.58, bz + openDir * 0.255, 0.075, 0.24, 0.025, 0xff2828, glow)
  b.block(t.x, y + 0.58, bz + openDir * 0.255, 0.24, 0.075, 0.025, 0xff2828, glow)
}

function addCatenaryForTrack(b: Batch, t: TokyoTrack, zFrom: number, zTo: number) {
  const y = t.y
  const wireY = y + contactHeight(t.shinkansen)
  const messY = wireY + 0.82
  const midZ = (zFrom + zTo) / 2
  const len = zTo - zFrom
  // Contact wire & messenger catenary cable
  b.block(t.x, wireY, midZ, 0.028, 0.028, len, 0x262d34, steel)
  b.block(t.x, messY, midZ, 0.024, 0.024, len, 0x38414a, steel)
  // Periodic overhead dropper hangers & insulators suspended from canopy / approach gantries
  for (let z = Math.ceil(zFrom / 24) * 24; z <= zTo - 8; z += 24) {
    b.block(t.x, (wireY + messY) * 0.5, z, 0.022, messY - wireY, 0.022, 0x4a535c, steel)
    b.block(t.x, messY + 0.28, z, 0.14, 0.22, 0.14, 0xcfd6d8, steel)
    if (z >= t.start && z <= t.end) {
      // Hanger rod cleanly rising into canopy steelwork above
      const topY = t.shinkansen ? y + 5.65 : y + 4.95
      b.block(t.x, (messY + 0.35 + topY) * 0.5, z, 0.055, topY - (messY + 0.35), 0.055, 0x5c6670, steel)
    }
  }
}

function addApproachGantries(b: Batch) {
  // Approach viaduct overhead catenary steel portal gantries outside platform roofs
  const medians = [21.0, 39.0, 56.88, 75.0, 93.9, 113.0, 131.0, 149.0, 167.0, 185.4]
  for (const z of [-420, -356, -292, -228, -176, 176, 228, 292, 356, 420]) {
    const isNorth = z < 0
    // North portals span Conventional 1-10 + JR East Shinkansen 20-23 (x ∈ [3.2, 131.0]);
    // South portals span Through Conventional 3-10 + JR Central Shinkansen 14-19 (x ∈ [21.0, 185.4]).
    const xMin = isNorth ? 3.2 : 21.0
    const xMax = isNorth ? 131.0 : 185.4
    const beamY = 6 + 5.35
    b.block((xMin + xMax) / 2, beamY, z, xMax - xMin, 0.42, 0.36, 0x768088, steel)
    b.block((xMin + xMax) / 2, beamY + 0.48, z, xMax - xMin, 0.14, 0.36, 0x8d979f, steel)
    for (const mx of medians) {
      if (mx < xMin - 0.5 || mx > xMax + 0.5) continue
      b.block(mx, 4.5 + (beamY + 0.55 - 4.5) / 2, z, 0.34, beamY + 0.55 - 4.5, 0.42, 0x6f7982, steel)
    }
    if (isNorth) {
      // High Chuo 1-2 approach portal at y = 10 + 5.3 = 15.3 m resting squarely on Chuo edge girders
      b.block(12, 15.3, z, 17.0, 0.4, 0.34, 0x7e8890, steel)
      for (const mx of [3.75, 20.45]) {
        b.block(mx, 8.46 + (15.3 - 8.46) / 2, z, 0.32, 15.3 - 8.46, 0.38, 0x6f7982, steel)
      }
    }
  }
}

// Platform waiting rooms, acure / PLUSTA vending kiosks & stainless commuter benches.
// STRICTLY placed inside the bridged back bays (v ∈ [0.35, 3.45], |x - p.x| <= 1.32)
// of each platform's 4 stairwell cutouts where walkY is undefined on 2F/3F AND
// rampY below is <= 1.66 m (leaving > 2.5 m headroom above inclineClearance probes!).
function addPlatformFurniture(b: Batch, p: Platform) {
  const y = p.y
  const isTokaidoShk = p.number >= 14 && p.number <= 19
  const isWaitingRoomIsland = p.number >= 7

  // 1. Bridged non-walkable structural alcove deck over all 4 stairwell backs
  // (offset cleanly from V-columns at z = ±81.45 & ±10.55 so columns and kiosks never clip!)
  const bays = [
    { z: -79.7, faceDir: 1 as const, kind: isWaitingRoomIsland ? 'waiting' : 'vending' },
    { z: -12.25, faceDir: 1 as const, kind: isTokaidoShk ? 'plusta' : 'vending' },
    { z: 12.25, faceDir: -1 as const, kind: 'bench' },
    { z: 79.7, faceDir: -1 as const, kind: isWaitingRoomIsland ? 'waiting' : 'bench' },
  ] as const

  for (const bay of bays) {
    // Structural bridge deck slab strictly inside stairwell opening (|x - p.x| <= 1.34, depth 2.6 m)
    b.block(p.x, y - 0.08, bay.z, 2.68, 0.16, 2.6, 0xa8aba5)

    if (bay.kind === 'waiting') {
      // Air-conditioned glass Platform Waiting Room (待合室)
      const w = 2.48
      const d = 2.42
      const h = 2.75
      // Aluminum roof cornice & glowing warm ceiling soffit
      b.block(p.x, y + h, bay.z, w + 0.12, 0.14, d + 0.12, DARK, steel)
      b.block(p.x, y + h - 0.09, bay.z, w - 0.3, 0.04, d - 0.3, 0xfff0d0, glow)
      // Corner mullions & floor plinth
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          b.block(p.x + sx * (w / 2 - 0.05), y + h / 2, bay.z + sz * (d / 2 - 0.05), 0.1, h, 0.1, ALUMINUM, steel)
        }
        // Glazed side walls + frosted privacy band
        b.block(p.x + sx * (w / 2 - 0.04), y + h * 0.5, bay.z, 0.04, h - 0.18, d - 0.18, 0x9ec2d0, glass)
        b.block(p.x + sx * (w / 2 - 0.03), y + 1.12, bay.z, 0.048, 0.24, d - 0.18, 0xdbe2e6)
      }
      // Back glazed wall + open front doorway header
      b.block(p.x, y + h * 0.5, bay.z - bay.faceDir * (d / 2 - 0.04), w - 0.18, h - 0.18, 0.04, 0x9ec2d0, glass)
      b.block(p.x, y + 2.38, bay.z + bay.faceDir * (d / 2 - 0.04), w - 0.18, 0.62, 0.06, DARK, steel)
      // Interior oak benches
      for (const sx of [-0.72, 0.72]) {
        b.block(p.x + sx, y + 0.42, bay.z, 0.44, 0.08, 2.0, 0x9c7650)
        b.block(p.x + sx, y + 0.21, bay.z - 0.7, 0.36, 0.42, 0.08, DARK, steel)
        b.block(p.x + sx, y + 0.21, bay.z + 0.7, 0.36, 0.42, 0.08, DARK, steel)
      }
    } else if (bay.kind === 'plusta') {
      // JR Central orange PLUSTA Tokaido Shinkansen platform kiosk:
      // Solid architectural counter plinth below y + 1.16 m; illuminated PLUSTA shopfront &
      // bilingual signage strictly above y + 1.18 m so the 1.12 m glass stairwell rail never clips text!
      const w = 2.46
      const d = 2.44
      const h = 2.66
      // Lower stone/slate counter plinth (y = 0..1.16 m)
      b.block(p.x, y + 0.58, bay.z, w, 1.16, d, 0x323840)
      b.block(p.x, y + 1.16, bay.z, w + 0.08, 0.06, d + 0.08, 0xd8d5cc, steel)
      // Upper kiosk body + orange cornice (y = 1.18..2.66 m)
      b.block(p.x, y + 1.92, bay.z, w, 1.48, d, 0xeae7df)
      b.block(p.x, y + h + 0.08, bay.z, w + 0.14, 0.16, d + 0.14, 0x262c34, steel)
      b.block(p.x, y + h - 0.18, bay.z, w + 0.06, 0.36, d + 0.06, 0xf05a1a)
      b.wall(
        p.x,
        y + 1.92,
        bay.z + bay.faceDir * (d / 2 + 0.02),
        w - 0.12,
        1.44,
        bay.faceDir > 0 ? 0 : Math.PI,
        plustaKioskMaterial(),
      )
      for (const sx of [-1, 1]) {
        b.wall(
          p.x + sx * (w / 2 + 0.02),
          y + 1.92,
          bay.z,
          d - 0.16,
          1.44,
          sx > 0 ? Math.PI / 2 : -Math.PI / 2,
          plustaKioskMaterial(),
        )
      }
    } else if (bay.kind === 'vending') {
      // Twin JR East acure vending machines spread symmetrically (sx = ±0.76) cleanly framing
      // the centerline V-column at z = ±10.55 / ±81.45 with zero unreachable bench clipping!
      for (const sx of [-0.76, 0.76]) {
        b.block(p.x + sx, y + 0.96, bay.z - bay.faceDir * 0.38, 0.96, 1.92, 0.78, 0xe8eff4, steel)
        b.wall(
          p.x + sx,
          y + 0.98,
          bay.z + bay.faceDir * 0.03,
          0.9,
          1.78,
          bay.faceDir > 0 ? 0 : Math.PI,
          acureVendingMaterial(),
        )
      }
      // Low stainless recycling bins flanking cleanly beside the machines (clear of center column)
      for (const sx of [-0.76, 0.76]) {
        b.block(p.x + sx, y + 0.46, bay.z + bay.faceDir * 0.62, 0.44, 0.92, 0.36, 0xb8c0c4, steel)
        b.block(p.x + sx, y + 0.78, bay.z + bay.faceDir * 0.81, 0.24, 0.14, 0.02, sx < 0 ? 0x2678c8 : 0x2c8a4c)
      }
    } else {
      // Twin flanking stainless commuter benches + recycling bins clear of centerline V-column
      for (const sx of [-0.72, 0.72]) {
        b.block(p.x + sx, y + 0.44, bay.z, 0.86, 0.08, 1.6, 0xa8b3ba, steel)
        b.block(p.x + sx, y + 0.74, bay.z - bay.faceDir * 0.78, 0.86, 0.4, 0.06, 0x394652, steel)
        for (const sz of [-0.6, 0.6]) {
          b.block(p.x + sx, y + 0.22, bay.z + sz, 0.72, 0.44, 0.08, DARK, steel)
        }
      }
      for (const sx of [-0.64, 0.64]) {
        b.block(p.x + sx, y + 0.46, bay.z + bay.faceDir * 0.98, 0.4, 0.92, 0.36, 0xb8c0c4, steel)
        b.block(p.x + sx, y + 0.78, bay.z + bay.faceDir * 1.17, 0.22, 0.14, 0.02, sx < 0 ? 0x2678c8 : 0xd9483b)
      }
    }
  }
}

// Build static PSD cabinets/fences (batched into wingBatch) AND animated sliding
// door leaves (1 Group + 1 bindGates per PSD track for <= 2 draw calls per track!).
function buildPlatformBarrier(
  wingGroup: T.Group,
  wingBatch: Batch,
  t: TokyoTrack,
): { readonly group: T.Group; readonly update: (doors: number) => void } | undefined {
  if (t.barrier === 'paint') return undefined

  const y = t.y
  // Positioned strictly inside platformEdges 0.374 m solid band (zero grid/margin clearance hits!)
  const lat = t.side * (t.shinkansen ? 2.0 : 1.8)
  const bx = t.x - lat
  const extent = barrierExtent(t)
  const doors = doorCenters(t)
  const isShkScreen = t.barrier === 'shinkansen-screen'
  const isShkFence = t.barrier === 'shinkansen-fence'
  const half = t.shinkansen ? 0.84 : 1.02
  const height = t.shinkansen ? 1.3 : 1.28

  // End guardrails beyond train length out to platform North/South ends
  for (const [z0, z1] of [
    [t.start + 0.2, -extent],
    [extent, t.end - 0.2],
  ] as const) {
    const span = z1 - z0
    if (span < 0.3) continue
    const mid = (z0 + z1) / 2
    for (const h of [0.28, 0.68, 1.16]) {
      wingBatch.block(bx, y + h, mid, 0.07, 0.065, span, ALUMINUM, steel)
    }
    for (let z = z0; z <= z1; z += 3.0) {
      wingBatch.block(bx, y + 0.6, z, 0.08, 1.2, 0.08, ALUMINUM, steel)
    }
  }

  // Fixed cabinets / safety fence panels between doorways
  let cursor = -extent
  for (const dz of [...doors, extent + half]) {
    const segLen = dz - half - cursor
    if (segLen > 0.16) {
      const midZ = cursor + segLen / 2
      if (isShkFence) {
        // JR East Tohoku/Hokuriku stainless horizontal-bar Shinkansen safety fence
        wingBatch.block(bx, y + 0.62, midZ, 0.04, 1.1, segLen - 0.08, 0x9ab4c0, glass)
        wingBatch.block(bx, y + 0.1, midZ, 0.12, 0.18, segLen, 0x768088, steel)
        wingBatch.block(bx, y + 1.22, midZ, 0.11, 0.07, segLen, ALUMINUM, steel)
        wingBatch.block(bx, y + 0.68, midZ, 0.09, 0.045, segLen, ALUMINUM, steel)
        const posts = Math.max(1, Math.round(segLen / 2.2))
        for (let k = 0; k <= posts; k++) {
          wingBatch.block(bx, y + 0.62, cursor + (segLen * k) / posts, 0.1, 1.24, 0.09, ALUMINUM, steel)
        }
      } else {
        // Sliding PSD fixed housing cabinets (white JR East / brushed steel JR Central)
        const cabColor = isShkScreen ? 0xbec6cb : PORCELAIN
        wingBatch.block(bx, y + height / 2, midZ, 0.21, height, segLen, cabColor, isShkScreen ? steel : solid)
        wingBatch.block(bx, y + height + 0.01, midZ, 0.23, 0.04, segLen, ALUMINUM, steel)
        wingBatch.block(bx, y + 0.08, midZ, 0.22, 0.16, segLen, DARK)
        // Line-color identification band facing platform interior
        wingBatch.block(bx - t.side * 0.112, y + 0.84, midZ, 0.018, 0.12, segLen, t.color)
        // Yellow pinch-caution edge caps on cabinet ends
        if (segLen > 0.6) {
          for (const s of [-1, 1]) {
            wingBatch.block(bx, y + height - 0.05, midZ + s * (segLen / 2 - 0.14), 0.235, 0.09, 0.26, YELLOW)
          }
        }
      }
    }
    cursor = dz + half
    if (dz >= extent) break
  }

  if (isShkFence) return undefined

  // Animated sliding PSD leaves: pack North (+PI/2 -> -Z) and South (-PI/2 -> +Z) leaves
  // into ONE InstancedMesh batch so a single bindGates slides both halves cleanly apart!
  const gateGroup = new T.Group()
  gateGroup.name = `psd-${t.number}`
  wingGroup.add(gateGroup)
  const gb = new Batch(gateGroup)
  const slideReach = half * 0.92

  for (const dz of doors) {
    for (const dir of [-1, 1] as const) {
      // dir = +1 opens South (+Z) using ry = -PI/2; dir = -1 opens North (-Z) using ry = +PI/2
      const rot = dir > 0 ? -Math.PI / 2 : Math.PI / 2
      const lz = dz + (dir * half) / 2
      const leafW = half - 0.02
      gb.block(bx, y + height * 0.54, lz, leafW, height - 0.24, 0.036, 0x8fb8c4, glass, rot)
      gb.block(bx, y + 0.15, lz, leafW, 0.26, 0.068, isShkScreen ? ALUMINUM : PORCELAIN, steel, rot)
      gb.block(bx, y + height - 0.06, lz, leafW, 0.09, 0.072, ALUMINUM, steel, rot)
      gb.block(bx, y + 0.84, lz, leafW, 0.1, 0.056, t.color, steel, rot)
      gb.block(bx, y + height / 2, dz + dir * 0.03, 0.05, height - 0.08, 0.075, YELLOW, steel, rot)
    }
  }
  gb.finish()
  for (const m of gateGroup.children) m.castShadow = false
  const move = bindGates(gateGroup, slideReach)
  return {
    group: gateGroup,
    update: (openAmount: number) => move(openAmount * slideReach),
  }
}

export function railNetwork(scene: T.Scene, gpu = true): (time: number, pos: Pos) => void {
  installTokyoRailHooks()

  const root = new T.Group()
  root.name = 'tokyo-rail-network'
  scene.add(root)

  const convInfra = new T.Group()
  convInfra.name = 'rail-infra-conventional'
  const shkInfra = new T.Group()
  shkInfra.name = 'rail-infra-shinkansen'
  root.add(convInfra, shkInfra)

  const convBatch = new Batch(convInfra)
  const shkBatch = new Batch(shkInfra)

  const ballastGeos: T.BufferGeometry[] = []
  const slabGeos: T.BufferGeometry[] = []
  const convTactileGeos: T.BufferGeometry[] = []
  const shkTactileGeos: T.BufferGeometry[] = []

  // Inter-track continuous viaduct deck fillers at y = 6 - 1.54 = 4.46 (keeps 1F sealed cleanly!)
  for (const [x0, x1, z0, z1, isShk] of [
    [19.5, 22.5, -440, 440, false],
    [37.5, 40.5, -440, 440, false],
    [55.5, 58.3, -440, 440, false],
    [73.8, 76.2, -440, 440, false],
    [91.8, 95.8, -440, 440, false],
    [112.0, 114.0, -440, 165, true],
    [130.0, 132.0, -440, 440, true],
    [148.0, 150.0, -175, 440, true],
    [166.0, 168.0, -175, 440, true],
  ] as const) {
    const b = isShk ? shkBatch : convBatch
    b.block((x0 + x1) / 2, 6 - 1.54, (z0 + z1) / 2, x1 - x0, 0.26, z1 - z0, VIADUCT_SLAB)
  }

  // Chuo 1-2 elevated 3F viaduct edge beams (y = 10 - 1.54 = 8.46, keeping west side low for red brick view!)
  convBatch.block(3.75, 10 - 1.02, -160, 0.28, 1.05, 560, CONCRETE)
  convBatch.block(20.45, 10 - 1.02, -160, 0.28, 1.05, 560, CONCRETE)
  // East Yaesu outer Shinkansen parapet along Track 19
  shkBatch.block(185.1, 6 - 0.86, 140, 0.3, 1.38, 630, CONCRETE)

  // Approach viaduct overhead catenary portals
  addApproachGantries(convBatch)

  // Platform end fences & stairwell-back furniture (waiting rooms, acure / PLUSTA kiosks, benches)
  for (const p of platforms) {
    const b = p.shinkansen ? shkBatch : convBatch
    addPlatformFurniture(b, p)
    // Platform North & South end stainless safety fences (strictly inside platformEdges 0.136 m wall)
    for (const endZ of [p.zFrom, p.zTo]) {
      b.block(p.x, p.y + 0.6, endZ, p.width - 0.2, 1.18, 0.04, 0x9cb8c4, glass)
      b.block(p.x, p.y + 1.18, endZ, p.width - 0.12, 0.07, 0.09, ALUMINUM, steel)
      b.block(p.x, p.y + 0.12, endZ, p.width - 0.12, 0.14, 0.09, DARK)
      for (let dx = -p.width / 2 + 0.4; dx <= p.width / 2 - 0.3; dx += 2.2) {
        b.block(p.x + dx, p.y + 0.6, endZ, 0.07, 1.2, 0.08, ALUMINUM, steel)
      }
    }
  }

  // Per-track infrastructure, rails, sleepers, buffer stops, catenary, PSDs & animated trains
  const pool = createTokyoCarPool(gpu)
  const actors = tracks.map((t) => {
    const wingGroup = t.shinkansen ? shkInfra : convInfra
    const b = t.shinkansen ? shkBatch : convBatch
    const [zFrom, zTo] = trackExtent(t)
    const len = zTo - zFrom
    const midZ = (zFrom + zTo) / 2
    const y = t.y
    const deckW = t.shinkansen ? 4.08 : 3.64
    const gaugeHalf = t.shinkansen ? 0.718 : 0.534

    // Concrete viaduct slab under track
    b.block(t.x, y - 1.54, midZ, deckW, 0.26, len, VIADUCT_SLAB)

    // Ballast (1-10) or Concrete Slab Track (14-23) ribbon
    if (t.shinkansen) {
      slabGeos.push(buildFlatStrip(t.x - 1.72, t.x + 1.72, y - 1.38, zFrom, zTo, 0, 1, 4.5))
    } else {
      ballastGeos.push(buildFlatStrip(t.x - 1.66, t.x + 1.66, y - 1.38, zFrom, zTo, 0, 1, 3.6))
      // Concrete sleepers inside station & near throats
      const sStart = Math.max(zFrom + 2, t.start - 24)
      const sEnd = Math.min(zTo - 2, t.end + 24)
      for (let z = sStart; z <= sEnd; z += 1.0) {
        b.block(t.x, y - 1.31, z, 2.1, 0.14, 0.22, 0x7d7971)
      }
    }

    // Twin steel rails (top of rail = y - 1.075 m)
    for (const dx of [-gaugeHalf, gaugeHalf]) {
      b.block(t.x + dx, y - 1.155, midZ, 0.068, 0.14, len, 0x6f5443, steel)
      b.block(t.x + dx, y - 1.095, midZ, 0.082, 0.04, len, 0xbec0bc, steel)
    }

    // Platform coping lip, concrete apron wall & under-platform warm LED edge strip
    const edgeX = t.x - t.side * (t.shinkansen ? 1.82 : 1.61)
    const platLen = t.end - t.start
    const platMid = (t.start + t.end) / 2
    b.block(edgeX - t.side * 0.05, y - 0.14, platMid, 0.14, 0.28, platLen, 0xaeaea6)
    b.block(edgeX - t.side * 0.22, y - 0.88, platMid, 0.24, 1.24, platLen, 0x5d5c59)
    for (let z = t.start + 6; z <= t.end - 6; z += 10) {
      b.block(edgeX + t.side * 0.03, y - 0.34, z, 0.08, 0.04, 1.4, 0xffe4ad, glow)
    }

    // Platform surface yellow tactile strip ribbon (flush at y + 0.015, 1.05 m wide inward from lip)
    const innerX = edgeX - t.side * 1.05
    const xMin = Math.min(edgeX, innerX)
    const xMax = Math.max(edgeX, innerX)
    const u0 = edgeX < innerX ? 0 : 1
    const u1 = edgeX < innerX ? 1 : 0
    const stripGeo = buildFlatStrip(xMin, xMax, y + 0.015, t.start, t.end, u0, u1, 2.1)
    if (t.shinkansen) shkTactileGeos.push(stripGeo)
    else convTactileGeos.push(stripGeo)

    // Dead-end hydraulic buffer stops & overhead catenary wires
    addBufferStop(b, t)
    addCatenaryForTrack(b, t, zFrom, zTo)

    // Animated platform screen doors (1-6 & 14-19) or safety fences (20-23)
    const psd = buildPlatformBarrier(wingGroup, b, t)

    // Animated GPU-instanced train actor
    const trainGroup = new T.Group()
    trainGroup.name = `track-train-${t.number}`
    trainGroup.position.y = y
    root.add(trainGroup)
    const updateTrain = buildTrainActor(trainGroup, t, pool)

    return { t, trainGroup, updateTrain, psd }
  })

  convBatch.finish()
  shkBatch.finish()

  // Attach merged textured floor/trackbed ribbons (4 total draw calls across all 20 tracks!)
  if (ballastGeos.length) {
    const m = new T.Mesh(mergeGeometries(ballastGeos), ballastMaterial())
    m.name = 'tokyo-ballast-beds'
    m.receiveShadow = true
    convInfra.add(m)
  }
  if (slabGeos.length) {
    const m = new T.Mesh(mergeGeometries(slabGeos), slabTrackMaterial())
    m.name = 'tokyo-shinkansen-slabs'
    m.receiveShadow = true
    shkInfra.add(m)
  }
  const tactileMat = platformTactileMaterial()
  if (convTactileGeos.length) {
    const m = new T.Mesh(mergeGeometries(convTactileGeos), tactileMat)
    m.name = 'tokyo-conv-tactile-strips'
    m.receiveShadow = true
    convInfra.add(m)
  }
  if (shkTactileGeos.length) {
    const m = new T.Mesh(mergeGeometries(shkTactileGeos), tactileMat)
    m.name = 'tokyo-shk-tactile-strips'
    m.receiveShadow = true
    shkInfra.add(m)
  }

  for (const grp of [convInfra, shkInfra]) {
    grp.traverse((o) => {
      if (o instanceof T.Mesh) o.castShadow = false
    })
  }

  return (time: number, pos: Pos) => {
    // Hide elevated rail infrastructure & trains while deep in B1, under the solid 1F concourse roof,
    // or outside on the west Marunouchi forecourt occluded by the 17-35 m Marunouchi brick building.
    const under1fCeiling =
      pos.y < 1.2 && pos.x >= 0 && pos.x <= 184 && pos.z >= -124 && pos.z <= 93
    const behindMarunouchiBrick =
      pos.y < 2.0 && pos.x < -24 && Math.abs(pos.z) < 155
    const elevatedVisible = pos.y >= -1 && !under1fCeiling && !behindMarunouchiBrick
    root.visible = elevatedVisible
    if (!elevatedVisible) return

    // Wing-level culling keeps draw calls lean when standing on Marunouchi/conventional vs Shinkansen
    convInfra.visible = pos.x < 118
    shkInfra.visible = pos.x > 66

    for (const { t, trainGroup, updateTrain, psd } of actors) {
      const { along, cross } = nearestOnTrack(t, pos.x, pos.z)
      const lateral = Math.hypot(cross, pos.y - t.y)
      const active = lateral < 36
      trainGroup.visible = active
      if (psd) psd.group.visible = lateral < 32
      if (!active) continue
      const state = trainState(t, time)
      if (psd && psd.group.visible) psd.update(state.doors)
      updateTrain(state, headlightEnd(t, time), along, lateral)
    }
  }
}
