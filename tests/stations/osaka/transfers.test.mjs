import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { localPoint } from '../../../src/core/world.ts'
import { makeGuide } from '../../../src/core/route.ts'
import * as w from '../../../src/stations/osaka/world.ts'
import { stations } from '../../../src/stations/osaka/districts/underground/undergroundLayout.ts'
const point = (id) => w.places.find((t) => t.id === id)
const guideFor = async (t) => {
  const guide = await makeGuide(w, async (name) => gunzipSync(readFileSync('public/stations/osaka/' + name)))
  t.after(guide.dispose)
  return guide
}

test('The public concourses preserve the actual entry, exit-only and opposing gates of five stations', () => {
  const names = (code) =>
    stations
      .filter((t) => t.code === code)
      .map((t) => t.exit)
      .sort()
  const get = (code, exit) => stations.find((t) => t.code === code && t.exit === exit)
  assert.deepEqual(names('M16'), ['中北西改札', '中北東改札', '中南改札', '北改札', '南改札'].sort())
  assert.deepEqual(names('T20'), ['北東改札', '北西改札', '中東改札', '中西改札', '南改札'].sort())
  assert.deepEqual(names('Y11'), ['中改札', '北改札', '南改札'].sort())
  assert.deepEqual(names('HS01'), ['西口', '東口', '百貨店口'].sort())
  assert.deepEqual(names('JR-H44'), ['東改札口', '西改札口'].sort())
  assert.equal(get('T20', '北西改札').mode, 'out')
  assert.equal(get('T20', '北東改札').mode, 'out')
  assert.equal(get('T20', '中東改札').mode, 'am')
  assert.equal(get('Y11', '北改札').mode, 'out')
  assert.equal(get('Y11', '中改札').mode, 'in')
  for (const s of stations) {
    assert.equal(s.y, s.code === 'HS01' && s.exit === '東口' ? -12 : -6)
    const at = (u, v) => localPoint(s.x, s.z, s.yaw, u, v)
    for (const u of [-2.2, -0.9, 0, 0.9, 2.2]) {
      const [x, z] = at(u, -0.4)
      assert.equal(w.walkY(x, s.y, z), undefined, s.code + s.exit + ' fare line')
      for (const v of [1.83, 2.51, 3.25]) {
        const [a, b] = at(u, v)
        assert.equal(w.walkY(a, s.y, b), s.y, s.code + s.exit + ' approach ' + [u, v])
      }
    }
  }
})

test('Both Hanshin B2 East Gate approaches are real stairs; the west pair is one floor higher', async (t) => {
  const guide = await guideFor(t)
  const east = point('hanshinEast')
  assert.equal(east.y, -12)
  assert.equal(point('hanshinStation').y, -6)
  assert.equal(point('hanshinWest')?.y, -6)
  const flights = w.ramps.filter((r) => r.from.y === -12 && r.from.x > 100 && r.from.z > 120)
  assert.equal(flights.length, 2)
  for (const id of ['hanshinStation', 'hanshinWest', 'hanshinStore', 'higashi', 'metroUmeda']) {
    for (const [a, b] of [
      [point(id), east],
      [east, point(id)],
    ]) {
      const path = guide(b)(a)
      assert.ok(path.length && !path.some(w.paid) && path.every((p) => p.y <= -6), a.id + ' > ' + b.id)
      assert.ok(path.some((p) => p.y < -8 && p.y > -11))
    }
  }
})

test('There is a public path up to each barrier on its own level, never through another operator', async (t) => {
  const guide = await guideFor(t)
  const goals = {
    M16: 'metroUmeda',
    T20: 'higashi',
    Y11: 'nishi',
    'JR-H44': 'kitashinchi',
    HS01: 'hanshinStation',
  }
  for (const s of stations) {
    const [x, z] = localPoint(s.x, s.z, s.yaw, 0, 3.02)
    // M16 North and the central hall are separated by paid station space.
    // Use its own forecourt; the B1 public detour is checked separately.
    const central = point(
      s.y === -12 ? 'hanshinEast' : s.code === 'M16' && s.exit === '北改札' ? 'metroNorth' : goals[s.code],
    )
    for (const [a, b] of [
      [central, { x, y: s.y, z }],
      [{ x, y: s.y, z }, central],
    ]) {
      const path = guide(b)(a)
      assert.ok(path.length && path.every((p) => p.y === s.y && !w.paid(p)), s.code + s.exit)
    }
  }
})

test('Ekimo tenants and the two northern chemists are aligned with their own 1F-below concourses', async () => {
  const { metroRows, ekimo } = await import('../../../src/stations/osaka/districts/underground/transferLayout.ts')
  assert.equal(ekimo.length, 12)
  for (const title of ['MUJI com', 'UNIQLO', 'JINS', 'karendo', 'オーエスドラッグ', 'ミスタードーナツ']) {
    assert.ok(
      ekimo.some(([t]) => t === title),
      title,
    )
  }
  for (const name of [
    'ココカラファイン梅田店',
    'ココカラファイン地下鉄梅田駅前店',
    'ミスターミニット',
    'エーワンベーカリー',
    'ハートアップ5mini',
  ]) {
    assert.ok(
      metroRows.some((r) => r.stores.some((t) => t[0] === name)),
      name,
    )
  }
  for (const r of metroRows) {
    const { x, y, z, yaw, site, length, stores } = r
    const [a, b] = localPoint(site.x, site.z, site.yaw, x, z)
    for (const [i, [name]] of stores.entries()) {
      const [X, Z] = localPoint(a, b, yaw + site.yaw, ((i + 0.5) / stores.length - 0.5) * length, 1.46)
      assert.equal(w.walkY(X, y, Z, 0.3), -6, name + ' ' + X + ',' + Z)
    }
  }
})

test('The M16 and T20 concourse displays match the 2026 media plans, including both sides', async () => {
  const { videoPiers } = await import('../../../src/stations/osaka/districts/underground/transferLayout.ts')
  const count = (s) => videoPiers.filter((p) => p.hall === s).length
  assert.equal(count('north'), 12)
  assert.equal(count('central'), 6)
  assert.equal(count('tanimachi'), 14)
  for (const { x, z } of videoPiers) assert.equal(w.walkY(x, -6, z), undefined)
})

test('M16 North reaches central Osaka via the actual Sanbangai and Whity B1 passages', async (t) => {
  const guide = await guideFor(t)
  const route = ['metroNorth', 'sanbangaiB1', 'petitChamp', 'whityNorth', 'metroUmeda', 'ekimo', 'metroSouth']
  for (const id of route) assert.ok(point(id), id)
  for (let i = 1; i < route.length; i++)
    for (const dir of [1, -1]) {
      const from = point(route[dir === 1 ? i - 1 : i]),
        to = point(route[dir === 1 ? i : i - 1])
      const path = guide(to)(from)
      assert.ok(path.length && path.every((q) => q.y === -6 && !w.paid(q)), from.id + ' > ' + to.id)
    }
  for (const y of [-27.6, 0, 6, 62.8, 99.2]) {
    assert.equal(w.walkY(177.34 - (y - 26.36) * 0.2746, -6, y), undefined, 'no shortcut through M16 at ' + y)
  }
})

test('New connectors meet the mapped live station exits, never the two closed Higashi-Umeda entrances', () => {
  const { walkways } = JSON.parse(readFileSync('public/stations/osaka/street.json', 'utf8'))
  for (const ref of ['5-38', 'D-57', 'D-58', 'D-51', 'F-34', '9', '11-4', '11-21', '11-23']) {
    const target = walkways.find((a) => a.type === 'subway_entrance' && a.ref === ref)
    assert.ok(target, ref)
    const r = w.ramps.find(
      (f) => f.from.y === -6 && f.to.y === 0 && Math.hypot(f.to.x - target.x, f.to.z - target.z) < 0.38,
    )
    assert.ok(r, 'no flight to ' + ref)
    assert.ok(r.length > 8 && r.length < 21)
  }
  for (const [x, z] of [
    [132.3, -64],
    [139.8, -76.3],
  ]) {
    assert.ok(w.ramps.some((r) => r.from.y === -6 && Math.hypot(r.to.x - x, r.to.z - z) < 0.35))
  }
  for (const q of walkways.filter((q) => q.type === 'subway_entrance' && ['H-80', 'H-82'].includes(q.ref))) {
    assert.ok(!w.ramps.some((r) => Math.hypot(r.to.x - q.x, r.to.z - q.z) < 5))
  }
})

test('Acute corridor joins do not hide off-pavement steps between Detour samples', async (t) => {
  const guide = await guideFor(t)
  assert.equal(w.walkY(146.847, -6, 361.584), -6, 'junction between w1338274267 and w1304369403')
  for (const [from, to] of [
    ['centralGate', 'oishii'],
    ['umekitaCellar', 'hepFive'],
    ['ekimae1', 'marubiru'],
    ['ekimae2', 'southTerrace'],
    ['ekimae3', 'izumi'],
    ['higashiSouth', 'atriumPlaza'],
  ]) {
    const path = guide(point(to))(point(from))
    assert.ok(path.length)
    let y = point(from).y
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1],
        b = path[i]
      for (let j = 1; j <= 15; j++) {
        const x = a.x + ((b.x - a.x) * j) / 15,
          z = a.z + ((b.z - a.z) * j) / 15
        y = w.walkY(x, y, z)
        assert.ok(y !== undefined, from + ' > ' + to + ' ' + [x, z])
      }
    }
  }
})

test('Cash machines, small repairs and ticket resale have their own fittings, not JR station counters', async () => {
  const { metroRows } = await import('../../../src/stations/osaka/districts/underground/transferLayout.ts')
  const entries = metroRows.flatMap((r) => r.stores)
  for (const [shop, kind] of [
    ['三井住友銀行  ATM', 'atm'],
    ['ミスターミニット', 'repair'],
    ['J・マーケット', 'exchange'],
    ['オーエスドラッグ', 'pharmacy'],
    ['ミスタードーナツ', 'donut'],
  ]) {
    assert.equal(entries.find((t) => t[0] === shop)?.[1], kind)
  }
})

test('Closed Higashi-Umeda exits have physical panels and a clear public route beside them', async () => {
  const { t20 } = await import('../../../src/stations/osaka/districts/underground/transferLayout.ts')
  for (const v of [6.44, 17.11]) {
    const [x, z] = localPoint(t20.x, t20.z, t20.yaw, 8.28, v)
    assert.equal(w.walkY(x, -6, z, 0.18), undefined, 'closed exit')
    const [a, b] = localPoint(t20.x, t20.z, t20.yaw, 5.18, v)
    assert.equal(w.walkY(a, -6, b, 0.41), -6)
  }
})

test('Hanshin station stores and the two levels of public fixtures are not mixed with the B1 department store', async (t) => {
  const { transferShops, juice, stationLockers, lanterns } = await import(
    '../../../src/stations/osaka/districts/underground/transferLayout.ts'
  )
  for (const [name, y] of [
    ['ミスタードーナツ', -6],
    ['ココカラファイン', -6],
    ['ドトールコーヒー', -6],
    ['ミンガス', -6],
    ['LAWSON', -12],
    ['7-ELEVEN Heart-in', -6],
  ]) {
    assert.ok(
      transferShops.some((s) => s.y === y && s.stores.some((l) => l[0] === name)),
      name,
    )
  }
  const counter = point('mixJuice')
  assert.equal(counter?.y, -12)
  const guide = await guideFor(t)
  const route = guide(counter)(point('hanshinEast'))
  assert.ok(route.length && route.every((p) => p.y === -12 && !w.paid(p)))
  assert.equal(w.walkY(juice.x, -12, juice.z), undefined)
  for (const [x, z] of lanterns) assert.equal(w.walkY(x, -12, z), undefined)
  assert.ok(stationLockers.length > 5)
  for (const { x, y, z, yaw } of stationLockers) {
    assert.equal(w.walkY(x, y, z, 0.3), undefined)
    const [u, v] = localPoint(x, z, yaw, 0, 1.36)
    assert.equal(w.walkY(u, y, v, 0.3), y, 'locker frontage at ' + [x, z])
  }
})
