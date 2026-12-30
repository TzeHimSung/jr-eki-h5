import { after, test } from 'node:test'
import assert from 'node:assert/strict'
import { Raycaster, Vector3, Scene } from 'three'
import { landing } from '../../../src/core/lift.ts'
import { rampPoint } from '../../../src/core/world.ts'
import { westBank, umekitaBank, linkPiers, transferLifts } from '../../../src/stations/osaka/station/westTransferLayout.ts'
import * as w from '../../../src/stations/osaka/world.ts'

globalThis.document = {
  createElement() {
    const text = []
    const c = new Proxy(
      {
        fillText(v) {
          text.push(String(v))
        },
      },
      { get: (t, k) => t[k] ?? (() => c) },
    )
    return { getContext: () => c, text }
  },
}
const { halls } = await import('../../../src/stations/osaka/station/halls.ts')
const { wayfinding } = await import('../../../src/stations/osaka/signage/wayfinding.ts')
const { stationLifts } = await import('../../../src/stations/osaka/lifts/jrLiftArt.ts')
const scene = new Scene()
const hall = halls(scene),
  guide = wayfinding(scene),
  lifts = stationLifts(scene)
// The water wall allocates its drawing surface on the first B1 visit.
after(() => { delete globalThis.document })
const visible = []
function visit(p) {
  hall(0, p)
  guide(p)
  lifts(0, p)
  scene.updateMatrixWorld(true)
  visible.length = 0
  scene.traverseVisible((o) => {
    if (o.isMesh) visible.push(o)
  })
}
function ray(x, y, z, dx, dy, dz, far = 9) {
  return new Raycaster(new Vector3(x, y, z), new Vector3(dx, dy, dz).normalize(), 0, far).intersectObjects(
    visible,
    false,
  )
}
function board(x, y, z, d) {
  return ray(x, y, z, 0, 0, d, 5)[0]?.object.material.map?.image.text ?? []
}

test('B2 reads 21–24 to the north and 1–11 to the south, not the same exit on both faces', () => {
  visit({ x: -183, y: -12, z: -102 })
  for (const z of [-91, -107]) {
    const north = board(-183, -8.72, z + 3, -1),
      south = board(-183, -8.72, z - 3, 1)
    for (const text of ['21–24', 'うめきた地下出口', 'Umekita Underground Exit', 'B1'])
      assert.ok(north.includes(text), [z, text, ...north].join())
    for (const text of ['1・2', '3・4', '5・6', '7–10', '11', '西出口', 'West Exit'])
      assert.ok(south.includes(text), [z, text, ...south].join())
    assert.ok(!north.includes('西出口') && !south.includes('21–24'))
  }
  // The public B1 screen is still rendered when looking between levels;
  // only the old billboard directly across the B2 lift aisle was removed.
  const wall = ray(-188, -9.46, -100, -1, 0, 0, 4)
  assert.ok(wall.length && !wall.some((h) => h.object.material.map?.image.text?.includes('水の都、大阪。')))
})

test('both upper landings signpost the other end before the descent', () => {
  for (const [y, z, d, to] of [
    [0, -52, -1, 'うめきた地下出口'],
    [-6, -140, 1, '西出口'],
  ]) {
    visit({ x: -183, y, z })
    const words = board(-183, y + 3.08, z, d)
    assert.ok(words.includes(to), words.join())
  }
})

test('travellers in the main aisle can read both ends of each route band past the light columns', () => {
  visit({ x: -183, y: -12, z: -100 })
  for (const z of [-91, -107])
    for (const d of [-1, 1]) {
      const eye = new Vector3(-183, -10.39, z + d * 9)
      for (const x of [-183.76, -182, -180, -178, -176.61]) {
        const target = new Vector3(x, -8.72, z)
        const sight = new Raycaster(eye, target.sub(eye).normalize(), 0, 13)
        const front = sight.intersectObjects(visible, false)[0]
        assert.equal(front?.object.material.name, d > 0 ? 'To Umekita' : 'To West Gate', [x, z, d].join())
      }
    }
})

test('the lit columns are solid; slim white wall lights continue over the ceiling', () => {
  visit({ x: -183, y: -12, z: -102 })
  for (const { x, z, w: width } of linkPiers) {
    assert.equal(w.walkY(x, -12, z), undefined)
    for (const d of [-1, 1]) {
      const face = ray(x + 2 * d, -9.93, z, -d, 0, 0, 2)[0]
      assert.ok(face && Math.abs(face.distance - 2 + width / 2) < 0.045)
    }
    const tile = ray(-186.55, -11.19, z, 0, -1, 0, 1)[0]
    assert.ok(tile && tile.point.y > -12 && tile.point.y < -11.93, 'continuous guidance')
  }
  for (const z of [-84, -87.25, -92, -100, -105.2, -108, -116]) {
    for (const x of [-189, -181, -176]) {
      const overhead = ray(x, -10, z, 0, 1, 0, 3)[0]
      assert.ok(overhead?.object.material.name === 'Transfer light seam', [x, z, overhead?.point.y].join())
    }
    for (const d of [-1, 1]) {
      const edge = ray(-183 + d * 5, -10.1, z, d, 0, 0, 3.3)[0]
      assert.equal(edge?.object.material.name, 'Transfer light seam')
    }
  }
})
test('no open sky or view through the side of either bank, no new geometry across the steps', () => {
  for (const r of [westBank, umekitaBank]) {
    for (let i = 1; i <= 11; i++) {
      const q = rampPoint(r.steps, (r.length * i) / 12)
      visit(q)
      for (const strip of r.flights) {
        const a = rampPoint(strip, (strip.length * i) / 12)
        const hit = ray(a.x, a.y + 0.25, a.z, 0, 1, 0, 12)[0]
        assert.ok(hit && hit.distance > 2.18 && hit.distance < 7, JSON.stringify([q, strip.direction, hit?.point]))
      }
      for (const d of [-1, 1]) {
        const solid = ray(r.from.x, q.y + 1.91, q.z, d, 0, 0, r.w + 0.37).find(
          (h) => !h.object.material.transparent,
        )
        assert.ok(solid && solid.distance >= r.w - 0.19, [i, r.to.y, d, solid?.distance].join())
      }
    }
  }
})
test('The top of the long stair opens into the 1F hall even from the low resting landing', () => {
  visit(rampPoint(westBank.steps, 5.15))
  for (const x of [-185.4, -183, -181.8]) {
    for (const gradient of [0.54, 0.63]) {
      const hit = ray(x, -7.46, -74.31, 0, gradient, 1, 38)[0]
      assert.ok(hit, JSON.stringify({x, gradient}))
      assert.ok(hit.point.z >= -57.85 && hit.point.y < 4.45, JSON.stringify(hit.point))
    }
  }
})

test('both B2 tactile branches cross the clear floor, and the narrow west return closes the service void', () => {
  visit({ x: -183, y: -12, z: -83 })
  for (const b of transferLifts) {
    const p = landing(b, -12)
    for (let x = p.x + 0.25; x < -183.24; x += 0.18) {
      const hits = ray(x, -11.98, b.ref === 'AB' ? -85 : -114, 0, 0, b.ref === 'AB' ? 1 : -1, 4.8)
      const tile = hits[0]
      assert.ok(tile, [b.ref, x].join())
      assert.equal(w.walkY(x, -12, tile.point.z, 0.41), -12, [b.ref, x, tile.point.z].join())
    }
  }
  assert.ok(ray(-186.73, -10.35, -83, 0, 0, 1, 4).length)
})

test('all four lift approaches have visible doors, tactile pads and no header across the exit', () => {
  for (const b of transferLifts)
    for (const y of b.levels) {
      const p = landing(b, y),
        dir = Math.sign(b.z - p.z)
      visit(p)
      const hit = ray(p.x + 0.26, p.y + 1.4, p.z, 0, 0, dir, 2)[0]
      assert.ok(hit && hit.distance > 1.43 && hit.distance < 1.77, [b.ref, y, hit?.distance].join())
      assert.ok(!ray(p.x, p.y + 0.2, p.z, 0, 1, 0, 2.06).length)
    }
})
