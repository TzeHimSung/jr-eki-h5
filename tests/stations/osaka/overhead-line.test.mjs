import assert from 'node:assert/strict'
import test from 'node:test'
import { Box3, Matrix4, Raycaster, Scene, Vector3 } from 'three'
import { carAt, contactHeight, nearestOnTrack, tracks, trackAt } from '../../../src/stations/osaka/rail/rail.ts'

const ctx = new Proxy({}, { get: () => () => ctx })
globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
const { trains } = await import('../../../src/stations/osaka/rail/trains.ts')
const scene = new Scene()
const run = trains(scene)
delete globalThis.document
scene.updateMatrixWorld(true)

function wiring(t) {
  const line = scene.getObjectByName('catenary-' + t.number)
  assert.ok(line, 'contact system at ' + t.number)
  return line
}
function slice(t, s, height, near = -0.555, far = 0.555) {
  const p = trackAt(t, s, near)
  const hits = new Raycaster(
    new Vector3(p.x, t.y + height, p.z),
    new Vector3(Math.sin(p.yaw), 0, Math.cos(p.yaw)),
    0,
    far - near,
  ).intersectObject(wiring(t))
  const contacts = []
  for (const h of hits)
    if (!contacts.length || Math.abs(h.distance + near - contacts.at(-1)) > 0.016)
      contacts.push(h.distance + near)
  return contacts
}

test('registration alternates across each shoe, with twin runs on the Loop Line and no low fixings', () => {
  for (const t of tracks) {
    const values = []
    for (const s of [
      t.start - 24.6,
      t.start + 6.41,
      -79.034,
      -65.7,
      -43.62,
      -24.11,
      -6.82,
      9.15,
      14.43,
      22.73,
      34.08,
      41.37,
      65.63,
      t.end - 16.2,
      t.end + 31.24,
    ]) {
      const contacts = slice(t, s, contactHeight + 0.007)
      assert.equal(contacts.length, t.number < 3 ? 2 : 1, 'contact ' + t.number + ' offset ' + s)
      assert.ok(contacts.every((c) => Math.abs(c) < 0.35))
      if (contacts.length === 2)
        assert.ok(contacts[1] - contacts[0] > 0.12 && contacts[1] - contacts[0] < 0.36)
      values.push(contacts.reduce((a, b) => a + b, 0) / contacts.length)
      assert.deepEqual(slice(t, s, contactHeight - 0.013, -1.114, 1.114), [])
    }
    assert.ok(Math.min(...values) < -0.055 && Math.max(...values) > 0.05, 'stagger on ' + t.number)
  }
})

test('the carrier droops between its hangers, or fastens to a low tunnel rail', () => {
  for (const t of tracks) {
    const line = wiring(t)
    const spans = [],
      clips = []
    let cost = 0
    const m = new Matrix4(),
      size = new Box3()
    for (const mesh of line.children) {
      assert.ok(mesh.isInstancedMesh)
      if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox()
      cost += (mesh.count * mesh.geometry.index.count) / 3
      for (let i = 0; i < mesh.count; i++) {
        mesh.getMatrixAt(i, m)
        size.copy(mesh.geometry.boundingBox).applyMatrix4(m)
        assert.ok(size.min.y >= contactHeight - 0.0002, 'no clamps under wire ' + t.number)
        if (t.y < 0) assert.ok(size.max.y < 4.82)
        if (size.max.x - size.min.x > 1.31 && size.min.y > contactHeight + 0.017) spans.push(size.max.y)
        if (size.max.x - size.min.x < 0.21 && size.max.y - size.min.y > 0.181 && size.min.y < 4.127)
          clips.push(size.max.y)
      }
    }
    if (t.y > 0) {
      assert.ok(
        clips.length >= 130 && Math.max(...clips) - Math.min(...clips) > 0.044,
        'hanger lengths on ' + t.number,
      )
    } else {
      assert.ok(slice(t, 13.578, contactHeight + 0.059).length, 'continuous low profile conductor head')
    }
    assert.ok(
      spans.length > 48 && line.children.length <= 4 && cost < 57000,
      'batched wire and supports on ' + t.number + ' ' + cost,
    )
  }
})

test('the approach portals extend across every track, with no mast in the vehicle envelope', () => {
  run(0, { x: 188, y: 6, z: 8 })
  const frames = scene.getObjectByName('jr-approach-portals')
  assert.ok(frames?.visible && frames.parent.visible)
  const posts = [],
    m = new Matrix4()
  frames.traverse((o) => {
    if (!o.isInstancedMesh) return
    for (let i = 0; i < o.count; i++) {
      o.getMatrixAt(i, m)
      if (Math.abs(m.elements[5]) < 5.9) continue
      const p = new Vector3().setFromMatrixPosition(m.premultiply(o.matrixWorld))
      for (const t of tracks.slice(0, 11)) {
        const loc = nearestOnTrack(t, p.x, p.z)
        assert.ok(Math.abs(loc.cross) > 1.78, 'mast clearance ' + t.number + ' at ' + [p.x, p.z, loc.cross])
      }
      posts.push(p)
    }
  })
  assert.ok(posts.length >= 44 && posts.some((q) => q.x < -482) && posts.some((q) => q.x > 482))
  for (const x of new Set(posts.map((q) => q.x))) {
    for (const t of tracks.slice(0, 11)) {
      const i = t.samples.findIndex((item) => item.x >= x)
      const a = t.samples[i - 1],
        b = t.samples[i]
      const f = (x - a.x) / (b.x - a.x)
      const z = a.z + f * (b.z - a.z)
      const from = new Vector3(x, t.y + 4.55, z)
      assert.ok(
        new Raycaster(from, new Vector3(0, 1, 0), 0, 3.58).intersectObject(frames)[0],
        'overhead girder at ' + [x, t.number],
      )
    }
  }
})

test('the Umekita median has regularly spaced concrete piers with openings and room for both curves', () => {
  const a = tracks.find((t) => t.number === 22),
    b = tracks.find((t) => t.number === 23)
  const row = scene.getObjectByName('umekita-median')
  assert.ok(row)
  let solid = 0,
    empty = 0
  for (let s = -86; s < 86; s += 0.74) {
    const p = trackAt(a, s)
    const dir = new Vector3(-Math.sin(p.yaw), 0, -Math.cos(p.yaw))
    const pos = new Vector3(p.x, a.y + 1.714, p.z)
    const hit = new Raycaster(pos, dir, 0, 5.16).intersectObject(row)[0]
    if (!hit) empty++
    else {
      solid++
      const { along } = nearestOnTrack(b, hit.point.x, hit.point.z)
      const q = carAt(b, along)
      assert.ok(hit.distance > 1.96 && Math.hypot(q.x - hit.point.x, q.z - hit.point.z) > 2.11)
    }
    pos.y = a.y - 0.26
    assert.ok(new Raycaster(pos, dir, 0, 5.16).intersectObject(row)[0])
  }
  assert.ok(solid > 12 && empty > 3 * solid)
})

test('each gantry footing meets the viaduct, including the two inner legs where the lines diverge', () => {
  const frame = scene.getObjectByName('jr-approach-portals')
  const deck = frame.parent.children.filter((g) => g !== frame)
  const m = new Matrix4(),
    down = new Vector3(0, -1, 0)
  let count = 0
  frame.traverse((mesh) => {
    if (!mesh.isInstancedMesh) return
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, m)
      if (m.elements[5] < 1 || m.elements[13] > 0) continue
      m.premultiply(mesh.matrixWorld)
      const [x, y, z] = m.elements.slice(12, 15)
      const bottom = y - m.elements[5] / 2
      const hit = new Raycaster(new Vector3(x, 7, z), down, 0, 3.2).intersectObjects(deck)[0]
      assert.ok(hit && hit.point.y >= bottom, 'floating mast at ' + [x, z, bottom, hit?.point.y])
      count++
    }
  })
  assert.ok(count > 48)
})
