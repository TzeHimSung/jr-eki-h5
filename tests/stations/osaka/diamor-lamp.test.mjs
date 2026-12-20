import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'

const context = new Proxy({}, { get: () => () => context })
globalThis.document = { createElement: () => ({ getContext: () => context }) }
const { Shop } = await import('../../../src/stations/osaka/districts/interiors/interiorArt.ts')
const { glow, shadow } = await import('../../../src/core/art.ts')
const { diamorLamp } = await import('../../../src/stations/osaka/districts/underground/diamorLamp.ts')

const centre = { x: -4, z: 250, yaw: 2.37 }
const frame = new T.Matrix4().makeRotationY(centre.yaw).setPosition(centre.x, 0, centre.z)
const inverse = frame.clone().invert()
const group = new T.Group(),
  owner = new Shop(group)
diamorLamp(owner.at(centre))
assert.equal(group.children.length, 0, 'the plaza owns compilation')
owner.compile()
group.updateMatrixWorld()
delete globalThis.document

const tau = 2 * Math.PI
const vertices = []
let draws = 0,
  triangles = 0
group.traverse((mesh) => {
  if (!mesh.isMesh) return
  assert.ok(mesh.isInstancedMesh)
  draws++
  const { position, color, normal } = mesh.geometry.attributes
  triangles += ((mesh.geometry.index?.count ?? position.count) / 3) * mesh.count
  if (mesh.material === shadow) return
  const matrix = new T.Matrix4()
  for (let i = 0; i < mesh.count; i++) {
    mesh.getMatrixAt(i, matrix)
    matrix.premultiply(mesh.matrixWorld).premultiply(inverse)
    const tint = new T.Color()
    mesh.getColorAt(i, tint)
    tint.multiply(mesh.material.color)
    for (let j = 0; j < position.count; j++) {
      const { x, y, z } = new T.Vector3().fromBufferAttribute(position, j).applyMatrix4(matrix)
      const c = color ? new T.Color().fromBufferAttribute(color, j).multiply(tint) : tint
      const n = new T.Vector3().fromBufferAttribute(normal, j)
      assert.ok(Math.abs(n.length() - 1) < 0.001, 'finite unit normals on the shaded surfaces')
      vertices.push({ x, y, z, r: Math.hypot(x, z), c, lit: mesh.material === glow })
    }
  }
})

function hits(from, to) {
  const a = new T.Vector3(...from).applyMatrix4(frame)
  const d = new T.Vector3(...to).applyMatrix4(frame).sub(a)
  return new T.Raycaster(a, d.clone().normalize(), 0, d.length())
    .intersectObject(group)
    .filter((hit) => hit.object.material !== shadow)
}

function vertical(r, a, y, end) {
  const x = r * Math.sin(a),
    z = r * Math.cos(a)
  return hits([x, y, z], [x, end, z])
}

test('the low oak seat has separate concentric slats all the way around the lamp', () => {
  const radii = []
  for (const { r, y } of vertices) {
    if (r > 0.55 && Math.abs(y - 0.459) < 0.0001 && !radii.some((v) => Math.abs(v - r) < 0.0001))
      radii.push(r)
  }
  radii.sort((a, b) => a - b)
  assert.ok(radii.length >= 12 && radii.length % 2 === 0, 'at least six narrow slats')
  assert.ok(Math.abs(radii[0] - 0.62) < 0.01 && Math.abs(radii.at(-1) - 1.195) < 0.01)
  assert.ok(
    vertices.every(({ r, c }) => r < 0.61 || (c.r > c.g && c.g > c.b)),
    'warm wood throughout',
  )
  for (let i = 0; i < radii.length; i += 2) {
    const lo = radii[i],
      hi = radii[i + 1]
    assert.ok(hi - lo > 0.025 && hi - lo < 0.095, [lo, hi])
    for (let j = 0; j < 23; j++) {
      const a = (tau * j) / 23 + 0.003
      const seat = vertical((lo + hi) / 2, a, 0.5, 0.41)[0]
      assert.ok(seat?.object.material.map?.isCanvasTexture && Math.abs(seat.point.y - 0.459) < 0.001, [i, j])
      if (i) assert.equal(vertical((lo + radii[i - 1]) / 2, a, 0.5, 0.43).length, 0, 'recessed joint')
    }
  }
})

test('paired legs carry the seat from the tile surface, not a solid or floating skirt', () => {
  for (let i = 0; i < 10; i++) {
    const a = (i * tau) / 10 + 0.002
    for (const r of [0.728, 1.087]) {
      const bottoms = vertical(r, a, 0, 0.5).map((h) => h.point.y)
      const tops = vertical(r, a, 0.5, 0)
        .map((h) => h.point.y)
        .reverse()
      assert.ok(Math.abs(bottoms[0] - 0.022) < 0.001, 'foot at ' + [i, r])
      assert.equal(tops.length, bottoms.length)
      for (let j = 1; j < bottoms.length; j++) assert.ok(bottoms[j] <= tops[j - 1] + 0.0001, 'support gap')
      assert.ok(Math.abs(tops.at(-1) - 0.459) < 0.001)
      assert.equal(vertical(r, a + tau / 20, 0, 0.28).length, 0, 'air between trestles')
    }
    assert.equal(vertical(0.92, a, 0, 0.28).length, 0, 'air between legs')
  }
})

function face(x, y) {
  return hits([x, y, 0.49], [x, y, -0.49])[0]
}

test('a flared foot and capital carry the drapery, head and two raised arms', () => {
  function depth(y) {
    const hit = face(0, y)
    assert.ok(hit, 'missing surface at ' + y)
    return hit.point.clone().applyMatrix4(inverse).z
  }
  const foot = depth(0.08),
    neck = depth(0.92)
  assert.ok(foot > 0.31 && foot < 0.375 && foot > neck + 0.08)
  assert.ok(depth(1.15) > neck + 0.045, 'turned capital')
  for (let i = 0; i < 24; i++) {
    const top = vertical(0.248, (i * tau) / 24 + 0.063, 1.3, 1.18)[0]
    assert.ok(
      top && Math.abs(top.point.y - 1.2) < 0.001 && top.normal.y > 0.99,
      'level rim above the capital',
    )
  }
  for (let y = 0.03; y < 2.91; y += 0.02) {
    const hit = face(0, y)
    assert.ok(hit && hit.object.material.metalness > 0.3, 'bronze at ' + y)
  }
  assert.ok(depth(1.24) > depth(2.26) + 0.04, 'flared hem')
  const skirt = vertices
    .filter(({ y }) => y > 1.4 && y < 1.6)
    .sort((a, b) => Math.atan2(a.x, a.z) - Math.atan2(b.x, b.z))
  assert.ok(
    skirt.some(({ c }) => c.r > c.g && c.g > c.b),
    'warm bronze',
  )
  const crests = skirt.filter(({ r }, i) => r > skirt.at(i - 1).r && r > skirt[(i + 1) % skirt.length].r)
  assert.ok(crests.length >= 6, 'modelled radial folds around the hem')
  for (const s of [-1, 1]) {
    let edge = 0
    for (let j = 0; j <= 16; j++) {
      const y = 2.41 + 0.01 * j
      const sleeve = hits([s * 0.45, y, 0.012], [0, y, 0.012])[0]
      assert.ok(sleeve, 'sleeve at ' + y)
      const x = sleeve.point.clone().applyMatrix4(inverse).x
      if (j) assert.ok(Math.abs(x - edge) < 0.03, 'sleeve blends into the shoulder at ' + y)
      edge = x
    }
    for (const [x, y] of [
      [0.18, 2.56],
      [0.28, 2.83],
      [0.23, 3],
      [0.13, 3.14],
    ]) {
      assert.ok(face(x * s, y), 'arm at ' + [x * s, y])
    }
    assert.ok(!face(s * 0.17, 2.83), 'space between the head and raised elbow')
  }
})

test('an upturned green crown surrounds a small visible opal light', () => {
  const leaves = vertices.filter(({ y, c }) => y > 3.22 && c.g > c.r && c.g > c.b)
  const spread = Math.max(...leaves.map(({ r }) => r))
  assert.ok(spread > 0.51 && spread < 0.63, 'broad green crown')
  assert.ok(
    leaves.some(({ y, r }) => y < 3.4 && r < 0.15),
    'stems within the cupped hands',
  )
  const tips = leaves.filter(({ y, r }) => y > 3.54 && r > 0.45)
  assert.ok(new Set(tips.map(({ x, z }) => Math.floor((8 * Math.atan2(x, z)) / tau))).size >= 8)
  assert.ok(
    leaves.some(({ y }) => y > 3.78),
    'second tier of upright leaves',
  )
  const light = vertices.filter(({ lit }) => lit)
  assert.ok(light.length && light.every(({ y, r }) => y > 3.3 && r < 0.224))
  const stem = vertical(0.008, 0.2, 3, 4)
  const cap = vertical(0.008, 0.2, 4, 3)
  assert.ok(stem[0]?.point.y <= 3.15 && cap[1]?.point.y >= stem[1]?.point.y, 'opal rests in its socket')
  assert.equal(vertical(0.03, 0.3, 4.2, 3.3)[0]?.object.material, glow, 'visible from above')
  assert.ok(
    Array.from({ length: 16 }, (_, i) => {
      const a = (i * tau) / 16
      return hits([3 * Math.sin(a), 1.62, 3 * Math.cos(a)], [0, 3.82, 0])[0]?.object.material === glow
    }).some(Boolean),
    'a glimpse of the light through the petals from eye height',
  )
})

test('the freestanding assembly stays clear of the walk and has no backrest', (t) => {
  assert.ok(vertices.length > 0)
  for (const { r, y } of vertices) {
    assert.ok(r <= 1.217 && y >= -0.0001 && y <= 4.01, [r, y])
    if (r > 0.675) assert.ok(y <= 0.46, [r, y])
  }
  t.diagnostic(`${draws} draws, ${triangles} triangles`)
  assert.ok(draws <= 15 && triangles < 45000)
})
