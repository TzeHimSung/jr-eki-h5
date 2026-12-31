import * as spatial from '../../../src/core/world.ts'
test('Indexed paving includes outer edges, excludes holes, and agrees with winding at band boundaries', () => {
  const rings = [
    [
      [0, 0],
      [21.1, 0],
      [16.2, 18],
      [6, 21],
      [0, 0],
    ],
    [
      [5, 4],
      [10, 9],
      [5, 7],
      [5, 4],
    ],
  ]
  const covers = spatial.pavingIndex(rings)
  for (let i = -1; i < 97; i++)
    for (let j = -1; j < 121; j++) {
      const x = i / 4,
        z = j / 5
      assert.equal(covers(x, z), spatial.inRing(rings[0], x, z) && !spatial.inRing(rings[1], x, z))
    }
})
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import * as geometry from '../../../src/core/world.ts'
test('Angled buildings and station edges block their real footprint, not the enclosing box', () => {
  const region = {
    x0: 0,
    x1: 10,
    z0: 0,
    z1: 10,
    y: 0,
    ring: [
      [0, 0],
      [0, 10],
      [10, 0],
    ],
  }
  assert.equal(geometry.contains?.(region, 2, 2), true)
  assert.equal(geometry.contains(region, 9, 9), false)
  assert.equal(geometry.contains(region, 5.1, 5.1, 0.2), true)
  assert.equal(geometry.contains(region, 5.3, 5.3, 0.2), false)
})
const load = (name) => {
  const url = new URL('../../../public/stations/osaka/' + name, import.meta.url)
  assert.ok(existsSync(url), name + ' must ship for offline use')
  return JSON.parse(readFileSync(url, 'utf8'))
}
test('Metric district contains detailed buildings and public streets in all four quadrants', () => {
  const { buildings, roads } = load('city.json')
  assert.ok(buildings.length > 80)
  assert.ok(roads.length > 100)
  for (const i of [-1, 1])
    for (const j of [-1, 1]) assert.ok(buildings.some(({ center: [x, z] }) => x * i > 70 && z * j > 70))
})
test('OSM footpaths expand the public scene to 500 metres', () => {
  const { paths } = load('walkways.json')
  assert.ok(paths.length > 1200)
  const points = paths.flatMap((p) => p.points)
  for (const dir of [-1, 1]) for (const dim of [0, 1]) assert.ok(points.some((p) => p[dim] * dir > 410))
})
test('City export preserves the Sky Building cutouts and its mapped surfaces', () => {
  const { buildings } = load('city.json')
  const sky = buildings.find((b) => b.id === 'bldg_9dcffdb5-9431-4650-951e-7f7c715e28a9')
  assert.ok(sky, 'Sky Building source ID')
  assert.ok(Object.values(sky.holes).flat().length >= 33)
  assert.ok(Object.keys(sky.uv).length > 500)
  assert.ok(Math.max(...sky.faces.flat().map((p) => p[1])) > 170)
  assert.equal(new Set(buildings.map((b) => b.id)).size, buildings.length)
  const mapped = buildings.filter((b) => b.texture)
  assert.ok(mapped.length >= 21)
  const city = new URL('../../../public/stations/osaka/city/', import.meta.url)
  for (const b of mapped) {
    const ktx2 = b.texture.replace(/\.(?:jpe?g|png)$/i, '.ktx2')
    assert.ok(existsSync(new URL(ktx2, city)) || existsSync(new URL(b.texture, city)), b.texture)
    for (const [i, uv] of Object.entries(b.uv)) {
      assert.equal(uv.length, 2 * (b.faces[i].length + (b.holes?.[i] ?? []).flat().length))
      assert.ok(uv.every(Number.isFinite))
    }
  }
})
test('The street source retains level, entrance and signal features beyond the original disk', () => {
  const { street, walkways, shops } = load('street.json')
  assert.ok(street.length > 50)
  assert.ok(walkways.some((s) => s.type === 'crossing'))
  assert.ok(walkways.some((s) => s.type === 'elevator'))
  assert.ok(walkways.some((s) => s.type === 'entrance'))
  assert.ok(walkways.some((s) => s.type === 'traffic_signals'))
  assert.ok(shops.filter((s) => s.level != null && s.name).length > 300)
  const { landscape } = load('street.json')
  for (const id of ['w1147393995', 'w1147393981', 'w385292810', 'w1576682310', 'w1576682327'])
    assert.ok(
      landscape?.some((a) => a.id === id && a.points.length > 4),
      id,
    )
  const { paths } = load('walkways.json')
  const all = paths.flatMap((p) => p.points)
  for (const [x, z] of [
    [-264, -540],
    [505, -257],
    [527, -340],
    [-423, 180],
  ]) {
    assert.ok(
      all.some(([u, v]) => Math.hypot(x - u, z - v) < 40),
      [x, z].join(','),
    )
  }
})
test('Triangulated city walls retain real courtyard holes, elevations and atlas coordinates', async () => {
  const { triangulate } = await import('../../../src/stations/osaka/city/cityProfile.ts')
  const { points, indices } = triangulate(
    [
      [0, 0, 0],
      [4, 0, 0],
      [4, 4, 0],
      [0, 4, 0],
    ],
    [
      [
        [1, 1, 0],
        [1, 3, 0],
        [3, 3, 0],
        [3, 1, 0],
      ],
    ],
    [0, 0, 1, 0, 1, 1, 0, 1, 0.25, 0.25, 0.25, 0.75, 0.75, 0.75, 0.75, 0.25],
  )
  let area = 0
  for (let i = 0; i < indices.length; i += 3) {
    const [a, b, c] = indices.slice(i, i + 3).map((i) => points[i])
    area += Math.abs((a.x - c.x) * (b.y - c.y) - (b.x - c.x) * (a.y - c.y)) / 2
  }
  assert.equal(area, 12)
  assert.ok(points.every((p) => p.u === p.x / 4 && p.v === p.y / 4))
  const clipped = triangulate(
    [
      [0, 0, 0],
      [4, 0, 0],
      [4, 4, 0],
      [0, 4, 0],
    ],
    [],
    [0, 0, 1, 0, 1, 1, 0, 1],
    2,
  )
  assert.equal(Math.min(...clipped.points.map((p) => p.y)), 2)
  assert.ok(clipped.points.every((p) => p.v === p.y / 4))
})

test('Atlas coordinates never double as distance along an oblique facade, even after cutting its base', async () => {
  const { triangulate } = await import('../../../src/stations/osaka/city/cityProfile.ts')
  // This edge is perpendicular to the old fixed projection (0.9,0.43).
  const edge = [
    [8, 0, 11],
    [12.3, 0, 2],
    [12.3, 12, 2],
    [8, 12, 11],
  ]
  const tex = [0.1, 0.31, 0.1, 0.29, 0.4, 0.29, 0.4, 0.31]
  for (const [polygon, uv] of [
    [edge, tex],
    [edge.slice().reverse(), undefined],
  ]) {
    const { points, flat } = triangulate(polygon, [], uv, 4)
    assert.ok(!flat)
    assert.ok(points.every((p) => Number.isFinite(p.distance)))
    assert.ok(
      Math.abs(
        Math.max(...points.map((p) => p.distance)) -
          Math.min(...points.map((p) => p.distance)) -
          Math.hypot(4.3, 9),
      ) < 1e-5,
    )
    if (uv)
      for (const p of points) {
        assert.ok(Math.abs(p.u - (0.1 + p.y * 0.025)) < 1e-6)
        assert.ok(Math.abs(p.v - (0.29 + ((p.z - 2) * 0.02) / 9)) < 1e-6)
      }
  }
})

test('Connected towers share survey IDs, not one building-wide facade or apartment occupancy grid', async () => {
  const { frontage, styles } = await import('../../../src/stations/osaka/city/cityProfile.ts')
  const towers = load('city.json').buildings
  function kinds(id) {
    const { faces } = towers.find((t) => t.id.startsWith('bldg_' + id))
    return new Set(
      faces
        .filter((f) => Math.max(...f.map((p) => p[1])) - Math.min(...f.map((p) => p[1])) > 30)
        .map((f) =>
          frontage(
            id,
            Math.max(...f.map((p) => p[1])),
            f.reduce((s, p) => s + p[2] / f.length, 0),
          ),
        ),
    )
  }
  assert.ok(
    kinds('99632e72').has(styles.RIBBED) && kinds('99632e72').has(styles.OFFICE),
    'Grand Front B and C',
  )
  assert.ok(
    kinds('2ed9445d').has(styles.HOTEL) && kinds('2ed9445d').has(styles.OFFICE),
    'Grand Green South and Gate',
  )
  assert.ok(kinds('f0c33738').has(styles.PARK))
  assert.ok(kinds('9dcffdb5').has(styles.SKY))
  assert.equal(frontage('8fc8508b', 113, 91), styles.LEGACY)
  assert.equal(frontage('not-known', 12, 0), styles.STREET)
})

test('Completed North Residence replaces the short survey tower but retains its collision footprint', async () => {
  const { surveyExterior, podiumHeight } = await import('../../../src/stations/osaka/city/cityProfile.ts')
  const { buildings } = load('city.json')
  const single = (id) => buildings.find((b) => b.id.startsWith('bldg_' + id))
  assert.equal(podiumHeight(single('8b67f865')), 0)
  assert.equal(surveyExterior(single('8b67f865')), false)
  assert.equal(surveyExterior(single('9ac475c9')), false)
  assert.equal(surveyExterior(single('947f6fc4')), true)
  assert.equal(surveyExterior(single('9dcffdb5')), true)
})
