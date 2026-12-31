import { test } from 'node:test'
import assert from 'node:assert/strict'
import { AdditiveBlending, Matrix4, Mesh, MeshStandardMaterial, NoColorSpace, Raycaster, Scene, ShaderLib, Vector3 } from 'three'
import { disposeScene } from '../../../src/core/lifecycle.ts'
import { localPoint, rampPoint } from '../../../src/core/world.ts'
import { gates, westLeading, places, surfaceAt, walkY, ramps, start } from '../../../src/stations/osaka/world.ts'
const ctx = new Proxy({}, { get: () => () => ctx })
globalThis.document = { createElement: () => ({ getContext: () => ctx }) }

test('1F, the bridge and Umekita keep independent paving even when the renderer first sees an ordinary slab', async () => {
  const { ground, floorProgramCacheKey } = await import('../../../src/stations/osaka/station/environment.ts')
  const scene = new Scene()
  const display = { width: 2560, height: 1440, fast: false }
  const update = ground(scene, new MeshStandardMaterial(), display)
  const slabs = scene.children.filter((m) => m.userData.bake)
  const shaders = new Map()
  let pixels = 0
  for (const slab of slabs) {
    assert.ok(!slab.isReflector && !slab.getRenderTarget, 'paving must not render a second camera')
    assert.ok(slab.receiveShadow && slab.material.isMeshStandardMaterial)
    const { width, height } = slab.userData.bake.image
    pixels += width * height
    const shader = { ...ShaderLib.standard, uniforms: {} }
    slab.material.onBeforeCompile(shader)
    shaders.set(slab.material, shader)
    assert.equal(slab.material.customProgramCacheKey(), floorProgramCacheKey(slab.position.y - 0.003))
    const { x, y, z } = shader.uniforms.spillTransform.value
    assert.equal(z, 2048 / 1536, 'keep the original light map texel density')
    assert.ok(Number.isInteger(x) && Number.isInteger(y), 'preserve the texel grid')
    const p = slab.geometry.getAttribute('position')
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) * z + x
      const v = -p.getY(i) * z + y // local Y points towards negative world Z
      assert.ok(u >= 16 && u <= width - 16 && v >= 16 && v <= height - 16)
    }
  }
  assert.ok(pixels < 3 * 2048 ** 2, 'avoid a city-sized light map per floor')
  const at = (y) => slabs.find((m) => Math.abs(m.position.y - y) < 0.006).material
  const code = (m) => shaders.get(m).fragmentShader
  const materials = [3, 0, 12, -6, 6].map(at)
  assert.equal(new Set(materials.map((m) => m.customProgramCacheKey())).size, 5)
  assert.equal(new Set(materials.map(code)).size, 5)
  // A floor snippet can declare a local frame. It must not be scoped
  // inside the trailing else of an unrelated treatment on the same floor.
  for (const fragment of materials.map(code))
    assert.doesNotMatch(fragment, /\belse\s+(?:vec[234]|float)\s+\w+\s*=/)
  for (const a of slabs)
    for (const b of slabs) {
      if (a.material.customProgramCacheKey() === b.material.customProgramCacheKey())
        assert.equal(code(a.material), code(b.material))
    }
  for (const { fragmentShader: fragment } of shaders.values()) {
    const roughness = fragment.slice(
      fragment.indexOf('#include <roughnessmap_fragment>'),
      fragment.indexOf('#include <lights_physical_fragment>'),
    )
    assert.match(roughness, /roughnessFactor \+ floorRoughBias \* finish/)
    assert.match(roughness, /mix\(roughnessFactor, 0\.94, clamp\(floorSeam/)
    assert.match(roughness, /max\(roughnessFactor, 0\.78\)/)
    assert.match(roughness, /normalScale \* mix\(.*stonePolish/)
    const receiver = fragment.slice(fragment.indexOf('#include <opaque_fragment>'))
    assert.match(receiver, /strength > 0\.0 && finish > 0\.1 && glaze > 0\.0 && \(1\.0 - floorSeam\) > 0\.15/)
    assert.match(receiver, /1\.0 - clamp\(floorSeam \* 1\.25, 0\.0, 1\.0\)/)
    assert.match(receiver, /gl_FragColor\.a\s*=\s*-glaze.*\*reflectionMask/)
  }
  const active = () => slabs.filter((m) => shaders.get(m.material).uniforms.strength.value)
  assert.equal(update(start), 6)
  assert.deepEqual(active().map((m) => m.position.y), [6.003])
  assert.equal(update(places.find((p) => p.id === 'track1')), null)
  assert.equal(active().length, 0)
  assert.equal(update({ x: 0, y: 0, z: 2 }), 0, 'the street level is a valid reflection plane')
  assert.deepEqual(active().map((m) => m.position.y), [0.003])
  display.fast = true
  assert.equal(update(start), null)
  assert.equal(active().length, 0)
  display.fast = false
  assert.equal(update(start), 6)
  const released = new Set()
  for (const slab of slabs)
    slab.userData.bake.addEventListener('dispose', () => released.add(slab.userData.bake))
  disposeScene(scene, { dispose() {}, forceContextLoss() {} })
  assert.equal(released.size, slabs.length)
})

const { halls } = await import('../../../src/stations/osaka/station/halls.ts')
const scene = new Scene(),
  tick = halls(scene)
scene.updateMatrixWorld(true)
const ray = (group, x, y, z, dx, dy, dz, length) =>
  new Raycaster(new Vector3(x, y, z), new Vector3(dx, dy, dz), 0, length).intersectObject(group)

function withFinish(root, name) {
  const matches = []
  root.traverse(o => { if (o.material?.name === name) matches.push(o) })
  assert.ok(matches.length, name)
  return matches
}

function checkWash(mesh) {
  const m = mesh.material
  assert.ok(mesh.isInstancedMesh && m.transparent && m.depthTest && !m.depthWrite)
  assert.equal(m.blending, AdditiveBlending)
  assert.ok(!mesh.castShadow && !mesh.receiveShadow)
}

test('JR reader upgrades stay within the cases and only serve the corresponding lane and approach', async () => {
  const { Batch } = await import('../../../src/core/art.ts')
  const { jrTurnstiles } = await import('../../../src/stations/osaka/station/jrTurnstiles.ts')
  const matrix = new Matrix4()
  for (const gate of gates) {
    const root = new Scene()
    const b = new Batch(root)
    jrTurnstiles(b, gate)
    b.finish()
    root.updateMatrixWorld(true)
    const count = name => withFinish(root, name).reduce((sum, mesh) => sum + mesh.count, 0)
    assert.equal(count('JR gate exit balance'), gate.passages.length)
    assert.equal(count('JR accessible reader'), 2 * gate.passages.filter(l => l.wide).length)
    assert.equal(count('JR gate beacon'), 4 * gate.cabinets.length)
    assert.equal(count('JR gate IR lens'), 8 * gate.cabinets.length)
    assert.ok(root.children.length <= 14, gate.id + ' submissions')
    for (const mesh of root.children) {
      if (mesh.userData.slideReach) continue
      mesh.geometry.computeBoundingBox()
      for (let i = 0; i < mesh.count; i++) {
        mesh.getMatrixAt(i, matrix)
        const { min, max } = mesh.geometry.boundingBox.clone().applyMatrix4(matrix)
        assert.ok(min.x >= -0.8201 && max.x <= 0.8201 && min.y >= gate.y - 0.0001 && max.y <= gate.y + 1.1101 &&
          gate.cabinets.some(v => min.z >= v - 0.1601 && max.z <= v + 0.1601), gate.id + ' ' + mesh.material.name)
      }
    }
    for (const lane of gate.passages) for (const d of [-1, 1]) {
      const right = lane.v - d * (lane.width / 2 - 0.08)
      const deck = x => ray(root, d * x, gate.y + 1.3, right, 0, -1, 0, 0.45)[0]?.object.material.name
      assert.equal(deck(0.365) === 'JR gate exit balance', d === -gate.sign, gate.id)
      assert.equal(deck(0.167) === 'JR accessible reader', lane.wide, gate.id)
    }
  }
})

test('Central diffusers, West Gate rings and Umekita returns emit HDR only at the fittings', async () => {
  const [diffuser] = withFinish(scene, 'JR frosted light trough')
  const m = diffuser.material
  assert.ok(m.emissiveMap && m.normalMap && !m.transparent && m.depthWrite)
  assert.ok(m.emissiveIntensity > 1.25 && m.emissiveIntensity < 1.9)
  assert.ok(m.emissive.r > m.emissive.g && m.emissive.g > m.emissive.b)
  const west = scene.getObjectByName('JR West Gate UMEST & Viaduct Zone')
  const rings = withFinish(west, 'West Gate ring light').filter(o => o.geometry.type === 'TorusGeometry')
  assert.equal(rings.length, 3)
  const soffit = scene.getObjectByName('West Gate plaza soffit')
  for (const ring of rings) {
    const { material, geometry } = ring
    assert.ok(!material.toneMapped && material.color.g >= 1.45 && material.color.r <= 1.65)
    const pose = new Matrix4()
    ring.getMatrixAt(0, pose)
    const { x, y, z } = new Vector3().setFromMatrixPosition(pose.premultiply(ring.matrixWorld))
    const { radius, tube } = geometry.parameters
    for (let i = 0; i < 64; i++) {
      const a = i * Math.PI / 32
      const hits = ray(soffit, x + radius * Math.cos(a), y - 0.5, z + radius * Math.sin(a), 0, 1, 0, 0.5 - tube)
      assert.equal(hits.length, 0, 'soffit masks ring ' + radius + ' at ' + i)
    }
  }
  for (const root of [west, scene.getObjectByName('West Gate waiting hall')]) {
    for (const wash of withFinish(root, 'West Gate pier wash')) {
      checkWash(wash)
      wash.computeBoundingBox()
      assert.ok(wash.boundingBox.min.y > 3, 'only wash the pier crowns')
    }
  }

  const { Bay, canopy } = await import('../../../src/stations/osaka/rail/platformRoof.ts')
  const { platforms } = await import('../../../src/stations/osaka/rail/rail.ts')
  const platform = new Scene()
  const bay = new Bay(platform)
  canopy(bay, platforms.find(p => p.number === 21))
  bay.finish()
  for (const root of [scene.getObjectByName('Umekita light islands'), platform]) {
    const [light] = withFinish(root, 'Indirect light')
    assert.deepEqual(light.material.color.toArray(), [1.32, 1.44, 1.62])
    assert.ok(!light.material.toneMapped)
    const [backing] = withFinish(root, 'Umekita cove wash')
    checkWash(backing)
    assert.equal(backing.count, light.count)
  }
})

const { station } = await import('../../../src/stations/osaka/station/station.ts')
const upper = new Scene()
const updateStation = station(upper)

test('JR ceiling anchors carry paired 45 degree braces, never through low drop lintels', async () => {
  const { Batch } = await import('../../../src/core/art.ts')
  const { hangingLightbox } = await import('../../../src/stations/osaka/signage/hardware.ts')
  for (const [y, ceilingY, expected] of [[3.1, 4, 2], [2.42, 2.814, 0]]) {
    const root = new Scene()
    const b = new Batch(root)
    const face = new MeshStandardMaterial()
    const rot = 0.73
    hangingLightbox(b, { x: 0, y, z: 0, rot, w: 4, h: 0.5, front: face, back: face, ceilingY })
    b.finish()
    const braces = [], rods = [], plates = []
    const m = new Matrix4()
    for (const mesh of root.children) for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, m)
      const size = new Vector3().setFromMatrixScale(m)
      const center = new Vector3().setFromMatrixPosition(m)
      if (mesh.geometry.type === 'BoxGeometry' && size.x >= 0.12 && size.z >= 0.1 &&
          Math.abs(center.y + size.y / 2 - ceilingY) < 0.001) plates.push(center)
      if (mesh.geometry.type !== 'CylinderGeometry') continue
      const axis = new Vector3().setFromMatrixColumn(m, 1)
      const run = Math.hypot(axis.x, axis.z)
      if (run < 1e-5) rods.push(center)
      else {
        assert.ok(Math.abs(run - axis.y) < 1e-5)
        assert.ok(Math.abs(axis.x * Math.sin(rot) + axis.z * Math.cos(rot)) < 1e-5)
        assert.ok(center.y - axis.y / 2 - size.x / 2 >= 3.2)
        assert.ok(Math.abs(center.y + axis.y / 2 - ceilingY) < 0.04)
        braces.push(axis.x)
      }
    }
    assert.equal(rods.length, 2)
    assert.equal(braces.length, expected)
    if (expected) assert.ok(braces[0] * braces[1] < 0)
    for (const r of rods) assert.ok(plates.some(p => Math.hypot(p.x - r.x, p.z - r.z) < 0.001))
  }
})

test('JR micro fittings are culled per floor; fire curtains and exit lamps clear the walking surface', () => {
  const details = upper.getObjectByName('JR micro details')
  assert.ok(details)
  upper.updateMatrixWorld(true)
  const pose = new Matrix4()
  for (const floor of [-6, 0, 3, 6, 12, 18]) {
    updateStation(0, { x: 0, y: floor, z: 0 })
    const levels = new Set()
    details.traverseVisible(o => {
      if (!o.isMesh) return
      assert.ok(o.isInstancedMesh && o.userData.drawDistance <= 55)
      levels.add(o.parent.position.y)
    })
    assert.deepEqual([...levels], [floor])
  }
  const panels = withFinish(details, 'JR emergency exit')
  const glass = withFinish(details, 'JR smoke curtain')
  const blocked = []
  assert.deepEqual(new Set(panels.map(o => o.parent.position.y)), new Set([-6, 0, 3, 12]))
  assert.ok(glass.reduce((n, o) => n + o.count, 0) >= 5)
  for (const mesh of [...panels, ...glass]) {
    mesh.geometry.computeBoundingBox()
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, pose)
      const bounds = mesh.geometry.boundingBox.clone().applyMatrix4(pose.premultiply(mesh.matrixWorld))
      const { x, z } = bounds.getCenter(new Vector3())
      const floor = mesh.parent.position.y
      const y = floor === 3 ? walkY(x, floor - 0.4, z, 0) : floor
      assert.ok(y != null && bounds.min.y - y >= (mesh.material.transparent ? 2.95 : 2.5), [x, z, y, bounds.min.y])
      if (mesh.material.transparent) continue
      const normal = new Vector3().setFromMatrixColumn(pose, 2)
      const center = bounds.getCenter(new Vector3())
      const eye = center.clone().addScaledVector(normal, 1.5)
      eye.y = y + 1.65
      const hits = new Raycaster(eye, center.clone().sub(eye).normalize(), 0, eye.distanceTo(center) - 0.001)
        .intersectObjects([upper, scene]).filter(h => !h.object.material.transparent)
      if (hits.length) blocked.push([x, z, hits[0].object.parent.name, hits[0].object.material.name])
    }
  }
  assert.deepEqual(blocked, [])
  updateStation(0, start)
})

test('JR deck joints and trench grates stop at open wells', () => {
  const missing = []
  const pose = new Matrix4(), at = new Vector3(), size = new Vector3()
  const details = upper.getObjectByName('JR micro details')
  details.updateMatrixWorld(true)
  details.traverse(o => {
    if (!o.isInstancedMesh) return
    for (let i = 0; i < o.count; i++) {
      o.getMatrixAt(i, pose)
      if (pose.elements[13] > 0.008) continue
      size.setFromMatrixScale(pose)
      pose.premultiply(o.matrixWorld)
      const n = Math.ceil(size.x / 0.25)
      for (let k = 0; k <= n; k++) for (const z of [-0.5, 0.5]) {
        at.set(k / n - 0.5, 0, z).applyMatrix4(pose)
        if (!surfaceAt(at.x, at.y, at.z)) missing.push(at.toArray().map(v => v.toFixed(2)).join(' '))
      }
    }
  })
  assert.deepEqual(missing, [])
})

test('JR sprinkler rings and hatch frames sit on real ceiling bays, clear of the light fittings', async () => {
  const details = upper.getObjectByName('JR micro details')
  details.updateMatrixWorld(true)
  const pose = new Matrix4(), size = new Vector3(), at = new Vector3()
  const { midoStreetArt } = await import('../../../src/stations/osaka/station/midoStreet.ts')
  const { southGate } = await import('../../../src/stations/osaka/station/southGate.ts')
  const street = new Scene()
  midoStreetArt(street)
  southGate(street)
  street.updateMatrixWorld(true)
  const ceilings = []
  for (const s of [scene, street]) s.traverse(o => { if (o.isMesh && !o.material.transparent) ceilings.push(o) })
  const failures = []
  let count = 0
  details.traverse(o => {
    if (!o.isInstancedMesh) return
    for (let i = 0; i < o.count; i++) {
      o.getMatrixAt(i, pose)
      size.setFromMatrixScale(pose)
      const head = Math.abs(size.x - 0.06) < 0.0001 && o.geometry.type === 'CylinderGeometry'
      const hatch = Math.abs(size.x - 0.6) < 0.0001 && Math.abs(size.z - 0.6) < 0.0001
      const beam = size.x > 10 && Math.abs(size.z - 0.118) < 0.0001
      const mount = Math.abs(size.x - 0.118) < 0.0001 && Math.abs(size.z - 0.064) < 0.0001
      if (!head && !hatch && !beam && !mount) continue
      count++
      pose.premultiply(o.matrixWorld)
      const samples = [[0, 0]]
      if (hatch) for (const u of [-0.46, 0.46]) for (const v of [-0.46, 0.46]) samples.push([u, v])
      if (beam) for (let j = -10; j <= 10; j++) samples.push([j / 20, 0])
      for (const [u, v] of samples) {
        at.set(u, 0, v).applyMatrix4(pose)
        const y = at.y + (head ? 0.005 : hatch ? 0.007 : beam ? 0.03 : 0.009)
        const [hit] = new Raycaster(new Vector3(at.x, y - 0.5, at.z), new Vector3(0, 1, 0), 0, 0.52)
          .intersectObjects(ceilings, false)
        if (!hit || Math.abs(hit.point.y - y) > 0.003)
          failures.push([head ? 'head' : hatch ? 'hatch' : beam ? 'beam' : 'mount', at.x.toFixed(2), at.z.toFixed(2),
            y.toFixed(3), hit?.point.y.toFixed(3), hit?.object.material.name, hit?.object.parent.name].join(' '))
      }
    }
  })
  assert.ok(count > 0)
  assert.deepEqual(failures, [])
})

test('Point-fixed rails split along the run, not its bounding box, and leave the ends clear', async () => {
  const { Batch, glass, railing, rod16 } = await import('../../../src/core/art.ts')
  const run = new Scene()
  const b = new Batch(run)
  b.pipe(0, -1, 0, 1, -1, 0, 0.012, 0xffffff)
  railing(b, 0, 0, 0, 2.7, 3.6)
  b.finish()
  const panes = run.children.find(m => m.material === glass)
  assert.equal(panes.count, 3)
  const pose = new Matrix4()
  panes.getMatrixAt(1, pose)
  assert.ok(Math.abs(new Vector3().setFromMatrixScale(pose).x - 1.485) < 0.0001)
  const rail = run.children.find(m => m.geometry === rod16)
  assert.equal(rail.geometry.parameters.radialSegments, 16)
  assert.ok(run.children.some(m => m.geometry.parameters?.radialSegments === 8))
  assert.equal(ray(run, 2.76, 2, 3.68, 0, -1, 0, 2).length, 0)
  assert.ok(ray(run, 1.35, 2, 1.8, 0, -1, 0, 1)[0]?.object === rail)
})

test('Great Roof castings follow both top chords and the lower chord through every bay', () => {
  const roof = upper.getObjectByName('Dome roof')
  const nodes = withFinish(roof, 'JR painted steel').find(m => m.geometry.type === 'SphereGeometry')
  assert.equal(nodes?.geometry.parameters.radius, 0.36)
  const joints = new Set()
  const pose = new Matrix4()
  for (let i = 0; i < nodes.count; i++) {
    nodes.getMatrixAt(i, pose)
    const { x, y, z } = new Vector3().setFromMatrixPosition(pose)
    joints.add([x.toFixed(2), y.toFixed(2), z].join())
  }
  for (let x = -88; x <= 88; x += 11) {
    for (let z = -50; z <= 50; z += 5) {
      const y = 65.45 - (z + 50) * Math.tan(Math.PI / 9)
      for (const dx of [-1.78, 0, 1.78]) {
        const key = [(x + dx).toFixed(2), (dx ? y : y - 3.74).toFixed(2), z].join()
        assert.ok(joints.has(key), key)
      }
    }
  }
})

test('Clock hands clear the dial in metres even on the smaller Carillon faces', () => {
  upper.updateMatrixWorld(true)
  const hours = [], dials = []
  upper.traverse(m => {
    if (['Gold hour', 'Silver hour', 'Carillon hour', 'Sun hour'].includes(m.name)) hours.push(m)
    if (m.geometry?.type === 'CircleGeometry') dials.push(m)
  })
  assert.equal(hours.length, 9)
  for (const hand of hours) {
    const p = new Vector3(0, 0.46, 0).applyMatrix4(hand.matrixWorld)
    const inward = new Vector3(0, 0, -1).transformDirection(hand.matrixWorld)
    const [dial] = new Raycaster(p, inward, 0, 0.06).intersectObjects(dials, false)
    assert.ok(dial?.distance >= 0.01999, hand.name)
    assert.ok(!hand.castShadow && !hand.receiveShadow && hand.userData.dynamicMotion)
  }
})

test('The raised fascia faces sit ahead of the metal returns, including the tilted south canopy', () => {
  const words = new Set(['LUCUA 1100', 'OSAKA STATION CITY', 'DAIMARU', 'LUCUA SOUTH'])
  const pose = new Matrix4()
  upper.updateMatrixWorld(true)
  upper.traverse(m => {
    if (!m.geometry?.name.endsWith(' channel letters')) return
    const word = m.geometry.name.slice(0, -' channel letters'.length)
    const bodies = m.parent.children.filter(o => o.geometry?.name === word + ' returns')
    assert.ok(bodies.length && bodies.every(o => o.geometry.type === 'ExtrudeGeometry'), word)
    // Shoot through the first letter, not an arbitrary point in a counter.
    const sample = new Vector3()
    for (let j = 0; j < 3; j++)
      sample.add(new Vector3().fromBufferAttribute(m.geometry.attributes.position, m.geometry.index.getX(j)))
    sample.multiplyScalar(1 / 3)
    for (let i = 0; i < m.count; i++) {
      m.getMatrixAt(i, pose)
      pose.premultiply(m.matrixWorld)
      const face = sample.clone().applyMatrix4(pose)
      const inward = new Vector3(0, 0, -1).transformDirection(pose)
      const [hit] = new Raycaster(face, inward, 0, 0.005).intersectObjects(bodies, false)
      assert.ok(hit?.distance > 0.002, word)
    }
    words.delete(word)
  })
  assert.equal(words.size, 0)
})

test('Great Roof and Toki flares are depth-tested, camera-free batches, not individual lights', () => {
  for (const name of ['Great Roof flares', 'Toki star flares', 'Hourglass flares', 'Toki terrace flares', 'Toki clock flares']) {
    const mesh = upper.getObjectByName(name)
    assert.ok(mesh?.userData.cameraIgnore && mesh.count > 1, name)
    checkWash(mesh)
    mesh.computeBoundingBox()
    assert.ok(mesh.boundingBox.min.y > 18 + 1.9, name + ' above the 5F walkway')
  }
  const leds = upper.getObjectByName('Twilight Fantasy 2026 LEDs')
  const flares = upper.getObjectByName('Toki star flares')
  assert.equal(flares.parent, leds.parent)
  assert.equal(flares.count, leds.count)
  for (let i = 0; i < leds.count; i++) {
    const start = i * 16 + 12
    assert.deepEqual(flares.instanceMatrix.array.slice(start, start + 3), leds.instanceMatrix.array.slice(start, start + 3))
  }
  updateStation(1, { x: 0, y: -6, z: 0 })
  assert.equal(flares.parent.visible, false)
  updateStation(2, start)
  assert.equal(flares.parent.visible, true)
})

test('Champagne panels, South Gate soffits, stone and granite retain only a low ambient lift', async () => {
  const { southGate } = await import('../../../src/stations/osaka/station/southGate.ts')
  const south = new Scene()
  southGate(south)
  assert.equal(withFinish(upper, 'Atrium champagne panels')[0].material.emissiveIntensity, 0.18)
  for (const name of ['South Gate soffit', 'South Gate stone', 'South Gate granite cladding']) {
    const { material } = withFinish(south, name)[0]
    assert.ok(material.emissive.getHex() === 0 || material.emissiveIntensity <= 0.15, name)
  }
})

test('Changing displays use numeric FSR weights; clock hands keep their rigid motion', async () => {
  const { Batch } = await import('../../../src/core/art.ts')
  const { jrBusBoards } = await import('../../../src/stations/osaka/signage/jrBusBoards.ts')
  const { cityBoard } = await import('../../../src/stations/osaka/signage/cityBusBoards.ts')
  const buses = new Scene()
  const b = new Batch(buses)
  const refresh = jrBusBoards(b)
  cityBoard(b, 0, 0, 0, 4, 4)
  b.finish()
  const city = withFinish(buses, 'Osaka City Bus bays 1-11')[0].material
  refresh(0)
  const version = city.map.version
  refresh(60)
  assert.ok(city.userData.signMeta && city.map.version === version, 'city directory is a static sign')
  const reactive = mesh => {
    const weight = mesh.userData.reactive ?? mesh.material.userData.reactive
    assert.ok(typeof weight === 'number' && weight > 0 && weight <= 1, mesh.name || mesh.material.name)
  }
  for (const name of ['Central Sound Vision', 'JR WEST LABO 14m Water-City Wall', 'JR WEST LABO panoramic ribbon',
    'Umekita LABO touchscreen SEASONS']) withFinish(scene, name).forEach(reactive)
  for (const name of ['Hourglass LEDs', 'Toki gold lights', 'O-Vision']) withFinish(upper, name).forEach(reactive)
  for (const name of ['JR coach LCD 1', 'JR coach departures and terminal map', 'JR coach boarding lamp'])
    withFinish(buses, name).forEach(reactive)
  for (const name of ['Water curtain', 'Twilight Fantasy 2026 LEDs', 'LUCUA 24m Christmas Tree LEDs'])
    reactive(upper.getObjectByName(name))
  assert.equal(upper.getObjectByName('Gold minute').userData.dynamicMotion, true)
})

test('West Gate, East Passage and B1 stone keep their own tile UVs and ordinary opaque coverage', async () => {
  const { crostArt } = await import('../../../src/stations/osaka/districts/underground/crostArt.ts')
  const basement = new Scene()
  crostArt(basement)
  const floors = new Map()
  for (const root of [scene, basement]) root.traverse(({ material: m }) => {
    if (m?.name) floors.set(m.name, m)
  })
  for (const [name, repeat, jointX] of [
    ['West Gate checkered terrazzo', [1, 1], 0],
    ['East Passage stone', [1, 22], 64],
    ['CROST stone', [42, 2.2], 0],
    ['Sakurabashi striped terrazzo', [1.6, 3.6], 0],
  ]) {
    const m = floors.get(name)
    assert.ok(m?.isMeshStandardMaterial && !m.transparent && m.depthWrite, name)
    assert.equal(m.onBeforeCompile, MeshStandardMaterial.prototype.onBeforeCompile, name)
    assert.equal(m.metalness, 0, name)
    assert.ok(m.roughness >= 0.24 && m.roughness <= 0.32, name)
    assert.deepEqual(m.map.repeat.toArray(), repeat)
    for (const layer of [m.normalMap, m.roughnessMap]) {
      assert.equal(layer.colorSpace, NoColorSpace)
      assert.equal(layer.flipY, m.map.flipY)
      assert.equal(layer.wrapS, m.map.wrapS)
      assert.equal(layer.wrapT, m.map.wrapT)
      assert.deepEqual(layer.repeat.toArray(), repeat)
    }
    const { data, width, height } = m.roughnessMap.image
    const channels = data.length / (width * height)
    const green = (x) => data[channels * (width * height / 16 + x * width / m.map.image.width) + 1]
    assert.ok(green(jointX) > green(jointX + 32), name + ' mortar is duller than stone')
    assert.ok(m.normalMap.image.data.some((v, i) => i % 4 < 2 && Math.abs(v - 128) > 1), name)
  }
})

test('Glazing shares a visit-local coat and fades the light bars by world slope, not camera pitch', async () => {
  const { stationGlazing } = await import('../../../src/stations/osaka/station/glazing.ts')
  const panes = new Scene()
  const visit = new AbortController()
  const prepare = stationGlazing(panes, visit.signal)
  for (const opacity of [0.14, 0.27]) {
    const m = new MeshStandardMaterial({ transparent: true, depthWrite: false, opacity, userData: { glazing: true } })
    panes.add(new Mesh(undefined, m))
    prepare()
    assert.equal(m.customProgramCacheKey(), 'station-glazing')
    const shader = { ...ShaderLib.standard }
    m.onBeforeCompile(shader)
    assert.match(shader.fragmentShader, /strip \*= 1\.0 - smoothstep\(0\.65, .*viewMatrix/)
  }
  visit.abort()
  for (const { material } of panes.children) {
    assert.equal(material.customProgramCacheKey, MeshStandardMaterial.prototype.customProgramCacheKey)
    assert.equal(material.onBeforeCompile, MeshStandardMaterial.prototype.onBeforeCompile)
  }
})

test('Four bridge patterns glow on solid stone piers in the paid West Gate waiting area, never across the paths to the six flights', () => {
  const gate = gates.find((g) => g.name === '西口')
  tick(0, gate)
  const place = scene.getObjectByName('West Gate waiting hall')
  assert.ok(place?.visible)
  const piers = place.children.filter((o) => o.name.startsWith('West pier '))
  assert.ok(piers.length >= 6)
  const patterns = new Set()
  for (const pier of piers) {
    const { x, z } = pier.position
    assert.ok(x > -201 && x < -172 && z > -60 && z < 40.8)
    assert.equal(walkY(x, 0, z), undefined, pier.name)
    assert.ok(ray(pier, x + 2, 1.49, z, -1, 0, 0, 1.7).length)
    pier.traverse((o) => {
      if (!o.material?.name.startsWith('Bridge lattice ')) return
      assert.ok(o.material.map && !o.material.toneMapped)
      assert.deepEqual(o.material.color.toArray(), [1.38, 1.32, 1.2])
      patterns.add(o.material.name)
    })
  }
  assert.deepEqual(
    [...patterns].sort(),
    ['淀屋橋', '天神橋', '水晶橋', '戎橋'].map((b) => 'Bridge lattice ' + b).sort(),
  )
  const west = westLeading
  assert.equal(west.length, 6)
  for (const r of west)
    for (const d of [-0.79, 0, 0.79]) {
      const a = rampPoint(r, -3.65, d * r.w)
      assert.equal(walkY(a.x, 0, a.z, 0.31), 0)
      for (const h of [0.65, 1.55, 1.94]) assert.equal(ray(place, a.x, h, a.z, r.dx, 0, r.dz, 3.66).length, 0)
    }
  tick(0, { x: 105, y: 0, z: -3 })
  assert.equal(place.visible, false)
})

test('Umekita light islands have three panels, a light return above them, and do not span the outgoing escalators', () => {
  const gate = gates.find((g) => g.y === -6)
  tick(0, gate)
  const g = scene.getObjectByName('Umekita light islands')
  assert.ok(g?.visible)
  const sectors = [],
    sizes = new Set()
  let rim = 0
  const m = new Matrix4()
  g.traverse((o) => {
    if (o.material?.name === 'Indirect light') rim += o.count
    if (o.geometry?.name !== 'Umekita acoustic leaf') return
    for (let i = 0; i < o.count; i++) {
      o.getMatrixAt(i, m)
      const scale = new Vector3().setFromMatrixScale(m)
      sectors.push(m.clone())
      sizes.add(Math.round(scale.x * 10))
    }
  })
  assert.ok(rim >= 10 && sectors.length === 3 * rim)
  assert.ok(sizes.size >= 3)
  for (const pose of sectors) {
    const p = new Vector3().setFromMatrixPosition(pose).applyMatrix4(g.matrixWorld)
    assert.ok(p.y > gate.y + 3.38 && p.y < gate.y + 4.31)
    assert.ok(Math.hypot(p.x - gate.x, p.z - gate.z) < 82)
  }
  const r = ramps.find((r) => r.from.x === -173 && r.from.y === -6)
  for (let t = 0; t <= r.length; t += 0.38)
    for (const lane of [-0.91, 0, 0.91]) {
      const p = rampPoint(r, t, lane * r.w)
      assert.equal(ray(g, p.x, p.y + 1.27, p.z, 0, 1, 0, 1.3).length, 0)
    }
  for (const u of [-8, 6]) {
    const [x, z] = localPoint(gate.x, gate.z, gate.yaw, u, 0)
    assert.ok(
      ray(g, x, -4, z, 0, 1, 0, 3).length,
      'expected an island over the ' + (u < 0 ? 'paid' : 'public') + ' apron',
    )
  }
})

test('West Gate platform numbers mark the real stairpairs at the leading edge, with a continuous clear strip', () => {
  const g = scene.getObjectByName('West Gate waiting hall')
  for (const r of westLeading) {
    const platform = r.platform
    const pair = platform === 11 ? '11' : String(platform + 1) + ' / ' + platform
    const post = g?.getObjectByName('West platform ' + pair)
    assert.ok(post, pair)
    const { x, z } = post.position
    assert.ok(Math.hypot(x - r.from.x, z - r.from.z) < 3)
    assert.equal(walkY(x, 0, z), undefined)
    for (const t of [-6.2, -3, 0.21, 1.84, 3.7]) {
      const p = rampPoint(r, t)
      assert.equal(ray(post, p.x, p.y + 1.25, p.z, r.dz, 0, -r.dx, r.w).length, 0)
      assert.equal(ray(post, p.x, p.y + 1.25, p.z, -r.dz, 0, r.dx, r.w).length, 0)
    }
  }
})

test('The lower stairs rise into an actual soffit, not an unlined opening through which the truss sky is visible', () => {
  for (const r of ramps.filter((r) => r.from.x === -23 && r.to.y === 3)) {
    const a = rampPoint(r, 3)
    assert.ok(ray(scene, a.x, a.y + 1.57, a.z, 0, 1, 0, 3.48).length, JSON.stringify(a))
  }
})

test('The ceiling stays over Piccolo, the south counter backs and the public turn around them', () => {
  tick(0, {x:56,y:0,z:43.1})
  // The previously open placeholder is occupied by 17-19 and the CROST
  // well. Keep the original roof probes and follow the public corner too.
  for (const [x,z] of [[53.46,43.751],[55.95,42.645],[58.443,44.272],[61.276,45.66],
    [49.5,43.751],[49.5,51.12],[53.46,52.877],[57.963,52.877]]) {
    assert.equal(walkY(x,0,z),x>51&&z<52 ? undefined:0)
    const hits=ray(scene,x,1.64,z,0,1,0,2.72)
    assert.ok(hits.some(h=>h.point.y>3.82&&h.point.y<4.24),[x,z].join())
  }
  const inside=ray(scene,55.56,1.822,33.88,0,1,0,2.27)
  assert.ok(inside.length && inside[0].point.y>3.73)
})

test('The underside of each paid mezzanine has a finished ceiling at 1F with the Sakurabashi stair cut through it', () => {
  tick(0, { x: -70, y: 0, z: 20 })
  for (const [x, z] of [
    [-109, -12],
    [-35, -10],
    [-70, 11.62],
    [-74.8, 27.5],
    [81.94, -52.65],
    [104.83, 28.43],
    [68, 38.52],
  ]) {
    const hits = ray(scene, x, 1.84, z, 0, 1, 0, 1.035)
    assert.ok(
      hits.some((h) => h.point.y >= 2.55 && h.point.y < 2.84),
      [x, z].join(),
    )
  }
  for (const x of [-108.46, -107.4, -105.76]) {
    assert.equal(ray(scene, x, 2.51, 30, 0, 1, 0, 0.83).length, 0)
  }
})

test('Bridge and concourse boards hang from the structural deck, not from the lower row of lamps', () => {
  const hall = new Scene()
  halls(hall)
  station(hall)
  hall.updateMatrixWorld(true)
  const failures = [],
    solids = []
  hall.traverse((o) => {
    if (o.isMesh && !o.material.transparent) solids.push(o)
  })
  const pose = new Matrix4(),
    size = new Vector3()
  for (const gate of gates) {
    const line = hall.getObjectByName('JR ' + gate.en)
    let checked = 0
    line.traverse((o) => {
      if (!o.isInstancedMesh) return
      const round = o.geometry.type === 'CylinderGeometry' && o.geometry.parameters.radialSegments === 16
      if (!round && o.geometry.type !== 'BoxGeometry') return
      for (let i = 0; i < o.count; i++) {
        o.getMatrixAt(i, pose)
        size.setFromMatrixScale(pose)
        if (
          !(round ? [0.044] : [0.063, 0.066]).some((w) => Math.abs(size.x - w) < 0.0001) ||
          size.z > 0.073 ||
          pose.elements[13] - gate.y < 2.8
        )
          continue
        const point = new Vector3().setFromMatrixPosition(pose).applyMatrix4(o.matrixWorld)
        const stairLid = gate.id === 'sakurabashi' && Math.abs(point.z - 31.4) < 0.01
        const deck = gate.y + (stairLid ? 5.677 : gate.y === 12 ? 5.34 : gate.y < 0 ? 4.279 : 3.993)
        const top = point.y + size.y / 2
        if (top < deck - 0.012 || top > deck + 0.035) failures.push([gate.name, point.x, point.z, top])
        const hits = new Raycaster(
          new Vector3(point.x, point.y + size.y / 2 - 0.175, point.z),
          new Vector3(0, 1, 0),
          0,
          0.212,
        ).intersectObjects(solids, false)
        if (!hits.some((h) => h.object !== o || h.instanceId !== i))
          failures.push(['no fixing', gate.name, point])
        checked++
      }
    })
    if (gate.y === 12) assert.equal(checked, 7)
  }
  assert.deepEqual(failures, [])
})

test('The transverse tactile strip meets the warning mat before the Sakurabashi handrail, not across the newel', () => {
  const m = new Matrix4()
  let z
  scene.traverse((o) => {
    if (!o.isInstancedMesh || o.geometry.type !== 'BoxGeometry') return
    for (let i = 0; i < o.count; i++) {
      o.getMatrixAt(i, m)
      m.premultiply(o.matrixWorld)
      if (
        Math.abs(m.elements[13] - 3.019) < 0.002 &&
        Math.abs(m.elements[12] + 72) < 0.01 &&
        Math.abs(m.elements[8]) > 67
      )
        z = m.elements[14]
    }
  })
  assert.ok(z > 10.1 && z < 13.1, z)
  for (let i = 0; i <= 680; i++) {
    const x = -106 + i * 0.1
    assert.equal(walkY(x, 3, z, 0.31), 3, [x, z].join())
  }
})

test('Flight finishes stay inside the rail lines and turn back only at the two outer landings', async (t) => {
  const { Box3 } = await import('three')
  const { beltCenter, beltDirections, newelHalfWidth, railMargin, railOffsets, rampSections } = await import('../../../src/core/world.ts')
  const { transport } = await import('../../../src/stations/osaka/rail/transport.ts')
  const root = new Scene()
  const move = transport(root)
  const flights = root.children.filter(g => ['Station stairs', 'Single escalator', 'Paired escalators'].includes(g.name))
  const sections = ramps.flatMap(bank => rampSections(bank).map((r, i, all) => ({
    r, ends: Number(i === 0) + Number(i === all.length - 1),
  })))
  assert.equal(flights.length, sections.length)
  t.diagnostic(`${ramps.length} banks, ${flights.length} sections, ${ramps.flatMap(beltDirections).length} belts`)
  const pose = new Matrix4(), bounds = new Box3(), treads = new Set()
  for (const [index, { r, ends }] of sections.entries()) {
    const group = flights[index]
    assert.ok(group.position.distanceTo(r.from) < 1e-6)
    const rails = railOffsets(r).map(lane => lane * r.w)
    const turns = group.children.filter(m => m.geometry?.type === 'TorusGeometry')
    assert.equal(turns.reduce((n, m) => n + m.count, 0), ends * rails.length, 'returns at ' + index)
    for (const m of turns) {
      assert.equal(m.geometry.parameters.arc, Math.PI)
      if (r.moving) assert.equal(m.material.name, 'JR matte rubber')
    }
    const covers = group.children.find(m => m.material?.name === 'Escalator access cover')
    assert.equal(covers?.count ?? 0, ends * beltDirections(r).length)
    group.traverse(m => {
      if (!m.isInstancedMesh) return
      if (['Escalator tread', 'Stair tread'].includes(m.material.name)) {
        treads.add(m.material)
        return
      }
      const geo = m.geometry
      if (!geo.boundingBox) geo.computeBoundingBox()
      for (let i = 0; i < m.count; i++) {
        m.getMatrixAt(i, pose)
        bounds.copy(geo.boundingBox).applyMatrix4(pose)
        const { min, max } = bounds
        const z = (min.z + max.z) / 2
        const y = (r.to.y - r.from.y) * Math.max(0, Math.min(1, z / r.length))
        if (m === covers) assert.ok(bounds.min.y > y + 0.003 && bounds.max.y < y + 0.02)
        // Ignore paving, warning studs and the structure below the walking surface.
        if ((min.y + max.y) / 2 < y + 0.055) continue
        if (r.divider && min.x >= -r.divider && max.x <= r.divider) continue
        const landing = z < 0 || z > r.length
        const half = landing ? (r.moving ? newelHalfWidth : 0.048) : railMargin(r)
        const reach = r.moving ? 0.58 : 0.25
        assert.ok(rails.some(x => min.x >= x - half - 1e-5 && max.x <= x + half + 1e-5) &&
          min.z >= -reach - 1e-5 && max.z <= r.length + reach + 1e-5,
          [index, geo.type, m.material.name, min.toArray(), max.toArray()].join(' '))
      }
    })
  }
  assert.deepEqual([...treads].map(m => m.customProgramCacheKey()).sort(), ['Escalator tread', 'Stair tread'])
  for (const material of treads) {
    const shader = { ...ShaderLib.standard, uniforms: {} }
    material.onBeforeCompile(shader)
    const fs = shader.fragmentShader
    const treatment = fs.slice(fs.indexOf('#include <roughnessmap_fragment>'), fs.indexOf('#include <lights_physical_fragment>'))
    assert.match(treatment, /fwidth\(/)
    assert.match(treatment, /roughnessFactor\s*=/)
  }
  // A raised tread must not come through the flat comb during either half
  // of a step cycle, even though the entire belt moves along the incline.
  const i = sections.findIndex(({ r }) => r.paired)
  const { r } = sections[i]
  const bank = flights[i]
  const run = r.length / Math.round((r.to.y - r.from.y) / 0.17)
  for (const phase of [0, 0.25, 0.75, 0.999]) {
    move(phase * run / 1.03, r.from)
    bank.updateMatrixWorld(true)
    for (const dir of beltDirections(r)) for (const end of [-1, 1]) {
      const p = rampPoint(r, end < 0 ? -0.03 : r.length + 0.03, beltCenter(r, dir))
      const y = (end < 0 ? r.from : r.to).y
      const [hit] = ray(bank, p.x, y + 0.2, p.z, 0, -1, 0, 0.22)
      assert.equal(hit?.object.material.name, 'Escalator access cover', [phase, dir, end].join())
    }
  }
})
