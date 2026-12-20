import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Group, Scene, CylinderGeometry, BoxGeometry, InstancedMesh, Matrix4, PlaneGeometry } from 'three'
import { visualProbe } from '../../tools/clearance.mjs'

test('Upper shop windows are inspected at the new public levels, not skipped above 5F', () => {
  const scene = new Scene(),
    post = new InstancedMesh(new BoxGeometry(0.37, 2.8, 0.64), undefined, 1)
  post.setMatrixAt(0, new Matrix4().makeTranslation(-36, 46.39, -84))
  scene.add(post)
  const probe = visualProbe(scene)
  probe.scan({ x: -36.19, y: 45, z: -84 }, { x: -35.88, y: 45, z: -84 }, 'upper')
  assert.equal(probe.hits.size, 1)
})

test('Clearance checks the tilted panel itself, not its enclosing city-aligned box', () => {
  const scene = new Scene()
  const glass = new InstancedMesh(new BoxGeometry(0.018, 2.7, 3.1), undefined, 1)
  const wing = new Group()
  wing.name = 'test wing'
  wing.rotation.y = Math.PI / 4
  wing.position.set(2, 6, -4)
  glass.setMatrixAt(0, new Matrix4().makeTranslation(0, 1.35, 0))
  wing.add(glass)
  scene.add(wing)
  const probe = visualProbe(scene)
  probe.scan({ x: 1.1, y: 6, z: -3.32 }, { x: 1.2, y: 6, z: -3.12 }, 'outside')
  assert.equal(probe.hits.size, 0)
  probe.scan({ x: 1.91, y: 6, z: -4 }, { x: 2.14, y: 6, z: -4 }, 'through')
  assert.equal(probe.hits.size, 1)
  assert.match([...probe.hits.values()][0], /test wing.*through/)
})

test('The survey checks open leaf positions as well as thin screens between route samples', () => {
  const scene = new Scene()
  const item = new InstancedMesh(new PlaneGeometry(2.6, 1.4), undefined, 1)
  item.setMatrixAt(0, new Matrix4().makeTranslation(0, 1.7, 0))
  const door = new Group()
  door.userData.slideOpenX = 3.4
  door.add(item)
  scene.add(door)
  const probe = visualProbe(scene)
  for (const x of [0, 3.4]) {
    probe.scan({ x, y: 0, z: -0.3 }, { x, y: 0, z: 0.201 }, 'glass')
    assert.equal(probe.hits.size, x ? 1 : 0)
  }
})

test('A cross-section culled on the mezzanine is still checked from the visible deck', () => {
  const scene = new Scene()
  const bed = new Group()
  bed.name = 'track-2'
  const edge = new InstancedMesh(new BoxGeometry(0.15, 3.4, 0.7), undefined, 1)
  edge.setMatrixAt(0, new Matrix4().makeTranslation(0, 5.54, 0))
  bed.add(edge)
  scene.add(bed)
  const probe = visualProbe(scene, (p) => {
    bed.visible = p.y > 3
  })
  for (const y of [3, 6]) {
    probe.scan({ x: -0.16, y, z: 0 }, { x: 0.2, y, z: 0 }, 'edge')
    assert.equal(probe.hits.size, y === 3 ? 0 : 1)
  }
})

test('Visibility on a sloped segment is sampled at contact, in both travel directions', () => {
  for (const [x, span] of [
    [0.35, 0.1],
    [0.08, 0.36],
  ]) {
    for (const reverse of [false, true]) {
      const scene = new Scene()
      const bed = new InstancedMesh(new BoxGeometry(span, 0.31, 0.7), undefined, 1)
      bed.setMatrixAt(0, new Matrix4().makeTranslation(x, 4.74, 0))
      scene.add(bed)
      const probe = visualProbe(scene, (p) => {
        bed.visible = p.y > 3
      })
      const a = { x: 0, y: 3, z: 0 },
        b = { x: 0.5, y: 3.25, z: 0 }
      probe.scan(...(reverse ? [b, a] : [a, b]), 'slope')
      assert.equal(probe.hits.size, 1, 'direction ' + reverse + ' at ' + x)
    }
  }
})

test('The free-walk grid checks thin partitions between samples and deduplicates overlapping sectors', async () => {
  const { gridClearance } = await import('../../tools/clearance.mjs')
  const scene = new Scene()
  const pane = new InstancedMesh(new PlaneGeometry(1.88, 2.09), undefined, 2)
  pane.setMatrixAt(0, new Matrix4().makeTranslation(0, 1.12, -0.273))
  pane.setMatrixAt(1, new Matrix4().makeRotationY(Math.PI / 2).setPosition(0.132, 1.12, 0))
  scene.add(pane)
  const probe = visualProbe(scene)
  const sector = { x0: -1.001, z0: -1.001, x1: 1.001, z1: 1.001, y: 0 }
  const world = {
    levels: [0],
    surfaces: [sector, sector],
    walkY: (x, y, z) => (x >= -1 && x <= 1 && z >= -1 && z <= 1 ? y : undefined),
  }
  const report = gridClearance(world, probe, 0.5)
  assert.equal(report[0].locations, 25)
  assert.equal(probe.hits.size, 2)
  const blocked = visualProbe(scene)
  gridClearance(
    {
      ...world,
      walkY: (x, y, z) => (Math.abs(x - 0.132) < 0.303 || Math.abs(z + 0.273) < 0.303 ? undefined : y),
    },
    blocked,
    0.5,
  )
  assert.equal(blocked.hits.size, 0)
})

test('Free exploration includes lateral paths up inclined treads, not just the centre line or flat floors', async () => {
  const { inclineClearance } = await import('../../tools/clearance.mjs')
  const scene = new Scene()
  const sign = new InstancedMesh(new BoxGeometry(0.12, 0.403, 0.311), undefined, 1)
  sign.setMatrixAt(0, new Matrix4().makeTranslation(2, 2.589, -0.734))
  scene.add(sign)
  const r = {
    from: { x: 0, z: 0, y: 0 },
    to: { x: 12, z: 0, y: 6 },
    w: 1.45,
    length: 12,
    dx: 1,
    dz: 0,
    moving: false,
  }
  const audit = visualProbe(scene)
  const { flights, locations } = inclineClearance({ ramps: [r], walkY: (x, y) => y }, audit)
  assert.equal(flights, 1)
  assert.ok(locations > 1200)
  assert.equal(audit.hits.size, 1)
})

test('The empty corner of a rounded pillar bounding box does not count as a solid screen', () => {
  const scene = new Scene()
  const post = new InstancedMesh(new CylinderGeometry(0.5, 0.5, 2, 24), undefined, 1)
  post.setMatrixAt(0, new Matrix4().makeTranslation(0, 1, 0))
  scene.add(post)
  const probe = visualProbe(scene)
  probe.scan({ x: 0.47, y: 0, z: 0.32 }, { x: 0.47, y: 0, z: 0.46 }, 'outside column')
  assert.equal(probe.hits.size, 0)
  probe.scan({ x: 0.47, y: 0, z: 0.27 }, { x: 0.47, y: 0, z: -0.21 }, 'across column')
  assert.equal(probe.hits.size, 1)
})

test('The margin sweep finds an overhanging timetable where the collision looks like a thin pole', async () => {
  const { marginClearance } = await import('../../tools/clearance.mjs')
  const scene = new Scene()
  const sign = new InstancedMesh(new BoxGeometry(0.88, 1, 0.1), undefined, 1)
  sign.setMatrixAt(0, new Matrix4().makeTranslation(0, 1.07, 0))
  scene.add(sign)
  const audit = visualProbe(scene)
  const pole = { x0: -0.08, z0: -0.079, x1: 0.08, z1: 0.08, y: 0 }
  const report = marginClearance({ walkY: () => 0 }, audit, [pole])
  assert.ok(report.locations > 12)
  assert.equal(audit.hits.size, 1)
})
