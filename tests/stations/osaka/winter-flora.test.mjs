import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { Group, Scene } from 'three'

const osakaDir = new URL('../../../src/stations/osaka', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')

function walkTs(dir) {
  const files = []
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) files.push(...walkTs(full))
    else if (entry.name.endsWith('.ts')) files.push(full)
  }
  return files
}

test('no Osaka module uses the legacy summer greenery() tree spheres', () => {
  for (const file of walkTs(osakaDir)) {
    const source = readFileSync(file, 'utf8')
    assert.ok(!/\bgreenery\s*\(/.test(source), 'legacy greenery() call in ' + file)
  }
})

test('Sky Building forest, Wind Plaza turf, and winter kits share one seasonal atlas per scene', async () => {
  const fills = []
  const gradientStops = []
  const ctx = new Proxy(
    {
      set fillStyle(v) {
        if (typeof v === 'string') fills.push(v.toLowerCase())
      },
      get fillStyle() {
        return ''
      },
      createLinearGradient: () => ({
        addColorStop: (_t, color) => gradientStops.push(String(color).toLowerCase()),
      }),
      createRadialGradient: () => ({
        addColorStop: (_t, color) => gradientStops.push(String(color).toLowerCase()),
      }),
      measureText: (t) => ({ width: String(t).length * 12 }),
    },
    {
      get(target, prop) {
        if (prop in target) return target[prop]
        return () => target
      },
      set(target, prop, value) {
        target[prop] = value
        return true
      },
    },
  )
  const prevDoc = globalThis.document
  globalThis.document = { createElement: () => ({ width: 512, height: 512, getContext: () => ctx }) }
  try {
    const { greeneryKit } = await import('../../../src/stations/osaka/districts/umekita/parkFlora.ts')
    const { skyBuilding } = await import('../../../src/stations/osaka/districts/umekita/skyBuilding.ts')
    const { windPlaza } = await import('../../../src/stations/osaka/districts/north/roofGardens.ts')

    const scene = new Scene()
    const kit = greeneryKit(scene)
    const far = new Group()
    const mid = new Group()
    const near = new Group()
    scene.add(far, mid, near)
    skyBuilding(far, mid, near)

    let skyWinterMeshes = 0
    near.traverse((o) => {
      if (o.isMesh && o.material === kit.mat) skyWinterMeshes++
    })
    assert.ok(skyWinterMeshes >= 5, 'Sky Building forest should use shared winter greeneryKit material')

    fills.length = 0
    const gardenRoot = new Group()
    scene.add(gardenRoot)
    windPlaza(gardenRoot)
    assert.ok(!fills.includes('#637d41'), '11F Wind Plaza turf must not use summer #637d41 green')
    assert.ok(
      fills.some((c) => c === '#8b905c' || c === '#a59b65'),
      '11F Wind Plaza turf should paint December straw-olive dormant grass',
    )
    let windWinterMeshes = 0
    gardenRoot.traverse((o) => {
      if (o.isMesh && o.material === kit.mat) windWinterMeshes++
    })
    assert.ok(windWinterMeshes >= 1, 'Wind Plaza planters should share the scene winter greeneryKit atlas')

    // Champagne Gold Illumination in UMEKITA 2026 fairy-light garlands
    assert.equal(kit.lights.length, 4, 'each of the 4 winter tree variants must have a paired champagne-gold garland')
    assert.equal(kit.lightMat.name, 'Umekita champagne illumination')
    for (const geo of kit.lights) {
      assert.ok(geo.attributes.position.count >= 400, 'champagne-gold tree garland should contain dense LED beads')
    }
    // Midosuji Illumination 2026 (Candlelight Gold) on South Gate & Hanshin street planters
    const { southGate } = await import('../../../src/stations/osaka/station/southGate.ts')
    const { hanshinDistrict } = await import('../../../src/stations/osaka/districts/south/hanshin.ts')
    southGate(scene)
    hanshinDistrict(scene)
    let midoLit = 0
    scene.traverse((o) => {
      if (o.isMesh && o.material === kit.lightMat) midoLit++
    })
    assert.ok(midoLit >= 2, 'Midosuji Illumination 2026 should illuminate South Gate & Hanshin street trees')

    // LUCUA osaka CHRISTMAS 2026 24 m illuminated east wall tree
    const { station } = await import('../../../src/stations/osaka/station/station.ts')
    const stScene = new Scene()
    const updateStation = station(stScene)
    const lucuaTree = stScene.getObjectByName('LUCUA 24m Christmas Tree')
    const lucuaLeds = stScene.getObjectByName('LUCUA 24m Christmas Tree LEDs')
    assert.ok(lucuaTree, 'LUCUA 24m Christmas Tree group must exist in station scene')
    assert.ok(lucuaLeds && lucuaLeds.isInstancedMesh, 'LUCUA tree LEDs must be GPU-instanced')
    assert.equal(lucuaLeds.count, 420, 'LUCUA 24m tree should mount 420 LED gems')
    updateStation(1.5, { x: 150, y: 6, z: -76 })
    assert.equal(lucuaTree.visible, true, 'LUCUA wall tree must stay visible from Carillon / above-ground decks')
    updateStation(1.5, { x: 150, y: -6, z: -76 })
    assert.equal(lucuaTree.visible, false, 'LUCUA wall tree should cull underground')

    // Twilight Fantasy 2026 ~MIRACLE CHRISTMAS~ 5F Toki-no-Hiroba canopy
    const twilight = stScene.getObjectByName('Twilight Fantasy 2026 Canopy')
    const twilightLeds = stScene.getObjectByName('Twilight Fantasy 2026 LEDs')
    assert.ok(twilight, 'Twilight Fantasy 2026 canopy must exist in station scene')
    assert.ok(twilightLeds && twilightLeds.isInstancedMesh, 'Twilight Fantasy LEDs must be GPU-instanced')
    assert.equal(twilightLeds.count, 420, 'Twilight Fantasy canopy should suspend 420 crystal LEDs')
    updateStation(1.5, { x: 0, y: 18, z: -20 })
    assert.equal(twilight.visible, true, 'Twilight Fantasy canopy must be visible on 5F Toki-no-Hiroba')
    updateStation(1.5, { x: 0, y: -6, z: 0 })
    assert.equal(twilight.visible, false, 'Twilight Fantasy canopy should cull underground')

    // UMEDA MEETS HEART 2026 LINKS UMEDA 2F A/B bridge & south deck winter fairy lights
    const { shelter } = await import('../../../src/stations/osaka/districts/east/linksDeck.ts')
    const linksGroup = new Group()
    shelter(linksGroup)
    const linksLeds = linksGroup.getObjectByName('LINKS 2F Deck Winter LEDs')
    assert.ok(linksLeds && linksLeds.isInstancedMesh, 'LINKS 2F deck winter lights must be GPU-instanced')
    assert.ok(linksLeds.count >= 200, 'LINKS 2F A/B bridges & south promenade should mount >=200 winter LEDs')

    // Twilight Fantasy 2026 rooftop garden illuminations (Yawaragi bamboo lanterns & Sun Plaza tree LEDs)
    const { yawaragiGarden } = await import('../../../src/stations/osaka/districts/north/roofGardens.ts')
    const { patio } = await import('../../../src/stations/osaka/districts/south/sunPatio.ts')
    const { glow } = await import('../../../src/core/art.ts')
    const yawaGroup = new Group()
    scene.add(yawaGroup)
    yawaragiGarden(yawaGroup)
    let yawaGlowInstances = 0
    yawaGroup.traverse((o) => {
      if (o.isInstancedMesh && o.material === glow) yawaGlowInstances += o.count
    })
    assert.ok(yawaGlowInstances >= 16, 'Yawaragi Garden should include winter bamboo lanterns & warm accents: ' + yawaGlowInstances)

    const sunGroup = new Group()
    scene.add(sunGroup)
    patio(sunGroup, 60)
    let sunGlowInstances = 0
    sunGroup.traverse((o) => {
      if (o.isInstancedMesh && o.material === glow) sunGlowInstances += o.count
    })
    assert.ok(sunGlowInstances >= 120, '15F Sun Plaza should illuminate planter tree crowns & pennant collars: ' + sunGlowInstances)
  } finally {
    globalThis.document = prevDoc
  }
})
