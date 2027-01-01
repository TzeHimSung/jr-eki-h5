import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import * as T from 'three'

const drawnTexts = []
function makeCtx() {
  const state = {
    fillStyle: '#000',
    strokeStyle: '#000',
    font: '',
    textAlign: 'left',
    textBaseline: 'alphabetic',
    lineWidth: 1,
    shadowColor: 'transparent',
    shadowBlur: 0,
  }
  return new Proxy(state, {
    get(target, prop) {
      if (prop in target) return target[prop]
      if (prop === 'fillText') {
        return (text, x, y) => {
          drawnTexts.push({ text: String(text), fillStyle: String(target.fillStyle), x, y })
        }
      }
      if (prop === 'createLinearGradient' || prop === 'createRadialGradient') {
        return () => ({ addColorStop() {} })
      }
      if (prop === 'measureText') {
        return (s) => ({ width: String(s).length * 16 })
      }
      return () => {}
    },
    set(target, prop, value) {
      target[prop] = value
      return true
    },
  })
}

const createdCanvases = []
globalThis.document = {
  createElement(tag) {
    const canvasEl = {
      tagName: String(tag).toUpperCase(),
      width: 0,
      height: 0,
      getContext() {
        return makeCtx()
      },
    }
    createdCanvases.push(canvasEl)
    return canvasEl
  },
}

const { Batch, cube, resetArt } = await import('../../../src/core/art.ts')
const { makeGuide } = await import('../../../src/core/route.ts')
const layout = await import('../../../src/stations/osaka/layout.ts')
const w = await import('../../../src/stations/osaka/world.ts')
const { floorProgramCacheKey, ground } = await import('../../../src/stations/osaka/station/environment.ts')
const { bridgeConcourseArt } = await import('../../../src/stations/osaka/station/bridgeConcourseArt.ts')
const { signCacheSize } = await import('../../../src/stations/osaka/signage/index.ts')
const {
  OSC_PALETTE,
  OscSignAtlas,
  addOscHoarding,
  drawOscFascia,
  isOscPbrCached,
  oscAtlasCount,
  oscFloorVisibility,
  oscRetailPbr,
} = await import('../../../src/stations/osaka/districts/oscSharedArt.ts')

test('global levels and floorNames expand cleanly to 20 slabs while preserving all 16 legacy elevations', () => {
  const expected = [
    [-12, 'B2'],
    [-6, 'B1'],
    [0, '1F'],
    [3, 'M2'],
    [6, '2F'],
    [12, '3F'],
    [15, '4F'],
    [18, '5F'],
    [22, '6F'],
    [26, '7F'],
    [29.5, '8F'],
    [33, '9F'],
    [39, '10F'],
    [45, '11F'],
    [51, '13F'],
    [56, '14F'],
    [60, '15F'],
    [65, '16F'],
    [70, '17F'],
    [76, '19F'],
  ]
  assert.ok(layout.levels.length >= 20, `expected >= 20 levels, got ${layout.levels.length}`)
  assert.equal(layout.floorNames.length, layout.levels.length)
  assert.equal(w.levels, layout.levels, 'world.ts must re-export layout.ts levels SSOT')
  assert.equal(w.floorNames, layout.floorNames, 'world.ts must re-export layout.ts floorNames SSOT')
  for (const [y, name] of expected) {
    const idx = layout.levels.indexOf(y)
    assert.ok(idx >= 0, `expected elevation y=${y} missing`)
    assert.equal(layout.floorNames[idx], name, `floorName mismatch at y=${y}`)
  }

  const legacyLevels = [-12, -6, 0, 3, 6, 12, 15, 18, 26, 33, 39, 45, 56, 60, 65, 70]
  for (const y of legacyLevels) {
    assert.ok(layout.levels.includes(y), `legacy slab y=${y} must remain present`)
  }
  for (let i = 1; i < layout.levels.length; i++) {
    assert.ok(layout.levels[i] > layout.levels[i - 1], 'levels must stay strictly ascending')
  }
  for (const [i, y] of layout.levels.entries()) {
    assert.equal(w.floorIndex(y), i, `floorIndex(${y}) must round-trip`)
  }
})

test('southGateFloor(p) and floorLabel(p) enforce exact South Gate Building boundary and Herbis priority', () => {
  // Toki-no-Hiroba 5F vs South Gate 6F seam at z = 61.0
  const tokiDaimaru = w.places.find((p) => p.id === 'daimaru6fToki')
  assert.ok(tokiDaimaru, 'daimaru6fToki pin must exist')
  assert.deepEqual([tokiDaimaru.x, tokiDaimaru.y, tokiDaimaru.z], [0, 18, 58.2])
  assert.equal(w.southGateFloor(tokiDaimaru), undefined)
  assert.equal(w.floorLabel(tokiDaimaru), '5F')

  const sgEntry = { x: 0, y: 18, z: 61.0 }
  assert.equal(w.southGateFloor(sgEntry), '6F')
  assert.equal(w.floorLabel(sgEntry), '6F')

  // All 6 mapped slabs inside South Gate footprint (x in [-64.5, 61.5], z in [61.0, 122.5])
  const mappedSlabs = [
    [18, '6F'],
    [22, '7F'],
    [26, '8F'],
    [33, '10F'],
    [39, '11F'],
    [45, '12F'],
  ]
  for (const [y, label] of mappedSlabs) {
    const inside = { x: 0, y, z: 90 }
    assert.equal(w.southGateFloor(inside), label, `y=${y} inside South Gate`)
    assert.equal(w.floorLabel(inside), label, `floorLabel y=${y} inside South Gate`)
  }

  // Explicitly unmapped slabs inside South Gate footprint (including 3F y=12, closed y=29.5, and 13F-19F)
  assert.equal(w.southGateFloor({ x: 0, y: 12, z: 90 }), undefined)
  assert.equal(w.floorLabel({ x: 0, y: 12, z: 90 }), '3F')
  assert.equal(w.southGateFloor({ x: 0, y: 29.5, z: 90 }), undefined)
  assert.equal(w.floorLabel({ x: 0, y: 29.5, z: 90 }), '8F')

  const mappedSet = new Set(mappedSlabs.map(([y]) => y))
  for (const [i, y] of w.levels.entries()) {
    if (mappedSet.has(y)) continue
    const p = { x: 0, y, z: 90 }
    assert.equal(w.southGateFloor(p), undefined, `unmapped slab y=${y} must return undefined`)
    assert.equal(w.floorLabel(p), w.floorNames[i], `unmapped slab y=${y} must fall back to floorNames`)
  }

  // Exact bounding-box edges vs just outside
  for (const edgeIn of [
    { x: -64.5, y: 18, z: 61.0 },
    { x: 61.5, y: 18, z: 122.5 },
    { x: -64.5, y: 45, z: 122.5 },
    { x: 61.5, y: 45, z: 61.0 },
  ]) {
    assert.ok(w.southGateFloor(edgeIn) !== undefined, `edge ${JSON.stringify(edgeIn)} should be inside`)
  }
  for (const edgeOut of [
    { x: -64.51, y: 18, z: 90 },
    { x: 61.51, y: 18, z: 90 },
    { x: 0, y: 18, z: 60.99 },
    { x: 0, y: 18, z: 122.51 },
  ]) {
    assert.equal(w.southGateFloor(edgeOut), undefined, `outside ${JSON.stringify(edgeOut)} must return undefined`)
    assert.equal(w.floorLabel(edgeOut), '5F')
  }

  // herbisFloor -> southGateFloor -> kitteFloor -> grandFrontFloor -> hankyuFloor -> hanshinFloor -> floorNames priority preserved
  const worldSrc = readFileSync(new URL('../../../src/stations/osaka/world.ts', import.meta.url), 'utf8')
  assert.ok(
    worldSrc.includes('herbisFloor(p) ??') &&
      worldSrc.includes('southGateFloor(p) ??') &&
      worldSrc.includes('kitteFloor(p) ??') &&
      worldSrc.includes('grandFrontFloor(p) ??') &&
      worldSrc.includes('hankyuFloor(p) ??') &&
      worldSrc.includes('hanshinFloor(p) ??') &&
      worldSrc.includes('floorNames[floorIndex(p.y, p)]'),
    'floorLabel(p) must preserve herbisFloor -> southGateFloor -> kitteFloor -> grandFrontFloor -> hankyuFloor -> hanshinFloor -> floorNames precedence',
  )
  for (const [id, expectedLabel] of [
    ['herbisLiftB2', 'B2'],
    ['herbisLiftB1', 'B1'],
    ['herbisLift1', '1F'],
    ['herbisBus', 'B1'],
    ['herbisOffice', '1F'],
    ['garden', 'B1'],
  ]) {
    const pin = w.places.find((p) => p.id === id)
    assert.ok(pin, `missing Herbis pin ${id}`)
    assert.equal(w.floorLabel(pin), expectedLabel, `Herbis label preserved for ${id}`)
  }
})

test('floorProgramCacheKey shares station-paving-osc-upper for 6F/8F/13F/19F and ground() builds empty slabs cleanly', () => {
  for (const y of [22, 29.5, 51, 76]) {
    assert.equal(floorProgramCacheKey(y), 'station-paving-osc-upper', `y=${y} must share OSC upper key`)
  }
  assert.notEqual(floorProgramCacheKey(76), 'station-paving-76')
  for (const y of [-12, -6, 0, 3, 6, 12, 18, 33, 39, 45, 56, 60, 65, 70]) {
    assert.equal(floorProgramCacheKey(y), `station-paving-${y}`)
  }
  for (const y of [15, 26]) {
    assert.equal(floorProgramCacheKey(y), 'station-paving')
  }

  // Verify y=76 does NOT enter the 14F-17F Sun Plaza patio branch
  const envSrc = readFileSync(new URL('../../../src/stations/osaka/station/environment.ts', import.meta.url), 'utf8')
  assert.ok(
    envSrc.includes('if (y === 56 || y === 60 || y === 65 || y === 70)'),
    '14F-17F Sun Plaza shader branch must explicitly enumerate 56|60|65|70 so y=76 never enters it',
  )
  assert.ok(!envSrc.includes('if (y >= 56)'), 'stale y >= 56 branch must not remain')

  // Build ground() across all 20 slabs (including currently empty 22, 29.5, 51, 76)
  const scene = new T.Scene()
  const stone = new T.MeshStandardMaterial({ color: 0xffffff })
  const updateGround = ground(scene, stone)
  assert.equal(typeof updateGround, 'function')

  let floorMeshes = 0
  scene.traverse((obj) => {
    if (!obj.isMesh || !obj.userData.bake) return
    floorMeshes++
    const tex = obj.userData.bake
    assert.ok(tex.image.width > 0 && Number.isFinite(tex.image.width), 'bake width must be finite positive')
    assert.ok(tex.image.height > 0 && Number.isFinite(tex.image.height), 'bake height must be finite positive')
    const slabY = Math.round((obj.position.y - 0.003) * 10) / 10
    assert.equal(obj.material.customProgramCacheKey(), floorProgramCacheKey(slabY))
  })
  assert.ok(floorMeshes >= 16, `expected >= 16 populated floor meshes, got ${floorMeshes}`)

  for (const y of w.levels) {
    assert.doesNotThrow(() => updateGround({ x: 0, y, z: 0 }))
  }
})

test('oscSharedArt.ts satisfies OscSignAtlas, visibility culling, PBR palette, hoarding and resetArt() contracts', () => {
  resetArt()
  assert.equal(oscAtlasCount(), 0)
  assert.equal(isOscPbrCached(), false)
  assert.equal(signCacheSize(), 0)

  // 1. OscSignAtlas packing, overflow auto-fit, 0 DoubleSide, <=12% aspect error, place + stamp/flush
  const atlas = new OscSignAtlas({ name: 'Test Floor Atlas', atlasWidth: 2048, maxAtlasHeight: 2048 })
  const dims = [
    [3.6, 0.85],
    [2.4, 0.72],
    [1.8, 0.6],
    [4.2, 0.9],
    [1.2, 1.2],
    [0.9, 2.1],
  ]
  for (let i = 0; i < 30; i++) {
    const [pw, ph] = dims[i % dims.length]
    atlas.addPanel(
      `shop-${i}`,
      pw,
      ph,
      (ctx, cw, ch) =>
        drawOscFascia(ctx, cw, ch, {
          title: `SHOP ${i}`,
          sub: i % 2 === 0 ? `FLOOR ${i}` : undefined,
          bg: '#23262c',
          fg: '#ffffff',
          accent: i % 3 === 0 ? '#e85a1c' : undefined,
        }),
      { texts: [`SHOP ${i}`] },
    )
  }
  assert.equal(atlas.size, 30)
  assert.equal(atlas.hasPanel('shop-0'), true)
  assert.equal(atlas.hasPanel('missing'), false)
  assert.throws(() => atlas.addPanel('shop-0', 2, 1, () => {}), /duplicate/)
  assert.throws(() => atlas.addPanel('bad', -1, 1, () => {}), /positive/)

  const mat = atlas.buildMaterial()
  assert.equal(mat.side, T.FrontSide, 'atlas material must be FrontSide')
  assert.equal(mat.map.wrapS, T.ClampToEdgeWrapping)
  assert.equal(mat.map.wrapT, T.ClampToEdgeWrapping)
  assert.equal(atlas.atlasWidth, 2048)
  assert.ok(atlas.atlasHeight > 0 && atlas.atlasHeight <= 2048, `atlasHeight=${atlas.atlasHeight} must be <= 2048`)
  assert.equal(oscAtlasCount(), 1)
  assert.throws(() => atlas.addPanel('late', 2, 1, () => {}), /after buildMaterial/)

  const metrics = atlas.panelMetrics()
  assert.equal(metrics.length, 30)
  for (const m of metrics) {
    assert.ok(m.aspectError <= 0.12, `panel ${m.id} aspectError=${m.aspectError} exceeds 12%`)
    assert.ok(m.u0 >= 0 && m.u1 <= 1 && m.u0 < m.u1)
    assert.ok(m.v0 >= 0 && m.v1 <= 1 && m.v0 < m.v1)
  }
  // Zero rect overlaps between packed panels
  for (let i = 0; i < metrics.length; i++) {
    for (let j = i + 1; j < metrics.length; j++) {
      const a = metrics[i],
        b = metrics[j]
      const overlap =
        a.x < b.x + b.pixelW && a.x + a.pixelW > b.x && a.y < b.y + b.pixelH && a.y + a.pixelH > b.y
      assert.equal(overlap, false, `atlas panels ${a.id} and ${b.id} overlap`)
    }
  }

  // place() + stamp()/flush() 1-draw-call merged mesh
  const signGroup = new T.Group()
  const singleMesh = atlas.place(signGroup, 'shop-0', 10, 20, 30, Math.PI / 4, { drawDistance: 80 })
  assert.equal(singleMesh.material, mat)
  assert.equal(singleMesh.material.side, T.FrontSide)
  assert.equal(singleMesh.userData.drawDistance, 80)

  atlas.stamp('shop-1', 0, 20, 0, 0).stamp('shop-2', 4, 20, 0, Math.PI / 2).stamp('shop-3', 8, 20, 0, Math.PI)
  const merged = atlas.flush(signGroup, 110)
  assert.ok(merged, 'flush() should emit merged mesh')
  assert.equal(merged.material, mat)
  assert.equal(merged.material.side, T.FrontSide)
  assert.equal(merged.geometry.getAttribute('position').count, 12, '3 stamped panels -> 12 vertices')
  assert.equal(merged.geometry.getIndex().count, 18, '3 stamped panels -> 18 indices')
  assert.equal(merged.userData.drawDistance, 110)
  assert.equal(atlas.flush(signGroup), null, 'second flush() with no queued stamps returns null')

  // Overflow auto-fit test (36 large panels still fit within 2048x2048 and <= 12% aspect error)
  const bigAtlas = new OscSignAtlas({ name: 'Overflow Atlas', atlasWidth: 2048, maxAtlasHeight: 2048 })
  for (let i = 0; i < 36; i++) {
    bigAtlas.addPanel(`big-${i}`, 5.2, 1.4, (c, cw, ch) => {
      c.fillStyle = '#333'
      c.fillRect(0, 0, cw, ch)
    })
  }
  bigAtlas.buildMaterial()
  assert.ok(bigAtlas.atlasHeight <= 2048, `overflow auto-fit height=${bigAtlas.atlasHeight} must stay <= 2048`)
  for (const m of bigAtlas.panelMetrics()) {
    assert.ok(m.aspectError <= 0.12, `overflow panel ${m.id} aspectError=${m.aspectError} > 12%`)
  }
  assert.equal(oscAtlasCount(), 2)

  // 2. oscFloorVisibility culling predicates & group attachment
  const guard = oscFloorVisibility({
    floorY: 22,
    x0: -60,
    x1: 60,
    z0: 60,
    z1: 120,
    pad: 65,
    dy: 4.8,
    detailPad: 45,
    detailDy: 3.6,
    atriumPad: 160,
    atriumMinY: 0,
  })
  assert.equal(guard.mainTest({ x: 0, y: 22, z: 90 }), true)
  assert.equal(guard.mainTest({ x: 124, y: 26.5, z: 90 }), true)
  assert.equal(guard.mainTest({ x: 126, y: 22, z: 90 }), false, 'outside horizontal pad')
  assert.equal(guard.mainTest({ x: 0, y: 27.0, z: 90 }), false, 'outside vertical dy')

  assert.equal(guard.detailTest({ x: 0, y: 22, z: 90 }), true)
  assert.equal(guard.detailTest({ x: 115, y: 22, z: 90 }), false, 'between detailPad and main pad')
  assert.equal(guard.detailTest({ x: 0, y: 26.0, z: 90 }), false, 'between detailDy and main dy')

  assert.equal(guard.atriumEdgeTest({ x: 0, y: 6, z: -30 }), true, 'visible from Toki/Atrium above atriumMinY')
  assert.equal(guard.atriumEdgeTest({ x: 0, y: -6, z: 90 }), false, 'hidden below atriumMinY')
  assert.equal(guard.atriumEdgeTest({ x: 250, y: 18, z: 90 }), false, 'hidden outside atriumPad')

  const mainG = new T.Group(),
    detailG = new T.Group(),
    atriumG = new T.Group()
  const updateVis = guard.attach(mainG, detailG, atriumG)
  assert.equal(typeof updateVis, 'function')
  updateVis({ x: 0, y: 22, z: 90 })
  assert.equal(mainG.visible, true)
  assert.equal(detailG.visible, true)
  assert.equal(atriumG.visible, true)
  updateVis({ x: 0, y: 22, z: 170 })
  assert.equal(mainG.visible, true, 'mainGroup stays visible within pad (65 m beyond z1=120)')
  assert.equal(detailG.visible, false, 'detailGroup hides outside detailPad (45 m beyond z1=120)')
  assert.equal(atriumG.visible, true)
  updateVis({ x: 0, y: 6, z: 0 })
  assert.equal(mainG.visible, false)
  assert.equal(detailG.visible, false)
  assert.equal(atriumG.visible, true)
  updateVis({ x: 0, y: -12, z: 90 })
  assert.equal(atriumG.visible, false)

  // 3. oscRetailPbr singleton palette & FrontSide check
  assert.ok(OSC_PALETTE.daimaruBrown && OSC_PALETTE.lucuaOrange)
  const pbr = oscRetailPbr()
  assert.equal(isOscPbrCached(), true)
  assert.equal(oscRetailPbr(), pbr, 'oscRetailPbr() must return cached palette')
  const expectedPbrKeys = [
    'warmOak',
    'walnut',
    'champagneLimestone',
    'travertine',
    'darkCharcoalFrame',
    'brushedBronze',
    'brushedAluminum',
    'matteWhiteCeiling',
    'clearGlass',
    'frostedGlass',
  ]
  assert.deepEqual(Object.keys(pbr).sort(), [...expectedPbrKeys].sort())
  for (const [key, m] of Object.entries(pbr)) {
    assert.equal(m.side, T.FrontSide, `oscRetailPbr().${key} must be FrontSide`)
  }

  // 4. addOscHoarding both 'comingSoon' and 'renovation' variants — 0 DoubleSide, <=12% aspect err, 0 coplanar
  const hoardRoot = new T.Group()
  const hb = new Batch(hoardRoot)
  addOscHoarding(hb, {
    x: 0,
    y: 51,
    z: 80,
    length: 12,
    height: 3.4,
    variant: 'comingSoon',
    brand: 'LUCUA SOUTH 13F',
    title: 'SQUARE ENIX NEXUS',
    subtitle: '2026.12.23 OPEN',
    sides: 'both',
  })
  addOscHoarding(hb, {
    x: 20,
    y: 15,
    z: 90,
    length: 9,
    height: 3.2,
    rotY: Math.PI / 2,
    variant: 'renovation',
    sides: 'front',
  })
  hb.finish(90)
  hoardRoot.updateMatrixWorld(true)

  const hoardPanels = []
  const hoardTexts = []
  const matrix = new T.Matrix4()
  const paint = new T.Color()
  hoardRoot.traverse((obj) => {
    if (!obj.isInstancedMesh) return
    assert.notEqual(obj.material.side, T.DoubleSide, 'hoarding must never emit DoubleSide material')
    const meta = obj.material.userData?.signMeta
    if (meta) {
      assert.equal(meta.role, 'hoarding')
      const err = Math.abs(meta.canvasW / meta.canvasH / (meta.worldW / meta.worldH) - 1)
      assert.ok(err <= 0.12, `hoarding graphic aspect err ${err} > 12%`)
      hoardTexts.push(...(meta.texts ?? []))
    }
    const flat = obj.geometry.type === 'PlaneGeometry'
    if (!flat && obj.geometry !== cube) return
    for (let i = 0; i < obj.count; i++) {
      obj.getMatrixAt(i, matrix)
      const m = matrix.premultiply(obj.matrixWorld).elements
      const size = [0, 1, 2].map((k) => Math.abs(m[k]) + Math.abs(m[k + 4]) + (flat ? 0 : Math.abs(m[k + 8])))
      if (obj.instanceColor) obj.getColorAt(i, paint)
      hoardPanels.push({
        center: m.slice(12, 15),
        size,
        normal: flat ? m.slice(8, 11) : null,
        color: obj.instanceColor ? paint.getHex() : 0xffffff,
        material: obj.material.id,
      })
    }
  })
  assert.ok(hoardPanels.length >= 10, 'hoardings must emit baseboard, core, cornice, battens, carriers, graphics')
  assert.ok(hoardTexts.includes('SQUARE ENIX NEXUS'))
  assert.ok(hoardTexts.includes('2026.12.23 OPEN'))
  assert.ok(hoardTexts.includes('改装中'))
  assert.ok(hoardTexts.includes('2027年春リニューアルオープン予定'))

  // Exact coplanar overlap audit on hoarding instances (mirrors tools/coplanar.mjs)
  let coplanarCount = 0
  for (const axis of [0, 1, 2]) {
    const u = (axis + 1) % 3,
      v = (axis + 2) % 3
    for (const sign of [-1, 1]) {
      const groups = new Map()
      for (const panel of hoardPanels) {
        if (panel.normal && sign * panel.normal[axis] < 0.99) continue
        const key = Math.round((panel.center[axis] + (sign * panel.size[axis]) / 2) * 10000)
        if (!groups.has(key)) groups.set(key, [])
        groups.get(key).push(panel)
      }
      for (const row of groups.values()) {
        for (let i = 0; i < row.length; i++) {
          for (let j = i + 1; j < row.length; j++) {
            const a = row[i],
              b = row[j]
            const ovU = (a.size[u] + b.size[u]) / 2 - Math.abs(a.center[u] - b.center[u])
            const ovV = (a.size[v] + b.size[v]) / 2 - Math.abs(a.center[v] - b.center[v])
            if (ovU > 0.0001 && ovV > 0.0001) coplanarCount++
          }
        }
      }
    }
  }
  assert.equal(coplanarCount, 0, 'addOscHoarding must produce zero coplanar face overlaps')

  // 5. Clean resetArt() disposal
  assert.ok(signCacheSize() > 0)
  resetArt()
  assert.equal(oscAtlasCount(), 0, 'resetArt() must dispose and clear all OscSignAtlas instances')
  assert.equal(isOscPbrCached(), false, 'resetArt() must dispose and release oscRetailPbr cache')
  assert.equal(signCacheSize(), 0, 'resetArt() must clear signMaterial cache')
  const freshPbr = oscRetailPbr()
  assert.notEqual(freshPbr, pbr, 'post-reset oscRetailPbr() must allocate fresh materials')
  resetArt()
  assert.equal(isOscPbrCached(), false)
})

test('long-distance Detour route (maxNodes: 65535) succeeds between B2 Umekita (track21) and 17F (sunWest)', async (t) => {
  const routeSrc = readFileSync(new URL('../../../src/core/route.ts', import.meta.url), 'utf8')
  assert.ok(
    routeSrc.includes('maxNodes: 65535'),
    'src/core/route.ts must configure Detour NavMeshQuery with uint16 maximum maxNodes: 65535',
  )
  assert.ok(!routeSrc.includes('maxNodes: 65536'), 'maxNodes: 65536 overflows Detour uint16 dtNodeIndex')

  const track21 = w.places.find((p) => p.id === 'track21')
  const sunWest = w.places.find((p) => p.id === 'sunWest')
  assert.ok(track21 && sunWest, 'track21 and sunWest pins must exist')
  assert.equal(track21.y, -12)
  assert.equal(sunWest.y, 70)

  const guide = await makeGuide(w, async (f) => gunzipSync(readFileSync('public/stations/osaka/' + f)))
  t.after(guide.dispose)

  for (const [from, to, label] of [
    [track21, sunWest, 'track21 -> sunWest'],
    [sunWest, track21, 'sunWest -> track21'],
  ]) {
    const path = guide(to)(from)
    assert.ok(path.length > 100, `${label} must return a complete multi-level path (got ${path.length} pts)`)
    const first = path[0],
      last = path.at(-1)
    assert.ok(Math.abs(first.y - from.y) < 0.5, `${label} start elevation mismatch`)
    assert.ok(Math.abs(last.y - to.y) < 0.5, `${label} end elevation mismatch`)
    assert.ok(Math.hypot(last.x - to.x, last.z - to.z) < 2.0, `${label} must arrive at destination`)
  }
})

test('3F South Gate granite directory pillar carries authentic 2026-12-15 Daimaru / LUCUA SOUTH split copy', () => {
  resetArt()
  drawnTexts.length = 0

  const scene = new T.Scene()
  bridgeConcourseArt(scene)

  let pillarMat = null
  scene.traverse((obj) => {
    if (!obj.isMesh) return
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material]
    for (const m of mats) {
      if (m?.userData?.signMeta?.key?.startsWith('southgate-3f-granite-pillar-dir')) {
        pillarMat = m
      }
    }
  })

  assert.ok(pillarMat, 'southgate-3f-granite-pillar-dir material must be present in bridgeConcourseArt')
  assert.equal(pillarMat.side, T.FrontSide)
  const meta = pillarMat.userData.signMeta
  const aspectErr = Math.abs(meta.canvasW / meta.canvasH / (meta.worldW / meta.worldH) - 1)
  assert.ok(aspectErr <= 0.12, `granite pillar aspect error ${aspectErr} exceeds 12%`)

  const painted = new Set(drawnTexts.map((d) => d.text))
  const metaJoined = (meta.texts ?? []).join('\n')

  for (const token of ['B2–9F', 'DAIMARU', '10F–13F', 'LUCUA SOUTH', '14F・16F', '19F–27F', 'HOTEL GRANVIA']) {
    assert.ok(painted.has(token), `3F granite pillar must paint "${token}"`)
  }
  assert.ok(metaJoined.includes('B2–9F') && metaJoined.includes('DAIMARU'))
  assert.ok(metaJoined.includes('10F–13F LUCUA SOUTH'))
  assert.ok(metaJoined.includes('14F・16F LUCUA SOUTH'))

  // Guard against stale pre-2026 directory labels
  for (const stale of ['B2–15F', '10F–12F']) {
    assert.ok(!painted.has(stale), `stale text "${stale}" must not be painted on 3F granite pillar`)
    assert.ok(!metaJoined.includes(stale), `stale text "${stale}" must not appear in signMeta.texts`)
  }

  resetArt()
})

test('compact 2-column floor selector (#floors.cols-2) and lift picker (#lift-buttons.cols-2) UI/CSS contract holds', () => {
  const mapSrc = readFileSync(new URL('../../../src/core/map.ts', import.meta.url), 'utf8')
  const gameSrc = readFileSync(new URL('../../../src/core/game.ts', import.meta.url), 'utf8')
  const cssSrc = readFileSync(new URL('../../../src/style.css', import.meta.url), 'utf8')

  // map.ts toggles #floors.cols-2 when floorNames.length > 16, preserves reverse DOM order and scrolls active floor into view
  assert.ok(mapSrc.includes("floorBar.classList.toggle('cols-2', floorNames.length > 16)"))
  assert.ok(mapSrc.includes('const h = levels[levels.length - 1 - i]'))
  assert.ok(mapSrc.includes("activeBtn.scrollIntoView({ block: 'nearest' })"))
  assert.ok(w.floorNames.length > 16, 'Osaka 20-level map activates #floors.cols-2')

  // game.ts toggles #lift-buttons.cols-2 and #lift-choice.wide when lift.levels.length > 8
  assert.ok(gameSrc.includes('const compact = lift.levels.length > 8'))
  assert.ok(gameSrc.includes("buttons.classList.toggle('cols-2', compact)"))
  assert.ok(gameSrc.includes("el('lift-choice').classList.toggle('wide', compact)"))

  // style.css defines 2-column grid rules & responsive breakpoints for both widgets
  for (const selector of [
    '#floors.cols-2 {',
    '#floors.cols-2 button {',
    '#lift-buttons.cols-2 {',
    '#lift-buttons.cols-2 button {',
    '#lift-buttons.cols-2 b {',
    '#lift-choice.wide {',
    '#lift-choice.wide:lang(en) {',
    '@media (max-height: 700px)',
    '@media (max-width: 520px)',
  ]) {
    assert.ok(cssSrc.includes(selector), `style.css must define "${selector}"`)
  }
  assert.ok(cssSrc.includes('grid-template-columns: repeat(2, 42px)'))
  assert.ok(cssSrc.includes('grid-template-columns: repeat(2, minmax(0, 1fr))'))
})
