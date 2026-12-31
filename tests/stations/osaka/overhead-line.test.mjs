import assert from 'node:assert/strict'
import test from 'node:test'
import { AdditiveBlending, Box3, Color, Matrix4, Raycaster, Scene, Vector3 } from 'three'
import {
  berthOffset, carAt, carLength, contactHeight, jrVariants, nearestOnTrack, tracks, trackAt,
} from '../../../src/stations/osaka/rail/rail.ts'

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

test('only the elevated beds slope away from the ties and recede under the coping', () => {
  for (const t of tracks) {
    const bed = wiring(t).parent
    const ground = (cross) => {
      const p = trackAt(t, 3.21, cross * t.side)
      const hit = new Raycaster(new Vector3(p.x, t.y - 1, p.z), new Vector3(0, -1, 0), 0, 0.65)
        .intersectObjects(bed.children, false)[0]
      assert.ok(hit, 'bed on ' + t.number)
      return hit
    }
    const shoulder = ground(1.49)
    if (t.y < 0) {
      assert.ok(!shoulder.object.material.map, 'no gravel in Umekita')
      assert.ok(shoulder.face.normal.y > 0.99)
      continue
    }
    assert.ok(ground(0.82).point.y > shoulder.point.y + 0.08, 'ballast shoulder on ' + t.number)
    assert.ok(shoulder.face.normal.y < 0.98)
    const p = trackAt(t, 3.21)
    const toward = new Vector3(Math.sin(p.yaw), 0, Math.cos(p.yaw)).multiplyScalar(t.side)
    const wall = new Raycaster(new Vector3(p.x, t.y - 0.86, p.z), toward, 1.5, 2.55)
      .intersectObjects(bed.children, false)[0]
    assert.ok(wall?.distance > 2.1, 'refuge behind lip on ' + t.number)
  }
})

test('each consist stops above a low balise, with check rails only on open-air approaches', () => {
  for (const t of tracks) {
    const bed = wiring(t).parent
    function below(s, z) {
      const p = trackAt(t, s, z)
      return new Raycaster(new Vector3(p.x, t.y - 1.04, p.z), new Vector3(0, -1, 0), 0, 0.19)
        .intersectObject(bed)[0]?.distance
    }
    for (const { cars } of jrVariants.get(t.number)) {
      const nose = berthOffset(t, cars) + t.direction * cars * carLength / 2
      const height = below(nose, 0)
      assert.ok(height > 0.035 && height < 0.18, 'balise at ' + [t.number, nose])
    }
    for (const z of [-0.35, 0.35]) {
      assert.equal(below(0, z), undefined)
      for (const s of [t.start - 12, t.end + 12])
        assert.equal(below(s, z) < 0.11, t.y > 0, 'check rail at ' + [t.number, s, z])
    }
  }
})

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

test('all brackets use the same ribbed porcelain; only 3-11 have an intermediate messenger', () => {
  const porcelain = wiring(tracks[0]).children.find(o => o.geometry.type === 'LatheGeometry')?.geometry
  assert.ok(porcelain)
  const matrix = new Matrix4(), bounds = new Box3()
  for (const t of tracks) {
    const line = wiring(t)
    assert.ok(line.children.find(o => o.geometry === porcelain)?.count > 30, 'insulators on ' + t.number)
    let auxiliary = 0
    for (const mesh of line.children) {
      mesh.geometry.computeBoundingBox()
      for (let i = 0; i < mesh.count; i++) {
        mesh.getMatrixAt(i, matrix)
        bounds.copy(mesh.geometry.boundingBox).applyMatrix4(matrix)
        if (bounds.min.y > 4.13 && bounds.max.y < 4.3 && bounds.max.x - bounds.min.x > 2) auxiliary++
      }
    }
    assert.ok(t.y > 0 && t.number >= 3 ? auxiliary > 150 : auxiliary === 0, 'messenger on ' + t.number)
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

test('feeders sit above the truss and both weight stacks and relay faces clear the outer tracks', () => {
  const frame = scene.getObjectByName('jr-approach-portals')
  const stacks = new Map(), pose = new Matrix4()
  let feeders = 0, labels = 0
  for (const mesh of frame.children) {
    const relay = mesh.material.userData.signMeta?.role === 'jr-rail-relay'
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, pose)
      const [x, y, z] = pose.elements.slice(12, 15)
      if (mesh.geometry.type === 'LatheGeometry' && y > 7) feeders++
      const disc = mesh.geometry.type === 'CylinderGeometry' && pose.elements[0] > 0.3 && pose.elements[5] > 0.05
      if (!relay && !disc) continue
      const clearance = Math.min(...[tracks[0], tracks[10]].map(t => Math.abs(nearestOnTrack(t, x, z).cross)))
      assert.ok(clearance > (relay ? 1.6 : 1.96), 'outside the vehicle envelope at ' + [x, y, z])
      if (relay) labels++
      else stacks.set(x + ':' + z, (stacks.get(x + ':' + z) ?? 0) + 1)
    }
  }
  assert.ok(feeders >= 56 && labels >= 4)
  assert.ok(stacks.size >= 4 && [...stacks.values()].every(n => n > 6))
})

test('gantry glow follows the active lens and the route matrix goes dark at stop', () => {
  const signals = scene.getObjectByName('jr-signals-elevated')
  const lenses = signals.getObjectByName('jr-signals-elevated-lenses')
  const halos = signals.getObjectByName('jr-signals-elevated-halos')
  const dots = signals.getObjectByName('jr-signals-elevated-routes')
  assert.equal(halos?.count, 22)
  assert.equal(halos.material.blending, AdditiveBlending)
  assert.equal(halos.material.depthWrite, false)
  assert.equal(dots?.count, 22 * 9)
  const seen = new Set(), pose = new Matrix4(), color = new Color()
  for (const time of [0, 120, 190]) {
    run(time, { x: 0, y: 6, z: 300 })
    for (let i = 0; i < halos.count; i++) {
      halos.getMatrixAt(i, pose)
      const y = pose.elements[13]
      halos.getColorAt(i, color)
      const tint = color.clone()
      const active = [0, 1, 2].find(k => {
        lenses.getColorAt(i * 4 + k, color)
        return color.equals(tint)
      })
      assert.notEqual(active, undefined)
      seen.add(active)
      lenses.getMatrixAt(i * 4 + active, pose)
      assert.ok(Math.abs(pose.elements[13] - y) < 0.001)
      const lit = []
      for (let j = 0; j < 9; j++) {
        dots.getColorAt(i * 9 + j, color)
        if (Math.min(color.r, color.g, color.b) > 1) lit.push(j)
      }
      if (active === 2) assert.deepEqual(lit, [])
      else assert.ok(['0,4,8', '2,4,6'].includes(lit.join(',')))
    }
  }
  assert.equal(seen.size, 3)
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
