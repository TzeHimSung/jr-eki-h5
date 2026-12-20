import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Box3, Matrix4, Raycaster, Scene, Vector3 } from 'three'
import { makeGuide } from '../../../src/core/route.ts'
import { localPoint, contains, indexAt } from '../../../src/core/world.ts'
import { hankyu } from '../../../src/stations/osaka/districts/east/eastLayout.ts'
import * as world from '../../../src/stations/osaka/world.ts'
import * as aisles from '../../../src/stations/osaka/districts/interiors/interiorLayout.ts'
test('Kinokuniya cashier ends do not intersect the first two-way shelves', () => {
  for (const r of aisles.racks.filter((a) => Math.abs(a.yaw) > 1.4)) {
    for (const c of aisles.cashiers) {
      const dx = Math.abs(c.x - r.x) - (c.w + r.d) / 2
      const dz = Math.abs(c.z - r.z) - (c.d + r.w) / 2
      assert.ok(dx > 0.37 || dz > 0.37, JSON.stringify([c, r]))
    }
  }
})

// The origin is at the centre of each frontage. Positive local Z is outside.
const [bx, bz] = localPoint(hankyu.x, hankyu.z, hankyu.yaw, 0, -95)
const [ax, az] = localPoint(4.7, -162.3, -0.348, 17.8, 7.8)
const [mx, mz] = localPoint(60.3, -309.6, -0.39, -5.5, -25.8)
const stores = [
  [
    'appleUmeda',
    ax,
    6,
    az,
    -0.348,
    27,
    35,
    5.25,
    [
      [0, 0, 0, 6],
      [-13.5, -13.95, -Math.PI / 2, 3.3],
    ],
  ],
  ['muji', mx, 6, mz, Math.PI / 2 - 0.39, 41, 38, 5.25, [[0, 0, 0, 8]]],
  ['teaCafe', 126.9, 6, -65.16, Math.PI / 2, 10.16, 133.22 / 10.16, 5.1, [[0, 0, 0, 3.22]]],
  [
    'kinokuniya',
    bx,
    0,
    bz,
    hankyu.yaw,
    42,
    39,
    5.25,
    [
      [-14.5, 0, 0, 4.6],
      [14.5, 0, 0, 4.6],
      [-21, -25, -Math.PI / 2, 4.8],
      [21, -25, Math.PI / 2, 4.8],
    ],
  ],
  ['theCorner', -282, 0, 50.8, Math.PI, 32, 14.2, 5.2, [[0, 0, 0, 4.8]]],
  ['snackPark', 143, -6, 273, Math.PI, 32, 44, 4.6, [[0, 0, 0, 7.6]]],
]
const text = []
const context = new Proxy({}, { get: (_, key) => (key === 'fillText' ? (s) => text.push(s) : () => context) })
globalThis.document = { createElement: () => ({ getContext: () => context }) }

const { interiors, staff } = await import('../../../src/stations/osaka/districts/interiors/interiorLayout.ts')
const nearby = indexAt(interiors.fixtures, (a) => a, 1)
const clear = (x, y, z, r = 0.4) => !nearby(x, z).some((a) => a.y === y && contains(a, x, z, r))
test('all six public destinations have localized pins on their actual floor in accessible aisles', () => {
  assert.equal(interiors.pins.length, stores.length)
  assert.equal(interiors.areas.length + interiors.ramps.length, 0)
  for (const [id, x, y, z, yaw, w, d] of stores) {
    const pin = interiors.pins.find((p) => p.id === id)
    assert.equal(pin?.y, y, id)
    for (const lang of ['zh-CN', 'en']) assert.ok(pin.name[lang] && pin.info[lang] && pin.jp)
    const [u, v] = localPoint(0, 0, -yaw, pin.x - x, pin.z - z)
    assert.ok(Math.abs(u) < w / 2 && v < -3 && v > -d && clear(pin.x, y, pin.z, 0.7), id)
  }
  for (const [id, x, z] of [
    ['appleUmeda', ...localPoint(ax, az, -0.348, 0, -17.56)],
    ['muji', ...localPoint(mx, mz, Math.PI / 2 - 0.39, 0, -17.78)],
    ['kinokuniya', 354.1, -137.3],
  ]) {
    const p = interiors.pins.find((p) => p.id === id)
    assert.ok(Math.hypot(p.x - x, p.z - z) < 0.05, id)
  }
})
test('shopping lanes do not cut across any sales fixture, food counter or glazing', () => {
  assert.ok(interiors.lanes.length >= 12)
  for (const [y, x, z, X, Z] of interiors.lanes) {
    for (let i = 0; i <= 100; i++) {
      const u = x + ((X - x) * i) / 100,
        v = z + ((Z - z) * i) / 100
      assert.ok(clear(u, y, v, 0.55), [u, y, v].join())
    }
  }
})
test('all public door clearances include the two side entrances and both BIGMAN aisles', () => {
  for (const [id, x, y, z, yaw, , , , doors] of stores) {
    for (const [u, v, angle, span] of doors) {
      for (const sign of [-1, 0, 1])
        for (let t = -2.3; t < 2.1; t += 0.1) {
          const [a, b] = localPoint(u, v, angle, sign * (span / 2 - 0.52), t)
          const [X, Z] = localPoint(x, z, yaw, a, b)
          assert.ok(clear(X, y, Z), id + ' landing: ' + [a, b].join())
          assert.equal(world.walkY(X, y, Z, 0.36), y, id + ' baked approach: ' + [X, Z].join())
        }
    }
  }
})
test('the public guide reaches each shop pin through the expected door in both directions', async (t) => {
  const guide = await makeGuide(world, async (name) => gunzipSync(readFileSync('public/stations/osaka/' + name)))
  t.after(guide.dispose)
  for (const [id, x, y, z, yaw, , , , doors] of stores) {
    const pin = interiors.pins.find((p) => p.id === id)
    for (const [a, b, angle, width] of doors) {
      const [u, v] = localPoint(x, z, yaw, a, b)
      const [X, Z] = localPoint(u, v, yaw + angle, 0, 1.3)
      const approach = { x: X, y, z: Z }
      for (const path of [guide(pin)(approach), guide(approach)(pin)]) {
        assert.ok(
          path.length && path.every((p) => p.y === y && !world.paid(p)),
          id + ' disconnected ' + [a, b],
        )
        assert.ok(
          path.some((p) => {
            const [s, t] = localPoint(0, 0, -yaw - angle, p.x - u, p.z - v)
            return Math.abs(t) < 0.31 && Math.abs(s) < width / 2 - 0.3
          }),
          id + ' wrong entrance: ' + [a, b],
        )
      }
    }
  }
})

const { publicInteriors } = await import('../../../src/stations/osaka/districts/interiors/interiors.ts')
const scene = new Scene(),
  update = publicInteriors(scene)
scene.updateMatrixWorld(true)
test('counter staff are outside the public navmesh with clear room for a body and head', () => {
  assert.ok(staff?.length >= 22, 'missing service staff')
  const roles = new Map()
  for (const { x, y, z, yaw, role } of staff) {
    const room = stores.find(([, X, Y, Z, angle, w, d]) => {
      const [u, v] = localPoint(0, 0, -angle, x - X, z - Z)
      return Y === y && Math.abs(u) < w / 2 && v <= 0 && v > -d
    })
    const id = room[0]
    roles.set(id, (roles.get(id) ?? 0) + 1)
    assert.equal(role, ['appleUmeda', 'muji', 'kinokuniya'].includes(id) ? 'retail' : 'food')
    assert.ok(!clear(x, y, z, 0), id + ' in a walking aisle')
    for (const dx of [-0.31, 0, 0.31])
      for (const dz of [-0.26, 0, 0.26]) {
        const [X, Z] = localPoint(x, z, yaw, dx, dz)
        const ray = new Raycaster(new Vector3(X, y + 0.045, Z), new Vector3(0, 1, 0), 0, 1.925)
        const hit = ray.intersectObject(scene.getObjectByName(id))[0]
        assert.ok(!hit, id + ' collision at ' + JSON.stringify(hit?.point))
      }
    if (id === 'snackPark') {
      const direction = new Vector3(-Math.sin(yaw), 0, -Math.cos(yaw))
      const eye = new Vector3(x, y + 1.48, z).addScaledVector(direction, -2.41)
      const ray = new Raycaster(eye, direction, 0, 2.39)
      const obstruction = ray
        .intersectObject(scene.getObjectByName(id))
        .find((hit) => hit.object.material.opacity > 0.25)
      assert.ok(!obstruction, 'staff behind opaque panel: ' + JSON.stringify(obstruction?.point))
    }
  }
  for (const [id] of stores) assert.ok(roles.get(id) >= (id === 'snackPark' ? 14 : 2), id + ' staff')
})
test('the full clear width at every door is free of glass and opaque geometry at head and body height', () => {
  for (const [id, x, y, z, yaw, , , , doors] of stores) {
    const store = scene.getObjectByName(id)
    assert.ok(store, id)
    for (const [u, v, angle, span] of doors) {
      for (const sign of [-1, 0, 1])
        for (const height of [0.5, 1.2, 1.55, 1.75, 2.05]) {
          const [a, b] = localPoint(u, v, angle, sign * (span / 2 - 0.52), 1)
          const [X, Z] = localPoint(x, z, yaw, a, b)
          const ray = new Raycaster(
            new Vector3(X, y + height, Z),
            new Vector3(-Math.sin(yaw + angle), 0, -Math.cos(yaw + angle)),
            0,
            3.3,
          )
          const hit = ray.intersectObject(store)[0]
          assert.ok(!hit, id + ' obstructed: ' + JSON.stringify(hit?.point))
        }
    }
  }
})
function localRay(id, x, y, z, dx, dy, dz, length) {
  const [, X, Y, Z, a] = stores.find(([key]) => key === id)
  const [u, v] = localPoint(X, Z, a, x, z),
    [du, dv] = localPoint(0, 0, a, dx, dz)
  const ray = new Raycaster(new Vector3(u, y + Y, v), new Vector3(du, dy, dv), 0, length)
  return ray.intersectObject(scene.getObjectByName(id))
}
test('Apple ceiling and curved glazing follow the same corner rather than projecting over the passage', () => {
  for (const s of [-1, 1]) {
    assert.equal(localRay('appleUmeda', s * 12.74, 3.9, -0.834, 0, 1, 0, 1.5).length, 0)
    assert.ok(localRay('appleUmeda', s * 12.74, 3.9, -3.601, 0, 1, 0, 1.5).length)
    const hit = localRay('appleUmeda', s * 12.74, 1.55, -0.834, 0, 0, -1, 2)[0]
    assert.ok(hit?.object.material.transparent)
  }
})
test('Apple west entrance on Sozo-no-michi leads through a clear aisle between both display-table rows', () => {
  for (const z of [-15.05, -13.95, -12.85]) {
    for (let x = -14; x < 10; x += 0.2) {
      const [X, Z] = localPoint(ax, az, -0.348, x, z)
      assert.ok(clear(X, 6, Z, 0.42), [x, z].join())
    }
    for (const h of [0.77, 1.087, 1.562, 2.05]) {
      assert.equal(localRay('appleUmeda', -14, h, z, 1, 0, 0, 24).length, 0)
    }
  }
  for (const z of [-16.2, -11.7]) {
    assert.ok(localRay('appleUmeda', -14, 1.55, z, 1, 0, 0, 1).length)
    const [x, v] = localPoint(ax, az, -0.348, -13.38, z)
    assert.ok(!clear(x, 6, v, 0))
  }
})
test('fascias are in front of all mullions and beams, with printed windows and side posters at Kinokuniya', () => {
  for (const [id, x, y] of [
    ['muji', 2.326, 4.853],
    ['teaCafe', 2.455, 3.722],
  ]) {
    for (const s of [-1, 1]) {
      const first = localRay(id, s * x, y, 0.3, 0, 0, -1, 1)[0]
      assert.ok(first?.object.material.alphaTest > 0.2, id + ' fascia behind structural beam')
    }
  }
  for (const s of [-1, 1]) {
    const window = localRay('kinokuniya', 18.37 * s, 1.58, 0.5, 0, 0, -1, 2.5)
    const wall = localRay('kinokuniya', 21.9 * s, 1.58, -20, -s, 0, 0, 1)
    assert.ok(
      window.some((hit) => hit.object.material.alphaTest > 0.2),
      'blank cover at ' + s,
    )
    assert.ok(
      wall.some((hit) => hit.object.material.alphaTest > 0.2),
      'blank wall at ' + s,
    )
  }
})
test('each detailed store stays inside its envelope with instanced goods and localized print', () => {
  for (const [id, , , , , w, d, h] of stores) {
    const store = scene.getObjectByName(id)
    assert.ok(store, id)
    const bounds = new Box3()
    let instances = 0,
      draws = 0,
      panes = 0
    store.traverse((m) => {
      if (!m.isMesh) return
      if (m.isInstancedMesh) {
        m.computeBoundingBox()
        bounds.union(m.boundingBox)
        if (m.material.transparent && m.material.isMeshStandardMaterial) panes += m.count
        instances += m.count
      } else {
        m.geometry.computeBoundingBox()
        bounds.union(m.geometry.boundingBox.clone().applyMatrix4(m.matrix))
      }
      draws++
    })
    assert.ok(instances > 900 && draws < 50 && panes >= 2, [id, instances, draws, panes].join())
    const { min, max } = bounds
    assert.ok(
      min.x >= -w / 2 - 0.01 &&
        max.x <= w / 2 + 0.01 &&
        min.y >= -0.01 &&
        max.y <= h + 0.01 &&
        min.z >= -d - 0.01 &&
        max.z <= 0.01,
      id + JSON.stringify(bounds),
    )
  }
  for (const name of [
    'Apple 梅田',
    'Genius Bar',
    'Pickup',
    '無印良品',
    'ReMUJI',
    'STARBUCKS',
    'TEAVANA',
    '紀伊國屋書店',
    '洋書',
    '新刊',
    'THE CORNER',
    'スナックパーク',
    '阪神名物 いか焼き',
    'ふじたま',
    'カドヤ食堂',
    'うまかラーメン',
    'えきそば',
    '大阪本場 中央市場藤味',
    '寿司 魚がし日本一',
    'たまご丸',
    'ローマ軒',
    '元祖ちょぼやき本舗',
    'お好み焼きおフクさん',
    '海鮮丼の駅前',
    '天ぷらの山',
    '牛角焼肉食堂＆ホルモン酒場',
  ])
    assert.ok(text.includes(name), name)
  assert.ok(text.every((t) => !/[¥￥]|[0-9]円/.test(t)))
})
test('product tables, shelves, standing bars and service counters have physical depth and block walking', () => {
  for (const [id, u, v, low, high] of [
    ['appleUmeda', -6.18, -6.3, 0.7, 0.86],
    ['appleUmeda', 6.18, -6.3, 0.8, 1.07],
    ['muji', 6.42, -9.72, 0.68, 0.89],
    ['teaCafe', 3.34, -1.02, 0.4, 1.6],
    ['kinokuniya', 0, -6.22, 0.55, 1.52],
    ['theCorner', 5.07, -3.22, 0.68, 0.76],
    ['snackPark', 4.82, -19.43, 0.89, 1.05],
  ]) {
    const [, x, y, z, yaw] = stores.find(([key]) => key === id)
    const store = scene.getObjectByName(id)
    const levels = new Set()
    for (const dx of [-0.7, -0.35, 0, 0.35, 0.7])
      for (const dz of [-0.36, 0, 0.36]) {
        const [X, Z] = localPoint(x, z, yaw, u + dx, v + dz)
        const hits = new Raycaster(
          new Vector3(X, y + 2.24, Z),
          new Vector3(0, -1, 0),
          0,
          2.24,
        ).intersectObject(store)
        for (const hit of hits)
          if (!hit.object.material.transparent) levels.add(Math.round((hit.point.y - y) * 100))
      }
    const [X, Z] = localPoint(x, z, yaw, u, v)
    assert.ok(
      !clear(X, y, Z, 0) && Math.min(...levels) <= low * 100 && Math.max(...levels) >= high * 100,
      id + ' ' + [...levels],
    )
  }
})
test('all low opaque props sit inside the collision footprints including rotated tables and bookcase endcaps', () => {
  const matrix = new Matrix4(),
    q = new Vector3()
  for (const [id, , y] of stores) {
    scene.getObjectByName(id).traverse((m) => {
      if (!m.isInstancedMesh || m.material.transparent || m.material.alphaTest) return
      m.geometry.computeBoundingBox()
      const { min, max } = m.geometry.boundingBox
      for (let i = 0; i < m.count; i++) {
        m.getMatrixAt(i, matrix)
        matrix.premultiply(m.matrixWorld)
        for (const x of [min.x, max.x])
          for (const h of [min.y, max.y])
            for (const z of [min.z, max.z]) {
              q.set(x, h, z).applyMatrix4(matrix)
              if (q.y < y + 0.07 || q.y > y + 2.1) continue
              if (clear(q.x, y, q.z, 0.244)) assert.fail(id + ': unblocked prop at ' + q.toArray())
            }
      }
    })
  }
})
test('shop displays run only for nearby customers, with no distant shop submissions', () => {
  const meshes = []
  for (const p of interiors.pins) {
    update(0, p)
    meshes.length = 0
    scene.traverseVisible((m) => {
      if (m.isMesh) meshes.push(m)
    })
    assert.ok(meshes.length >= 8 && meshes.length < 50, p.id)
    const maps = meshes.map((m) => m.material.map).filter((m) => m?.isCanvasTexture)
    const revisions = maps.map((m) => m.version)
    update(27, p)
    assert.ok(
      maps.some((m, i) => m.version > revisions[i]),
      p.id,
    )
    update(28, { x: p.x, y: p.y - 6, z: p.z })
    assert.ok(!scene.getObjectByName(p.id).visible)
    const hidden = maps.map((m) => m.version)
    update(83, { x: 0, y: 0, z: 0 })
    assert.deepEqual(
      maps.map((m) => m.version),
      hidden,
    )
    scene.traverseVisible((m) => assert.ok(!m.isMesh))
  }
})
test('small 3D props drop away outside shops without hiding the whole facade', () => {
  for (const [id, x, y, z, yaw, , d] of stores) {
    const [X, Z] = localPoint(x, z, yaw, 0, -d * 0.52)
    update(0, { x: X, y, z: Z })
    const count = () => {
      let n = 0
      scene.getObjectByName(id).traverseVisible((m) => {
        if (m.isMesh)
          n += ((m.count ?? 1) * (m.geometry.index?.count ?? m.geometry.attributes.position.count)) / 3
      })
      return n
    }
    const near = count()
    const [U, V] = localPoint(x, z, yaw, 0, 47)
    update(1, { x: U, y, z: V })
    const distant = count()
    assert.ok(distant > 10 && distant < near * 0.87, [id, near, distant].join())
  }
})
test('small merchandise labels disappear with the goods, not the front signs', () => {
  for (const [id, x, y, z, yaw, , d] of stores) {
    const printCount = (v) => {
      const [X, Z] = localPoint(x, z, yaw, 0, v)
      update(0, { x: X, y, z: Z })
      let quads = 0
      scene.getObjectByName(id).traverseVisible((m) => {
        if (m.isMesh && m.material.alphaTest) quads += m.geometry.attributes.position.count / 4
      })
      return quads
    }
    const near = printCount(-d / 2),
      far = printCount(47)
    assert.ok(far > 0 && near > far, id + ': ' + [near, far])
  }
})
