import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Matrix4, Raycaster, Scene, Vector3 } from 'three'
import { gates, fixtures, walkY, paid } from '../../../src/stations/osaka/world.ts'
import { localPoint, contains, rampPoint } from '../../../src/core/world.ts'
import { centralBanks } from '../../../src/stations/osaka/station/platformAccess.ts'
import { mezzanineBanks } from '../../../src/stations/osaka/station/jrMezzanine.ts'
import { umekitaOffice, umekitaTicketWall, workBooths } from '../../../src/stations/osaka/station/umekitaServiceLayout.ts'
import { tracks, clockText, nextDepartures } from '../../../src/stations/osaka/rail/rail.ts'

const paper = () => {
  const text = []
  const context = new Proxy(
    {
      fillText: (value) => text.push(String(value)),
      clearRect: () => {
        text.length = 0
      },
    },
    { get: (t, k) => t[k] ?? (() => context) },
  )
  return { getContext: () => context, text }
}
globalThis.document = { createElement: paper }
const { halls } = await import('../../../src/stations/osaka/station/halls.ts')
const scene = new Scene(),
  tick = halls(scene)
const { preparePosters } = await import('../../../src/stations/osaka/signage/posters.ts')
const { storefronts } = await import('../../../src/stations/osaka/districts/interiors/shops.ts')
preparePosters()
storefronts(scene)
scene.updateMatrixWorld(true)
const gate = (name) => gates.find((g) => g.name === name)
function line(g) {
  const group = scene.getObjectByName('JR ' + g.en)
  assert.ok(group, g.name)
  return group
}
function signage(group) {
  const maps = new Set()
  group.traverse((o) => {
    if (o.material?.map?.image?.text) maps.add(o.material.map)
  })
  return [...maps].flatMap((m) => m.image.text)
}
function legends(g, d, range = 2.7) {
  // Only consider faces which a traveller on the specified side can read.
  const text = []
  const toward = d * g.sign
  for (let y = 2.16; y < 4.38; y += 0.17) {
    const [x, z] = localPoint(g.x, g.z, g.yaw, toward * range, 0)
    const dir = new Vector3(g.x - x, y - 1.6, g.z - z).normalize()
    const hit = new Raycaster(
      new Vector3(x, g.y + 1.6, z),
      dir,
      0,
      Math.hypot(range, y - 1.6) - 0.01,
    ).intersectObject(line(g))[0]
    if (hit?.object.material.map) text.push(...(hit.object.material.map.image.text ?? []))
  }
  return [...new Set(text)].join(' ')
}

test('Central low and high ceilings join along M2, including the inclined soffits under the two loop approaches', () => {
  const deck = scene.getObjectByName('JR undercroft')
  const ray = (x, y, z, dx, dy, dz, far) =>
    new Raycaster(new Vector3(x, y, z), new Vector3(dx, dy, dz), 0, far).intersectObject(deck, true)[0]
  for (const z of [-57, -50, -39, -31, -23, -12, 4.1, 14, 35, 43]) {
    assert.ok(ray(-28.67, 2.92, z, -1, 0, 0, 0.7), 'exposed floor edge at ' + z)
    assert.ok(!ray(-28.67, 1.79, z, -1, 0, 0, 0.7), 'rim must not reach into 1F')
  }
  for (const [x, z] of [
    [-28.7, 36.6],
    [-26.7, 42.9],
    [-28.7, -51.14],
    [-28.7, -56.4],
    [-43.4, -12],
    [-42, 45.6],
  ]) {
    const cover = ray(x, 1.62, z, 0, 1, 0, 2.63)
    assert.ok(cover && cover.point.y > 2.38, 'gap above ' + [x, z])
  }
  for (const ref of [18, 19, 21, 23, 25, 28, 30, 31]) {
    for (const r of mezzanineBanks.get(ref)) {
      for (const t of [0.26, 1.05, 2.16, 3.18]) {
        const p = rampPoint(r, t)
        const lid = ray(p.x, 1.68, p.z, 0, 1, 0, 2.62)
        assert.ok(lid && p.y - lid.point.y > 0.52 && p.y - lid.point.y < 0.76, 'under ' + [ref, t])
      }
    }
  }
  const banks = [...centralBanks.values(), ...[...mezzanineBanks.values()].flat().filter((r) => r.from.x > -52)]
  for (const r of banks)
    for (const side of [-0.75, 0, 0.75]) {
      for (let j = 1; j < 16; j++) {
        const p = rampPoint(r, (r.length * j) / 16, r.w * side)
        assert.ok(!ray(p.x, p.y + 0.05, p.z, 0, 1, 0, 2.16), 'ceiling in flight ' + [r.from.x, r.from.z, side, j])
      }
    }
})

test('Paired M2 loop stairs share a single sign recess, without cross-members through the letters', () => {
  const group = scene.getObjectByName('JR Osaka M2 Mezzanines Amenities')
  for (const n of [30, 31]) {
    const [belt, steps] = mezzanineBanks.get(n)
    const { x } = belt.from
    const centre = (belt.from.z - belt.w + steps.from.z + steps.w) / 2
    for (const side of [-1, 1]) {
      const eye = new Vector3(x - 1.5 * belt.dx, 5.51, centre)
      const ray = new Raycaster(eye, new Vector3(0, 0, side), 0, 1.26)
      assert.ok(!ray.intersectObject(group, true).length, 'blocked lettering for ' + n)
    }
  }
})

test('The platform flights are enclosed at both sides between the M2 entrance and the upper slab', () => {
  const group = scene.getObjectByName('JR Osaka M2 Mezzanines Amenities')
  for (const bank of mezzanineBanks.values()) {
    const r = bank[0]
    if (r.from.y !== 3) continue
    const lo = Math.min(...bank.map((r) => r.from.z - r.w)),
      hi = Math.max(...bank.map((r) => r.from.z + r.w))
    for (const u of [0.65, 2.175])
      for (const sign of [-1, 1]) {
        const eye = new Vector3(r.from.x + r.dx * u, 5.51, (lo + hi) / 2)
        const ray = new Raycaster(eye, new Vector3(0, 0, sign), 0, (hi - lo) / 2 + 0.4)
        const panel = ray.intersectObject(group, true).find((h) => !h.object.material.transparent)
        assert.ok(panel && panel.distance > (hi - lo) / 2, 'exposed flight ' + [r.from.x, r.from.z, u, sign])
      }
  }
})
test('All eight public headers face the public approach. Exits read differently from inside, even on rotated fare lines', () => {
  for (const g of gates) {
    const front = legends(g, 1),
      back = legends(g, -1)
    assert.ok(front.includes(g.name), [g.name, front])
    assert.ok(front.includes(g.en) || (g.y < 0 && front.includes('Umekita')), [g.name, front])
    assert.match(back, /Exit|出口/, [g.name, back].join())
    assert.notEqual(front, back, g.name)
    assert.match(legends(g, -1, 9), /Exit|出口/, 'Paid approach to ' + g.name)
  }
  assert.match(legends(gate('中央口'), 1), /JR大阪駅/)
  assert.match(legends(gate('御堂筋口'), 1), /JR線のりば/)
  assert.match(legends(gate('連絡橋口'), -1), /Bridge Exit/)
  assert.match(legends(gate('うめきた地下口'), -1), /うめきた地下出口/)
})

test('The ticket machines are not cloned into the South and Eki Marche crossings', () => {
  const includes = (name) =>
    gates
      .filter((g) => signage(line(g)).some((t) => t.includes(name)))
      .map((g) => g.name)
      .sort()
  assert.deepEqual(
    includes('みどりの券売機'),
    ['桜橋口', '連絡橋口', '西口', '中央口', '御堂筋口', 'うめきた地下口'].sort(),
  )
  assert.deepEqual(includes('みどりの券売機プラス'), ['うめきた地下口'])
  assert.deepEqual(includes('みどりの受取機'), ['中央口', '御堂筋口'].sort())
  assert.deepEqual(includes('定期券'), ['桜橋口', '連絡橋口', '西口', 'うめきた地下口'].sort())
  assert.deepEqual(includes('みどりの窓口'), [])
  assert.ok(
    signage(scene.getObjectByName('JR Central Service Core 1F')).some((t) => t.includes('みどりの券売機')),
  )
})

test('The central overhead array carries all five line groups, a station clock and current simulated departures', () => {
  const g = gate('中央口'),
    boards = new Set()
  line(g).traverse((o) => {
    if (o.material?.name === 'JR departures') boards.add(o.material.map)
  })
  assert.equal(boards.size, 5)
  const dial = line(g).getObjectByName('JR departures clock')
  assert.ok(dial)
  const elevatedFamilies = [[1, 2], [3, 4], [5, 6], [7, 8, 9, 10], [11]]
  for (const seconds of [0, 69, 777]) {
    tick(seconds, g)
    const text = [...boards].flatMap((m) => m.image.text)
    for (const family of elevatedFamilies) {
      const top = family
        .flatMap((n) => nextDepartures(n, seconds, 4))
        .sort((a, b) => a.departure - b.departure || a.trip.track - b.trip.track)
        .slice(0, 4)
      for (const { trip, departure } of top) {
        assert.ok(text.includes(trip.destination), [trip.track, trip.destination, seconds])
        assert.ok(text.includes(clockText(departure)), [trip.track, clockText(departure), seconds])
      }
    }
    const versions = [...boards].map((m) => m.version)
    tick(seconds + 0.05, g)
    assert.deepEqual(
      [...boards].map((m) => m.version),
      versions,
    )
  }
  const far = gate('うめきた地下口')
  tick(800, far)
  assert.equal(line(g).visible, false)
  assert.equal(line(far).visible, true)
  const departures = signage(line(far))
  for (const family of [[21, 24], [22, 23]]) {
    const top = family
      .flatMap((n) => nextDepartures(n, 800, 4))
      .sort((a, b) => a.departure - b.departure || a.trip.track - b.trip.track)
      .slice(0, 4)
    for (const { trip } of top) assert.ok(departures.includes(trip.destination), [trip.track, trip.destination])
  }
})

test('Housings constrain the body but do not create a phantom wall at face height', () => {
  for (const g of gates) {
    for (const v of g.cabinets) {
      const [x, z] = localPoint(g.x, g.z, g.yaw, 0, v)
      assert.equal(walkY(x, g.y, z), undefined)
      const bodies = fixtures.filter((f) => f.y === g.y && contains(f, x, z))
      assert.ok(bodies.some((f) => f.height > 0.92 && f.height < 1.32), JSON.stringify([g.name, v, bodies]))
    }
    for (const { v } of g.passages) {
      for (const d of [-1.3, -1, 0, 1, 1.3]) {
        const [a, b] = localPoint(g.x, g.z, g.yaw, d, v)
        assert.equal(walkY(a, g.y, b, 0.35), g.y, [g.name, v, d].join())
      }
    }
  }
})

test('Tactile strips meet the actual lanes instead of ending underneath the centre stile', () => {
  const pose = new Matrix4(),
    p = new Vector3()
  for (const g of gates) {
    const ends = []
    line(g).traverse((o) => {
      if (!o.isInstancedMesh || o.geometry.type !== 'BoxGeometry') return
      for (let i = 0; i < o.count; i++) {
        o.getMatrixAt(i, pose)
        p.setFromMatrixPosition(pose)
        if (
          p.y > g.y + 0.058 ||
          p.y <= g.y ||
          Math.abs(p.x) < 1 ||
          Math.abs(p.x) > 2.5 ||
          Math.abs(p.z) > g.pierV
        )
          continue
        const c = o.instanceColor?.array
        if (!c || c[3 * i] < 0.55 || c[3 * i + 2] > 0.16) continue
        ends.push(p.clone())
      }
    })
    assert.ok(
      ends.some((p) => g.sign * p.x > 0 && Math.abs(p.z - g.guidance.v) < 0.04),
      g.name,
    )
  }
})

test('Gate guidance and the public side of each service bay stay clear of piers and lockers', () => {
  const pose = new Matrix4()
  const failures = []
  for (const g of gates) {
    function clear(x, z, feature) {
      const [X, Z] = localPoint(g.x, g.z, g.yaw, x, z)
      if (walkY(X, g.y, Z, 0.31) !== g.y || paid({ x: X, y: g.y, z: Z })) {
        failures.push([g.id, feature, +X.toFixed(2), +Z.toFixed(2)])
      }
    }
    // The two side panels at Eki Marche back onto shop walls, not counters.
    if (g.id === 'umekita') {
      for (let t = -2.96; t <= 2.96; t += 0.12) clear(1.25, umekitaTicketWall + t, 'ticket wall')
      for (let t = -1.62; t <= 1.62; t += 0.12) clear(1.36, umekitaOffice.v + t, 'office')
      for (const b of workBooths)
        for (let t = -1.36; t <= 1.36; t += 0.12) clear(b.front + 0.69, b.v + t, 'booth')
    } else if (g.id !== 'ekiMarche') {
      for (const side of [-1, 1]) {
        for (let t = -2.7; t <= 2.7; t += 0.12) clear(g.sign * 1.25, side * g.counterV + t, 'counter')
      }
    }
    line(g).traverse((o) => {
      if (!o.isInstancedMesh || o.geometry.type !== 'BoxGeometry') return
      for (let i = 0; i < o.count; ++i) {
        o.getMatrixAt(i, pose)
        const size = new Vector3().setFromMatrixScale(pose)
        if (Math.abs(size.x - 0.352) > 0.001 || Math.abs(size.y - 0.024) > 0.001) continue
        for (let j = 0; j <= 120; ++j) {
          const pt = new Vector3(0, 0, j / 120 - 0.5).applyMatrix4(pose)
          clear(pt.x, pt.z, 'tactile paving')
        }
      }
    })
  }
  assert.deepEqual(failures, [])
})

test('Only IC lanes have blue approach decals, and the Eki Marche screen faces the paid concourse', async () => {
  const { jrIcLanes } = await import('../../../src/stations/osaka/station/jrTurnstiles.ts')
  const m = new Matrix4()
  for (const g of gates) {
    const cards = [],
      adverts = []
    line(g).traverse((o) => {
      if (!o.isInstancedMesh || !['IC lane', 'Ekimaru Vision'].includes(o.material.name)) return
      for (let i = 0; i < o.count; i++) {
        o.getMatrixAt(i, m)
        if (o.material.name === 'IC lane') cards.push(m.elements.slice())
        else adverts.push(m.clone())
      }
    })
    for (const z of jrIcLanes(g))
      for (const d of [-1, 1]) {
        assert.ok(
          cards.some((a) => Math.abs(a[14] - z) < 0.01 && a[12] * d > 1 && Math.abs(a[13] - g.y) < 0.035),
          [g.name, z, d],
        )
      }
    assert.equal(cards.length, jrIcLanes(g).length * 2)
    if (g.name === 'エキマルシェ大阪口') {
      assert.equal(adverts.length, 1)
      const size = new Vector3().setFromMatrixScale(adverts[0])
      assert.ok(Math.abs(size.x - 4.5) < 0.01 && Math.abs(size.y - 1) < 0.01)
      assert.ok(adverts[0].elements[8] * g.sign < 0)
    } else assert.equal(adverts.length, 0)
  }
})

test('The Eki Marche screen returns below the M2 cross passage, not through it', () => {
  const g = line(gate('エキマルシェ大阪口'))
  for (const z of [6.7, 7.56, 8.4, 11.2, 11.6, 12.85, 14.7, 16.4]) {
    for (const y of [3.1, 3.56, 4.27]) {
      const ray = new Raycaster(new Vector3(-48.81, y, z), new Vector3(1, 0, 0), 0, 1.62)
      assert.equal(ray.intersectObject(g).length, 0, [y, z].join())
    }
    assert.ok(
      new Raycaster(new Vector3(-48.81, z < 10.65 ? 0.72 : 1.374, z), new Vector3(1, 0, 0), 0, 1.62).intersectObject(g).length,
    )
  }
})

test('No row of lockers or drink dispensers stands across the Central ticket office', () => {
  for (let z = -41; z < -13.5; z += 0.32)
    for (const x of [8.56, 9.25, 9.62]) assert.equal(walkY(x, 0, z, 0.275), 0, [x, z].join())
})

test('Overhead exits on the north and south approaches lead in the direction of travel and the M2 clock follows station time', () => {
  const seen = (x, z, dz) => {
    const r = new Raycaster(new Vector3(x, 3.18, z), new Vector3(0, 0, dz), 0, 5.3)
    const hits = r.intersectObject(scene)
    return hits
      .filter((h) => h.object.material.name === 'JR interchange')
      .flatMap((h) => h.object.material.map.image.text)
      .join(' ')
  }
  for (const [x, z, north, south] of [
    [-1, -22, '中央北口', '中央南口'],
    [-1, 32, '中央北口', '中央南口'],
    [120, -35, '御堂筋北口', '御堂筋南口'],
  ]) {
    assert.ok(seen(x, z + 4, -1).includes(north), [x, z, north])
    assert.ok(seen(x, z - 4, 1).includes(south), [x, z, south])
  }
  const display = scene.getObjectByName('Central M2 time')
  assert.ok(display)
  for (const time of [0, 70, 1123]) {
    tick(time, { x: -39, y: 3, z: -38 })
    assert.ok(signage(display).includes(clockText(time)))
  }
})

test('The Eki Marche and Sakurabashi approaches only point to a JR entrance while it is ahead', () => {
  const passage = scene.getObjectByName('JR main passages')
  for (const [id, x, positions] of [['ekiMarche', -55, [-18, 35]], ['sakurabashi', -132, [-16, 31]]]) {
    const entrance = gates.find((g) => g.id === id)
    for (const z of positions) for (const dz of [-1, 1]) {
      const p = { x, y: 0, z: z - dz * 5 }
      assert.equal(walkY(p.x, p.y, p.z, 0.335), 0)
      assert.ok(!paid(p))
      const eye = new Vector3(p.x, 1.61, p.z)
      const dir = new Vector3(0, 3.079 - eye.y, dz * 5).normalize()
      const hit = new Raycaster(eye, dir, 0, 6).intersectObject(passage)[0]
      assert.equal(hit?.object.material.name, 'JR interchange')
      const text = hit.object.material.map.image.text.join(' ')
      const ahead = (entrance.z - z) * dz > 0
      assert.equal(text.includes(entrance.name), ahead, [id, z, dz].join())
      if (id === 'ekiMarche') {
        assert.equal(text.includes('IC only'), ahead)
        assert.match(text, dz < 0 ? /LUCUA/ : /Sakurabashi/)
      } else {
        assert.match(text, dz < 0 ? /INOGATE.*LUCUA/ : /West Gate Link.*UMEST/)
        assert.equal(text.includes('UMEST'), dz > 0)
      }
    }
  }
})

test('The northern gallery sign fits between the G02 fascia and the opposite shops', async () => {
  const { ekiMarcheArt } = await import('../../../src/stations/osaka/districts/station/ekiMarcheArt.ts')
  const storefront = new Scene()
  ekiMarcheArt(storefront)
  storefront.updateMatrixWorld(true)
  const passage = scene.getObjectByName('JR main passages')
  for (const side of [-1, 1]) {
    const eye = new Vector3(-55, 1.61, -18 + side * 4)
    const dir = new Vector3(0, 3.079 - eye.y, -side * 4).normalize()
    const hit = new Raycaster(eye, dir, 0, 5).intersectObject(passage)[0]
    const matrix = new Matrix4()
    hit.object.getMatrixAt(hit.instanceId, matrix)
    matrix.premultiply(hit.object.matrixWorld)
    for (const u of [-0.49, -0.25, 0, 0.25, 0.49]) {
      const corner = new Vector3(u, 0.33, 0).applyMatrix4(matrix)
      const axis = corner.sub(eye)
      const length = axis.length()
      const obstruction = new Raycaster(eye, axis.normalize(), 0, length).intersectObject(storefront)[0]
      assert.ok(!obstruction, 'blocked at ' + obstruction?.point.toArray())
    }
  }
})

test('The West public passage has one clear blade per approach, with Umekita north and KITTE south', async () => {
  const { wayfinding } = await import('../../../src/stations/osaka/signage/wayfinding.ts')
  const street = new Scene()
  const update = wayfinding(street)
  street.updateMatrixWorld(true)
  const west = gate('西口')
  for (const z of [-20, 29]) for (const dz of [-1, 1]) {
    const p = { x: -211, y: 0, z: z - dz * 6 }
    assert.equal(walkY(p.x, p.y, p.z, 0.335), 0)
    assert.ok(!paid(p))
    update(p)
    const eye = new Vector3(p.x, 1.61, p.z)
    const line = new Vector3(0, 3.079 - eye.y, dz * 6).normalize()
    const hits = new Raycaster(eye, line, 0, 8).intersectObjects([scene.getObjectByName('JR main passages'), street])
    const faces = new Set(hits.filter((h) => h.object.material.map).map((h) => h.object.material))
    assert.equal(faces.size, 1, 'overlapping blades at ' + z)
    const [face] = faces
    const text = face.map.image.text.join(' ')
    const approaching = (west.z - z) * dz > 0
    assert.equal(text.includes('JR West Gate'), approaching)
    assert.equal(text.includes('UMEST'), dz < 0 && !approaching)
    assert.match(text, dz < 0 ? /INOGATE.*Umekita/ : /KITTE.*Airport Bus/)
    assert.doesNotMatch(text, dz < 0 ? /KITTE/ : /Umekita/)
  }
})

test('Collection and booking machines are on the correct side of Central and near both ends of the Midosuji passage', () => {
  const locations = (name, title) => {
    const m = new Matrix4(),
      result = new Set()
    line(gate(name)).traverse((o) => {
      const labels = o.material?.map?.image?.text
      if (!o.isInstancedMesh || !labels?.includes(title)) return
      for (let i = 0; i < o.count; i++) {
        o.getMatrixAt(i, m)
        const z = gate(name).z + m.elements[14]
        assert.ok(m.elements[8] > 0.99, 'Face the public aisle')
        if (name === '御堂筋口') assert.ok(Math.abs(z) > 29, z)
        result.add(Math.sign(z))
      }
    })
    return [...result].sort()
  }
  for (const name of ['中央口', '御堂筋口']) {
    assert.deepEqual(locations(name, 'みどりの券売機'), [-1, 1])
    assert.deepEqual(locations(name, 'みどりの受取機'), name === '中央口' ? [-1, 1] : [1])
  }
  const hall = signage(scene.getObjectByName('JR Central Service Core 1F'))
  assert.ok(hall.includes('中央きっぷうりば') && hall.includes('自動きっぷうりば'))
})
