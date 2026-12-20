import { stationLockers } from '../districts/underground/transferLayout.ts'
import { localPoint } from '../../../core/world.ts'
import { stationExits } from '../station/landingRails.ts'
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { Batch, glow, contact } from '../../../core/art.ts'
import { sharedModelPath } from '../../../core/assets.ts'
import { umedaFaceMaterial } from '../signage/index.ts'
import { equipment, streetMap, type Pos } from '../world.ts'
import { transitStops } from './forecourt.ts'
import { trafficArt } from './trafficArt.ts'
import type { UrbanData } from '../../../kit/city/types.ts'

// Authoring meshes use metres and vertex colours; share a single geometry
// between all copies, including those riding on the moving vehicle groups.
export async function streets(scene: T.Scene, data: UrbanData, road: T.MeshStandardMaterial) {
  const models = (await new GLTFLoader().loadAsync(sharedModelPath('fixtures'))).scene
  const paint = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.26 })
  function geometry(name: string) {
    const mesh = models.getObjectByName(name) as T.Mesh
    return mesh.geometry
  }
  for (const { x, y, z, sign, locker } of equipment) {
    const b = new Batch(scene)
    const angle = (sign * Math.PI) / 2
    b.block(x, y, z, 1, 1, 1, 0xffffff, paint, angle, 0, 0, geometry(locker ? 'Lockers' : 'Vending'))
    contact(b, x, y, z, 1.83, locker ? 3.2 : 2)
    if (locker)
      b.wall(
        x + 0.38 * sign,
        y + 2.155,
        z,
        1.62,
        0.158,
        angle,
        umedaFaceMaterial({ jp: 'コインロッカー', en: 'Coin Lockers', icons: ['locker'] }, 1.62, 0.158, 'jrDark', 'Locker header'),
      )
    else {
      b.wall(
        x + 0.42 * sign,
        y + 0.57,
        z + 0.195 * sign,
        0.5,
        0.16,
        angle,
        umedaFaceMaterial({ jp: 'DRINKS', align: 'center' }, 0.5, 0.16, 'alert', 'Vending drinks'),
      )
      b.block(x + 0.455 * sign, y + 1.783, z, 0.029, 0.028, 1, 0xe5f9ff, glow)
    }
    b.finish(48)
  }
  const cabinets = stationLockers.map((p) => {
    const { x, y, z, yaw } = p
    const g = new T.Group()
    scene.add(g)
    const b = new Batch(g)
    b.block(x, y, z, 1, 1, 1, 0xffffff, paint, yaw, 0, 0, geometry('Lockers'))
    const [a, c] = localPoint(x, z, yaw, 0, 0.382)
    b.wall(
      a,
      y + 2.155,
      c,
      1.8,
      0.139,
      yaw,
      umedaFaceMaterial({ jp: 'コインロッカー', en: 'Coin Lockers', icons: ['locker'] }, 1.8, 0.139, 'jrDark', 'Station locker header'),
    )
    contact(b, x, y, z, 3.06, 2.92)
    b.finish(46)
    return { g, p }
  })
  const exits = stationExits(scene, data)
  const stops = transitStops(scene, paint, geometry, data, road)
  const update = trafficArt(scene, data, road, streetMap, paint, geometry)
  return (time: number, p: Pos, cars?: Float32Array) => {
    update(time, p, cars)
    stops(p)
    exits(p)
    for (const { g, p: q } of cabinets)
      g.visible = Math.abs(p.y - q.y) < 5.5 && Math.hypot(p.x - q.x, p.z - q.z) < 48
  }
}
