import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import { init, importNavMesh, NavMeshQuery } from 'recast-navigation'
import { makeGuide } from '../../../src/core/route.ts'
import { navZoneMask } from '../../../src/core/world.ts'
import * as w from '../../../src/stations/osaka/world.ts'

const loadNav = async (url) => gunzipSync(readFileSync(`public/stations/osaka/${url}`))

test('Umeda Phase 0 Contracts: >=20 global levels, >=511 curated places, kitteFloor(p) mapping & boundary isolation', () => {
  assert.ok(w.levels.length >= 20, `expected >= 20 levels, got ${w.levels.length}`)
  assert.equal(w.floorNames.length, w.levels.length)
  assert.ok(w.places.length >= 511, `curated places regression: ${w.places.length} < 511`)
  assert.ok(Array.isArray(w.navZones) && w.navZones.length >= 13, 'osaka navZones must be exported')

  // Inside KITTE footprint [-341, -178] x [49, 132]: 18->4F, 22->5F, 26->6F; B1-3F stay unchanged
  const kitteCenter = { x: -235, z: 80 }
  assert.equal(w.kitteFloor({ ...kitteCenter, y: 18 }), '4F')
  assert.equal(w.kitteFloor({ ...kitteCenter, y: 22 }), '5F')
  assert.equal(w.kitteFloor({ ...kitteCenter, y: 26 }), '6F')
  assert.equal(w.floorLabel({ ...kitteCenter, y: 18 }), '4F')
  assert.equal(w.floorLabel({ ...kitteCenter, y: 22 }), '5F')
  assert.equal(w.floorLabel({ ...kitteCenter, y: 26 }), '6F')
  assert.equal(w.kitteFloor({ ...kitteCenter, y: -6 }), undefined)
  assert.equal(w.kitteFloor({ ...kitteCenter, y: 0 }), undefined)
  assert.equal(w.kitteFloor({ ...kitteCenter, y: 6 }), undefined)
  assert.equal(w.kitteFloor({ ...kitteCenter, y: 12 }), undefined)
  assert.equal(w.floorLabel({ ...kitteCenter, y: 12 }), '3F')

  // Outside KITTE footprint: INOGATE (north), HERBIS (south), South Gate (east), and west street are untouched
  assert.equal(w.kitteFloor({ x: -240, y: 22, z: -68 }), undefined)
  assert.equal(w.floorLabel({ x: -240, y: 22, z: -68 }), '6F')
  assert.equal(w.kitteFloor({ x: -220, y: 18, z: 145 }), undefined)
  assert.equal(w.kitteFloor({ x: 0, y: 18, z: 85 }), undefined)
  assert.equal(w.floorLabel({ x: 0, y: 18, z: 85 }), '6F') // southGateFloor
  assert.equal(w.kitteFloor({ x: -170, y: 18, z: 85 }), undefined)
  assert.equal(w.floorLabel({ x: -170, y: 18, z: 85 }), '5F')

  // Inside Hankyu Department Store footprint [180, 298] x [26, 184]: y=51->12F, y=56->13F; B2-11F unchanged
  const hankyuCenter = { x: 240, z: 95 }
  assert.equal(w.hankyuFloor({ ...hankyuCenter, y: 51 }), '12F')
  assert.equal(w.hankyuFloor({ ...hankyuCenter, y: 56 }), '13F')
  assert.equal(w.floorLabel({ ...hankyuCenter, y: 51 }), '12F')
  assert.equal(w.floorLabel({ ...hankyuCenter, y: 56 }), '13F')
  assert.equal(w.hankyuFloor({ ...hankyuCenter, y: 39 }), undefined)
  assert.equal(w.floorLabel({ ...hankyuCenter, y: 39 }), '10F')
  assert.equal(w.floorLabel({ ...hankyuCenter, y: 45 }), '11F')
  // Outside Hankyu footprint: South Gate / Hanshin stay unaffected
  assert.equal(w.hankyuFloor({ x: 0, y: 51, z: 85 }), undefined)
  assert.equal(w.floorLabel({ x: 0, y: 51, z: 85 }), '13F')
  assert.equal(w.hankyuFloor({ x: 100, y: 51, z: 220 }), undefined)
})

test('Umeda Phase 0 Detour NavZones: baked polyFlags isolate dead-end stacks and keep worst-case A* nodes < 45000', async () => {
  await init()
  const byId = (id) => {
    const p = w.places.find((q) => q.id === id)
    assert.ok(p, `missing place ${id}`)
    return p
  }

  for (const file of ['station.nav', 'public.nav']) {
    const { navMesh } = importNavMesh(await loadNav(file))
    try {
      const flagCounts = new Map()
      for (let i = 0; i < navMesh.getMaxTiles(); i++) {
        const tile = navMesh.getTile(i)
        const header = tile?.header?.()
        if (!header || header.polyCount() <= 0) continue
        for (let j = 0; j < header.polyCount(); j++) {
          const f = tile.polys(j).flags()
          flagCounts.set(f, (flagCounts.get(f) ?? 0) + 1)
        }
      }
      // Base transit + active dead-end stacks (OSC North/South, Hankyu, KITTE, INOGATE, Umekita, grouped B2s, GFO South/North)
      // Reserved bits for outer Umeda expansion: 0x0080 (LINKS), 0x0100 (Hanshin 3F-9F), 0x1000 (HEP/NAVIO), 0x2000 (Chayamachi)
      for (const expectedFlag of [
        0x0001, 0x0002, 0x0004, 0x0008, 0x0010, 0x0020, 0x0040, 0x0200, 0x0400, 0x0800, 0x4000, 0x8000,
      ]) {
        assert.ok(
          (flagCounts.get(expectedFlag) ?? 0) > 0,
          `${file} missing baked polygons for navZone flag 0x${expectedFlag.toString(16)}`,
        )
      }

      const measureMinNodes = (a, b) => {
        const mask = navZoneMask(w.navZones, a) | navZoneMask(w.navZones, b)
        const ok = (maxNodes) => {
          const q = new NavMeshQuery(navMesh, { maxNodes })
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
          return Boolean(res.success && end && Math.hypot(end.x - b.x, end.y - b.y, end.z - b.z) <= 1)
        }
        assert.ok(ok(45000), `${file} ${a.id} -> ${b.id} exceeded 45,000 Detour A* nodes (mask=0x${mask.toString(16)})`)
        let lo = 1000,
          hi = 45000
        while (lo < hi) {
          const mid = (lo + hi) >> 1
          if (ok(mid)) hi = mid
          else lo = mid + 1
        }
        return lo
      }

      const criticalPairs =
        file === 'station.nav'
          ? [
              ['izumi', 'track21'],
              ['nuChayamachi', 'track21'],
            ]
          : [
              ['skyBuilding', 'nomoka'],
              ['nomoka', 'skyBuilding'],
              ['izumi', 'skyBuilding'],
              ['hankyuUmedaSouq', 'skyBuilding'],
              ['umedaFoodHall', 'skyBuilding'],
              ['lucuaFoodHall', 'hankyuMarket'],
            ]

      for (const [aId, bId] of criticalPairs) {
        const used = measureMinNodes(byId(aId), byId(bId))
        assert.ok(used < 45000, `${file} ${aId} -> ${bId} used ${used} >= 45000 nodes`)
      }
    } finally {
      navMesh.destroy()
    }
  }
})

test('Umeda Phase 0 Cross-Zone Routing: upper-to-upper via 5F Toki Plaza and base-to-upper stay connected with 0 gate violations', async () => {
  const guide = await makeGuide(w, loadNav)
  try {
    const byId = (id) => w.places.find((p) => p.id === id)
    const cases = [
      [byId('granviaExpressLift19f'), byId('skyBuilding')],
      [byId('carillonLift9'), byId('granviaExpressLift19f')],
      [byId('daimaru6fExpo'), byId('lucua5fAfternoonTea')],
      [byId('izumi'), byId('track21')],
      [byId('lucuaFoodHall'), byId('daimaruYamadaB2f')],
    ]
    for (const [a, b] of cases) {
      if (!a || !b) continue
      const path = guide(b)(a)
      assert.ok(path.length > 1, `route failed: ${a.id} -> ${b.id}`)
      let paid = w.paid(a),
        crossings = 0
      for (const pt of path) {
        const next = w.paid(pt)
        if (next !== paid) {
          paid = next
          crossings++
        }
      }
      assert.equal(crossings, Number(w.paid(a) !== w.paid(b)), `fare crossing mismatch on ${a.id} -> ${b.id}`)
    }
  } finally {
    guide.dispose()
  }
})
