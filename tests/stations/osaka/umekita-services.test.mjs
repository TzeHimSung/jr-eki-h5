import { test } from 'node:test'
import assert from 'node:assert/strict'
import { gunzipSync } from 'node:zlib'
import { readFileSync } from 'node:fs'
import { Raycaster, Scene, Vector3 } from 'three'
import { localPoint } from '../../../src/core/world.ts'
import { atDestination, searchRank } from '../../../src/core/map.ts'
import { makeGuide } from '../../../src/core/route.ts'
import { seatAt } from '../../../src/core/seating.ts'
import { laboExhibit } from '../../../src/stations/osaka/station/laboExhibit.ts'
import { platformDirection } from '../../../src/stations/osaka/signage/platformDirections.ts'
import { umekitaFrame as f } from '../../../src/stations/osaka/station/jrGateLayout.ts'
import * as w from '../../../src/stations/osaka/world.ts'

const publicIds = ['umekitaBooth2', 'umekitaBooth1', 'umekitaLockerOutside', 'umekitaOffice', 'umekitaTicket1', 'umekitaTicket2', 'umekitaMidori', 'umekitaTicketPlus', 'umekitaInfoKiosk', 'umekitaPublicMap', 'umekitaBenchNorth', 'umekitaBenchSouth']
const paidIds = ['umekitaGateDesk', 'umekitaFare1', 'umekitaFare2', 'umekitaLockerInside', 'umekitaDrink1', 'umekitaDrink2', 'umekitaEkibenColdPlus', 'umekitaAed96', 'umekitaWestSeats', 'umekitaLaboSeats']
const pin = (id) => w.places.find((p) => p.id === id)
const uv = (p) => localPoint(0, 0, -f.yaw, p.x - f.x, p.z - f.z)
const at = (u, v, y = -6) => {
  const [x, z] = localPoint(f.x, f.z, f.yaw, u, v)
  return { x, y, z }
}

test('Every Umekita hall service has a distinct three-language stop on its own side of the gate', async (t) => {
  const guide = await makeGuide(w, async (file) => gunzipSync(readFileSync('public/stations/osaka/' + file)))
  t.after(guide.dispose)
  const ids = [...publicIds, ...paidIds]
  for (const term of ['定期券','定期票','commuter pass']) {
    const matches=publicIds.filter(id=>searchRank(pin(id), term)===0)
    assert.deepEqual(matches,['umekitaMidori'],term+' at the regular green machine, not Plus')
  }
  for (const id of ids) {
    const p = pin(id)
    assert.ok(p?.arrival, id)
    assert.equal(p.y, -6)
    assert.equal(w.paid(p), paidIds.includes(id), id)
    assert.equal(w.walkY(p.x, p.y, p.z, 0.38), -6)
    assert.equal(w.zone(p), p, id)
    assert.ok(!atDestination(w, {...p, y: -12}, p))
    for (const name of [p.jp, p.name.en, p.name['zh-CN']])
      assert.deepEqual(w.places.filter((q) => searchRank(q, name.normalize('NFKC').toLowerCase()) === 0).map((q) => q.id), [id])
    for (const q of ids.map(pin)) if (q) assert.equal(atDestination(w, q, p), q === p, q.id + ' / ' + id)
    const gate = pin(w.paid(p) ? 'westLinkLower' : 'umekitaGate')
    for (const path of [guide(p)(gate), guide(gate)(p)]) {
      assert.ok(path.length && path.every((q) => w.paid(q) === w.paid(p)), 'same-zone route ' + id)
    }
  }
  for (const [name, ids] of [
    ['ticket wall', ['umekitaInfoKiosk','umekitaTicketPlus','umekitaMidori','umekitaTicket2','umekitaTicket1','umekitaOffice']],
    ['work booths', ['umekitaBooth2','umekitaBooth1','umekitaLockerOutside']],
  ]) {
    const points = ids.map((id) => uv(pin(id)))
    for (const [i, [u, v]] of points.entries()) {
      assert.ok(u > 1 && u < 4, name)
      if (i) assert.ok(v < points[i-1][1] - 0.8, name + ' faces the public concourse')
    }
  }
  const centre = at(15, 1.5)
  assert.equal(w.walkY(centre.x, centre.y, centre.z), -6, 'no freestanding staffed information booth')
})

test('The first arrival at each B1 bench or work booth offers its own seat, including both LABO rows', async (t) => {
  const guide = await makeGuide(w, async (file) => gunzipSync(readFileSync('public/stations/osaka/' + file)))
  t.after(guide.dispose)
  const early = []
  for (const [id, count, prefixes] of [
    ['umekitaBenchNorth', 7, ['unpaidBenchN']],
    ['umekitaBenchSouth', 7, ['unpaidBenchS']],
    ['umekitaWestSeats', 8, ['umekitaPaidWestBench']],
    ['umekitaLaboSeats', 8, ['laboBenchN', 'laboBenchS']],
    ['umekitaBooth1', 1, ['umekitaBooth1']],
    ['umekitaBooth2', 1, ['umekitaBooth2']],
  ]) {
    const p = pin(id)
    const seats = w.seats.filter((s) => prefixes.some((prefix) => s.id.startsWith(prefix + ':')))
    assert.equal(seats.length, count, id)
    const ready = (q) => seats.includes(seatAt(w, q)) && !laboExhibit.at(q)
    for (const s of seats) {
      assert.ok(atDestination(w, s.stand, p) && seatAt(w, s.stand) === s, s.id)
      assert.equal(w.zone(s.stand), p)
    }
    // Stopping a short stride before the marker must work from either end.
    for (let i = 0; i < 12; i++) {
      const angle = i * Math.PI / 6
      const q = { x: p.x + 0.28 * Math.cos(angle), y: p.y, z: p.z + 0.28 * Math.sin(angle) }
      assert.ok(atDestination(w, q, p) && ready(q), id)
    }
    const route = guide(p)(w.start)
    assert.ok(route.length && ready(route.at(-1)), id)
    let first
    for (let i = 1; i < route.length && !first; i++) {
      const a = route[i - 1], b = route[i]
      if (a.y !== p.y || b.y !== p.y) continue
      for (let j = 1; j <= 16; j++) {
        const q = new Vector3().copy(a).lerp(b, j / 16)
        if (atDestination(w, q, p)) {
          first = q
          break
        }
      }
    }
    assert.ok(first, id)
    if (!ready(first)) early.push(id + ' on approach')
    for (const a of p.arrival) {
      let misses = 0
      for (let x = a.x0; x < a.x1; x += 0.055) for (let z = a.z0; z < a.z1; z += 0.055) {
        const q = { x, y: p.y, z }
        if (atDestination(w, q, p) && !ready(q)) misses++
      }
      if (misses) early.push(id + ' inside arrival: ' + misses)
    }
  }
  assert.deepEqual(early, [])
})

test('Two continuous tactile networks stay on the correct side and reach the actual doors', async () => {
  const { umekitaGuidance } = await import('../../../src/stations/osaka/station/umekitaServiceLayout.ts')
  const { umekitaCareApproach } = await import('../../../src/stations/osaka/station/umekitaCareLayout.ts')
  const { umekitaPortals } = await import('../../../src/stations/osaka/station/umekitaAccess.ts')
  for (const { paid, runs } of umekitaGuidance) {
    for (const row of runs) for (let i = 1; i < row.length; i++) {
      const [u, v] = row[i-1], [U, V] = row[i]
      const count = Math.ceil(Math.hypot(U-u,V-v) / 0.06)
      for (let j = 0; j <= count; j++) {
        const p = at(u + (U-u) * j / count, v + (V-v) * j / count)
        assert.equal(w.paid(p), paid)
        assert.equal(w.walkY(p.x, p.y, p.z, 0.36), -6, JSON.stringify(uv(p)))
      }
    }
    const near = (x, z, radius = 0.12) => runs.flat().some(([u, v]) => Math.hypot(u-x, v-z) < radius)
    assert.ok(near(paid ? -1.61 : 1.61, w.gates.find((g) => g.id === 'umekita').guidance.v))
    for (const id of paid ? ['umekitaLift21', 'umekitaLift23'] : ['greenPlaceLiftB1'])
      assert.ok(near(...uv(pin(id))), id)
    if (paid) {
      assert.ok(near(...umekitaCareApproach))
      for (const p of umekitaPortals) assert.ok(near(...uv(p.steps.to), 0.81), p.ref)
    }
  }
})

test('The central columns frame the two platform banks and the return route to 1–11', async () => {
  globalThis.document = { createElement() {
    const words = []
    const ctx = new Proxy({ fillText: (text, x, y) => words.push({ text, x, y }) }, { get: (o, k) => o[k] ?? (() => ctx) })
    return { words, getContext: () => ctx }
  } }
  const { umekitaLaboArt } = await import('../../../src/stations/osaka/station/umekitaLaboArt.ts')
  const scene = new Scene()
  umekitaLaboArt(scene)(0, at(-32, 3))
  scene.updateMatrixWorld(true)
  for (const side of [1, -1]) {
    const q = at(-35 + 5 * side, 3)
    const eye = new Vector3(q.x, -4.39, q.z)
    const target = at(-35, 3)
    const dir = new Vector3(target.x, -2.85, target.z).sub(eye).normalize()
    const hit = new Raycaster(eye, dir, 0, 5.4).intersectObject(scene)[0]
    const meta = hit?.object.material.userData?.signMeta
    assert.deepEqual(meta?.arrows, side === 1 ? ['left', 'right'] : ['up', 'right'])
    for (const name of side === 1 ? ['21・22', '23・24'] : ['1–11', 'うめきた地下出口'])
      assert.ok(meta.texts.includes(name))
    if (side === 1) {
      const { words, width, height } = hit.object.material.map.image
      for (const n of [21, 22, 23, 24]) {
        const row = words.filter(({ x, y }) => (x < width / 2) === (n <= 22) && (y < height / 2) === (n % 2 === 1))
        for (const s of [String(n), ...platformDirection(n).to])
          assert.ok(row.some(({ text }) => text === s), 'Platform ' + n + ' needs its own direction: ' + s)
      }
    }
  }
})

test('The B1 east blade directs visitors to the gates from the east and turns them north away from the wall', async () => {
  const ctx = new Proxy({}, { get: () => () => ctx })
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
  const { umekitaLaboArt } = await import('../../../src/stations/osaka/station/umekitaLaboArt.ts')
  const scene = new Scene()
  umekitaLaboArt(scene)(0, at(11, -4.5))
  scene.updateMatrixWorld(true)
  for (const [u, direction, text] of [[11, 'left', 'グラングリーン大阪'], [21, 'up', 'うめきた地下口']]) {
    const q = at(u, -4.5)
    const eye = new Vector3(q.x, -4.38, q.z)
    const target = at(16, -4.5)
    const dir = new Vector3(target.x, -2.62, target.z).sub(eye).normalize()
    const meta = new Raycaster(eye, dir, 0, 5.65).intersectObject(scene)[0]?.object.material.userData.signMeta
    assert.deepEqual(meta?.arrows, [direction], String(u))
    assert.ok(meta.texts.some((s) => s.includes(text)))
  }
})

test('The sensor lobby sign distinguishes straight to the washrooms from turning back to lift AE', async () => {
  const ctx = new Proxy({}, { get: () => () => ctx })
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
  const { umekitaLaboArt } = await import('../../../src/stations/osaka/station/umekitaLaboArt.ts')
  const scene = new Scene()
  umekitaLaboArt(scene)(0, at(-35, -11.2))
  const banner = scene.getObjectByName('Umekita B1 JR WEST LABO and Amenities')
  let meta
  banner.traverse((m) => {
    if (m.material?.name === 'Umekita variable digital signage 1') meta = m.material.userData.signMeta
  })
  assert.deepEqual(meta?.arrows, ['up', 'uturnLeft'])
})

test('A curved work booth door retracts for either approach but not behind the casing, across floors or in the next pod', async () => {
  const { workBooths, workDoor } = await import('../../../src/stations/osaka/station/umekitaServiceLayout.ts')
  for (const b of workBooths) {
    for (const side of [1, -1]) {
      const q = at(b.front + side * 0.45, b.v + 0.45)
      assert.equal(workDoor(b, q), 1)
      assert.equal(workDoor(b, { ...q, y: 0 }), 0)
      assert.equal(workDoor(b, { ...q, y: -12 }), 0)
      assert.equal(workDoor(b, at(b.front + side * 0.45, b.v + 1.51)), 0)
    }
    assert.equal(workDoor(b, at(b.back - 0.1, b.v)), 0)
    const half = workDoor(b, at(b.front + 1.52, b.v))
    assert.ok(half > 0.4 && half < 0.6)
  }
  const ctx = new Proxy({}, { get: () => () => ctx })
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
  const { halls } = await import('../../../src/stations/osaka/station/halls.ts')
  const scene = new Scene()
  const render = halls(scene)
  const look = (p, q, h, range) => {
    render(0, p)
    scene.updateMatrixWorld(true)
    const targets = []
    scene.traverseVisible((o) => { if (o.isMesh) targets.push(o) })
    return new Raycaster(new Vector3(q.x, q.y + h, q.z), new Vector3(-Math.cos(f.yaw), 0, Math.sin(f.yaw)), 0.01, range)
      .intersectObjects(targets, false)[0]
  }
  for (const b of workBooths) {
    const origin = at(b.front + 0.81, b.v + 0.13)
    const open = at(b.front + 0.38, b.v)
    const hit = look(w.start, origin, 1.56, 1.12)
    assert.equal(hit, undefined, 'B1 not displayed on 2F')
    assert.match(look(at(b.front + 3, b.v), origin, 1.56, 1.12)?.object.material.name ?? '', /Booth glass/)
    assert.equal(look(open, origin, 1.56, 1.12), undefined)
    assert.equal(look(at(b.front - 0.48, b.v), origin, 1.56, 1.12), undefined)
    assert.ok(look(at(b.front + 2.7, b.v), origin, 1.56, 1.12))
    const inside = pin(b.id)
    render(0, inside)
    scene.updateMatrixWorld(true)
    const direction = new Vector3(Math.cos(f.yaw), 0, -Math.sin(f.yaw))
    const back = new Raycaster(new Vector3(inside.x, inside.y + 1.52, inside.z), direction, 0.01, 1.72)
    const shell = scene.getObjectByName('STATION BOOTH ' + b.number)
    const pane = back.intersectObject(shell)[0]
    assert.match(pane?.object.material.name ?? '', /Booth glass inside/)
    assert.equal(pane.object.material.map, null, 'exterior branding is not mirrored inside')
  }
  for (const [id, name] of [
    ['umekitaInfoKiosk', 'AI案内所'], ['umekitaTicketPlus', 'みどりの券売機プラス'],
    ['umekitaMidori', 'みどりの券売機'], ['umekitaTicket2', '2'], ['umekitaTicket1', '1'],
  ]) {
    const p = pin(id)
    const sign = look(p, p, 1.94, 1.96)?.object.material.userData.signMeta
    assert.ok(sign?.texts.some((s) => s.includes(name)), id)
  }
})

test('The two single-entry work booths have a walk-in interior and a solid shared partition', () => {
  for (const id of ['umekitaBooth2','umekitaBooth1']) {
    const p = pin(id)
    assert.ok(p, id)
    const [u, v] = uv(p)
    for (let x = u; x < 5.8; x += 0.04) {
      const q = at(x, v)
      assert.equal(w.walkY(q.x, q.y, q.z, 0.34), -6)
      assert.ok(!w.paid(q))
      if (x >= 4) assert.ok(!atDestination(w, q, p))
    }
    for (const [x, z] of [[0.96,v],[u,v + 1.08],[0,v]]) {
      const q = at(x,z)
      assert.equal(w.walkY(q.x, q.y, q.z, 0.32), undefined, JSON.stringify([id,x,z]))
    }
  }
})
