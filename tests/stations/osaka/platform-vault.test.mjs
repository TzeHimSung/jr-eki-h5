import test from 'node:test'
import assert from 'node:assert/strict'
import { Box3, FrontSide, Group, Raycaster, Triangle, Vector3 } from 'three'
import { platformAt, platforms } from '../../../src/stations/osaka/rail/railProfiles.ts'

const ctx = new Proxy({}, { get: () => () => ctx })
globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
const { Batch } = await import('../../../src/core/art.ts')
delete globalThis.document
const { platformVault } = await import('../../../src/stations/osaka/rail/platformVault.ts')

function bay(length, cover, end = 0) {
  const group = new Group()
  const b = new Batch(group)
  platformVault(b, length, cover, end)
  b.finish()
  return group
}

function hit(group, x, y, z, dx, dy) {
  return new Raycaster(new Vector3(x, y, z), new Vector3(dx, dy, 0)).intersectObject(group)[0]?.point
}

test('the barrel keeps its section on narrow and wide islands, with sloping, closed wings', () => {
  for (const [length, cover] of [
    [1.8, 3.1],
    [5, 5.4],
    [6.5, 7.8],
  ]) {
    const group = bay(length, cover)
    const bounds = new Box3().setFromObject(group, true)
    // Only the western joining rib flares to bridge the skew at the eave.
    assert.ok(bounds.min.x >= -length / 2 - 0.18 && bounds.max.x <= length / 2 + 0.051)
    assert.ok(bounds.min.y >= 4.62 && bounds.max.y <= 6.12)
    assert.ok(bounds.min.z >= -cover - 1e-5 && bounds.max.z <= cover + 1e-5)
    const section = [
      [0, 6],
      [1.3, 5.76],
      [2.2, 5.27],
      [2.6, 4.92],
      [(cover + 2.6) / 2, 4.93],
      [cover - 0.02, 5],
    ]
    const thickness = []
    for (const s of [-1, 1]) {
      for (const [z, target] of section) {
        for (const x of [-length / 2 + 0.005, length / 4, length / 2 - 0.005]) {
          const top = hit(group, x, 7, s * z, 0, -1)
          const bottom = hit(group, x, 4, s * z, 0, 1)
          assert.ok(top && bottom && Math.abs(top.y - target) < 0.06, 'top profile at ' + [x, z])
          assert.ok(top.y - bottom.y > 0.035 && bottom.y >= 4.62)
          // Sample radially away from the seam ribs and the longitudinal rails.
          if (x === length / 4 && z < 2.5) {
            thickness.push(Math.hypot(top.y - 2.33, z) - Math.hypot(bottom.y - 2.33, z))
          }
        }
      }
    }
    assert.ok(Math.max(...thickness) - Math.min(...thickness) < 0.006)
  }
})

function checkJoint(number, joint, offsets, eavesOnly = false) {
  const p = platforms.find((p) => p.number === number)
  const run = new Group()
  let cover = Infinity
  for (const offset of offsets) {
    const f = platformAt(p, joint + offset)
    const width = f.width / 2 + 0.44
    cover = Math.min(cover, width)
    const group = bay((2 * Math.abs(offset)) / Math.cos(f.yaw), width)
    group.position.set(f.x, 0, f.z)
    group.rotation.y = f.yaw
    run.add(group)
  }
  run.updateMatrixWorld()
  const across = []
  for (const s of [-1, 1]) {
    // Allow for the offset of the chord from the platform curve at its tip.
    across.push(s * (cover - 0.025), s * (cover - 0.09))
    if (eavesOnly) continue
    for (let i = 0; i <= (cover - 0.025) * 10; i++) across.push((s * i) / 10)
    for (let mm = 2580; mm < 2650; mm += 5) across.push((s * mm) / 1000)
  }
  for (const dx of [-0.006, -0.075, -0.055, -0.012, 0, 0.022, 0.05, 0.075]) {
    for (const cross of across) {
      const { x, z } = platformAt(p, joint + dx, cross)
      assert.ok(hit(run, x, 7, z, 0, -1) && hit(run, x, 4, z, 0, 1), 'joint at ' + [number, joint, dx, cross])
    }
  }
}

test('curved platform joints stay covered from both sides, including at the spring line', () => {
  for (const joint of [-139, 110, 141, 151]) checkJoint(7, joint, [-3.2, 2.4])
})

test('the first two 6 m bays on 7/8 close the skewed joint all the way to both eaves', () => {
  checkJoint(7, -141, [-3, 3])
})

test('both eaves stay closed at the joints of all twelve elevated vault runs', () => {
  for (const [number, limit] of [
    [1, 91],
    [3, 62],
    [5, 62],
    [7, 81],
    [9, 81],
    [11, 91],
  ]) {
    const p = platforms.find((p) => p.number === number)
    for (const [from, to] of [[-147, -limit], [limit, p.to]]) {
      const count = Math.ceil((to - from) / 6.23)
      const step = (to - from) / count
      for (let i = 1; i < count; i++) checkJoint(number, from + i * step, [-step / 2, step / 2], true)
    }
  }
})

test('only the specified end has a fluted gable, with a return towards the platform', () => {
  for (const end of [-1, 0, 1]) {
    const group = bay(6, 5, end)
    const bounds = new Box3().setFromObject(group, true)
    assert.ok(bounds.min.y >= 4.62)
    if (end) assert.ok((end < 0 ? -bounds.min.x : bounds.max.x) <= 3.001)
    for (const z of [-2.22, -0.3, 0.3, 2.22]) {
      const face = hit(group, (end || 1) * 4, 5.01, z, -(end || 1), 0)
      if (!end) assert.equal(face, undefined)
      else {
        const inside = hit(group, -end * 4, 5.01, z, end, 0)
        assert.ok(face && inside && end * face.x > 2.9 && end * inside.x > 2.8)
        assert.ok(end * (face.x - inside.x) > 0.015)
      }
    }
    if (!end) continue
    const depth = Array.from({ length: 41 }, (_, i) => hit(group, end * 4, 5.6, i / 40 - 0.5, -end, 0).x)
    const ripple = Math.max(...depth) - Math.min(...depth)
    assert.ok(ripple > 0.004 && ripple < 0.03)
  }
})

test('roof solids have paired edges, outward winding and matching shading normals', () => {
  for (const { geometry, material } of bay(6, 5, 1).children) {
    assert.ok(!material.transparent && material.depthWrite && material.side === FrontSide)
    const { position, normal } = geometry.attributes
    const edges = new Map()
    const triangle = new Triangle()
    const n = new Vector3()
    let volume = 0
    for (let i = 0; i < (geometry.index?.count ?? position.count); i += 3) {
      const indices = [i, i + 1, i + 2].map((j) => geometry.index?.getX(j) ?? j)
      const points = indices.map((j) => new Vector3().fromBufferAttribute(position, j))
      triangle.set(...points).getNormal(n)
      volume += (triangle.a.dot(n) * triangle.getArea()) / 3
      for (let j = 0; j < 3; j++) {
        assert.ok(n.dot(new Vector3().fromBufferAttribute(normal, indices[j])) > 0.98)
        const a = points[j].toArray().join(',')
        const b = points[(j + 1) % 3].toArray().join(',')
        const edge = a < b ? a + ':' + b : b + ':' + a
        edges.set(edge, (edges.get(edge) ?? 0) + (a < b ? 1 : -1))
      }
    }
    assert.ok(volume > 0 && [...edges.values()].every((balance) => balance === 0))
  }
})

test('varying bay lengths and widths share opaque instanced batches across a whole run', () => {
  const group = new Group()
  const b = new Batch(group)
  let total = 0
  for (let i = 0; i < 40; i++) {
    const end = i === 0 ? -1 : i === 39 ? 1 : 0
    platformVault(b, 4 + i / 20, 3.1 + i / 10, end)
    assert.equal(group.children.length, 0)
    const count = [...b.batches.values()].reduce(
      (n, { matrices, geo }) => n + (matrices.length * (geo.index?.count ?? geo.attributes.position.count)) / 3,
      0,
    )
    assert.ok(count - total < (end ? 800 : 500))
    total = count
  }
  b.finish()
  assert.ok(group.children.length < 10 && group.children.every((mesh) => mesh.isInstancedMesh))
})
