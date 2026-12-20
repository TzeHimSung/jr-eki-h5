import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Box3, Group, Matrix4, Vector3 } from 'three'
import { fresh } from '../../../src/stations/osaka/districts/east/hankyuMarketLayout.ts'

const words = []
const context = new Proxy(
  {},
  { get: (_, key) => (key === 'fillText' ? (s) => words.push(s) : () => context) },
)
globalThis.document = { createElement: () => ({ getContext: () => context }) }
const { freshCases } = await import('../../../src/stations/osaka/districts/east/freshCases.ts')
const staffed = ['kimura', 'fish', 'salmon', 'sushi', 'meat']
const kinds = [...staffed, 'produce', 'wine', 'sake', 'grocery', 'flower']

function market(cases) {
  words.length = 0
  const floor = new Group()
  floor.position.set(284, -12, 39)
  floor.rotation.y = -0.532
  freshCases(floor, cases)
  floor.updateMatrixWorld(true)
  return floor
}

function island({ kind, name = kind, x = -18, z = 41, yaw = 0.42, width = 5.5, depth = 2.75 }) {
  const floor = market([{ kind, name, x, z, yaw, width, depth }])
  const local = new Matrix4().makeRotationY(yaw).setPosition(x, 0, z).premultiply(floor.matrixWorld).invert()
  const bounds = new Box3(),
    box = new Box3(),
    m = new Matrix4(),
    p = new Vector3(),
    size = new Vector3()
  const shapes = new Set()
  const shelves = [],
    items = [],
    mullions = [],
    tags = []
  let front = 0,
    rear = 0,
    left = 0,
    right = 0,
    sloping = 0,
    glass = 0
  floor.traverse((o) => {
    if (!o.isMesh) return
    const points = o.geometry.attributes.position
    for (let i = 0; i < o.count; i++) {
      o.getMatrixAt(i, m)
      m.premultiply(o.matrixWorld).premultiply(local)
      box.makeEmpty()
      for (let j = 0; j < points.count; j++)
        box.expandByPoint(p.fromBufferAttribute(points, j).applyMatrix4(m))
      bounds.union(box)
      if (o.material.alphaTest) continue
      if (staffed.includes(kind)) {
        if (box.min.y < 1.82) {
          p.set(0, box.min.y, -0.11)
          assert.ok(box.distanceToPoint(p) >= 0.3, name + ' obstructs staff: ' + JSON.stringify(box))
        }
        assert.ok(!box.intersectsBox(sightline), name + ' blocks view across counter')
      }
      p.setFromMatrixPosition(m)
      size.setFromMatrixScale(m)
      if (staffed.includes(kind) && p.z > depth / 2 - 0.3 && o.userData.drawDistance > 24) {
        if (size.x < 0.037 && size.y > 0.3 && Math.abs(m.elements[6]) > 0.05) mullions.push(p.x)
        if (size.x > 0.15 && size.x < 0.2 && size.y < 0.1 && size.z < 0.025) tags.push(box.clone())
      }
      if (o.userData.drawDistance > 24 && size.x > width * 0.65 && size.y < 0.2 && size.z > 0.1)
        shelves.push(box.clone())
      if (o.material.transparent && p.z > 0 && Math.abs(m.elements[6]) > 0.06) glass++
      if (o.userData.drawDistance > 24) continue
      items.push(box.clone().expandByScalar(-0.001))
      if (p.z > depth / 2 - 1) {
        front++
        if (size.x > 0.21 && Math.abs(m.elements[9]) > 0.06) sloping++
      }
      if (p.z < -depth / 2 + 1) rear++
      if (p.x < -width / 2 + 0.59) left++
      if (p.x > width / 2 - 0.59) right++
      shapes.add(
        o.geometry.type +
          size
            .toArray()
            .map((s) => Math.round(s * 100))
            .join('/'),
      )
    }
  })
  return {
    bounds,
    front,
    rear,
    left,
    right,
    sloping,
    glass,
    shelves,
    items,
    tags,
    mullions,
    profile: [...shapes].sort().join(';'),
  }
}
const sightline = new Box3(new Vector3(-0.12, 1.46, -0.11), new Vector3(0.12, 1.54, 2))

test('rotated leases contain all casework, stock and lettering, with a clear 60 cm staff position', () => {
  const extremes = kinds.flatMap((kind) => [
    { kind, width: 3.35, depth: 2.55, yaw: -0.66 },
    { kind, width: 8.6, depth: 3.82, yaw: Math.PI / 2 },
  ])
  for (const f of [...fresh, ...extremes]) {
    const { bounds, front } = island(f)
    const { min, max } = bounds
    assert.ok(
      min.x > -f.width / 2 &&
        max.x < f.width / 2 &&
        min.z > -f.depth / 2 &&
        max.z < f.depth / 2 &&
        min.y >= -0.00001 &&
        min.y < 0.02 &&
        max.y > 1.8 &&
        max.y <= 3.45,
      (f.name ?? f.kind) + JSON.stringify(bounds),
    )
    assert.ok(front > 36, (f.name ?? f.kind) + ' lacks merchandise facing local +Z')
  }
})

test('ten physically distinct assortments; self-service islands also present merchandise to the sides and rear', () => {
  const profiles = new Set()
  for (const kind of kinds) {
    const { profile, rear, left, right, sloping, glass } = island({ kind })
    profiles.add(profile)
    if (kind === 'kimura') {
      assert.ok(sloping >= 6 && glass, 'missing propped gift boxes or sloped glazing')
      assert.ok(words.includes('メロン') && !words.includes('ジュース'), 'juice bar belongs on B1')
    }
    if (!staffed.includes(kind)) assert.ok(rear > 25 && left > 10 && right > 10, kind + ' has empty faces')
  }
  assert.equal(profiles.size, kinds.length)
})

test('top shelves leave headroom for bottles and boxes below the canopy', () => {
  for (const kind of ['sake', 'wine', 'grocery']) {
    const { shelves, items } = island({ kind })
    assert.ok(shelves.length >= 6)
    for (const shelf of shelves) {
      const clipped = items.find((item) => item.intersectsBox(shelf))
      assert.ok(!clipped, kind + JSON.stringify({ shelf, clipped }))
    }
  }
})

test('sloped mullions sit between the nearest shelf cards, not over their lettering', () => {
  for (const f of fresh.filter((f) => staffed.includes(f.kind))) {
    const { tags, mullions } = island(f)
    assert.ok(tags.length > 2 && mullions.length > 2)
    for (const x of mullions)
      assert.ok(
        tags.every(({ min, max }) => x < min.x || x > max.x),
        f.name,
      )
  }
})

test('specialists carry their own stock and counter cards rather than generic department goods', () => {
  for (const [kind, name, sample, wrong] of [
    ['fish', 'まぐろ寺本', 'まぐろ', 'あじ'],
    ['fish', 'さんつね', '味噌漬', 'あじ'],
    ['salmon', '黒門三平', 'スモークサーモン', 'まぐろ'],
    ['meat', '鳥芳', '鶏もも', '牛ロース'],
    ['produce', '京都錦 かね松', '京人参', 'じゃがいも'],
    ['grocery', '北野エース', 'カレー', '佃煮'],
    ['grocery', 'ミスター・カンソ・ショップ', '缶詰', '佃煮'],
    ['grocery', '西利', '京漬物', '佃煮'],
    ['wine', 'ワールドクラフトビールバー', 'クラフトビール', '赤ワイン'],
    ['wine', '洋酒', 'ウイスキー', '赤ワイン'],
  ]) {
    const { profile } = island({ kind, name })
    assert.ok(words.includes(name) && words.includes(sample) && !words.includes(wrong), words.join(', '))
    assert.notEqual(profile, island({ kind }).profile, name)
  }
})

test('the actual B2 shares one print atlas and culls small objects by aisle', () => {
  const floor = market(fresh)
  const sheets = new Set(),
    geometry = new Set()
  let loose = 0,
    draws = 0,
    zones = 0
  floor.traverse((o) => {
    if (!o.isMesh) return
    assert.ok(o.isInstancedMesh && Number.isFinite(o.userData.drawDistance))
    geometry.add(o.geometry)
    draws++
    if (o.material.alphaTest) sheets.add(o.material.map)
    else if (o.userData.drawDistance <= 24) {
      loose += o.count
      zones++
      assert.ok(o.boundingSphere.radius < 23, 'unculled stock')
    }
  })
  assert.ok(
    loose > fresh.length * 90 && loose < 25000 && zones > 4 && draws <= 100 && geometry.size <= 18,
    JSON.stringify({ loose, zones, draws, shapes: geometry.size }),
  )
  assert.equal(sheets.size, 1)
  const { width, height } = [...sheets][0].image
  assert.ok(width <= 4096 && height <= 4096)
  assert.ok(fresh.every((f) => words.includes(f.name)))
  assert.ok(words.every((s) => !/[¥￥]|\d円/.test(s)))
})
