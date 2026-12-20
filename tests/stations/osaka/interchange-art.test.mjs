import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Group, Matrix4, Raycaster, Scene, Vector3 } from 'three'

// Record only what is actually printed on the meshes, including reused signs.
globalThis.document = {
  createElement() {
    const words = []
    const ctx = new Proxy(
      { fillText: (text) => words.push(text) },
      { get: (obj, key) => obj[key] ?? (() => ctx) },
    )
    return { words, getContext: () => ctx }
  },
}
const { interchangeGate, gateStripX } = await import('../../../src/stations/osaka/districts/underground/interchangeGate.ts')
const scene = new Scene()
const banks = []
function station(code, name, en, line, color, entries) {
  for (const [exit, width, lanes, mode = 'both'] of entries) {
    const s = { code, name, en, line, color, exit, width, lanes, mode }
    const g = new Group()
    scene.add(g)
    interchangeGate(g, s)
    g.updateMatrixWorld(true)
    const meshes = []
    g.traverse((o) => {
      if (o.isMesh) meshes.push(o)
    })
    const words = meshes.flatMap((m) => m.material.map?.image.words ?? []).join(' ')
    banks.push({ ...s, g, meshes, words, id: code + ' ' + exit })
  }
}
station('M16', '梅田', 'Umeda', '御堂筋線', '#df283b', [
  ['北改札', 29.41, 12],
  ['中北西改札', 14.36, 7],
  ['中北東改札', 14.36, 7],
  ['中南改札', 22.41, 10],
  ['南改札', 24.8, 11],
])
station('Y11', '西梅田', 'Nishi-Umeda', '四つ橋線', '#168fbd', [
  ['北改札', 15.91, 5, 'out'],
  ['中改札', 19.48, 6, 'in'],
  ['南改札', 23.31, 8],
])
station('T20', '東梅田', 'Higashi-Umeda', '谷町線', '#8953a4', [
  ['北東改札', 13.12, 6, 'out'],
  ['北西改札', 13.03, 6, 'out'],
  ['中西改札', 19.84, 8],
  ['中東改札', 15.98, 7, 'am'],
  ['南改札', 16.91, 7],
])
station('JR-H44', '北新地', 'Kitashinchi', 'JR東西線', '#d7508a', [
  ['東改札口', 17.86, 6],
  ['西改札口', 17.87, 7],
])
station('HS01', '大阪梅田', 'Osaka-Umeda', '阪神電車', '#1357a4', [
  ['東口', 32.71, 13],
  ['百貨店口', 22.97, 6],
  ['西口', 24.12, 6],
])

test('Every solid stays behind the fare line; only floor markings enter the public aisle', () => {
  const matrix = new Matrix4(),
    box = new Box3()
  for (const { id, width, lanes, meshes } of banks) {
    let housings = 0
    for (const m of meshes) {
      assert.ok(m.isInstancedMesh, id)
      m.geometry.computeBoundingBox()
      for (let i = 0; i < m.count; i++) {
        m.getMatrixAt(i, matrix)
        box.copy(m.geometry.boundingBox).applyMatrix4(matrix)
        const { min, max } = box
        assert.ok(
          min.x >= -width / 2 - 0.0001 &&
            max.x <= width / 2 + 0.0001 &&
            min.z >= -7.5001 &&
            min.y >= -0.0001 &&
            max.y <= 3.9001 &&
            max.z <= (max.y <= 0.0501 ? 3.3501 : 1.2501),
          id + ' ' + JSON.stringify(box),
        )
        if (
          min.z < -0.76 &&
          max.z > 0.8 &&
          min.y < 0.18 &&
          max.y > 0.86 &&
          max.y < 1.16 &&
          max.x - min.x < 0.46
        )
          housings++
      }
    }
    assert.ok(housings >= lanes + 1 && housings <= lanes + 2, id + ' housings: ' + housings)
  }
})

test('From the unpaid side the gate opens onto a deep, enclosed concourse at eye level', () => {
  for (const { id, g, lanes } of banks) {
    let deep = 0
    for (let i = 0; i < lanes; i++) {
      const hit = new Raycaster(
        new Vector3(i - (lanes - 1) / 2, 1.58, 1.31),
        new Vector3(0, 0, -1),
        0,
        9,
      ).intersectObject(g)[0]
      assert.ok(hit, id + ' open back wall')
      if (hit.point.z < -6) deep++
    }
    assert.ok(deep >= lanes / 2, id + ' deep views: ' + deep)
  }
})

test('Visible gate labels, entry lights and ticket sales match each station and access mode', () => {
  for (const { id, code, exit, name, en, mode, words, meshes } of banks) {
    for (const word of [code, exit, name, en]) assert.ok(words.includes(word), id + ' missing ' + word)
    const countKind = (kind) =>
      meshes
        .filter((m) => m.material.userData?.signMeta?.kind === kind)
        .reduce((n, m) => n + m.count, 0)
    assert.equal(countKind('gate-stop') > 0, mode !== 'in', id + ' red indicators')
    assert.equal(countKind('gate-go') > 0, mode !== 'out', id + ' green indicators')
    if (mode === 'out') {
      assert.match(words, /出口専用/, id)
      assert.doesNotMatch(words, /きっぷうりば|Tickets|IC専用/, id)
    }
    if (mode === 'in') assert.match(words, /乗車専用/, id)
    if (mode === 'am') assert.match(words, /平日.*8:00.*9:00.*乗車専用/, id)
    if (id === 'JR-H44 東改札口') assert.match(words, /インターホン/)
    if (id === 'T20 中東改札') assert.match(words, /八尾南/)
    if (id === 'T20 中西改札') assert.match(words, /大日/)
  }
})

test('The tactile stem joins the public floor at the clear side of the wide lane', () => {
  for (const s of banks) {
    const x = gateStripX(s)
    const hit = new Raycaster(new Vector3(x, 0.15, 3.29), new Vector3(0, -1, 0), 0, 0.2).intersectObject(
      s.g,
    )[0]
    assert.ok(hit?.point.y > 0.025, s.id + ' stem')
    for (const offset of [-0.375, 0.375]) {
      const ray = new Raycaster(new Vector3(x + offset, 0.83, 1.26), new Vector3(0, 0, -1), 0, 2.4)
      assert.equal(ray.intersectObject(s.g).length, 0, s.id + ' wide lane')
    }
  }
})

test('The platform directions are readable past the front piers and hanging notices', () => {
  const matrix = new Matrix4()
  for (const { id, mode, g, meshes } of banks) {
    if (mode === 'out') continue
    const sign = meshes.find((m) => m.material.map?.image.words?.some((text) => text.includes('方面')))
    assert.ok(sign, id)
    sign.getMatrixAt(0, matrix)
    for (const x of [-0.45, -0.22, 0, 0.22, 0.45]) {
      const from = new Vector3(0, 1.58, 8)
      const to = new Vector3(x, 0.12, 0).applyMatrix4(matrix)
      const ray = new Raycaster(from, to.sub(from).normalize(), 0, 16)
      assert.ok(ray.intersectObject(g)[0]?.object === sign, id + ' direction obscured at ' + x)
    }
  }
})

test('The smallest four-lane variants still fit the same collision envelope', () => {
  for (const s of banks) {
    const group = new Group()
    interchangeGate(group, { ...s, lanes: 4, width: 10 })
    const { min, max } = new Box3().setFromObject(group)
    assert.ok(min.x >= -5 && max.x <= 5, s.id + ' ' + min.x + ' to ' + max.x)
  }
})

test('Hanshin lanterns and JR station markers face the public on the gate piers', () => {
  for (const s of banks.filter((s) => s.code === 'HS01' || s.code === 'JR-H44')) {
    const portraits = s.meshes.filter((m) => {
      const image = m.material.map?.image
      return image?.height > 2 * image?.width
    })
    const count = portraits.reduce((n, m) => n + m.count, 0)
    assert.ok(count >= (s.id === 'HS01 東口' ? 3 : 2), s.id + ' portrait faces: ' + count)
  }
})

test('The two Kitashinchi gates and the other operators share small printed assets', () => {
  const maps = new Set()
  for (const { id, meshes } of banks) {
    const materials = new Set(meshes.map((m) => m.material))
    assert.ok(materials.size <= 25, id + ' materials: ' + materials.size)
    for (const m of materials) if (m.map) maps.add(m.map)
  }
  const area = [...maps].reduce((n, m) => n + m.image.width * m.image.height, 0)
  assert.ok(area < 12e6, 'gate texture pixels: ' + area)
  const stopMaps = new Set(
    banks
      .flatMap((b) => b.meshes)
      .filter((m) => m.material.userData?.signMeta?.kind === 'gate-stop')
      .map((m) => m.material.map),
  )
  assert.equal(stopMaps.size, 1)
})
