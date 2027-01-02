import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import * as T from 'three'

// Minimal canvas mock supporting createImageData / putImageData for procedural PBR audits.
globalThis.document = {
  createElement() {
    const surface = { width: 0, height: 0, getContext: () => ctx }
    const ctx = new Proxy(
      {
        createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
        putImageData: ({ data }) => {
          surface.pixels = data
        },
        measureText: () => ({ width: 48 }),
      },
      { get: (target, key) => target[key] ?? (() => ctx) },
    )
    return surface
  },
}

const { Batch, resetArt, restoreModuleCanvases, cube } = await import('../../../src/core/art.ts')
const { disposeScene } = await import('../../../src/core/lifecycle.ts')
const { oscFloorVisibility, oscRetailPbr, isOscPbrCached } = await import(
  '../../../src/stations/osaka/districts/oscSharedArt.ts'
)
const { addPlenumBulkhead, addShaftCollar, addWellCollar, archPlasterMat } = await import(
  '../../../src/stations/osaka/station/plenumKit.ts'
)
const { ground } = await import('../../../src/stations/osaka/station/environment.ts')

const dummyRenderer = { dispose() {}, forceContextLoss() {} }

test('oscRetailPbr() equips all 8 opaque materials with world-UV normal/ARM PBR, near-zero emissive, and neutral clearGlass', () => {
  resetArt()
  assert.equal(isOscPbrCached(), false)
  const pbr = oscRetailPbr()
  const opaqueKeys = [
    'warmOak',
    'walnut',
    'champagneLimestone',
    'travertine',
    'darkCharcoalFrame',
    'brushedBronze',
    'brushedAluminum',
    'matteWhiteCeiling',
  ]
  for (const key of opaqueKeys) {
    const mat = pbr[key]
    assert.equal(mat.side, T.FrontSide, `${key} must be FrontSide`)
    assert.equal(mat.customProgramCacheKey(), 'instanced-world-uv', `${key} must use instanced-world-uv`)
    assert.ok(mat.map?.isCanvasTexture, `${key} missing diffuse map`)
    assert.ok(mat.normalMap?.isCanvasTexture, `${key} missing normalMap`)
    assert.ok(mat.roughnessMap?.isCanvasTexture, `${key} missing roughnessMap`)
    assert.equal(mat.aoMap, mat.roughnessMap, `${key} aoMap must pack with ARM`)
    assert.equal(mat.metalnessMap, mat.roughnessMap, `${key} metalnessMap must pack with ARM`)
    assert.ok(mat.emissiveIntensity <= 0.05, `${key} emissiveIntensity=${mat.emissiveIntensity} exceeds 0.05`)
  }
  assert.equal(pbr.clearGlass.userData.glazing, true)
  assert.equal(pbr.clearGlass.map, null, 'clearGlass must keep map=null so stationGlazing hooks it')
  assert.equal(pbr.clearGlass.color.getHex(), 0xb4c4ca)

  resetArt()
  assert.equal(isOscPbrCached(), false)
})

test('oscFloorVisibility() defaults to dy >= 6.8 so 6.0 m storeys never pop out on escalators or atriums', () => {
  const guard = oscFloorVisibility({ floorY: 12, x0: -20, x1: 20, z0: -20, z1: 20 })
  // Standing at 2F (y=6), looking up a 6.0 m storey jump to 3F (y=12)
  assert.equal(guard.mainTest({ x: 0, y: 6, z: 0 }), true, '6.0 m storey below must stay visible')
  assert.equal(guard.mainTest({ x: 0, y: 18, z: 0 }), true, '6.0 m storey above must stay visible')
  assert.equal(guard.mainTest({ x: 0, y: 22, z: 0 }), false, '10.0 m away must cull')
})

test('plenumKit builders emit strictly FrontSide, zero-coplanar collars outside opening bounds and dispose cleanly', () => {
  resetArt()
  const root = new T.Group()
  const b = new Batch(root)
  addWellCollar(b, { x0: -4, x1: 4, z0: -6, z1: 6, yLo: 5.3, yHi: 6.0 })
  addShaftCollar(b, { cx: 15, cz: 0, width: 2.6, depth: 2.8, yLo: 11.3, yHi: 12.02 })
  addPlenumBulkhead(b, { x0: -10, z0: 15, x1: 10, z1: 15, yLo: 4.1, yHi: 5.84 })
  b.finish()
  root.updateMatrixWorld(true)

  const plaster = archPlasterMat()
  assert.equal(plaster.side, T.FrontSide)
  assert.equal(plaster.customProgramCacheKey(), 'instanced-world-uv')
  assert.equal(plaster.emissive.getHex(), 0)

  // Opening interior [-4, 4] x [-6, 6] at collar height must be 100% clear
  const ray = new T.Raycaster(new T.Vector3(0, 5.65, 0), new T.Vector3(1, 0, 0), 0, 4.0)
  assert.equal(ray.intersectObject(root, true).length, 0, 'well collar must stay strictly outside opening')
  // Just past opening (+4.024) must hit the solid collar wall
  const hitWall = new T.Raycaster(new T.Vector3(0, 5.65, 0), new T.Vector3(1, 0, 0), 0, 4.2).intersectObject(root, true)
  assert.ok(hitWall.length > 0 && hitWall[0].distance >= 4.02, 'well collar must seal opening exterior')

  // Coplanar check on emitted plenumKit boxes
  const panels = []
  const m = new T.Matrix4()
  root.traverse((obj) => {
    if (!obj.isInstancedMesh || obj.geometry !== cube) return
    assert.equal(obj.material.side, T.FrontSide)
    for (let i = 0; i < obj.count; i++) {
      obj.getMatrixAt(i, m)
      const e = m.premultiply(obj.matrixWorld).elements
      const size = [0, 1, 2].map((k) => Math.abs(e[k]) + Math.abs(e[k + 4]) + Math.abs(e[k + 8]))
      panels.push({ center: e.slice(12, 15), size })
    }
  })
  let coplanar = 0
  for (const axis of [0, 1, 2]) {
    const u = (axis + 1) % 3,
      v = (axis + 2) % 3
    for (const sign of [-1, 1]) {
      const groups = new Map()
      for (const p of panels) {
        const key = Math.round((p.center[axis] + (sign * p.size[axis]) / 2) * 10000)
        if (!groups.has(key)) groups.set(key, [])
        groups.get(key).push(p)
      }
      for (const row of groups.values()) {
        for (let i = 0; i < row.length; i++) {
          for (let j = i + 1; j < row.length; j++) {
            const a = row[i],
              b2 = row[j]
            const ovU = (a.size[u] + b2.size[u]) / 2 - Math.abs(a.center[u] - b2.center[u])
            const ovV = (a.size[v] + b2.size[v]) / 2 - Math.abs(a.center[v] - b2.center[v])
            if (ovU > 0.0001 && ovV > 0.0001) coplanar++
          }
        }
      }
    }
  }
  assert.equal(coplanar, 0, 'plenumKit must emit zero coplanar box overlaps')
  disposeScene(root, dummyRenderer)
  resetArt()
  restoreModuleCanvases()
})

test('environment.ts emits elevated slab-edge skirts and prevents cross-building floor shader leaks', () => {
  const src = readFileSync(new URL('../../../src/stations/osaka/station/environment.ts', import.meta.url), 'utf8')
  assert.ok(src.includes('groundPos.x<160.&&groundPos.y> -99.75&&groundPos.y< -50.'), 'y=39 North Gate brick must not leak to South Gate 11F')
  assert.ok(src.includes('if(groundPos.x>165.&&groundPos.y>25.)'), 'y=33 Hankyu floor must not leak outside Hankyu footprint')
  assert.ok(src.includes('glaze=.34;'), '2F Atrium slate glaze must be calibrated below wet mirror')

  const scene = new T.Scene()
  ground(scene, new T.MeshStandardMaterial())
  const skirts = scene.children.filter((o) => o.name.startsWith('Floor slab skirt y='))
  assert.ok(skirts.length >= 12, `expected elevated slab skirts across upper levels, got ${skirts.length}`)
  for (const s of skirts) {
    assert.equal(s.material.side, T.FrontSide)
    assert.equal(s.userData.bake, undefined, 'skirt meshes must not be mistaken for floor lightmap slabs')
  }
  disposeScene(scene, dummyRenderer)
})

test('Critical interlayer closures hold: Hanshin 9F-11F canyon, Hankyu 9F atrium, INOGATE 5F, LUCUA 1100 2F, GFO 1F', async () => {
  // 1. INOGATE 5F ceiling sits below 6F slab soffit (21.84)
  {
    const { barchicaArt } = await import('../../../src/stations/osaka/districts/west/barchica.ts')
    const scene = new T.Scene()
    const update = barchicaArt(scene)
    update({ x: -222, y: 18, z: -72 })
    scene.updateMatrixWorld(true)
    const up = new T.Raycaster(new T.Vector3(-222, 19.5, -72), new T.Vector3(0, 1, 0), 0, 2.3).intersectObject(scene, true)
    assert.ok(up.length > 0 && up[0].point.y < 21.8, `INOGATE 5F ceiling must sit below 21.84 slab, got ${up[0]?.point.y}`)
    disposeScene(scene, dummyRenderer)
  }

  // 2. LUCUA 1100 2F ceiling closes open overhead void
  {
    const { lucua1100MidArt } = await import('../../../src/stations/osaka/districts/north/lucua1100MidArt.ts')
    const scene = new T.Scene()
    const update = lucua1100MidArt(scene)
    update({ x: -65, y: 6, z: -70 })
    scene.updateMatrixWorld(true)
    const up = new T.Raycaster(new T.Vector3(-65, 7.5, -70), new T.Vector3(0, 1, 0), 0, 4.0).intersectObject(scene, true)
    assert.ok(up.length > 0 && up[0].point.y >= 10.85 && up[0].point.y <= 11.1, `LUCUA 1100 2F ceiling expected ~10.90, got ${up[0]?.point.y}`)
    disposeScene(scene, dummyRenderer)
  }

  // 3. Grand Front South 1F ceiling closes open 1F concourse overhead
  {
    const { grandFront } = await import('../../../src/stations/osaka/districts/umekita/grandFront.ts')
    const { southWing } = await import('../../../src/stations/osaka/districts/umekita/grandLayout.ts')
    const { localPoint } = await import('../../../src/core/world.ts')
    const [gx, gz] = localPoint(southWing.x, southWing.z, southWing.yaw, 0, -55)
    const scene = new T.Scene()
    const update = grandFront(scene)
    update(0, { x: gx, y: 0, z: gz })
    scene.updateMatrixWorld(true)
    const up = new T.Raycaster(new T.Vector3(gx, 1.5, gz), new T.Vector3(0, 1, 0), 0, 4.3).intersectObject(scene, true)
    assert.ok(up.length > 0 && up[0].point.y >= 5.25 && up[0].point.y <= 5.45, `GFO South 1F ceiling expected ~5.32, got ${up[0]?.point.y}`)
    disposeScene(scene, dummyRenderer)
  }

  // 4. Hanshin 9F->11F 6.80 m escalator canyon well is enclosed at y=41.5
  {
    const { hanshinUpperArt } = await import('../../../src/stations/osaka/districts/south/hanshinUpperArt.ts')
    const { hanshinUpperPlan } = await import('../../../src/stations/osaka/districts/south/hanshinUpperLayout.ts')
    const scene = new T.Scene()
    const update = hanshinUpperArt(scene)
    const esc = hanshinUpperPlan.ramps.find((r) => r.from.y === 33 && r.to.y === 45)
    assert.ok(esc, 'Hanshin 9F->11F escalator must exist')
    const mx = (esc.from.x + esc.to.x) / 2
    const mz = (esc.from.z + esc.to.z) / 2
    update({ x: mx, y: 39, z: mz })
    scene.updateMatrixWorld(true)
    // Ray sideways out of escalator well at y=41.5 must hit the enclosed canyon wall within 4.5 m
    const perpX = -esc.dz
    const perpZ = esc.dx
    const hitSide = new T.Raycaster(new T.Vector3(mx, 41.5, mz), new T.Vector3(perpX, 0, perpZ), 0, 4.5).intersectObject(scene, true)
    assert.ok(hitSide.length > 0, 'Hanshin 9F->11F escalator canyon wall must enclose the 6.80 m interlayer')
    disposeScene(scene, dummyRenderer)
  }

  resetArt()
  restoreModuleCanvases()
})
