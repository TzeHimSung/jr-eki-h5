import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
const load = (name) => {
  const url = new URL('../public/' + name, import.meta.url)
  assert.ok(existsSync(url), name + ' must ship for offline use')
  return JSON.parse(readFileSync(url, 'utf8'))
}
test('Metric district contains detailed buildings and public streets in all four quadrants', () => {
  const { buildings, roads } = load('umeda.json')
  assert.ok(buildings.length > 80)
  assert.ok(roads.length > 100)
  for (const i of [-1, 1])
    for (const j of [-1, 1]) assert.ok(buildings.some(({ center: [x, z] }) => x * i > 70 && z * j > 70))
})
test('OSM footpaths expand the public scene to 500 metres', () => {
  const { paths } = load('walkways.json')
  assert.ok(paths.length > 50)
  const points = paths.flatMap((p) => p.points)
  for (const dir of [-1, 1]) for (const dim of [0, 1]) assert.ok(points.some((p) => p[dim] * dir > 410))
})
