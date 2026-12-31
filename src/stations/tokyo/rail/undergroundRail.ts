import * as T from 'three'
import { Batch, canvas, glass, glow, label, solid, steel, steelGray } from '../../../core/art.ts'
import type { Pos } from '../../../core/world.ts'
import {
  undergroundTracks,
  undergroundTrainState,
  type UndergroundTrackSpec,
} from './undergroundProfiles.ts'

export * from './undergroundProfiles.ts'

// =============================================================================
// 3D DEEP UNDERGROUND RAIL TRACKS, PLATFORM DOORS, & ANIMATED SUBWAY TRAINS
// =============================================================================
function buildLiveryColors(livery: UndergroundTrackSpec['livery']) {
  if (livery === 'e259-nex') {
    return { body: 0xf4f5f6, roof: 0xd91822, stripe: 0x1a1e24, stripe2: 0xd91822 }
  }
  if (livery === 'e235-sobu') {
    return { body: 0xd6dce2, roof: 0x767f88, stripe: 0x0066cc, stripe2: 0xf5e8c8 }
  }
  if (livery === 'e231-musashino') {
    return { body: 0xd4dae0, roof: 0x767e86, stripe: 0xe85d22, stripe2: 0x784421 }
  }
  return { body: 0xd8dee4, roof: 0x788088, stripe: 0xc9252f, stripe2: 0xf0f2f4 }
}

function buildUndergroundTrainGroup(spec: UndergroundTrackSpec) {
  const group = new T.Group()
  group.name = `train-${spec.placeId}`
  const b = new Batch(group)
  const col = buildLiveryColors(spec.livery)

  // Compact 7-car (Sobu) / 6-car (N'EX & Keiyo) visual consist fitting cleanly inside platform vaults
  const visualCars = spec.livery === 'e259-nex' ? 6 : spec.group === 'keiyo' ? 6 : 7
  const carLen = 19.2
  const pitch = 19.8
  const halfSpan = ((visualCars - 1) * pitch) / 2
  const railY = -1.075

  for (let i = 0; i < visualCars; i++) {
    const posAlong = -halfSpan + i * pitch
    const isEnd = i === 0 || i === visualCars - 1
    // Car body aligned along local +Z (rotated 90 deg for East-West Keiyo tracks)
    b.block(0, railY + 2.02, posAlong, 2.92, 2.96, carLen, col.body, steel)
    // Roof & HVAC pods
    b.block(0, railY + 3.55, posAlong, 2.68, 0.22, carLen - 0.3, col.roof, steel)
    b.block(0, railY + 3.74, posAlong, 1.56, 0.18, 4.6, 0x9aa2aa, steel)
    // Underbody bogie skirt
    b.block(0, railY + 0.42, posAlong, 2.66, 0.62, carLen - 0.4, 0x262c32, steel)
    // Iconic horizontal line livery stripes along both sides
    for (const s of [-1, 1]) {
      b.block(s * 1.47, railY + 1.38, posAlong, 0.03, 0.28, carLen - 0.1, col.stripe, solid)
      b.block(s * 1.47, railY + 1.18, posAlong, 0.03, 0.12, carLen - 0.1, col.stripe2, solid)
      // Continuous illuminated passenger window band
      b.block(s * 1.465, railY + 2.38, posAlong, 0.03, 0.88, carLen - 1.4, 0xffecc6, glow)
      // Vertical steel window mullions
      for (let wz = -7.2; wz <= 7.2; wz += 2.4) {
        b.block(s * 1.48, railY + 2.38, posAlong + wz, 0.03, 0.9, 0.16, col.body, steel)
      }
    }
    // Cab front fascia, windshield & warm headlights on lead/tail cars
    if (isEnd) {
      const endSign = i === 0 ? -1 : 1
      const zFace = posAlong + endSign * (carLen * 0.5 + 0.04)
      b.block(0, railY + 2.02, zFace, 2.86, 2.88, 0.1, spec.livery === 'e259-nex' ? 0x1a1e24 : col.body, steel)
      b.block(0, railY + 2.45, zFace + endSign * 0.05, 2.35, 0.92, 0.04, 0x203446, glass)
      b.block(0, railY + 1.56, zFace + endSign * 0.05, 2.4, 0.22, 0.04, col.stripe, glow)
      for (const hx of [-0.95, 0.95]) {
        b.dot(hx, railY + 1.24, zFace + endSign * 0.08, 0.26, 0.18, 0.1, endSign === spec.direction ? 0xfff4d4 : 0xff3b30, glow)
      }
    }
  }

  b.finish()
  return group
}

export function undergroundRailNetwork(scene: T.Object3D): (time: number, pos: Pos) => void {
  const root = new T.Group()
  root.name = 'Tokyo Deep Underground Rail Network'
  scene.add(root)

  const b = new Batch(root)

  // 1. Subterranean Track Beds, Dual Steel Rails, Sleepers, Dead-End Buffers & Platform Screen Doors!
  for (const spec of undergroundTracks) {
    const railY = spec.y - 1.075
    const isZ = spec.axis === 'z'
    const cMin = isZ ? -104 : -58
    const cMax = isZ ? 104 : 116
    const span = cMax - cMin
    const cMid = (cMin + cMax) * 0.5

    // Concrete ballast bed beneath track
    if (isZ) {
      b.block(spec.fixedCoord, railY - 0.16, cMid, 3.3, 0.28, span, 0x2c3036, solid)
      // Twin running rails (1.067 m narrow gauge)
      for (const dr of [-0.533, 0.533]) {
        b.block(spec.fixedCoord + dr, railY + 0.04, cMid, 0.08, 0.12, span, 0x868f98, steel)
      }
      // Concrete sleepers every 2.0 m
      for (let z = cMin + 1; z <= cMax - 1; z += 2.0) {
        b.block(spec.fixedCoord, railY - 0.02, z, 2.05, 0.08, 0.22, 0x565b62, solid)
      }
      // Platform edge half-height automatic screen door fence (strictly flush along platform coping!)
      const doorX = spec.fixedCoord + spec.platformSide * 1.66
      b.block(doorX, spec.y + 0.62, 0, 0.14, 1.24, 194, 0xcfd4d8, steel)
      b.block(doorX, spec.y + 1.02, 0, 0.16, 0.14, 194, parseInt(spec.colorHex.slice(1), 16), solid)
    } else {
      b.block(cMid, railY - 0.16, spec.fixedCoord, span, 0.28, 3.3, 0x2c3036, solid)
      for (const dr of [-0.533, 0.533]) {
        b.block(cMid, railY + 0.04, spec.fixedCoord + dr, span, 0.12, 0.08, 0x868f98, steel)
      }
      for (let x = cMin + 1; x <= cMax - 1; x += 2.0) {
        b.block(x, railY - 0.02, spec.fixedCoord, 0.22, 0.08, 2.05, 0x565b62, solid)
      }
      // West dead-end hydraulic buffer stop on Keiyo Line (at x = -57.5)
      if (spec.deadEnd) {
        b.block(-57.4, railY + 0.68, spec.fixedCoord, 1.4, 1.36, 2.6, 0xc93b2b, steel)
        b.block(-56.6, railY + 1.15, spec.fixedCoord, 0.12, 0.24, 1.8, 0xffd238, glow)
      }
      // Platform edge screen door barrier along Keiyo island
      const doorZ = spec.fixedCoord + spec.platformSide * 1.66
      b.block(29, spec.y + 0.62, doorZ, 166, 1.24, 0.14, 0xcfd4d8, steel)
      b.block(29, spec.y + 1.02, doorZ, 166, 0.14, 0.16, parseInt(spec.colorHex.slice(1), 16), solid)
    }
  }

  // 2. Crisp Platform Track Number Boards (illuminated LED panels above Sobu B5F & Keiyo B4F)
  const boardTex = canvas(1024, 512, (c) => {
    c.fillStyle = '#141a22'
    c.fillRect(0, 0, 1024, 512)
    undergroundTracks.forEach((t, idx) => {
      const col = idx % 2
      const row = Math.floor(idx / 2)
      const x = col * 512
      const y = row * 128
      c.fillStyle = '#111822'
      c.fillRect(x + 4, y + 4, 504, 120)
      c.fillStyle = t.colorHex
      c.fillRect(x + 4, y + 4, 122, 120)
      label(c, t.trackLabel, x + 65, y + 66, 36, '#ffffff', 900, 'center', 112)
      label(c, `${t.service}  ${t.destinationJp}`, x + 144, y + 48, 28, '#ffd478', 800, 'left', 350)
      label(c, `${t.lineEn}  ·  ${t.cars}両`, x + 144, y + 94, 22, '#cfe4f8', 650, 'left', 350)
    })
  })
  const boardMat = new T.MeshBasicMaterial({ map: boardTex, toneMapped: false })
  undergroundTracks.forEach((t, idx) => {
    const col = idx % 2
    const row = Math.floor(idx / 2)
    const u0 = (col * 512 + 2) / 1024
    const u1 = ((col + 1) * 512 - 2) / 1024
    const v1 = 1 - (row * 128 + 2) / 512
    const v0 = 1 - ((row + 1) * 128 - 2) / 512
    const geo = new T.PlaneGeometry(3.2, 0.8)
    const uv = geo.attributes.uv
    uv.setXY(0, u0, v1)
    uv.setXY(1, u1, v1)
    uv.setXY(2, u0, v0)
    uv.setXY(3, u1, v0)
    const bx = t.axis === 'z' ? t.fixedCoord + t.platformSide * 4.8 : 12
    const bz = t.axis === 'z' ? -30 : t.fixedCoord + t.platformSide * 4.8
    const rot = t.axis === 'z' ? 0 : Math.PI * 0.5
    b.block(bx, t.y + 3.45, bz, 3.32, 0.9, 0.16, 0x1b222a, steel, rot)
    for (const side of [-1, 1]) {
      const m = new T.Mesh(geo, boardMat)
      const r = side > 0 ? rot : rot + Math.PI
      m.position.set(bx + Math.sin(r) * 0.09, t.y + 3.45, bz + Math.cos(r) * 0.09)
      m.rotation.y = r
      root.add(m)
    }
  })

  b.finish()

  // 3. Build 8 Animated Deep Underground Train Actors (Sobu 1-4 & Keiyo 1-4)
  const actors = undergroundTracks.map((spec) => {
    const group = buildUndergroundTrainGroup(spec)
    if (spec.axis === 'x') {
      group.rotation.y = Math.PI * 0.5
      group.position.set(28, spec.y, spec.fixedCoord)
    } else {
      group.position.set(spec.fixedCoord, spec.y, 0)
    }
    root.add(group)
    return { spec, group }
  })

  return (time: number, pos: Pos) => {
    const visible = pos.y < -10.5
    root.visible = visible
    if (!visible) return

    for (const { spec, group } of actors) {
      const st = undergroundTrainState(spec, time)
      const active = st.phase !== 'away' && Math.abs(pos.y - spec.y) < 12
      group.visible = active
      if (!active) continue
      if (spec.axis === 'z') {
        group.position.set(spec.fixedCoord, spec.y, st.offset)
      } else {
        // Center Keiyo consist neatly along x = 28 (from x = -30 to x = +86 inside [-56, 114])
        group.position.set(28 + st.offset, spec.y, spec.fixedCoord)
      }
    }
  }
}
