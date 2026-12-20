import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as T from 'three'
import { inRing } from '../../../src/core/world.ts'
import { wallRuns } from '../../../src/kit/floorplan.ts'
import { walkY } from '../../../src/stations/osaka/world.ts'

const ctx = new Proxy({}, { get: () => () => ctx })
globalThis.document = { createElement: () => ({ getContext: () => ctx }) }

async function towers() {
  const { residences, southWorks } = await import('../../../src/stations/osaka/city/residences.ts')
  const scene = new T.Scene(),
    tick = residences(scene)
  scene.updateMatrixWorld(true)
  const find = (name) => scene.children.find((g) => g.name.includes(name))
  return { scene, tick, southWorks, north: find('NORTH RESIDENCE'), south: find('SOUTH RESIDENCE') }
}

function checkWalls(object, ring, y, glazed = false) {
  wallRuns(ring, (x, z, yaw, len, i) => {
    if (len < 1.5) return
    const out = new T.Vector3(Math.sin(yaw), 0, Math.cos(yaw))
    const from = new T.Vector3(x + 0.19 * out.z, y, z - 0.19 * out.x).addScaledVector(out, 4)
    const hits = new T.Raycaster(from, out.negate(), 0, 4.1).intersectObject(object)
    const skin = hits.filter((hit) => Math.abs(hit.distance - 4) < 0.1)
    assert.ok(skin.length, 'missing wall at edge ' + i + ', y=' + y)
    if (glazed)
      assert.ok(
        skin.every((hit) => hit.object.material.map),
        'opaque duplicate behind glazing at edge ' + i,
      )
  })
}

test('The completed North Residence keeps both PLATEAU rings, not the 2025 stub height', async () => {
  const { north } = await towers()
  const { buildings } = JSON.parse(readFileSync('public/stations/osaka/city.json'))
  const survey = buildings.find((b) => b.id.startsWith('bldg_8b67f865'))
  const shaft = survey.faces.find((f) => f.every((p) => p[1] === 102.71))
  checkWalls(north, survey.footprint, 2.1)
  checkWalls(
    north,
    shaft.map(([x, , z]) => [x, z]),
    139,
    true,
  )
  const bounds = new T.Box3().setFromObject(north)
  assert.ok(bounds.min.y <= 0 && bounds.min.y > -0.4)
  assert.ok(Math.abs(bounds.max.y - 172.55) < 0.01, bounds.max.y)
  assert.equal(walkY(12, 0, -558), undefined)
  assert.equal(walkY(-22, 0, -540), 0)
})

test('South construction stays inside the works parcel and off the public approaches', async () => {
  const { south, southWorks } = await towers()
  const parcel = JSON.parse(readFileSync('public/stations/osaka/street.json')).landscape.find((a) => a.id === 'w1313661164')
  checkWalls(south, southWorks, 1.4)
  for (let x = -500; x < -380; x++)
    for (let z = -190; z < -80; z++) {
      if (!inRing(southWorks, x, z)) continue
      assert.ok(inRing(parcel.points, x, z))
      assert.equal(walkY(x, 0, z), undefined)
      assert.equal(walkY(x, 6, z), undefined)
    }
  for (const [x, z] of [
    [-425, -94.7],
    [-401.5, -140],
    [-421, -164],
    [-461, -85],
  ]) {
    assert.equal(walkY(x, 0, z), 0)
    assert.ok(!inRing(southWorks, x, z))
  }
  const bounds = new T.Box3().setFromObject(south)
  const roof = new T.Raycaster(new T.Vector3(-442, 210, -135), new T.Vector3(0, -1, 0)).intersectObject(
    south,
  )[0]
  assert.ok(bounds.min.y <= 0 && bounds.min.y > -0.4)
  assert.ok(roof.point.y > 90 && roof.point.y < 140, 'unfinished deck, not the future 184 m tower')
  assert.ok(bounds.max.y > roof.point.y + 20 && bounds.max.y < 184, 'cranes above the screened deck')
  for (const [x, z] of [
    [0, 34],
    [9, -13],
  ]) {
    const origin = south.localToWorld(new T.Vector3(x, 200, z))
    const hit = new T.Raycaster(origin, new T.Vector3(0, -1, 0)).intersectObject(south)[0]
    assert.ok(hit?.point.y > roof.point.y + 3, 'missing tower crane at ' + x + ',' + z)
  }
})

test('Both public faces of the works have a protective skin below the glazed levels', async () => {
  const { south } = await towers()
  for (const [x, z, dx, dz] of [
    [-9, -28, 0, 1],
    [30, 16, -1, 0],
  ]) {
    const dir = new T.Vector3(dx, 0, dz).transformDirection(south.matrixWorld)
    for (const y of [8, 56, 112]) {
      const eye = south.localToWorld(new T.Vector3(x, y, z))
      const hits = new T.Raycaster(eye, dir, 0, 8).intersectObject(south)
      assert.ok(
        hits.some((hit) => hit.object.material.map),
        'missing skin at ' + [x, y, z],
      )
    }
  }
})

test('Both skylines are instanced, visible from the station and culled below grade or far away', async () => {
  const { scene, tick, north, south } = await towers()
  tick({ x: 0, y: 18, z: 8 })
  assert.ok(north.visible && south.visible)
  let calls = 0
  scene.traverseVisible((o) => {
    if (!o.isMesh) return
    assert.ok(o.isInstancedMesh)
    calls++
  })
  assert.ok(calls > 0 && calls <= 30, calls)
  for (const p of [
    { x: -180, y: -6, z: -170 },
    { x: 600, y: 0, z: 570 },
  ]) {
    tick(p)
    assert.ok(!north.visible && !south.visible)
  }
})
