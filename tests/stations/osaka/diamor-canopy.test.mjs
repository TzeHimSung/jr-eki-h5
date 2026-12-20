import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'

const words = new Set()
const ctx = new Proxy({ fillText: (s) => words.add(s) }, { get: (o, k) => o[k] ?? (() => ctx) })
globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
const { Shop } = await import('../../../src/stations/osaka/districts/interiors/interiorArt.ts')
const { diamorCanopy } = await import('../../../src/stations/osaka/districts/underground/diamorCanopy.ts')

// D-33 runs obliquely up the east pavement, not along either world axis.
const axis = { x: -28.769, z: 274.237, yaw: Math.atan2(5.169, -7.937) }
const half = 1.28,
  length = Math.hypot(5.169, -7.937),
  rim = length - 0.355
const world = new T.Matrix4().makeRotationY(axis.yaw).setPosition(axis.x, 0, axis.z)
const group = new T.Group(),
  owner = new Shop(group)
diamorCanopy(owner.at(axis), half, length)
assert.equal(group.children.length, 0, 'the caller compiles the whole exit together')
owner.compile()
group.updateMatrixWorld()
delete globalThis.document

function ray(from, to) {
  const a = new T.Vector3(...from).applyMatrix4(world)
  const d = new T.Vector3(...to).applyMatrix4(world).sub(a)
  return new T.Raycaster(a, d.clone().normalize(), 0, d.length()).intersectObject(group)[0]
}

test('four arches rise over the well and both overhanging eaves, with a roof visible from underneath', () => {
  for (let i = 0; i < 4; i++) {
    const mid = ((i + 0.5) * rim) / 4
    assert.ok(!ray([-2, 1.6, mid], [2, 1.6, mid]), 'open between posts')
    for (const x of [-half - 0.1, 0, half + 0.1]) {
      const heights = [0.05, 0.25, 0.5, 0.75, 0.95].map((t) => {
        const z = ((i + t) * rim) / 4
        const top = ray([x, 4, z], [x, 2.41, z])
        const bottom = ray([x, 2.15, z], [x, 4, z])
        assert.ok(top && bottom && bottom.point.y >= 2.41 && top.point.y > bottom.point.y, [x, z])
        return top.point.y
      })
      const [a, b, crown, c, d] = heights
      assert.ok(crown > Math.max(a, d) + 0.24 && crown > b && crown > c, heights)
      assert.ok(b > a + 0.1 && c > d + 0.1, heights)
    }
  }
})

test('paired columns sit on two stone parapets with a railed return at the lower end only', () => {
  for (const s of [-1, 1]) {
    const x = s * (half - 0.018)
    const facing = ray([s * 1.5, 0.45, 1.79], [0, 0.45, 1.79])
    assert.ok(facing?.object.material.map?.isCanvasTexture, 'textured stone facing the footway')
    for (let i = 0; i <= 4; i++) {
      const z = (rim * i) / 4
      assert.ok(ray([x, 1.63, z - 0.18], [x, 1.63, z + 0.18]), 'post at ' + [x, z])
    }
    for (const z of [0.18, 1.79, 4.31, 7.23, rim - 0.19]) {
      for (const y of [0.24, 0.64, 1.05]) {
        assert.ok(ray([0, y, z], [s * 1.5, y, z]), 'parapet or handrail at ' + [x, y, z])
      }
    }
  }
  for (const x of [-0.89, 0, 0.89]) {
    for (const y of [0.24, 0.64, 1.05]) {
      assert.ok(ray([x, y, -0.2], [x, y, 0.12]), 'rear guard')
      assert.ok(!ray([x, y, length + 0.5], [x, y, 0.121]), 'clear from the upper pavement')
    }
  }
  assert.ok(words.has('D-33') && words.has('DIAMOR OSAKA') && words.has('ディアモール大阪'))
  const face = ray([0, 2.57, length + 2], [0, 2.57, rim - 0.5])
  assert.ok(face?.object.material.map?.isCanvasTexture, 'plaque faces the public approach')
})

test('all emitted triangles stay out of the adjacent walks and full clear width of the stairs', (t) => {
  const inverse = world.clone().invert()
  const opening = new T.Box3(
    new T.Vector3(-half + 0.145, -0.045, 0.121),
    new T.Vector3(half - 0.145, 2.409, length + 1),
  )
  const matrix = new T.Matrix4(),
    triangle = new T.Triangle()
  let draws = 0,
    triangles = 0
  group.traverse((mesh) => {
    if (!mesh.isMesh) return
    assert.ok(mesh.isInstancedMesh)
    draws++
    const {
      index,
      attributes: { position },
    } = mesh.geometry
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, matrix)
      matrix.premultiply(mesh.matrixWorld).premultiply(inverse)
      const points = Array.from({ length: position.count }, (_, j) => {
        const p = new T.Vector3().fromBufferAttribute(position, j).applyMatrix4(matrix)
        assert.ok(p.y >= -0.045 && Math.abs(p.x) <= half + 0.24, p.toArray())
        if (p.y < 2.15)
          assert.ok(Math.abs(p.x) <= half + 0.08 && p.z >= -0.048 && p.z <= length - 0.29, p.toArray())
        return p
      })
      const point = (j) => points[index ? index.getX(j) : j]
      for (let j = 0; j < (index?.count ?? points.length); j += 3) {
        triangle.set(point(j), point(j + 1), point(j + 2))
        assert.ok(!opening.intersectsTriangle(triangle), 'intrusion at ' + triangle.a.toArray())
        triangles++
      }
    }
  })
  t.diagnostic(`${draws} draws, ${triangles} triangles`)
  assert.ok(draws > 0 && draws <= 12 && triangles < 15000)
})
