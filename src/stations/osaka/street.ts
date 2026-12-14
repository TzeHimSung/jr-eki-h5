import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { Batch, board, dark, glow, steel, steelGray, warm, contact } from '../../core/art.ts'
import { equipment, type Pos } from './world.ts'

// Authoring meshes use metres and vertex colours; share a single geometry
// between all copies, including those riding on the moving vehicle groups.
export async function streets(scene: T.Scene) {
  const models = (await new GLTFLoader().loadAsync('./fixtures.glb')).scene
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
        board('コインロッカー  /  LOCKERS', '', '#12335d'),
      )
    else {
      b.wall(x + 0.42 * sign, y + 0.57, z + 0.195 * sign, 0.5, 0.16, angle, board('DRINKS', '', '#ca231f'))
      b.block(x + 0.455 * sign, y + 1.783, z, 0.029, 0.028, 1, 0xe5f9ff, glow)
    }
    b.finish(48)
  }
  const routes = [
    { x: 133, z: -116, w: 6, count: 11, length: 237 },
    { x: -302, z: -182, w: 5, count: 9, length: 344 },
  ]
  const traffic = routes.flatMap(({ x, z, w, count, length }) =>
    Array.from({ length: count }, (_, i) => {
      const group = new T.Group(),
        b = new Batch(group),
        bus = i % 5 === 0
      const dir = i % 2 ? -1 : 1
      scene.add(group)
      b.block(0, 0, 0, 1, 1, 1, 0xffffff, paint, 0, 0, 0, geometry(bus ? 'Bus' : 'Taxi'))
      if (bus)
        b.wall(0, 2.69, 5.36, 2.04, 0.34, 0, board('大阪駅前   JR Osaka Sta.', '', '#151c1c', '#ffbc55'))
      else b.wall(0, 1.69, 0.122, 0.39, 0.128, 0, board('TAXI', '', '#e2b651', '#402119'))
      for (const s of [-1, 1]) {
        b.block(s * (bus ? 0.84 : 0.63), 0.75, bus ? 5.36 : 2.36, 0.236, 0.095, 0.028, 0xfff5ca, glow)
        b.block(s * (bus ? 0.84 : 0.63), 0.74, bus ? -5.36 : -2.36, 0.236, 0.085, 0.028, 0xf74031, glow)
      }
      contact(b, 0, 0, 0, bus ? 3.4 : 2.45, bus ? 12 : 6)
      b.finish()
      group.rotation.y = dir === 1 ? 0 : Math.PI
      return { group, x: x + dir * w * 0.5, z, length, i, dir, count }
    }),
  )
  const b = new Batch(scene)
  for (const x of [7, 43, 79]) {
    b.block(x, 0, -75, 1, 1, 1, 0xffffff, paint, 0, 0, 0, geometry('Bus'))
    b.wall(x, 2.69, -69.64, 2.04, 0.34, 0, board('大阪駅  高速バス', '', '#161b20', '#f7bc57'))
    contact(b, x, 0, -75, 3.4, 12.2)
  }
  for (const x of [133, -302]) {
    b.block(x, -0.042, 0, 10, 0.064, 380, 0x40444c)
    for (const d of [-1, 1]) {
      b.block(x + 4.92 * d, 0.043, 0, 0.16, 0.11, 380, 0x737673)
      b.block(x + 4.5 * d, 0.004, 0, 0.12, 0.014, 380, 0xdad4ca)
    }
    for (let i = -31; i < 32; i++) b.block(x, 0.004, i * 6, 0.112, 0.015, 2.75, 0xe8dbc1)
    for (let j = -6; j <= 6; j++) {
      const z = j * 28
      b.pipe(x + 5, 0, z, x + 5, 6.15, z, 0.127, dark)
      b.pipe(x + 5, 6.15, z, x + 3.6, 6.64, z, 0.075, steelGray, steel)
      b.block(x + 3.4, 6.62, z, 0.85, 0.11, 0.37, steelGray, steel)
      b.block(x + 3.4, 6.56, z, 0.81, 0.05, 0.32, warm, glow)
    }
  }
  b.finish(95)
  return (t: number, p: Pos) => {
    for (const { group, x, z, length, i, dir, count } of traffic) {
      const Z = z + ((((((9.3 * t) / length + i / count) * dir) % 1) + 1) % 1) * length
      group.visible = p.y >= 0 && Math.hypot(x - p.x, Z - p.z) < 160
      if (group.visible) group.position.set(x, 0, Z)
    }
  }
}
