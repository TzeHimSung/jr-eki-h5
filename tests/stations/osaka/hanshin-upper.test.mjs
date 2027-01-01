import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import { init, importNavMesh, NavMeshQuery } from 'recast-navigation'
import { makeGuide } from '../../../src/core/route.ts'
import { navZoneMask } from '../../../src/core/world.ts'
import * as w from '../../../src/stations/osaka/world.ts'
import { hanshinB2Seats } from '../../../src/stations/osaka/districts/south/hanshinB2Layout.ts'
import { hanshinMidSeats } from '../../../src/stations/osaka/districts/south/hanshinMidLayout.ts'
import { hanshinUpperSeats } from '../../../src/stations/osaka/districts/south/hanshinUpperLayout.ts'

const loadNav = async (url) => gunzipSync(readFileSync(`public/stations/osaka/${url}`))
const byId = (id) => {
  const p = w.places.find((q) => q.id === id)
  assert.ok(p, `missing place ${id}`)
  return p
}

test('Wave 1 Hanshin Contracts: hanshinFloor 12F mapping, ambience, seats, and curated pins', () => {
  // Inside Hanshin footprint: y=51 maps to 12F; other floors stay standard
  assert.equal(w.hanshinFloor({ x: 130, y: 51, z: 240 }), '12F')
  assert.equal(w.floorLabel({ x: 130, y: 51, z: 240 }), '12F')
  assert.equal(w.floorLabel({ x: 130, y: 45, z: 240 }), '11F')
  assert.equal(w.floorLabel({ x: 100, y: 33, z: 215 }), '9F')
  // Outside Hanshin: unaffected
  assert.equal(w.hanshinFloor({ x: 240, y: 51, z: 95 }), undefined)
  assert.equal(w.hanshinFloor({ x: 0, y: 51, z: 85 }), undefined)

  // 12F Roof Plaza is open-air wood deck; B2F & 9F have dining ambience
  const roofAmb = w.ambience({ x: 130, y: 51, z: 250 }, 0)
  assert.equal(roofAmb.indoor, false)
  assert.equal(roofAmb.floor, 'wood')
  assert.ok(w.ambience({ x: 82, y: -12, z: 212 }, 0).dining > 0.5)
  assert.ok(w.ambience({ x: 115.5, y: 33, z: 212.5 }, 0).dining > 0.5)

  // All 170 new Hanshin seats have valid walkable stands and unique IDs
  const newSeats = [...hanshinB2Seats, ...hanshinMidSeats, ...hanshinUpperSeats]
  assert.equal(newSeats.length, 170)
  const seen = new Set()
  for (const s of newSeats) {
    assert.ok(!seen.has(s.id), `duplicate seat id ${s.id}`)
    seen.add(s.id)
    assert.equal(w.walkY(s.stand.x, s.stand.y, s.stand.z, 0.35), s.stand.y, `unwalkable seat stand ${s.id}`)
    assert.equal(w.paid(s.stand), false, `seat stand must be public: ${s.id}`)
  }
})

test('Wave 1 Hanshin Routing: full B2F-12F reachability, East Gate B2 link, 0 fare crossings & Detour budget < 45k', async (t) => {
  const guide = await makeGuide(w, loadNav)
  t.after(() => guide.dispose())

  const routes = [
    // B2F East Gate direct link (both public, 0 crossings)
    ['hanshinEast', 'hanshinBarYokocho'],
    ['hanshinBarYokocho', 'hanshinEast'],
    ['hanshinB2Menjiro', 'hanshinB2CraftBeer'],
    // Full vertical ascent & descent across B2 -> 3F -> 6F Loft -> 7F MUJI -> 8F -> 9F -> 11F -> 12F Roof -> Atrium
    ['atriumPlaza', 'hanshinBarYokocho'],
    ['hanshinBarYokocho', 'hanshin3fCosmeKitchen'],
    ['hanshin3fCosmeKitchen', 'hanshin6fUmedaLoft'],
    ['hanshin6fUmedaLoft', 'hanshin7fMuji'],
    ['hanshin7fMuji', 'hanshin8fEventHall'],
    ['hanshin8fEventHall', 'hanshin9fFoodHall'],
    ['hanshin9fFoodHall', 'hanshin11fSouthHall'],
    ['hanshin11fSouthHall', 'hanshin12fRoofPlaza'],
    ['hanshin12fRoofPlaza', 'hanshin12fInariShrine'],
    ['hanshin12fInariShrine', 'hanshin9fShokudoen'],
    ['hanshin12fRoofPlaza', 'atriumPlaza'],
    ['hanshin12fInariShrine', 'skyBuilding'],
  ]

  for (const [fromId, toId] of routes) {
    const a = byId(fromId)
    const b = byId(toId)
    const path = guide(b)(a)
    assert.ok(path.length > 1, `route failed: ${fromId} -> ${toId}`)
    for (const pt of path) {
      assert.equal(w.paid(pt), false, `unexpected paid crossing on public route ${fromId} -> ${toId}`)
    }
  }

  // Verify 0x0100 (Hanshin 3F-12F) and 0x0800 (SE B2 group) baked flags and worst-case Detour A* nodes < 45,000
  await init()
  for (const file of ['station.nav', 'public.nav']) {
    const { navMesh } = importNavMesh(await loadNav(file))
    try {
      let has0100 = 0
      let has0800 = 0
      for (let i = 0; i < navMesh.getMaxTiles(); i++) {
        const tile = navMesh.getTile(i)
        const header = tile?.header?.()
        if (!header || header.polyCount() <= 0) continue
        for (let j = 0; j < header.polyCount(); j++) {
          const f = tile.polys(j).flags()
          if (f === 0x0100) has0100++
          if (f === 0x0800) has0800++
        }
      }
      assert.ok(has0100 > 0, `${file} missing 0x0100 Hanshin 3F-12F polygons`)
      assert.ok(has0800 > 0, `${file} missing 0x0800 SE B2 polygons`)

      const budgetPairs =
        file === 'station.nav'
          ? [
              ['hanshin12fInariShrine', 'track21'],
              ['hanshinBarYokocho', 'track21'],
            ]
          : [
              ['hanshin12fInariShrine', 'skyBuilding'],
              ['hanshinBarYokocho', 'skyBuilding'],
              ['nomoka', 'gfoNorth6fUmekitaFloor'],
            ]
      for (const [aId, bId] of budgetPairs) {
        const a = byId(aId)
        const b = byId(bId)
        const mask = navZoneMask(w.navZones, a) | navZoneMask(w.navZones, b)
        const q = new NavMeshQuery(navMesh, { maxNodes: 45000 })
        q.defaultFilter.includeFlags = mask
        q.defaultFilter.setAreaCost(1, 50)
        q.defaultFilter.setAreaCost(2, 2.36)
        q.defaultFilter.setAreaCost(3, 1.79)
        q.defaultFilter.setAreaCost(4, 10.5)
        const res = q.computePath(a, b, {
          halfExtents: { x: 2, y: 0.82, z: 2 },
          maxPathPolys: 4096,
          maxStraightPathPoints: 2048,
        })
        q.destroy()
        const end = res.path?.at(-1)
        assert.ok(
          res.success && end && Math.hypot(end.x - b.x, end.y - b.y, end.z - b.z) <= 1,
          `${file} ${aId} -> ${bId} exceeded 45,000 nodes (mask=0x${mask.toString(16)})`,
        )
      }
    } finally {
      navMesh.destroy()
    }
  }
})
