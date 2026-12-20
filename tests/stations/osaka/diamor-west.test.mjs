import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { makeGuide } from '../../../src/core/route.ts'
import * as w from '../../../src/stations/osaka/world.ts'
import { onRamp } from '../../../src/core/world.ts'
import { d31 } from '../../../src/stations/osaka/districts/west/marubiruLayout.ts'
import { d33, eastPavement } from '../../../src/stations/osaka/districts/underground/diamorLayout.ts'
import { shopRuns } from '../../../src/stations/osaka/districts/underground/shoppingLanes.ts'
const site = (id) => w.places.find((q) => q.id === id)
const at = (x, z, c = 0.3) => w.walkY(x, -6, z, c)

test('CocoLe is a separate shop on the southwest corner, with a walk around its table and a side for the porter lockers', () => {
  assert.ok(site('cocole')?.jp.includes('ル・ノーブル'))
  for (let z = 258.86; z >= 253.04; z -= 0.05) {
    for (const x of [-19.634, -19.166, -18.651]) assert.equal(at(x, z, 0.362), -6, [x, z])
  }
  for (let x = -22.59; x <= -16.1; x += 0.048) assert.equal(at(x, 253.097, 0.346), -6, x)
  for (const [x, z] of [
    [-21.615, 254.521],
    [-16.79, 254.523],
    [-24.3, 254.55],
    [-26.6, 254.6],
    [-19.68, 251.921],
    [-22.433, 256.737],
  ])
    assert.equal(at(x, z, 0.136), undefined, 'wares ' + [x, z])
  for (const [x, z] of [
    [-22.57, 255.852],
    [-22.97, 254.457],
    [-19.03, 254.4],
    [-27.02, 255.71],
  ])
    assert.equal(at(x, z, 0.318), -6, [x, z])
})

test('the service vestibule opens only to the public passage, not the neighbouring premises', () => {
  const q = site('diamorWest')
  assert.ok(q?.jp.includes('トイレ') && q?.jp.includes('コインロッカー'))
  for (const x of [-38.115, -37.1, -36.114])
    for (let z = 254.123; z >= 249.473; z -= 0.088) assert.equal(at(x, z, 0.362), -6, [x, z])
  assert.equal(at(-37.1, 250.3), -6)
  for (const [x, z] of [
    [-37, 247.02],
    [-34.1, 250.4],
    [-40.739, 250.3],
    [-31.32, 249.768],
    [-42, 250.9],
    [-46, 253.3],
  ])
    assert.equal(at(x, z), undefined, [x, z])
  for (let x = -41.72; x < -31.38; x += 0.127) assert.equal(at(x, 254.987, 0.608), -6, x)
})

test('the December popup wraps the D-33 well without using the previous generic handbag display', () => {
  assert.ok(!shopRuns.flatMap((q) => q.tenants).some(([name]) => name === 'DIAMOR and.'))
  const first = site('diamorPopup')
  assert.ok(first && first.jp.includes('クアトロガッツ'))
  for (const u of [-1.2, 0.31, 2.005, 4.18, 6.03]) {
    const [a, c] = eastPavement(u, -3.533)
    assert.equal(at(a, c, 0.304), -6, [u, a, c])
    const [x, z] = eastPavement(u, -2.663)
    assert.equal(at(x, z), undefined)
  }
})

test('all western destinations have public routes and the signs for airport and Casual Street still use distinct stairs', async (t) => {
  const guide = await makeGuide(w, async (name) => gunzipSync(readFileSync('public/stations/osaka/' + name)))
  t.after(guide.dispose)
  for (const id of ['cocole', 'diamorWest', 'diamorPopup', 'godiva']) {
    const q = site(id)
    assert.ok(q && at(q.x, q.z, 0.422) === -6, id)
    for (const s of [
      'diamor',
      'diamor31',
      'diamor33',
      'marubiruBus',
      'newEraSouth',
      'kitashinchi',
      'hiltonEast',
      'diamorCasual',
    ]) {
      for (const [a, b] of [
        [site(s), q],
        [q, site(s)],
      ]) {
        const path = guide(b)(a)
        assert.ok(path.length && !path.some(w.paid), a.id + ' -> ' + b.id)
        for (const p of path)
          if (p.y === -6 && p.x < -43.33 && p.x > -85) assert.ok(p.z < 239 || p.z > 277, 'worksite shortcut')
      }
    }
  }
  for (const [end, r] of [
    ['marubiruBus', d31],
    ['diamor33', d33],
  ]) {
    const path = guide(site(end))(site('diamor'))
    assert.ok(
      path.some((p) => onRamp(r, p.x, p.z) && p.y < -1 && p.y > -4),
      end,
    )
    assert.ok(
      !path.some((q) => q.y === -6 && q.x < -16.47 && q.x > -23.11 && q.z >= 250.256 && q.z <= 256.69),
      'no retail shortcut',
    )
  }
})

test('the table, checkout, bevel and round end stand have an uninterrupted path back into the public aisle', async (t) => {
  const guide = await makeGuide(w, async (name) => gunzipSync(readFileSync('public/stations/osaka/' + name)))
  t.after(guide.dispose)
  const { cocoEdge } = await import('../../../src/stations/osaka/districts/underground/diamorWestLayout.ts')
  const { inRing } = await import('../../../src/core/world.ts')
  const q = guide(site('cocole'))
  let seen = 0
  for (let x = -28; x <= -14; x += 0.14)
    for (let z = 250.179; z < 256.743; z += 0.14) {
      if (!inRing(cocoEdge, x, z) || at(x, z) !== -6) continue
      seen++
      assert.ok(q({ x, y: -6, z }).length, JSON.stringify([x, z]))
    }
  assert.ok(seen > 1250)
})

test('the closed staff door and the west return have one solid front edge, without a folded tip', async () => {
  const { servicePlan, westReturn } = await import('../../../src/stations/osaka/districts/underground/diamorWestLayout.ts')
  const [a, b] = westReturn
  assert.equal(at(-28.642, 259.674), undefined)
  const face = servicePlan.fixtures.find((f) => f.ring?.[0] === a)
  assert.equal(face?.ring.length, 3)
  const [x, z] = face.ring[2]
  assert.ok((b[0] - a[0]) * (z - a[1]) - (b[1] - a[1]) * (x - a[0]) > 0)
})
