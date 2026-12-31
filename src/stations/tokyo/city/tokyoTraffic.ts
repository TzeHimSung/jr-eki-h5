import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { Batch, canvas, cube, glow, label, shadow, steel } from '../../../core/art.ts'
import { motionSource } from '../../../core/objectMotion.ts'
import type { Pos } from '../../../core/world.ts'
import {
  DEFAULT_VEHICLE_TINT,
  TOKYO_FLEET,
  sampleTokyoTraffic,
  sotoboriSignal,
  type SignalAspect,
  type TokyoVehicleKind,
} from './tokyoTrafficModel.ts'

export * from './tokyoTrafficModel.ts'

// =============================================================================
// 1. PROCEDURAL VERTEX-COLORED TOKYO VEHICLE GEOMETRIES (1 draw call per kind!)
// =============================================================================
function paintedBox(w: number, h: number, d: number, x: number, y: number, z: number, hex: number) {
  const geo = new T.BoxGeometry(w, h, d).translate(x, y, z)
  const col = new T.Color(hex)
  const n = geo.attributes.position.count
  const colors = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) {
    colors[i * 3] = col.r
    colors[i * 3 + 1] = col.g
    colors[i * 3 + 2] = col.b
  }
  geo.setAttribute('color', new T.BufferAttribute(colors, 3))
  return geo
}

function buildVehicleGeometry(kind: TokyoVehicleKind): T.BufferGeometry {
  const [w, l, h] = TOKYO_FLEET[kind]
  const parts: T.BufferGeometry[] = []
  const bodyHex = DEFAULT_VEHICLE_TINT[kind]
  const glassHex = 0x344860
  const wheelHex = 0x181b22
  const rimHex = 0xb4bec9
  const trimHex = 0x3a424e

  if (kind === 'MarunouchiShuttle' || kind === 'JRHighwayCoach') {
    const isCoach = kind === 'JRHighwayCoach'
    parts.push(paintedBox(w, 0.56, l, 0, 0.52, 0, isCoach ? 0x1a62b4 : 0x8e1c24))
    parts.push(paintedBox(w, h - 0.85, l - 0.14, 0, 0.8 + (h - 0.85) / 2, 0, bodyHex))
    parts.push(paintedBox(w + 0.03, 0.28, l - 0.08, 0, 1.24, 0, isCoach ? 0x00a452 : 0xf2ece0))
    parts.push(paintedBox(w + 0.025, 0.96, l - 0.95, 0, h - 0.92, -0.05, glassHex))
    parts.push(paintedBox(w - 0.24, 1.18, 0.12, 0, h - 1.0, l / 2 - 0.04, glassHex))
    parts.push(paintedBox(w * 0.62, 0.24, l * 0.36, 0, h + 0.06, -0.4, 0xdce2e8))
    for (const sx of [-1, 1]) {
      for (const sz of [-l * 0.3, l * 0.32]) {
        parts.push(paintedBox(0.32, 0.78, 0.78, sx * (w / 2 - 0.12), 0.39, sz, wheelHex))
        parts.push(paintedBox(0.35, 0.42, 0.42, sx * (w / 2 - 0.11), 0.39, sz, rimHex))
      }
    }
  } else {
    const isTall = kind === 'JPNTaxi'
    const lowerH = isTall ? 0.72 : 0.66
    const cabinH = h - lowerH - 0.22
    const cabinL = isTall ? l * 0.62 : l * 0.5
    const cabinZ = isTall ? -0.22 : -0.18
    parts.push(paintedBox(w, lowerH, l, 0, 0.26 + lowerH / 2, 0, bodyHex))
    if (kind === 'YellowTaxi') {
      parts.push(paintedBox(w + 0.03, 0.14, l - 0.12, 0, 0.64, 0, 0xd4282c))
    } else if (kind === 'JPNTaxi') {
      parts.push(paintedBox(w + 0.025, 0.09, l - 0.16, 0, 0.68, 0, 0xeac258))
    }
    parts.push(paintedBox(w * 0.72, 0.26, 0.12, 0, 0.48, l / 2 - 0.02, trimHex))
    parts.push(paintedBox(w * 0.88, 0.2, 0.12, 0, 0.38, -l / 2 + 0.02, trimHex))
    parts.push(paintedBox(w * 0.86, cabinH, cabinL, 0, 0.26 + lowerH + cabinH / 2, cabinZ, bodyHex))
    parts.push(paintedBox(w * 0.88, cabinH * 0.68, cabinL - 0.22, 0, 0.26 + lowerH + cabinH * 0.48, cabinZ, glassHex))
    parts.push(paintedBox(w * 0.78, cabinH * 0.7, 0.14, 0, 0.26 + lowerH + cabinH * 0.48, cabinZ + cabinL / 2, glassHex))
    for (const sx of [-1, 1]) {
      for (const sz of [-l * 0.31, l * 0.31]) {
        parts.push(paintedBox(0.24, 0.56, 0.56, sx * (w / 2 - 0.08), 0.28, sz, wheelHex))
        parts.push(paintedBox(0.27, 0.32, 0.32, sx * (w / 2 - 0.07), 0.28, sz, rimHex))
      }
    }
  }
  const merged = mergeGeometries(parts, false)
  for (const p of parts) p.dispose()
  return merged
}

function headlightPuddleMaterial() {
  const map = canvas(192, 256, (c) => {
    c.clearRect(0, 0, 192, 256)
    for (let i = 0; i < 256; i++) {
      const t = i / 256
      const r = 9 + (1 - t) * 52
      for (const x of [61, 131]) {
        const g = c.createLinearGradient(x - r, i, x + r, i)
        g.addColorStop(0, '#fffbe000')
        g.addColorStop(0.5, '#ffefbe')
        g.addColorStop(1, '#f7fbff00')
        c.globalAlpha = t * t * 0.52
        c.fillStyle = g
        c.fillRect(x - r, i, 2 * r, 1)
      }
    }
  })
  return new T.MeshBasicMaterial({ map, transparent: true, blending: T.AdditiveBlending, depthWrite: false })
}

function busLedMaterial(jp: string, en: string, accent: string) {
  const map = canvas(512, 128, (c) => {
    c.fillStyle = '#090c10'
    c.fillRect(0, 0, 512, 128)
    label(c, jp, 256, 48, 48, accent, 800, 'center', 470)
    label(c, en, 256, 98, 26, '#ffe0a2', 660, 'center', 470)
  })
  return new T.MeshBasicMaterial({ map, toneMapped: false })
}

function taxiLanternMaterial() {
  const map = canvas(256, 128, (c) => {
    c.fillStyle = '#ffd147'
    c.fillRect(0, 0, 256, 128)
    c.strokeStyle = '#241c12'
    c.lineWidth = 10
    c.strokeRect(5, 5, 246, 118)
    label(c, 'TAXI', 128, 70, 72, '#1b150e', 880, 'center', 220)
  })
  return new T.MeshBasicMaterial({ map, toneMapped: false })
}

// =============================================================================
// 2. SOTOBORI-DORI TRAFFIC SIGNAL POLES (strictly inside non-walkable curbs!)
// =============================================================================
function buildSotoboriSignals(parent: T.Group) {
  const b = new Batch(parent)
  const lamps: { readonly green: T.Mesh; readonly amber: T.Mesh; readonly red: T.Mesh }[] = []

  const greenMat = new T.MeshBasicMaterial({ color: 0x1ee682, toneMapped: false })
  const amberMat = new T.MeshBasicMaterial({ color: 0xffb824, toneMapped: false })
  const redMat = new T.MeshBasicMaterial({ color: 0xff3038, toneMapped: false })
  const lampGeo = new T.CircleGeometry(0.16, 12)

  const posts: readonly { readonly x: number; readonly z: number; readonly dir: 1 | -1 }[] = [
    { x: 277.3, z: -63.4, dir: -1 },
    { x: 294.7, z: -44.6, dir: 1 },
    { x: 277.3, z: -11.4, dir: -1 },
    { x: 294.7, z: 11.4, dir: 1 },
    { x: 277.3, z: 44.6, dir: -1 },
    { x: 294.7, z: 63.4, dir: 1 },
  ]

  for (const post of posts) {
    b.pipe(post.x, 0, post.z, post.x, 6.2, post.z, 0.14, 0x3b434e, steel)
    const armEndX = post.x + (post.x < 285 ? 5.2 : -5.2)
    b.pipe(post.x, 5.75, post.z, armEndX, 5.75, post.z, 0.09, 0x48515e, steel)
    const hx = (post.x + armEndX) * 0.5 + (post.x < 285 ? 1.1 : -1.1)
    b.block(hx, 5.72, post.z, 1.38, 0.48, 0.28, 0x20252d, steel)

    // Double-sided Japanese horizontal 3-lamp signal lenses (visible to approaching traffic & pedestrians!)
    for (const side of [1, -1] as const) {
      const faceZ = post.z + side * 0.15
      const rotY = side > 0 ? 0 : Math.PI
      const makeLens = (dx: number, mat: T.MeshBasicMaterial) => {
        const m = new T.Mesh(lampGeo, mat)
        m.position.set(hx + dx, 5.72, faceZ)
        m.rotation.y = rotY
        parent.add(m)
        return m
      }
      lamps.push({
        green: makeLens(-0.4 * side, greenMat),
        amber: makeLens(0, amberMat),
        red: makeLens(0.4 * side, redMat),
      })
    }
  }
  b.finish()

  let lastAspect: SignalAspect | '' = ''
  return (time: number, visible: boolean) => {
    if (!visible) return
    const aspect = sotoboriSignal(time)
    if (aspect === lastAspect) return
    lastAspect = aspect
    for (const l of lamps) {
      l.green.visible = aspect === 'green'
      l.amber.visible = aspect === 'amber'
      l.red.visible = aspect === 'red'
    }
  }
}

// =============================================================================
// 3. MASTER TOKYO TRAFFIC RENDERER (Instanced + Distance & Floor Culled)
// =============================================================================
export function tokyoTrafficArt(scene: T.Scene): (time: number, p: Pos) => void {
  const root = new T.Group()
  root.name = 'tokyo-street-traffic'
  scene.add(root)

  const updateSignals = buildSotoboriSignals(root)
  const motion = motionSource(scene)

  const paintMat = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.34,
    metalness: 0.42,
  })
  const plane = new T.PlaneGeometry()
  const puddleMat = headlightPuddleMaterial()
  const shuttleLed = busLedMaterial('丸の内シャトル', 'Marunouchi Shuttle', '#ffb53a')
  const coachLed = busLedMaterial('JRバス関東・東京駅', 'JR Highway Bus · Tokyo', '#7ef2a6')
  const taxiLantern = taxiLanternMaterial()

  const initialSamples = sampleTokyoTraffic(0)
  const motionKeys = initialSamples.map((s) => ({ id: s.id }))
  type InstPart = { readonly mesh: T.InstancedMesh; readonly local: T.Matrix4; count: number }
  const byKind = new Map<TokyoVehicleKind, InstPart[]>()

  const obj = new T.Object3D()
  const mat4 = new T.Matrix4()
  const kinds = Array.from(new Set(initialSamples.map((s) => s.kind)))

  for (const kind of kinds) {
    const max = initialSamples.filter((s) => s.kind === kind).length
    const [w, l, h] = TOKYO_FLEET[kind]
    const parts: InstPart[] = []

    const addPart = (
      geo: T.BufferGeometry,
      mat: T.Material,
      x: number,
      y: number,
      z: number,
      sx = 1,
      sy = 1,
      sz = 1,
      rx = 0,
      colorHex?: number,
    ) => {
      const mesh = new T.InstancedMesh(geo, mat, max)
      mesh.count = 0
      mesh.frustumCulled = false
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
      if (colorHex !== undefined) {
        const c = new T.Color(colorHex)
        for (let i = 0; i < max; i++) mesh.setColorAt(i, c)
      }
      obj.position.set(x, y, z)
      obj.rotation.set(rx, 0, 0)
      obj.scale.set(sx, sy, sz)
      obj.updateMatrix()
      parts.push({ mesh, local: obj.matrix.clone(), count: 0 })
      root.add(mesh)
      return mesh
    }

    const body = addPart(buildVehicleGeometry(kind), paintMat, 0, 0, 0)
    body.castShadow = false
    body.receiveShadow = true
    const foot = addPart(plane, shadow, 0, 0.06, 0, w + 0.9, l + 1.25, 1, -Math.PI / 2)
    foot.renderOrder = 1
    const lampY = l > 8 ? 0.96 : 0.68
    for (const sx of [-1, 1]) {
      addPart(cube, glow, sx * w * 0.35, lampY, l * 0.5 + 0.025, 0.24, 0.13, 0.03, 0, 0xfff6ce)
      addPart(cube, glow, sx * w * 0.35, lampY + 0.02, -l * 0.5 - 0.025, 0.24, 0.1, 0.03, 0, 0xff2b22)
    }
    addPart(plane, puddleMat, 0, 0.08, l * 0.5 + 3.4, w * 2.3, 6.8, 1, -Math.PI / 2)

    if (kind === 'MarunouchiShuttle') {
      addPart(plane, shuttleLed, 0, h - 0.34, l * 0.5 + 0.03, 1.88, 0.36)
    } else if (kind === 'JRHighwayCoach') {
      addPart(plane, coachLed, 0, h - 0.38, l * 0.5 + 0.03, 1.96, 0.38)
    } else if (kind === 'JPNTaxi' || kind === 'YellowTaxi') {
      addPart(cube, taxiLantern, 0, h + 0.06, 0.08, 0.42, 0.15, 0.18)
    }

    byKind.set(kind, parts)
  }

  return (time: number, p: Pos) => {
    const show = p.y >= -1
    root.visible = show
    updateSignals(time, show)
    if (!show) return

    for (const parts of byKind.values()) for (const part of parts) part.count = 0

    const samples = sampleTokyoTraffic(time)
    for (let i = 0; i < samples.length; i++) {
      const v = samples[i]
      if ((v.x - p.x) ** 2 + (v.z - p.z) ** 2 > 260 ** 2) continue
      obj.position.set(v.x, 0, v.z)
      obj.rotation.set(0, v.yaw, 0)
      obj.scale.setScalar(1)
      obj.updateMatrix()
      const parts = byKind.get(v.kind)!
      motion?.rigid(motionKeys[i], parts[0].mesh.geometry, obj.matrix)
      for (const part of parts) {
        part.mesh.setMatrixAt(part.count++, mat4.multiplyMatrices(obj.matrix, part.local))
      }
    }

    for (const parts of byKind.values()) {
      for (const part of parts) {
        part.mesh.visible = part.count > 0
        part.mesh.count = part.count
        if (part.count) part.mesh.instanceMatrix.needsUpdate = true
      }
    }
  }
}
