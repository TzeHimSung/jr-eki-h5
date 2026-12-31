import test from 'node:test'
import assert from 'node:assert/strict'
import { Matrix4, Scene, Raycaster, Vector3 } from 'three'
import { localPoint, rampPoint } from '../../../src/core/world.ts'
import { escalatorBanks, escalatorOf } from '../../../src/stations/osaka/station/midoBeltsLayout.ts'
import { bankOf, midoBanks } from '../../../src/stations/osaka/station/midoLandingLayout.ts'
import { walkY, ramps } from '../../../src/stations/osaka/world.ts'
import {
  platforms,
  platformAt,
  platformFixtures,
  platformPosts,
  trackAt,
  doorCenters,
  tracks,
  clockText,
  stationSign,
  trainState,
  nextDepartures,
} from '../../../src/stations/osaka/rail/rail.ts'
import { platformRows } from '../../../src/stations/osaka/rail/platformDepartures.ts'

function paper() {
  const words = [],
    angles = []
  const ctx = new Proxy(
    {
      fillText(text, x, y, cap) {
        words.push({ text: String(text), x, y, cap, color: ctx.fillStyle })
      },
      clearRect() {
        words.length = 0
        angles.length = 0
      },
      rotate(angle) {
        angles.push(angle)
      },
    },
    { get: (t, k) => t[k] ?? (() => ctx) },
  )
  return { words, angles, getContext: () => ctx }
}
globalThis.document = { createElement: paper }
const { transport } = await import('../../../src/stations/osaka/rail/transport.ts')
const { midoLandingArt } = await import('../../../src/stations/osaka/station/midoLanding.ts')
const { midoBeltArt } = await import('../../../src/stations/osaka/station/midoBelts.ts')
const { wayfinding } = await import('../../../src/stations/osaka/signage/wayfinding.ts')
const entrances = new Scene()
const { umekitaLaboArt } = await import('../../../src/stations/osaka/station/umekitaLaboArt.ts')
const portal = umekitaLaboArt(entrances)
const refresh = [midoLandingArt(entrances), midoBeltArt(entrances), wayfinding(entrances), (p) => portal(0, p)]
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
        assert.equal(m.material.userData.reactive, 0.8)
      }
    }
  }
})

test('each departure cabinet has a pair of diagonal stays above its screen', () => {
  for (const p of platforms) {
    tick(p.number, 0)
    const stays = []
    const pose = new Matrix4()
    island(p.number).traverse(m => {
      if (!m.isInstancedMesh || m.geometry.parameters?.radialSegments !== 16) return
      for (let i = 0; i < m.count; i++) {
        m.getMatrixAt(i, pose)
        const axis = new Vector3().setFromMatrixColumn(pose, 1)
        if (axis.length() < 0.23 || Math.abs(axis.normalize().y - Math.SQRT1_2) > 1e-5) continue
        stays.push(new Vector3().setFromMatrixPosition(pose))
      }
    })
    for (const m of screens(p.number).filter(m => m.material.name.endsWith(' 1'))) {
      for (let i = 0; i < m.count; i++) {
        m.getMatrixAt(i, pose)
        const center = new Vector3().setFromMatrixPosition(pose)
        const width = new Vector3().setFromMatrixColumn(pose, 0)
        const side = width.clone().normalize()
        const normal = new Vector3(-side.z, 0, side.x)
        const offsets = stays.map(s => s.clone().sub(center))
          .filter(v => v.y > 0.55 && Math.abs(v.dot(normal)) < 0.32 && Math.abs(v.dot(side)) < width.length() / 2)
          .map(v => v.dot(side))
        assert.ok(offsets.some(v => v < 0) && offsets.some(v => v > 0), [m.material.name, i].join('/'))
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
      assert.ok(contents.includes(local === 22 ? '白△1～8' : '白△3～8'))
      assert.ok(contents.includes(45 - local + '番のりば'))
      assert.ok(!texts(board(airport)).includes(45 - local + '番のりば'))
      assert.ok(texts(board(airport)).some((s) => s.includes('はるか')))
      tick(n, 68)
      assert.ok(texts(board(local)).includes('Kyuhoji'))
      assert.ok(texts(board(local)).includes('Track ' + (45 - local)))
      assert.ok(texts(board(local)).includes(clockText(68)))
      tick(n, 0)
    }
  }
})

test('approach, departure and a language change are visible on separate Loop Line displays', () => {
  const approachT1 = tracks[0].firstDeparture - 43
  tick(1, approachT1)
  const a = badge(1, 1),
    b = badge(2, 1)
  assert.ok(a && b)
  assert.ok(texts(a).includes('電車がまいります'))
  assert.ok(texts(b).includes('○1～8'))
  assert.ok(texts(a).includes(platformRows(1, approachT1)[0].trip.destination))
  assert.ok(texts(b).includes(platformRows(2, approachT1)[0].trip.destination))
  assert.ok(!texts(a).includes('停車中'))
  const enTime = Math.floor(approachT1 / 10) * 10 + 7
  tick(1, enTime)
  assert.ok(texts(a).includes(platformRows(1, enTime)[0].trip.english))
  assert.ok(texts(b).includes(platformRows(2, enTime)[0].trip.english))
  assert.ok(texts(a).includes('Train Approaching') && texts(b).includes('Local'))
  const afterT1 = tracks[0].firstDeparture + 5
  tick(1, afterT1)
  assert.ok(texts(a).includes(clockText(trainState(tracks[0], afterT1).departure)))
})

test('the bridge hangs each Loop sign separately, with a fifth tube for the clock', () => {
  tick(1, 0, 1.5)
  for (const x of [-7.72, 1.5, 7.88]) {
    const f = platformAt(base(1), x)
    const plate = x === 1.5
    const axis = plate ? new Vector3(1, 0, 0) : new Vector3(0, 0, 1)
    axis.applyAxisAngle(new Vector3(0, 1, 0), f.yaw)
    const span = plate ? 1.2 : 3.02
    for (const h of [3.97, 4.52]) {
      const start = new Vector3(f.x, f.y + h, f.z).addScaledVector(axis, -span)
      const hits = new Raycaster(start, axis, 0, 2 * span).intersectObject(island(1))
      assert.equal(hits.length, plate ? 2 : 5, 'suspension at ' + [x, h])
    }
  }
})

test('both sides of the suspended Osaka sign and all Loop Line column signs face their next stop', () => {
  tick(1, 0, 1.5)
  const bridge = platformAt(base(1), 1.5)
  for (const f of [bridge, ...platformFixtures.filter((f) => f.number === 1)]) {
    for (const t of tracks.filter((t) => t.number <= 2)) {
      const point = (z, h) => {
        const [x, v] = localPoint(f.x, f.z, f.yaw, 0, -t.side * z)
        return new Vector3(x, f.y + h, v)
      }
      const eye = point(3.1, 1.61)
      const cast = (height) => {
        const ray = new Raycaster(
          eye,
          point(f === bridge ? 0.06 : 0.35, height)
            .sub(eye)
            .normalize(),
          0,
          4,
        )
        return ray.intersectObject(island(1))[0]?.object
      }
      const plate = cast(3)
      assert.ok(plate?.material.map?.image?.words, 'missing nameplate at ' + [f.x, t.number])
      assert.equal(cast(f === bridge ? 3.22 : 3.35), plate, 'strut through station name at ' + f.x)
      const words = plate.material.map.image.words
      const { english, right } = stationSign(t)
      const x = (word) => words.find((w) => w.text === word)?.x
      for (const word of ['大　阪', 'おおさか', 'Ōsaka', '阪', 'ふくしま', 'てんま', 'Fukushima', 'Temma'])
        assert.ok(x(word) > 0, 'missing ' + word + ' on platform ' + t.number)
      assert.equal(x(english) > x('大　阪'), right)
      assert.equal(x('Fukushima') < x('Temma'), t.number === 1)
    }
  }
})

test('Loop Line printed directions flank the correct five-row timetable on both approaches', () => {
  tick(1, 0)
  for (const face of [-1, 1]) {
    for (const t of tracks.filter((t) => t.number <= 2)) {
      const n = t.number
      const words = badge(n, face).material.map.image.words
      const at = (s) => words.find((w) => w.text === s)
      assert.ok(at(t.line + (n === 1 ? '（内回り）' : '（外回り）')))
      assert.equal(at(String(n)).x < at('O').x, t.side * face < 0)
      const rows = platformRows(n, 0)
      assert.equal(rows.length, 5)
      for (const r of rows) {
        assert.ok(words.some((w) => w.text === r.trip.destination), 'missing row dest ' + r.trip.destination)
        assert.ok(words.some((w) => w.text === clockText(r.departure)), 'missing row time ' + clockText(r.departure))
      }
      assert.ok(at('Boarding Position'))
      for (const code of 'PQRS') assert.equal(Boolean(at(code)), n === 1)
      for (const stop of ['ユニバーサルシティ', '奈良', '関西空港', '和歌山', 'Kansai-airport'])
        assert.equal(
          words.some((w) => w.text.includes(stop)),
          n === 1,
        )
    }
  }
})

test('on both sides of each Loop pillar the arrows follow the actual access stairs', () => {
  tick(1, 0)
  for (const post of platformPosts.filter((p) => p.number === 1)) {
    for (const side of [1, -1]) {
      const point = (v) => {
        const [x, z] = localPoint(post.x, post.z, post.yaw, 0, v * side)
        return new Vector3(x, post.y + 1.65, z)
      }
      const eye = point(1.12)
      const hit = new Raycaster(eye, point(0).sub(eye).normalize(), 0, 1.12).intersectObject(island(1))[0]
      assert.ok(hit?.object.material.map, 'missing pillar directions at ' + post.x)
      assert.ok(hit.distance >= 1.12 - 0.2475, 'outside the collision post')
      const words = hit.object.material.map.image.words
      const dirs = hit.object.material.userData.pillarDirs
      assert.ok(Array.isArray(dirs) && dirs.length >= 4, 'missing vector pillarDirs metadata')
      assert.equal(new Set(dirs.map((a) => a.jp)).size, dirs.length, 'only one arrow per exit')
      for (const [exit, candidates] of [
        ['連絡橋出口', [12.5, 45.6]],
        ['桜橋出口', [-83.8]],
        ['中央出口', [-49, -23]],
        ['21–24', [-174]],
      ]) {
        const x = candidates.reduce((a,b) => Math.abs(a - post.x) < Math.abs(b - post.x) ? a : b)
        const row = words.find((w) => w.text === exit)
        assert.ok(row, exit)
        const entry = dirs.find((d) => d.jp === exit || d.transferLabel === exit)
        assert.ok(entry, 'missing vector direction entry for ' + exit)
        assert.equal(entry.dir, side * (x - post.x) > 0 ? 'right' : 'left', [post.x, side, exit].join())
      }
    }
  }
})

test('Loop safety plates face passengers, stay on the fixed housings and clear each boarding aperture', () => {
  for (const t of tracks.slice(0, 2)) {
    const gate = scene.getObjectByName('track-' + t.number)
    for (const time of [0, t.firstDeparture + 25]) {
      tick(1, time, 0)
      // Distant train proxies have no pose while hidden.
      const visible = []
      gate.traverseVisible((o) => {
        if (o.isMesh) visible.push(o)
      })
      for (const x of doorCenters(t)) {
        for (const d of [1, -1]) {
          const mark = x + 1.53 * d
          const q = trackAt(t, mark, t.side * 2.65)
          const dir = new Vector3(0, 0, -t.side).applyAxisAngle(new Vector3(0, 1, 0), q.yaw)
          const hit = new Raycaster(new Vector3(q.x, t.y + 1.054, q.z), dir, 0, 1).intersectObjects(
            visible,
            false,
          )[0]
          assert.equal(hit?.object.material.name, 'Loop gate notice', [t.number, mark, time].join())
          assert.ok(hit.distance > 0.665 && hit.distance < 0.722)
        }
      }
    }
  }
})

test('the dedicated Thunderbird platform has a three-row departure panel and reserved-seat signs at the doors', () => {
  tick(11, 0)
  const upcoming = nextDepartures(11, 0, 3)
  assert.equal(upcoming.length, 3)
  for (const d of [-1, 1]) {
    const map = badge(11, d)
    assert.ok(map)
    for (const { trip } of upcoming) {
      assert.ok(texts(map).includes(trip.trainName), 'missing ' + trip.trainName)
    }
    assert.ok(texts(map).filter((s) => s.startsWith('サンダーバード')).length >= 2)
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
  for (const n of [1, 3, 5, 7, 9, 11]) {
    tick(n, 2)
    const clocks = []
    island(n).traverseVisible((m) => {
      if (m.material?.name === 'Platform clock') clocks.push(m)
    })
    assert.equal(clocks.length, 1, 'island ' + n)
    const dial = clocks[0].material.map
    const version = dial.version
    tick(n, 59)
    assert.equal(dial.version, version)
    tick(n, 60)
    assert.equal(dial.version, version + 1)
    if (n === 1) {
      // At 18:19 the short hand is already heading towards seven.
      const angles = dial.image.angles.slice(-2)
      for (const phase of [(6 * 60 + 19) / 720, 19 / 60])
        assert.ok(angles.some((a) => Math.abs(Math.cos(a - phase * Math.PI * 2) - 1) < 1e-10))
    }
  }
})

test('platforms 3-11 hang double-sided under-bridge station nameplates with track-accurate arrows', () => {
  for (const n of [3, 5, 7, 9, 11]) {
    tick(n, 0, 1.5)
    const bridge = platformAt(base(n), 1.5)
    const islandTracks = tracks.filter((t) => t.number === n || t.number === n + 1)
    const faces =
      islandTracks.length === 1
        ? [
            { track: islandTracks[0], side: -islandTracks[0].side, flip: false },
            { track: islandTracks[0], side: islandTracks[0].side, flip: true },
          ]
        : islandTracks.map((t) => ({ track: t, side: -t.side, flip: false }))
    for (const { track, side, flip } of faces) {
      const point = (z, h) => {
        const [x, v] = localPoint(bridge.x, bridge.z, bridge.yaw, 0, side * z)
        return new Vector3(x, bridge.y + h, v)
      }
      const eye = point(3.1, 1.61)
      const hit = new Raycaster(eye, point(0.06, 2.92).sub(eye).normalize(), 0, 4).intersectObject(island(n))[0]
      const plate = hit?.object
      assert.ok(plate?.material.map?.image?.words, 'missing bridge nameplate on island ' + [n, side])
      const words = plate.material.map.image.words
      const { english, right } = stationSign(track)
      const expectedRight = flip ? !right : right
      const x = (word) => words.find((w) => w.text === word)?.x
      for (const word of ['大　阪', 'おおさか', 'Ōsaka', '阪', english])
        assert.ok(x(word) > 0, 'missing ' + word + ' on bridge plate ' + [n, track.number, flip])
      assert.equal(x(english) > x('大　阪'), expectedRight, 'arrow side on ' + [n, track.number, flip])
    }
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
  const [first, second] = nextDepartures(11, 0, 2)
  tick(11, first.departure - 10)
  const bank = scene.getObjectByName('track-11').getObjectByName('Boarding positions')
  assert.ok(bank)
  assert.equal(bank.geometry.index.count, 11 * 6)
  assert.ok(texts(bank).includes(clockText(first.departure)))
  const version = bank.material.map.version
  tick(11, first.departure + 5)
  assert.ok(bank.material.map.version > version)
  assert.ok(texts(bank).includes(clockText(second.departure)))
  assert.ok(!texts(bank).includes(clockText(first.departure)))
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

test('Each fixed express screen points to the actual approaching door, not the nominal car index', async () => {
  const { formationDoors, jrTimetable, seatClass } = await import('../../../src/stations/osaka/rail/rail.ts')
  for (const n of [3,11,24]) {
    const t = tracks.find(t=>t.number === n)
    const seen = new Set()
    for (const trip of jrTimetable.get(n)) {
      const spec = trip.stock + ':' + trip.cars
      if (seen.has(spec)) continue
      seen.add(spec)
      tick(n===24 ? 23 : n,trip.relSec-9)
      const face = scene.getObjectByName('track-'+n).getObjectByName('Boarding positions')
      const words = face.material.map.image.words
      const live = formationDoors(t,trip)
      const topRows = words.filter((w)=>w.text==='先発')
      const fixed = doorCenters(t)
      assert.equal(topRows.length,fixed.length,spec)
      for (const [i,{x,y}] of topRows.entries()) {
        const nearest = live.reduce((a,b)=>Math.abs(a.s-fixed[i])<=Math.abs(b.s-fixed[i]) ? a : b)
        const delta = (nearest.s - fixed[i]) * t.side
        const cell = words.filter(w=>w.y===y && w.x>=x && w.x<x+590).map(w=>w.text)
        assert.ok(cell.includes(nearest.car+'号車'),[n,spec,i,cell].join('/'))
        const end = Math.abs(delta)<1 ? seatClass(trip.stock,nearest.car) :
          (delta>0 ? '→ ' : '← ')+Math.round(Math.abs(delta))+'m'
        assert.ok(cell.includes(end),[n,spec,i,end,cell].join('/'))
      }
    }
  }
})
