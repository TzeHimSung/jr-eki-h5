import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { Batch, canvas, contact, glow, label, steel, warm } from '../../../../core/art.ts'
import { sharedModelPath } from '../../../../core/assets.ts'
import { localPoint, type Point, type Pos } from '../../../../core/world.ts'
import { guides } from './greenLayout.ts'
import { parkDeck } from './parkDeck.ts'
import { parkFlora } from './parkFlora.ts'
import { parkTurf } from './parkPaving.ts'
import { parkRoofs } from './parkRoofs.ts'
import { hirameki, parkLamps, parkTrees, parkWays } from './parkSurvey.ts'
import { parkWater } from './parkWater.ts'
import type { UrbanData } from '../../../../kit/city/types.ts'

function signs(b: Batch, data: UrbanData) {
  const mapX = (x: number) => 48 + (x + 290) * 1.55
  const mapY = (z: number) => 174 + (z + 524) * 1.55
  const map = canvas(512, 1024, (c) => {
    c.fillStyle = '#253432'
    c.fillRect(0, 0, 512, 1024)
    label(c, 'うめきた公園', 34, 62, 53, '#fbf4db')
    label(c, 'UMEKITA PARK', 37, 114, 27, '#d6c598', 500)
    c.fillStyle = '#e5e2d4'
    c.fillRect(25, 154, 462, 660)
    c.save()
    c.beginPath()
    c.rect(25, 154, 462, 660)
    c.clip()
    function line(points: Point[], color: string, w: number) {
      c.beginPath()
      for (const [x, z] of points) c.lineTo(mapX(x), mapY(z))
      if (w) {
        c.strokeStyle = color
        c.lineWidth = w
        c.stroke()
      } else {
        c.fillStyle = color
        c.fill()
      }
    }
    for (const a of data.landscape) {
      if (a.type === 'park') line(a.points, '#a2b483', 0)
      if (a.type === 'water') line(a.points, '#669fa8', 0)
    }
    for (const points of Object.values(parkWays)) line(points, '#faf6eb', 4)
    line(hirameki, '#926039', 7)
    for (const [x, z, title] of [
      [-121, -439, 'NORTH PARK'],
      [-203, -272, 'SOUTH PARK'],
      [-168, -143, 'JR 大阪駅'],
    ] as const) {
      c.fillStyle = '#294a45'
      c.fillRect(mapX(x) - 81, mapY(z) - 16, 162, 31)
      label(c, title, mapX(x), mapY(z), 20, '#fcf7e8', 600, 'center')
    }
    c.restore()
    label(c, 'ひらめきの道', 34, 864, 30, '#fff5df')
    label(c, 'Hirameki Walk', 34, 908, 22, '#d4ccb3', 500)
    c.fillStyle = '#987c4b'
    c.fillRect(34, 944, 444, 2)
    label(c, 'GRAND GREEN OSAKA', 34, 980, 24, '#f1ead8', 500)
  })
  const paper = new T.MeshBasicMaterial({ map, toneMapped: false })
  for (const [x, z, yaw] of guides) {
    b.block(x, 1.18, z, 1.04, 2.36, 0.18, 0x3b3a36, steel, yaw)
    b.block(x, 2.36, z, 1.07, 0.035, 0.235, warm, glow, yaw)
    contact(b, x, 0.016, z, 2.65, 1.6)
    for (const angle of [yaw, yaw + Math.PI]) {
      const [a, c] = localPoint(x, z, angle, 0, 0.095)
      b.wall(a, 1.35, c, 0.941, 1.882, angle, paper)
      const [A, C] = localPoint(x, z, angle, (mapX(x) / 512 - 0.5) * 0.941, 0.103)
      b.dot(A, 1.35 + (0.5 - mapY(z) / 1024) * 1.882, C, 0.041, 0.041, 0.023, 0xef513b, glow, true)
    }
  }
}

function parkLights(b: Batch) {
  // Localised pools beneath the warm downlights. No extra dynamic scene
  // lights or per-lamp shader variants for the two hundred metre promenade.
  const map = canvas(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64)
    g.addColorStop(0, '#ffca86b0')
    g.addColorStop(0.26, '#ffc47887')
    g.addColorStop(0.58, '#ffae572b')
    g.addColorStop(1, '#ff934400')
    c.fillStyle = g
    c.fillRect(0, 0, 128, 128)
  })
  const pool = new T.MeshBasicMaterial({
    map,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
  })
  const quad = new T.PlaneGeometry()
  const saucer = new T.CylinderGeometry(0.34, 0.14, 0.112, 14)
  const wash = (x: number, z: number, w: number, d: number, tint: number) => {
    b.block(x, 0.047, z, w, d, 1, tint, pool, 0, -Math.PI / 2, 0, quad)
  }
  for (const [i, [x, z]] of parkLamps.entries()) {
    const high = i % 3 !== 0
    const y = high ? 3.83 : 0.86
    b.pipe(x, 0, z, x, y, z, high ? 0.086 : 0.177, 0x3d4140, steel)
    b.pipe(x, 0.014, z, x, 0.23, z, 0.213, 0x544e44, steel)
    if (high) {
      for (const s of [-1, 1]) b.pipe(x, y - 0.34, z, x + s * 0.19, y + 0.054, z, 0.034, 0x4e4b41, steel)
      b.block(x, y + 0.15, z, 1, 1, 1, 0x524c46, steel, 0, 0, 0, saucer)
      b.pipe(x, y + 0.044, z, x, y + 0.093, z, 0.431, warm, glow)
    } else {
      b.pipe(x, y - 0.16, z, x, y, z, 0.183, 0xffdb8b, glow)
      b.pipe(x, y, z, x, y + 0.068, z, 0.24, 0x514639, steel)
    }
    contact(b, x, 0.01, z, 0.92, 0.92)
    wash(x, z, high ? 8.2 : 4, high ? 8.2 : 4, high ? 0xae977b : 0xb59b78)
  }
  for (const [i, [x, z]] of parkTrees.entries()) {
    if (i % 5) continue
    b.pipe(x - 0.24, 0, z + 0.27, x - 0.2, 0.164, z + 0.22, 0.156, 0x413f3c, steel)
    b.pipe(x - 0.2, 0.162, z + 0.22, x - 0.2, 0.17, z + 0.22, 0.128, 0xffc075, glow)
    wash(x, z, 3.8, 4.8, 0x8c714f)
  }
}

export async function parkland(scene: T.Scene, data: UrbanData) {
  const plants = (await new GLTFLoader().loadAsync(sharedModelPath('shrubs'))).scene.children.filter(
    (o) => o instanceof T.Mesh,
  )
  const park = new T.Group()
  scene.add(park)
  parkTurf(park, data)
  parkDeck(park)
  parkRoofs(park)
  const animate = parkWater(park, data)
  parkFlora(park, data, plants)
  const b = new Batch(park)
  parkLights(b)
  signs(b, data)
  b.finish(121)
  return (time: number, p: Pos) => {
    park.visible = p.y > -1 && Math.hypot(p.x + 151, p.z + 304) < 400
    if (park.visible) animate(time)
  }
}
