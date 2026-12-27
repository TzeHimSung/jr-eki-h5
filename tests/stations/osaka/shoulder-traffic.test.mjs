import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import * as w from '../../../src/stations/osaka/world.ts'
import { lucua } from '../../../src/stations/osaka/districts/north/lucuaLayout.ts'
import { controller } from '../../../src/core/controller.ts'
import { along, beltCenter, rampPoint } from '../../../src/core/world.ts'
import { stride } from '../../../src/core/frameData.ts'
import { disposeScene } from '../../../src/core/lifecycle.ts'
const ctx = new Proxy({}, { get: () => () => ctx })
globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
const { crowds } = await import('../../../src/core/people.ts')
const empty = () => ({ root: new T.Group(), animate() {} })
const p = new T.Vector3()
function camera(x = 0, z = 4.85) {
  const cam = new T.PerspectiveCamera(56, 16 / 9, 0.065, 1350)
  cam.position.set(x, 1.71, z)
  cam.lookAt(0, 1.38, 0)
  return cam
}

test('A loading view primes both fade programs on a visible rig and the next real frame restores its outfit', () => {
  const scene = new T.Scene()
  const coat = new T.MeshStandardMaterial({ alphaTest: 0.38 })
  const bag = new T.MeshStandardMaterial()
  const cube = new T.BoxGeometry()
  const template = (_hero, _color, gear) => {
    const model = empty()
    model.root.add(new T.SkinnedMesh(cube, coat))
    if (gear) model.root.add(new T.InstancedMesh(cube, bag, 1))
    return model
  }
  const outfits = [0, 1].map((gear) => ({ profile: 0, color: 0xffffff, gear, style: 0 }))
  const actors = crowds(scene, [template], outfits)
  const [plain, equipped] = scene.children
  const cam = camera()
  const data = new Float32Array(stride * 3)
  data.set([0, -1, 0, -2], stride)
  data.set([1, 1, 0, -2], 2 * stride)
  const present = (count) => actors.present(data, count, p, cam)
  present(1)
  assert.equal(actors.warmFade(), false)
  assert.equal(equipped.visible, false)
  present(2)
  assert.equal(actors.warmFade(), true)
  assert.equal(plain.children[0].material, coat)
  const warm = equipped.children.map((mesh) => mesh.material)
  assert.ok(warm.every((mat) => mat.alphaHash && mat.opacity > 0 && mat.opacity < 1))
  assert.equal(warm[0].alphaTest, coat.alphaTest * warm[0].opacity)
  present(2)
  assert.equal(equipped.children[0].material, coat)
  assert.equal(equipped.children[1].material, bag)
  data.set([1, 0.4, 0, 2], 2 * stride)
  present(2)
  for (const [i, mesh] of equipped.children.entries()) assert.equal(mesh.material, warm[i])
  assert.equal(scene.children.length, 2)
})

test('A nearby friend at arm’s length remains visible and fades smoothly upon contact', () => {
  const scene = new T.Scene(), coat = new T.MeshStandardMaterial()
  const template = () => {
    const model = empty()
    model.root.add(new T.Mesh(new T.BoxGeometry(), coat))
    return model
  }
  const actors = crowds(scene, [template], [{ profile: 0, color: 0xffffff, gear: 0, style: 0 }])
  const [person] = scene.children
  const data = new Float32Array(2 * stride)
  const cam = camera()
  const draw = distance => {
    data.set([0, 0, 0, -distance, 0, 0, distance * distance], stride)
    actors.present(data, 1, p, cam)
  }
  draw(0.8)
  assert.ok(person.visible)
  assert.equal(person.children[0].material, coat)
  draw(0.51)
  const coverage = person.children[0].material.opacity
  assert.ok(coverage > 0 && coverage < 1)
  draw(0.32)
  assert.equal(person.visible, false)
  draw(0.8)
  assert.ok(person.visible)
  assert.equal(person.children[0].material, coat)
})

test('Two crossing commuters sharing an outfit can fade independently without tinting bystanders or losing pooled materials on exit', () => {
  const scene = new T.Scene()
  const texture = new T.Texture()
  const coat = new T.MeshStandardMaterial({ map: texture, alphaTest: 0.38 })
  const custom = () => {}
  coat.onBeforeCompile = custom
  const shoes = new T.MeshStandardMaterial()
  const shadow = new T.MeshBasicMaterial({ transparent: true, opacity: 0.55 })
  const box = new T.BoxGeometry(0.44, 1.94, 0.45)
  const template = () => {
    const model = empty()
    model.root.add(new T.Mesh(box, coat), new T.Mesh(box, shoes), new T.Mesh(box, shadow))
    return model
  }
  const world = {
    ...w,
    lanes: [],
    ramps: [],
    staff: [],
    meetingPoints: [],
    queues: [
      [0, 2.2],
      [0.396, 2.4],
      [-0.45, 1.88],
      [1.41, 1.79],
      [0, -2.6],
    ].map(([x, z]) => ({ x, z, y: 0, yaw: 0 })),
  }
  const advance = crowds(scene, [template], world)
  const [blocked, a, b, clear, beyond] = scene.children
  const cam = camera(),
    lookAway = camera(4.85, 0)
  advance(1 / 60, 0, p, cam)
  assert.ok(!blocked.visible, 'A traveller has replaced the backpack in the centre of the view')
  assert.ok(a.visible && b.visible && clear.visible && beyond.visible)
  const coatOf = (root) => root.children[0].material
  assert.equal(coatOf(clear), coat)
  assert.equal(coatOf(beyond), coat)
  assert.equal(coat.opacity, 1)
  assert.equal(shadow.opacity, 0.55)
  const first = coatOf(a),
    second = coatOf(b)
  assert.ok(first.opacity > 0 && first.opacity < second.opacity && second.opacity < 1)
  assert.equal(first.map, texture)
  assert.equal(first.onBeforeCompile, custom)
  assert.ok(first.alphaHash)
  assert.ok(Math.abs(first.alphaTest - 0.38 * first.opacity) < 0.001)
  assert.ok(Math.abs(a.children[1].material.opacity - first.opacity) < 0.001)
  assert.ok(Math.abs(a.children[2].material.opacity - first.opacity * 0.55) < 0.001)
  const resources = new Set([
    texture,
    coat,
    shadow,
    shoes,
    ...[a, b].flatMap((q) => q.children.map((c) => c.material)),
  ])
  const released = new Map()
  for (const item of resources)
    item.addEventListener('dispose', () => released.set(item, (released.get(item) ?? 0) + 1))
  for (let i = 0; i < 16; i++) {
    advance(1 / 60, i, p, lookAway)
    assert.ok(blocked.visible)
    assert.equal(coatOf(a), coat)
    advance(1 / 60, i, p, cam)
    assert.equal(coatOf(a), first, 'bounded number of partial materials')
    assert.equal(coatOf(b), second)
  }
  advance(1 / 60, 100, p, lookAway)
  disposeScene(scene, { dispose() {}, forceContextLoss() {} })
  for (const resource of resources) assert.equal(released.get(resource), 1, resource.type)
})

test('Both directions on the LUCUA banks keep the rider visible while leaving fellow passengers on the opposite belt', async (t) => {
  const scene = new T.Scene(),
    cam = camera(),
    root = new T.Group()
  const advance = crowds(scene, Array(5).fill(empty), w)
  const c = await controller({ root, animate() {} }, cam, w)
  t.after(() => c.dispose())
  const failures = []
  for (let i = 0; i < 60; i++) advance(1 / 15, i / 15, w.start, cam)
  for (const r of lucua.ramps)
    for (const dir of [-1, 1]) {
      const start = rampPoint(r, dir > 0 ? -1.13 : r.length + 1.13, beltCenter(r, dir))
      c.warp(start.x, dir > 0 ? r.from.y : r.to.y, start.z, Math.atan2(dir * r.dx, -dir * r.dz))
      c.keys.add('KeyW')
      let arrived = false,
        others = 0
      for (let i = 0; i < 270; i++) {
        c.frame(1 / 30, i / 30)
        advance(1 / 30, i / 30, c.p, cam)
        assert.ok(root.visible)
        const p = c.p,
          eye = cam.position
        const dx = eye.x - p.x,
          dz = eye.z - p.z
        for (const agent of scene.children) {
          if (!agent.visible) continue
          const { x, y, z } = agent.position
          // Independent projection of an upright torso onto the finite line.
          const u = ((x - p.x) * dx + (z - p.z) * dz) / (dx * dx + dz * dz)
          if (
            Math.abs(z - r.from.z - beltCenter(r, dir) * r.dx) < 0.03 &&
            y > 0 &&
            y < 6 &&
            along(r, x, z) > 0 &&
            along(r, x, z) < r.length
          )
            others++
          if (u <= 0 || u >= 1) continue
          const lateral = Math.hypot(x - p.x - u * dx, z - p.z - u * dz),
            h = p.y + 1.38 + u * (eye.y - p.y - 1.38) - y
          if (lateral < 0.242 && h > 0.14 && h < 1.79)
            failures.push([dir, p.toArray(), eye.toArray(), agent.position.toArray()])
        }
        if (dir * (along(r, p.x, p.z) - (dir > 0 ? r.length : 0)) > 1.06) {
          arrived = true
          break
        }
      }
      assert.ok(arrived)
      assert.ok(others > 20, 'opposite belt is still visible: ' + others)
    }
  assert.equal(failures.length, 0, JSON.stringify(failures.slice(0, 1)))
})
