import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { NodeIO } from '@gltf-transform/core'

test('The foreground planting kit ships with four real alpha-cutout meshes', async () => {
  assert.ok(existsSync('public/shared/models/shrubs.glb'))
  const doc = await new NodeIO().read('public/shared/models/shrubs.glb')
  assert.equal(doc.getRoot().listMeshes().length, 4)
  assert.equal(doc.getRoot().listMaterials()[0].getAlphaMode(), 'MASK')
})

test('Street props ship locally in metre units, with physically modelled fronts and colour', async () => {
  const path = 'public/shared/models/fixtures.glb'
  assert.ok(existsSync(path))
  const doc = await new NodeIO().read(path)
  for (const [name, height] of [
    ['Vending', 1.85],
    ['Lockers', 2.1],
    ['Taxi', 1.65],
    ['Bus', 3.2],
    ['LowFloor', 3.2],
    ['Coach', 3.64],
    ['Wagon', 1.82],
    ['Compact', 1.61],
    ['Minivan', 1.94],
  ]) {
    const item = doc
      .getRoot()
      .listNodes()
      .find((n) => n.getName() === name)
    assert.ok(item, name)
    const primitive = item.getMesh().listPrimitives()[0]
    assert.ok(primitive.getAttribute('COLOR_0'), name)
    const pos = primitive.getAttribute('POSITION')
    assert.ok(pos.getCount() > 300, name)
    assert.ok(Math.abs(pos.getMax([])[1] - height) < 0.25, name)
  }
})
