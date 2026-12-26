import * as T from 'three'
import { motionSource } from '../../../core/objectMotion.ts'
import { canvas, cube, glow, label, shadow } from '../../../core/art.ts'
import { drawLedGrid, signMaterial } from '../signage/index.ts'
import type { Pos, StreetMap } from '../../../core/world.ts'
import { advanceTraffic, fleet, trafficModel, type Vehicle } from './traffic.ts'
import { roadside } from './roadside.ts'
import type { UrbanData } from '../../../kit/city/types.ts'

function beams() {
  const map = canvas(192, 256, (c) => {
    c.clearRect(0, 0, 192, 256)
    for (let i = 0; i < 256; i++) {
      const t = i / 256,
        r = 9 + (1 - t) * 52
      for (const x of [61, 131]) {
        const g = c.createLinearGradient(x - r, i, x + r, i)
        g.addColorStop(0, '#fffbe000')
        g.addColorStop(0.5, '#ffefbe')
        g.addColorStop(1, '#f7fbff00')
        c.globalAlpha = t * t * 0.56
        c.fillStyle = g
        c.fillRect(x - r, i, 2 * r, 1)
      }
    }
  })
  return new T.MeshBasicMaterial({ map, transparent: true, blending: T.AdditiveBlending, depthWrite: false })
}

// Vehicles of a given type share the same geometry and their lamp, contact
// and headboard instances are compacted into contiguous visible buffers.
export function trafficArt(
  scene: T.Scene,
  data: UrbanData,
  road: T.MeshStandardMaterial,
  map: StreetMap,
  paint: T.MeshStandardMaterial,
  geometry: (name: string) => T.BufferGeometry,
) {
  const model = trafficModel(data)
  const signals = roadside(scene, data, model.lanes, road)
  const plane = new T.PlaneGeometry()
  const puddle = beams()
  const city = signMaterial(
    'traffic-bus-led-osaka',
    2.04,
    0.345,
    (c, w, h) => {
      c.fillStyle = '#090c0d'
      c.fillRect(0, 0, w, h)
      label(c, '大阪駅前', w * 0.5, h * 0.38, h * 0.44, '#ffb53a', 800, 'center', w * 0.9)
      label(c, 'Osaka Station', w * 0.5, h * 0.78, h * 0.23, '#ffd27a', 640, 'center', w * 0.9)
      drawLedGrid(c, 0, 0, w, h, 4)
    },
    {
      pxPerMeter: 280,
      maxW: 640,
      maxH: 128,
      lit: true,
      name: 'City bus destination LED',
      theme: 'bus',
      texts: ['大阪駅前', 'Osaka Station'],
      role: 'vehicle-led',
    },
  )
  const taxi = signMaterial(
    'traffic-taxi-lantern',
    0.39,
    0.128,
    (c, w, h) => {
      c.fillStyle = '#ffd046'
      c.fillRect(0, 0, w, h)
      c.strokeStyle = '#2a2216'
      c.lineWidth = Math.max(4, h * 0.08)
      c.strokeRect(c.lineWidth / 2, c.lineWidth / 2, w - c.lineWidth, h - c.lineWidth)
      label(c, 'TAXI', w * 0.5, h * 0.53, h * 0.62, '#1f1912', 850, 'center', w * 0.85)
    },
    {
      pxPerMeter: 500,
      maxW: 256,
      maxH: 128,
      lit: true,
      name: 'Taxi roof lantern',
      theme: 'umedaExit',
      texts: ['TAXI'],
      role: 'vehicle-lantern',
    },
  )
  type Instance = { mesh: T.InstancedMesh; local: T.Matrix4; count: number }
  const motion = motionSource(scene)
  const byKind = new Map<Vehicle['kind'], Instance[]>()
  const obj = new T.Object3D(),
    matrix = new T.Matrix4()
  for (const kind of new Set(model.cars.map((v) => v.kind))) {
    const parts: Instance[] = []
    const max = model.cars.filter((c) => c.kind === kind).length
    function part(
      geo: T.BufferGeometry,
      m: T.Material,
      x: number,
      y: number,
      z: number,
      w = 1,
      h = 1,
      d = 1,
      rx = 0,
      color?: number,
    ) {
      const mesh = new T.InstancedMesh(geo, m, max)
      mesh.count = 0
      mesh.frustumCulled = false
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
      if (color !== undefined) for (let i = 0; i < max; i++) mesh.setColorAt(i, new T.Color(color))
      obj.position.set(x, y, z)
      obj.rotation.set(rx, 0, 0)
      obj.scale.set(w, h, d)
      obj.updateMatrix()
      parts.push({ mesh, local: obj.matrix.clone(), count: 0 })
      scene.add(mesh)
      return mesh
    }
    const [width, length] = fleet[kind]
    const bus = length > 8
    const body = part(geometry(kind), paint, 0, 0, 0)
    body.castShadow = true
    body.receiveShadow = true
    const foot = part(plane, shadow, 0, 0.121, 0, width + 0.99, length + 1.39, 1, -Math.PI / 2)
    foot.renderOrder = 1
    for (const s of [-1, 1]) {
      part(cube, glow, s * width * 0.35, 0.75, length * 0.5 + 0.036, 0.235, 0.127, 0.023, 0, 0xfff7ce)
      part(cube, glow, s * width * 0.35, 0.75, -length * 0.5 - 0.036, 0.226, 0.093, 0.02, 0, 0xff3221)
    }
    part(plane, puddle, 0, 0.115, length * 0.5 + 3.5, width * 2.4, 7, 1, -Math.PI / 2)
    if (bus) part(plane, city, 0, 2.69, 5.36, 2.04, 0.345)
    else if (kind === 'Taxi') part(plane, taxi, 0, 1.69, 0.122, 0.39, 0.128)
    byKind.set(kind, parts)
  }
  const local = new Float32Array(model.cars.length * 3)
  return (time: number, p: Pos, cars?: Float32Array) => {
    // Offline scene audits do not have the game's simulation thread.
    if (!cars) {
      advanceTraffic(model, map, local, time, p)
      cars = local
    }
    signals(time, p)
    for (const parts of byKind.values()) for (const part of parts) part.count = 0
    if (p.y >= -1)
      for (let i = 0; i < model.cars.length; i++) {
        const { kind } = model.cars[i]
        const x = cars[3 * i],
          z = cars[3 * i + 1],
          yaw = cars[3 * i + 2]
        if ((x - p.x) ** 2 + (z - p.z) ** 2 > 196 ** 2) continue
        obj.position.set(x, -0.055, z)
        obj.rotation.set(0, yaw, 0)
        obj.scale.setScalar(1)
        obj.updateMatrix()
        const parts = byKind.get(kind)!
        motion?.rigid(model.cars[i], parts[0].mesh.geometry, obj.matrix)
        for (const part of parts)
          part.mesh.setMatrixAt(part.count++, matrix.multiplyMatrices(obj.matrix, part.local))
      }
    for (const parts of byKind.values())
      for (const { mesh, count } of parts) {
        mesh.visible = count > 0
        mesh.count = count
        if (count) mesh.instanceMatrix.needsUpdate = true
      }
  }
}
