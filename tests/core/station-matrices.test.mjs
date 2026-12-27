import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { prepareStationMatrices, detailVisibility } from '../../src/core/stationMatrices.ts'

function fixture() {
  const scene = new T.Scene(),
    parent = new T.Group()
  const mesh = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshStandardMaterial(), 1)
  parent.add(mesh)
  scene.add(parent)
  scene.updateMatrixWorld(true)
  return { scene, parent, mesh }
}

test('Hidden branches catch up on their first visible frame, including moving parents', () => {
  const { scene, parent, mesh } = fixture()
  prepareStationMatrices(scene)
  const before = mesh.matrixWorld.clone()
  parent.visible = false
  parent.position.set(5, 6, -9)
  parent.rotation.y = 1.35
  scene.updateMatrixWorld()
  assert.ok(mesh.matrixWorld.equals(before))
  parent.visible = true
  scene.updateMatrixWorld()
  assert.ok(mesh.matrixWorld.equals(parent.matrixWorld))
  assert.ok(!mesh.matrixWorld.equals(before))
  parent.scale.set(2, 3, 4)
  scene.updateMatrixWorld()
  assert.ok(mesh.matrixWorld.equals(parent.matrixWorld))
})

test('Identity batches skip composition but retain normal updates after local animation or new children', () => {
  for (const change of ['translation', 'rotation', 'scale', 'child', 'manual']) {
    const { scene, mesh, parent } = fixture()
    prepareStationMatrices(scene)
    parent.position.z = -6
    const original = mesh.updateMatrix
    let count = 0
    mesh.updateMatrix = function () {
      count++
      original.call(this)
    }
    scene.updateMatrixWorld()
    assert.equal(count, 0)
    if (change === 'translation') mesh.position.x = 3
    if (change === 'rotation') mesh.rotation.y = 1
    if (change === 'scale') mesh.scale.set(2, 1, 1)
    if (change === 'child') mesh.add(new T.Group())
    if (change === 'manual') {
      mesh.matrixAutoUpdate = false
      mesh.matrix.makeTranslation(4, 5, 6)
      mesh.matrixWorldNeedsUpdate = true
    }
    scene.updateMatrixWorld()
    const local =
      change === 'manual' ? mesh.matrix : new T.Matrix4().compose(mesh.position, mesh.quaternion, mesh.scale)
    assert.ok(mesh.matrixWorld.equals(new T.Matrix4().multiplyMatrices(parent.matrixWorld, local)), change)
    if (change === 'child') assert.ok(mesh.children[0].matrixWorld.equals(mesh.matrixWorld))
    assert.equal(mesh.updateMatrixWorld, T.Object3D.prototype.updateMatrixWorld)
  }
})

test('Custom update methods and pre-transformed instances are preserved', () => {
  const { scene, mesh, parent } = fixture()
  const custom = (parent.updateMatrixWorld = function (force) {
    T.Group.prototype.updateMatrixWorld.call(this, force)
  })
  mesh.position.y = 5
  scene.updateMatrixWorld(true)
  prepareStationMatrices(scene)
  assert.equal(parent.updateMatrixWorld, custom)
  assert.equal(mesh.updateMatrixWorld, T.Object3D.prototype.updateMatrixWorld)
})

test('Detail range uses original sphere, follows moving groups and allows local animation', () => {
  const { scene, parent, mesh } = fixture()
  mesh.computeBoundingSphere()
  mesh.userData.drawDistance = 10
  prepareStationMatrices(scene)
  const check = detailVisibility([mesh])
  const p = new T.Vector3()
  check(p.set(10 + mesh.boundingSphere.radius, 0, 0))
  assert.equal(mesh.visible, false)
  check(p.set(10, 0, 0))
  assert.equal(mesh.visible, true)
  parent.position.x = 24
  scene.updateMatrixWorld()
  check(p)
  assert.equal(mesh.visible, false)
  check(p.set(23, 0, 0))
  assert.equal(mesh.visible, true)
  mesh.position.x = 20
  scene.updateMatrixWorld()
  check(p)
  assert.equal(mesh.visible, false)
})
