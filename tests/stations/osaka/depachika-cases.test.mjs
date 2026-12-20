import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Box3, Color, Group, Matrix4, Raycaster, Vector3 } from 'three'
import { foodCases } from '../../../src/stations/osaka/districts/east/depachikaLayout.ts'

const words = []
const fronts = new Map()
let background
const context = new Proxy(
  {},
  {
    get(target, k) {
      if (k === 'fillRect')
        return (x, y) => {
          if (!x && !y) background = target.fillStyle
        }
      if (k === 'fillText')
        return (s) => {
          words.push(s)
          fronts.set(s, background)
        }
      return () => context
    },
  },
)
globalThis.document = { createElement: () => ({ getContext: () => context }) }
const { depachikaCases } = await import('../../../src/stations/osaka/districts/east/depachikaCases.ts')
const kinds = ['wagashi', 'cake', 'chocolate', 'gift', 'bakery', 'deli', 'bento', 'tea', 'service']

function hall(cases) {
  const floor = new Group()
  floor.position.set(139, -6, 57)
  floor.rotation.y = -0.31
  depachikaCases(floor, cases)
  floor.updateMatrixWorld(true)
  return floor
}

function island(kind, width = 5, depth = 2.56, yaw = 0, name = kind) {
  const x = -23.7,
    z = 19.38
  const floor = hall([{ x, z, yaw, width, depth, kind, name }])
  const frame = new Matrix4().makeRotationY(yaw).setPosition(x, 0, z).premultiply(floor.matrixWorld)
  const inverse = frame.clone().invert()
  const bounds = new Box3(),
    shapes = new Set()
  const m = new Matrix4(),
    p = new Vector3(),
    size = new Vector3()
  let pieces = 0
  floor.traverse((o) => {
    if (!o.isMesh) return
    assert.ok(o.isInstancedMesh)
    for (let i = 0; i < o.count; i++) {
      o.getMatrixAt(i, m)
      m.premultiply(o.matrixWorld).premultiply(inverse)
      // The atlas geometry already holds rotated quads. Its world-space
      // bounding box would include space outside this particular stall.
      const points = o.geometry.attributes.position
      for (let j = 0; j < points.count; j++)
        bounds.expandByPoint(p.fromBufferAttribute(points, j).applyMatrix4(m))
      p.setFromMatrixPosition(m)
      if (
        p.z < depth / 2 - 0.84 ||
        Math.abs(p.x) > width / 2 - 1 ||
        p.y < 0.51 ||
        p.y > 1.38 ||
        m.getMaxScaleOnAxis() > 0.315
      )
        continue
      size.setFromMatrixScale(m)
      shapes.add(
        o.geometry.type +
          size
            .toArray()
            .map((v) => Math.round(v * 50))
            .join(','),
      )
      pieces++
    }
  })
  const ray = (u, y, v, dx, dy, dz, distance) =>
    new Raycaster(
      new Vector3(u, y, v).applyMatrix4(frame),
      new Vector3(dx, dy, dz).transformDirection(frame),
      0,
      distance,
    ).intersectObject(floor)[0]
  return { bounds, ray, pieces, shapes: [...shapes].sort().join(';') }
}

test('every display, including its signs, stays inside the rotated lease and faces local +Z', () => {
  for (const kind of kinds) {
    for (const [w, d, angle] of [
      [3.15, 2.1, -0.63],
      [4.78, 2.56, Math.PI / 2],
      [8, 3.5, Math.PI],
    ]) {
      const { bounds, ray } = island(kind, w, d, angle)
      const { min, max } = bounds
      assert.ok(
        min.x > -w / 2 &&
          max.x < w / 2 &&
          min.z > -d / 2 &&
          max.z < d / 2 &&
          min.y >= -0.00001 &&
          min.y < 0.02 &&
          max.y <= 3.18 &&
          max.y > 1.8,
        kind + JSON.stringify(bounds),
      )
      const hit = ray(0, 1.85, d / 2 - 0.225, 0, -1, 0, 1.1)
      assert.ok(hit && hit.distance >= 0.45 && hit.distance <= 0.91, kind + ' missing customer countertop')
    }
  }
})

test('staff can stand, turn and see the customer over every display at the minimum staffed depth', () => {
  for (const kind of kinds) {
    const { ray } = island(kind, 3.15, 2.56, 0.37)
    assert.ok(ray(0, 0.42, -0.19, 0, 0, 1, 2.4), kind + ' no desk for staff')
    for (const u of [-0.36, 0, 0.36])
      for (const dz of [-0.33, 0, 0.33]) {
        assert.ok(!ray(u, 0.04, -0.19 + dz, 0, 1, 0, 1.89), kind + ' obstructed staff position')
      }
    assert.ok(!ray(0, 1.45, -0.19, 0, 0, 1, 2.4), kind + ' blocked view')
  }
})

test('food categories have different physical stock and repeat categories vary their joinery', () => {
  const profiles = new Set()
  for (const kind of kinds.slice(0, -1)) {
    const { pieces, shapes } = island(kind)
    assert.ok(pieces > 35, kind + ': empty cabinet')
    profiles.add(shapes)
  }
  assert.equal(profiles.size, 8)
  const heights = ['一心堂', '仙太郎', '鼓月', '鶴屋吉信', 'たねや', '赤福'].map((name) =>
    Math.round(100 * island('wagashi', 5, 2.7, 0, name).bounds.max.y),
  )
  assert.ok(new Set(heights).size >= 3, 'identical back walls: ' + heights)
})

test('specialist counters do not inherit unrelated food from their broad floor category', () => {
  for (const [kind, name, expected, wrong] of [
    ['tea', 'キムラフルーツ ジュースバー', 'ジュース', '茶葉'],
    ['tea', 'ネスプレッソ', 'コーヒー', '茶葉'],
    ['deli', '551蓬莱', '豚まん', 'サラダ'],
    ['deli', '大阪王', '餃子', 'サラダ'],
    ['deli', 'スープストックトーキョー', 'スープ', '揚げ物'],
    ['cake', 'ねんりん家', 'バームクーヘン', 'ショートケーキ'],
    ['wagashi', '赤福', '餅', 'どら焼き'],
    ['gift', 'グランカルビー', 'スナック', 'クッキー'],
    ['bento', 'すし萬', 'すし', 'お弁当'],
    ['service', '外貨両替機', '外貨両替', 'お会計'],
    ['tea', 'ロイヤルフレーバー', 'コーヒー', '茶葉'],
    ['gift', 'オリーヴォ', 'オリーブオイル', 'クッキー'],
    ['gift', 'ミールミィ', 'はちみつ', 'クッキー'],
    ['gift', 'フラベド', 'コンフィチュール', 'クッキー'],
    ['gift', 'ピーナッツショップ・ドレ', 'ナッツ', 'クッキー'],
    ['tea', 'オスヤ', '飲む酢', '茶葉'],
    ['cake', 'アトリエ ヨーグルト フォー シーズンズ', 'ヨーグルト', 'ショートケーキ'],
    ['bakery', 'エシレ・マルシェ オ ブール', 'バター', 'あんぱん'],
    ['gift', '富澤商店', '製菓材料', 'クッキー'],
    ['gift', '日本の味', '昆布', '焼菓子'],
    ['gift', '京のれん', '京の佃煮', 'クッキー'],
  ]) {
    words.length = 0
    const { shapes } = island(kind, 5, 2.77, Math.PI / 2, name)
    assert.ok(words.includes(expected) && !words.includes(wrong), name + ': ' + words.join())
    assert.notEqual(shapes, island(kind, 5, 2.77, Math.PI / 2).shapes, name)
  }
})

test('neighbouring signs remain distinguishable, including the official long Atelier name', () => {
  const names = ['五感', 'アトリエうかい サンティール', 'ハッピーターンズ', 'タネビッツ']
  hall(
    names.map((name, i) => ({
      name,
      x: i * 4.7,
      z: 0,
      yaw: 0,
      width: 4.66,
      depth: 2.77,
      color: i === 1 ? 0x59c6cb : undefined,
      kind: i === 0 ? 'cake' : 'gift',
    })),
  )
  assert.equal(fronts.get(names[1]), '#59c6cb')
  for (const pair of [
    [0, 1],
    [2, 3],
  ]) {
    const [a, b] = pair.map((i) => {
      assert.ok(fronts.has(names[i]), names[i])
      return new Color(fronts.get(names[i])).getHSL({}).h
    })
    const delta = Math.abs(a - b)
    assert.ok(Math.min(delta, 1 - delta) > 0.08, pair.map((i) => names[i]).join(', '))
  }
  assert.ok(island('gift', 4.66, 2.77, 0, names[1]).bounds.max.y > 2.5)
})

test('eighty counters share one original print atlas and locally culled batches of merchandise', () => {
  words.length = 0
  const cases = Array.from({ length: 80 }, (_, i) => ({
    x: (i % 10) * 8.2,
    z: Math.floor(i / 10) * 6.5,
    yaw: i % 2 ? Math.PI : 0,
    kind: kinds[i % kinds.length],
    width: 3.15 + (i % 7) * 0.8,
    depth: 2.7,
    name: '売場' + i,
  }))
  const floor = hall(cases)
  const sheets = new Set(),
    geometry = new Set(),
    materials = new Set()
  let instances = 0,
    near = 0,
    draws = 0
  floor.traverse((m) => {
    if (!m.isMesh) return
    assert.ok(m.isInstancedMesh && Number.isFinite(m.userData.drawDistance))
    geometry.add(m.geometry)
    materials.add(m.material)
    instances += m.count
    draws++
    if (m.material.alphaTest > 0) sheets.add(m.material.map)
    if (m.userData.drawDistance < 24 && !m.material.alphaTest) {
      near += m.count
      assert.ok(m.boundingSphere.radius < 23, 'single unculled hall-wide stock batch')
    }
  })
  assert.equal(sheets.size, 1)
  assert.ok(cases.every((c) => words.includes(c.name)))
  for (const tag of [
    '大福',
    'ショートケーキ',
    'プラリネ',
    '焼菓子',
    'バゲット',
    'サラダ',
    'お弁当',
    '茶葉',
    'ご案内',
  ]) {
    assert.ok(words.includes(tag), tag)
  }
  assert.ok(words.every((t) => !/[¥￥]|[0-9]円/.test(t)))
  assert.ok(
    instances <= 35000 &&
      near > instances * 0.5 &&
      draws <= 96 &&
      materials.size <= 12 &&
      geometry.size <= 12,
    JSON.stringify({ instances, near, draws, materials: materials.size, geometry: geometry.size }),
  )
})

test('the installed counters stay within the hall geometry and single 4K sheet budgets', () => {
  const floor = hall(foodCases)
  let count = 0
  const sheets = new Set()
  floor.traverse((m) => {
    if (!m.isMesh) return
    count += m.count
    if (m.material.alphaTest) sheets.add(m.material.map)
  })
  assert.equal(sheets.size, 1)
  const { width, height } = [...sheets][0].image
  assert.ok(width <= 4096 && height <= 4096, width + ' x ' + height)
  assert.ok(count <= 45000, count)
  for (const { kind, name, width, depth, yaw } of foodCases) {
    const {
      bounds: { min, max },
      ray,
    } = island(kind, width, depth, yaw, name)
    assert.ok(
      min.x > -width / 2 &&
        max.x < width / 2 &&
        min.z > -depth / 2 &&
        max.z < depth / 2 &&
        min.y >= -0.00001 &&
        max.y <= 3.18,
      name,
    )
    if (depth >= 2.56) {
      assert.ok(!ray(0, 0.04, -0.19, 0, 1, 0, 1.89), name)
      assert.ok(!ray(0, 1.45, -0.19, 0, 0, 1, 2.4), name)
    }
  }
})
