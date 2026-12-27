import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Matrix4, Raycaster, Scene, Vector3 } from 'three'
import { gates, fixtures, walkY, paid } from '../../../src/stations/osaka/world.ts'
import { localPoint, contains } from '../../../src/core/world.ts'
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
