import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Matrix4, Raycaster, Scene, Vector3 } from 'three'
import { localPoint } from '../../../src/core/world.ts'
import { disposeScene } from '../../../src/core/lifecycle.ts'
import { lucuaBays, northEntry } from '../../../src/stations/osaka/districts/north/lucuaLayout.ts'
import { ekiEntrances } from '../../../src/stations/osaka/districts/station/ekiMarchePublic.ts'

const ctx = new Proxy({}, { get: (_, k) => k === 'measureText' ? () => ({ width: 60 }) : () => ctx })
globalThis.document = { createElement: () => ({ getContext: () => ctx }) }

function cast(scene, x, y, z, dx, dz, far = 1) {
  return new Raycaster(new Vector3(x, y, z), new Vector3(dx, 0, dz), 0, far).intersectObject(scene)
}

test('INOGATE basalt, glass and plaque survive repeated visits without retaining old canvas pixels', async () => {
  const { drawFountainBoyLandmark } = await import('../../../src/stations/osaka/station/umestWestArt.ts')
  const { restoreModuleCanvases, resetArt } = await import('../../../src/core/art.ts')
  for (let visit = 0; visit < 3; visit++) {
    restoreModuleCanvases()
    const scene = new Scene()
    drawFountainBoyLandmark(scene)
    const pixels = ['matte-black sphere', 'Ø1.98m stained glass', 'floor plaque'].map(name =>
      scene.getObjectByName('THE FOUNTAIN BOY ' + name).material.map.image)
    assert.ok(pixels.every(surface => surface.width && surface.height))
    disposeScene(scene, { dispose() {}, forceContextLoss() {} })
    resetArt()
    assert.ok(pixels.every(surface => !surface.width && !surface.height))
  }
  restoreModuleCanvases()
})

test('The five exposed JR fare runs have recessed displays and stay within the bumper envelope', async () => {
  const { wayfinding } = await import('../../../src/stations/osaka/signage/wayfinding.ts')
  const scene = new Scene()
  wayfinding(scene)
  scene.updateMatrixWorld()
  const posters = []
  scene.traverse(m => {
    if (m.material?.userData.signMeta?.role !== 'fare-vitrine') return
    for (let i = 0; i < m.count; i++) {
      const matrix = new Matrix4()
      m.getMatrixAt(i, matrix)
      posters.push(new Vector3().setFromMatrixPosition(matrix.premultiply(m.matrixWorld)))
    }
  })
  for (const [x, z, nx, nz, span] of [
    [-122, -11.5, -1, 0, 97], [-102, -60, 0, -1, 40], [-32.5, -60, 0, -1, 31],
    [-32.5, 46, 0, 1, 31], [-194, -60, 0, -1, 14],
  ]) {
    for (const [y, min] of [[0.14, 0.149], [0.96, 0.164], [1.4, 0.12]]) {
      const hit = cast(scene, x + nx * 0.3 + nz * 0.4, y, z + nz * 0.3 - nx * 0.4, -nx, -nz, 0.3)[0]
      const depth = 0.3 - hit.distance
      assert.ok(depth >= min && depth <= 0.1801, [x, z, y, depth])
    }
    assert.ok(posters.some(p => {
      const d = Math.abs((p.x - x) * nx + (p.z - z) * nz)
      return d >= 0.155 && d <= 0.18 && Math.abs((p.x - x) * nz - (p.z - z) * nx) < span / 2 - 3
    }), [x, z])
  }
})

test('Bus terminal faces see tall LUCUA glazing and a lit recess, never a panel in the north entry', async () => {
  const { lucuaArt } = await import('../../../src/stations/osaka/districts/north/lucua.ts')
  const scene = new Scene()
  lucuaArt(scene)
  scene.updateMatrixWorld()
  const north = (x, y) => cast(scene, x, y, -83, 0, 1, 0.849)
  for (const { x0, z0, island } of lucuaBays) {
    if (island) continue
    for (const y of [0.8, 1.72, 3.1]) {
      const hits = north(x0 + 0.85, y)
      assert.ok(hits[0]?.object.material.userData.glazing, [x0, y])
      assert.ok(hits.some(h => !h.object.material.transparent && h.point.z < z0 - 0.014), [x0, y])
    }
  }
  assert.equal(north((northEntry[0] + northEntry[1]) / 2, 1.6).length, 0)
})

test('Six exterior headers face out; the directory frames and parked leaves leave the thresholds open', async () => {
  const { ekiMarcheArt } = await import('../../../src/stations/osaka/districts/station/ekiMarcheArt.ts')
  const scene = new Scene()
  ekiMarcheArt(scene)
  scene.updateMatrixWorld()
  for (const e of ekiEntrances) {
    const sight = (u, h) => {
      const [x, z] = localPoint(e.x, e.z, e.yaw, u, 0.8)
      return cast(scene, x, h, z, -Math.sin(e.yaw), -Math.cos(e.yaw), 1.6)
    }
    const face = sight(0, e.height <= 2.8 ? 2.49 : 3.1)[0]?.object.material.userData.signMeta
    assert.ok(face?.texts.includes('入口 ' + e.n) && face.texts.includes(e.to), e.id)
    for (const u of [-1, 0, 1]) for (const y of [0.54, 1.6, 2.1])
      assert.equal(sight(u * (e.width / 2 - 0.25), y).length, 0, e.id)
    if (e.n !== 3)
      assert.ok([-1, 1].some(s => sight(s * (e.width / 2 + 0.48), 1.52)[0]?.object.material.userData.signMeta?.role === 'eki-directory'), e.id)
  }
})

test('Concourse doors retain their exact travel on both approaches and close on exit', async () => {
  const { concourseDoors } = await import('../../../src/stations/osaka/station/publicDoor.ts')
  const scene = new Scene()
  const update = concourseDoors(scene)
  for (const [x, y, z] of [[143, 6, -119.48], [143, 0, -119.48], [-216, 0, 51]]) {
    const leaves = scene.children.filter(o => o.position.y === y && o.position.z === z && o.userData.slideOpenX != null)
    assert.equal(leaves.length, 2)
    for (const [d, offset] of [[8, 1.25], [-2, 3.73], [4.4, 2.49], [2, 3.73], [-6, 1.25]]) {
      update({ x, y, z: z + d })
      scene.updateMatrixWorld()
      for (const leaf of leaves) {
        assert.ok(Math.abs(Math.abs(leaf.position.x - x) - offset) < 1e-6)
        assert.ok(leaf.children.some(m => m.material?.userData.signMeta?.texts.includes('AUTO')))
      }
      if (offset === 3.73) for (const u of [-2.3, 0, 2.3])
        assert.equal(cast(scene, x + u, y + 1.35, z - 0.5, 0, 1).length, 0)
    }
  }
})

test('Pocket and telescoping seals ride with their leaves, above a grooved sill and below the sensor', async () => {
  const { automaticDoor } = await import('../../../src/stations/osaka/station/publicDoor.ts')
  for (const [width, pocket] of [[1.32, -1], [6.4, undefined]]) {
    const scene = new Scene()
    const move = automaticDoor(scene, { id: 'check', x: 0, y: 0, z: 0, yaw: 0, width, pocket, telescopic: true })
    const root = scene.children[0]
    const leaves = root.children.filter(m => m.userData.slideOpenX !== undefined)
    const tracks = leaves.length / (pocket ? 1 : 2)
    move({ x: 0, y: 0, z: 0 })
    scene.updateMatrixWorld()
    const floor = z => new Raycaster(new Vector3(0, 0.06, z), new Vector3(0, -1, 0), 0, 0.06)
      .intersectObject(root)[0].point.y
    for (const leaf of leaves) {
      const z = leaf.position.z
      assert.ok(floor(z) < floor(z + 0.022) && floor(z + 0.022) < 0.037)
      assert.ok(leaf.children.some(m => m.material.name === 'JR matte rubber'))
    }
    assert.ok(tracks === (pocket ? 1 : 2))
    assert.ok(floor(0.45) > 0.006 && floor(0.45) < 0.015)
    assert.ok(root.children.some(m => m.material?.userData.signMeta?.texts.includes('タッチ')))
    for (const z of [-0.45, 0.45, 4]) {
      move({ x: 0, y: 0, z })
      scene.updateMatrixWorld()
      for (const leaf of leaves)
        assert.equal(leaf.position.x, z === 4 ? leaf.userData.slideClosedX : leaf.userData.slideOpenX)
      for (const x of [-width / 2 + 0.006, 0, width / 2 - 0.006])
        assert.equal(!!cast(root, x, 1.07, -0.5, 0, 1).length, z === 4)
    }
  }
})
