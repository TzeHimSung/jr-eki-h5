import test from 'node:test'
import assert from 'node:assert/strict'
import { Matrix4, Scene, Raycaster, Vector3 } from 'three'
import { localPoint, rampPoint } from '../src/core/world.ts'
import { escalatorBanks, escalatorOf } from '../src/stations/osaka/midoBeltsLayout.ts'
import { bankOf, midoBanks } from '../src/stations/osaka/midoLandingLayout.ts'
import { walkY, ramps } from '../src/stations/osaka/world.ts'
import { platforms, platformAt, tracks, clockText, trainState } from '../src/stations/osaka/rail.ts'

function paper() {
  const words = []
  const ctx = new Proxy(
    {
      fillText(text, x, y, cap) {
        words.push({ text: String(text), x, y, cap, color: ctx.fillStyle })
      },
      clearRect() {
        words.length = 0
      },
    },
    { get: (t, k) => t[k] ?? (() => ctx) },
  )
  return { words, getContext: () => ctx }
}
globalThis.document = { createElement: paper }
const { transport } = await import('../src/stations/osaka/transport.ts')
const { midoLandingArt } = await import('../src/stations/osaka/midoLanding.ts')
const { midoBeltArt } = await import('../src/stations/osaka/midoBelts.ts')
const { wayfinding } = await import('../src/stations/osaka/wayfinding.ts')
const entrances = new Scene()
const refresh = [midoLandingArt(entrances), midoBeltArt(entrances), wayfinding(entrances)]
entrances.updateMatrixWorld(true)
const scene = new Scene()
const move = transport(scene)
delete globalThis.document
const island = (n) => scene.getObjectByName('island-' + n)
const base = (n) => platforms.find((p) => p.number === n)
function tick(n, time, x = n > 20 ? -173.6 : -54.56) {
  move(time, platformAt(base(n), x, 2.51))
  scene.updateMatrixWorld(true)
}
function screens(n) {
  const found = []
  island(n).traverseVisible((o) => {
    if (o.material?.name.startsWith('Platform display ')) found.push(o)
  })
  return found
}
const texts = (m) => m.material.map.image.words.map((w) => w.text)
const badge = (n, face) =>
  screens(n - (1 - (n % 2))).find((m) => m.material.name === 'Platform display ' + n + ' ' + face)

test('both faces of every departure casing are mounted, clear of pedestrian headroom and readable from their own side', () => {
  const matrix = new Matrix4()
  for (const p of platforms) {
    tick(p.number, 0)
    const boards = screens(p.number)
    const pairs = p.number === 1 || p.y === -12 ? 2 : 1
    assert.equal(boards.length, 2 * pairs, 'island ' + p.number)
    for (const m of boards) {
      assert.ok(m.count >= 4 && m.material.map.image.width >= 800)
      for (let i = 0; i < m.count; i++) {
        m.getMatrixAt(i, matrix)
        matrix.premultiply(m.matrixWorld)
        const center = new Vector3().setFromMatrixPosition(matrix)
        const down = matrix.elements[5] * 0.5
        assert.ok(center.y - down > p.y + 2.45 && center.y + down < p.y + 4.35)
        const dir = new Vector3(0, 0, 1).transformDirection(matrix)
        const eye = center.clone().addScaledVector(dir, 3.12)
        eye.y = p.y + 1.61
        assert.equal(
          walkY(eye.x, p.y, eye.z, 0.314),
          p.y,
          'no viewing space ' + [p.number, center.x, eye.x, eye.z],
        )
        const ray = new Raycaster(eye, center.clone().sub(eye).normalize(), 0, 4.65)
        const hit = ray.intersectObject(island(p.number))[0]
        if (p.y === 6 && center.x > 40) {
          for (const f of refresh) f({ x: eye.x, y: p.y, z: eye.z })
          const meshes = []
          entrances.traverseVisible((o) => {
            if (o.isMesh && !o.material.transparent) meshes.push(o)
          })
          const target = center.clone()
          for (const offset of [-0.73, 0, 0.73]) {
            target.y = center.y + down * offset
            const d = target.clone().sub(eye)
            const first = new Raycaster(eye, d.clone().normalize(), 0, d.length()).intersectObjects(
              meshes,
              false,
            )[0]
            assert.ok(
              !first,
              'eastern return blocks board ' +
                [p.number, center.x, center.z, first?.point.x, first?.point.y, first?.object.parent.name],
            )
          }
        }
        assert.equal(
          hit?.object.id,
          m.id,
          'occluded sign ' + [p.number, m.material.name, i, center.x, center.z, hit?.object?.material?.name],
        )
        assert.ok(m.material.toneMapped === false)
      }
    }
  }
})

test('paired boards show both actual trains, turn the arrows around and preserve the illuminated stop field', () => {
  for (const n of [3, 5, 7, 9]) {
    const t = tracks.find((t) => t.number === n)
    const time = t.firstDeparture - 5
    tick(n, time)
    for (const face of [-1, 1]) {
      const o = badge(n, face)
      assert.ok(o)
      if (n === 3 || n === 5) assert.ok(texts(o).includes('JR神戸線') && texts(o).includes('JR宝塚線'))
      const words = o.material.map.image.words
      const left = words.find((w) => w.text === String(face < 0 ? n + 1 : n))
      const right = words.find((w) => w.text === String(face < 0 ? n : n + 1))
      assert.ok(left && right && left.x < right.x)
      for (const track of [t, tracks.find((q) => q.number === n + 1)]) {
        assert.ok(texts(o).includes(clockText(trainState(track, time).departure)))
      }
      assert.ok(texts(o).some((t) => t === '停車中' || t === 'This Train'))
      assert.ok(texts(o).includes('←') && texts(o).includes('→'))
    }
    const version = badge(n, 1).material.map.version
    tick(n, time + 0.08)
    assert.equal(badge(n, 1).material.map.version, version, 'no per-frame redraw')
    tick(n, time + 5)
    assert.ok(badge(n, 1).material.map.version > version)
  }
})

test('Umekita boards cross-post the opposite local and integrate the digital time on the inner tracks', () => {
  for (const n of [21, 23]) {
    tick(n, 0)
    const local = n === 21 ? 22 : 23,
      airport = n === 21 ? 21 : 24
    for (const face of [-1, 1]) {
      const maps = screens(n)
      assert.equal(maps.length, 4)
      const board = (k) => maps.find((m) => m.material.name === 'Platform display ' + k + ' ' + face)
      const contents = texts(board(local))
      assert.ok(contents.includes(clockText(0)))
      assert.ok(contents.includes('白△3～8'))
      assert.ok(contents.includes(45 - local + '番のりば'))
      assert.ok(!texts(board(airport)).includes(45 - local + '番のりば'))
      assert.ok(texts(board(airport)).includes('はるか'))
      tick(n, 68)
      assert.ok(texts(board(local)).includes('Kyuhoji'))
      assert.ok(texts(board(local)).includes('Track ' + (45 - local)))
      assert.ok(texts(board(local)).includes(clockText(68)))
      tick(n, 0)
    }
  }
})

test('approach, departure and a language change are visible on separate Loop Line displays', () => {
  tick(1, 0)
  const a = badge(1, 1),
    b = badge(2, 1)
  assert.ok(a && b)
  assert.ok(texts(a).includes('○1～8'))
  assert.ok(texts(a).includes(tracks[0].destination) && texts(b).includes(tracks[1].destination))
  assert.ok(texts(b).includes('電車がまいります'))
  assert.ok(!texts(a).includes('停車中'))
  tick(1, 7)
  assert.ok(texts(a).includes(tracks[0].english) && texts(b).includes(tracks[1].english))
  assert.ok(texts(a).includes('Local') && texts(b).includes('Train Approaching'))
  tick(1, 20)
  assert.ok(texts(a).includes(clockText(trainState(tracks[0], 20).departure)))
})

test('the dedicated Thunderbird platform has a three-row departure panel and reserved-seat signs at the doors', () => {
  tick(11, 0)
  for (const d of [-1, 1]) {
    const map = badge(11, d)
    assert.ok(map)
    assert.equal(texts(map).filter((t) => t === 'サンダーバード').length, 3)
    const t = tracks.find((f) => f.number === 11)
    const numbers = new Set()
    scene.getObjectByName('track-11').traverseVisible((o) => {
      if (o.material?.name !== 'Thunderbird boarding') return
      for (const text of texts(o)) numbers.add(text)
    })
    assert.ok(numbers.has('グリーン車') && numbers.has('指定席'))
    for (let i = 1; i <= t.cars; i++) assert.ok(numbers.has(i + '号車'))
  }
})

test('green station clocks beside the elevated departure panels advance by station minute', () => {
  for (const n of [1, 3, 7]) {
    tick(n, 2)
    const clocks = []
    island(n).traverseVisible((m) => {
      if (m.material?.name === 'Platform clock') clocks.push(m)
    })
    assert.equal(clocks.length, 1)
    const dial = clocks[0].material.map
    const version = dial.version
    tick(n, 59)
    assert.equal(dial.version, version)
    tick(n, 60)
    assert.equal(dial.version, version + 1)
  }
})

test('boarding plates and rank markings use the same position on both local curving approaches', () => {
  for (const n of [22, 23]) {
    const t = tracks.find((r) => r.number === n)
    const group = scene.getObjectByName('track-' + n)
    const face = group.getObjectByName('Boarding positions')
    assert.ok(face)
    const words = face.material.map.image.words
    assert.ok(words.some((w) => w.text === '△'))
    assert.equal(face.geometry.index.count, 6 * 2 * t.cars)
    const { uv } = face.geometry.attributes
    for (let i = 0; i < t.cars; i++) {
      const u = (uv.getX(i * 8) + uv.getX(i * 8 + 1)) / 2
      const v = (uv.getY(i * 8) + uv.getY(i * 8 + 2)) / 2
      const card = Math.floor(u * 4) + Math.floor((1 - v) * 12) * 4
      assert.equal((card % 12) + 1, i + 3)
      assert.equal(Math.floor(card / 12), 2)
    }
  }
})

test('Thunderbird vestibules have one blue-lit reservation screen per real door and update at departure', () => {
  const t = tracks.find((t) => t.number === 11)
  tick(11, 11)
  const bank = scene.getObjectByName('track-11').getObjectByName('Boarding positions')
  assert.ok(bank)
  assert.equal(bank.geometry.index.count, 11 * 6)
  assert.ok(texts(bank).includes(clockText(t.firstDeparture)))
  const version = bank.material.map.version
  tick(11, 30)
  assert.ok(bank.material.map.version > version)
  assert.ok(texts(bank).includes(clockText(t.firstDeparture + t.period)))
  assert.ok(!texts(bank).includes(clockText(t.firstDeparture)))
})

test('exit arrows at the rail ends of each stair bank are tied into the overhead frame', () => {
  const points = []
  for (const r of ramps) {
    if (!r.platform || escalatorOf.has(r) || bankOf.has(r)) continue
    if (r.to.y === 6) points.push({ ...rampPoint(r, r.length + 1.22), y: 6 })
    if (r.from.y === -12 || r.from.y === 6) points.push({ ...rampPoint(r, -1.22), y: r.from.y })
  }
  for (const s of escalatorBanks) {
    const [x, z] = localPoint(s.x, s.z, s.yaw, 0, s.length + 0.67)
    points.push({ x, y: 6, z })
  }
  for (const b of midoBanks.filter((b) => b.ramps[0].to.y === 6)) {
    const r = b.ramps[0]
    points.push({ ...rampPoint(r, r.length + 0.989), y: 6 })
  }
  assert.ok(points.length > 36)
  for (const p of points) {
    for (const f of refresh) f(p)
    const meshes = []
    entrances.traverseVisible((o) => {
      if (o.isMesh) meshes.push(o)
    })
    const anchor = new Raycaster(new Vector3(p.x, p.y + 4.392, p.z), new Vector3(0, 1, 0), 0, 0.341)
    assert.ok(anchor.intersectObjects(meshes, false).length, 'missing upper bracket at ' + [p.x, p.y, p.z])
  }
})
