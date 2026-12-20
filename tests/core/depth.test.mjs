import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { clipReflection, walkCamera } from '../../src/core/depth.ts'
import { floorReflection } from '../../src/core/floorReflection.ts'
import { finishBoxFaces } from '../../src/core/faces.ts'

const unit = new T.BoxGeometry()
const matrix = (x, y, z, w, h, d) => new T.Matrix4().makeScale(w, h, d).setPosition(x, y, z)
const bounds = (m) =>
  new T.Box3(new T.Vector3(-0.5, -0.5, -0.5), new T.Vector3(0.5, 0.5, 0.5)).applyMatrix4(m)
const batch = (matrices, mat = new T.MeshStandardMaterial()) => ({
  matrices,
  mat,
  geo: unit,
  colors: matrices.map(() => new T.Color(0x998877)),
})

test('Duplicate instances are removed, but not distinct paints, glazing or neighbouring seams', () => {
  const a = matrix(0, 0, 0, 3, 3, 0.1)
  const b = matrix(3, 0, 0, 3, 3, 0.1)
  const pane = batch([a.clone()], new T.MeshStandardMaterial({ transparent: true }))
  const boxes = batch([a.clone(), a.clone(), b.clone()])
  finishBoxFaces([boxes, pane], unit)
  assert.deepEqual(boxes.matrices, [a, b])
  assert.equal(boxes.colors.length, 2)
  assert.deepEqual(pane.matrices, [a])
  const varied = batch([a.clone(), a.clone()])
  varied.colors[0].setHex(0x112233)
  finishBoxFaces([varied], unit)
  assert.equal(varied.matrices.length, 2)
  assert.notEqual(bounds(varied.matrices[0]).max.z, bounds(varied.matrices[1]).max.z)
})

test('Coplanar trim is separated in the local frame without extending any footprint', () => {
  const matrices = [
    matrix(0, 0, 0, 10, 5, 0.5),
    matrix(1, 0, 0.2, 4, 1, 0.1),
    matrix(1, 0, 0.24, 0.3, 0.2, 0.02),
  ]
  const before = matrices.map(bounds)
  const tilted = matrix(0, 0, 0.2, 3, 1, 0.1).premultiply(new T.Matrix4().makeRotationX(0.5))
  const original = tilted.clone()
  const groups = matrices.map((m) => batch([m]))
  finishBoxFaces([...groups, batch([tilted])], unit)
  const after = matrices.map(bounds)
  assert.ok(after[0].max.z < after[1].max.z && after[1].max.z < after[2].max.z)
  for (const [i, box] of after.entries()) {
    assert.ok(before[i].expandByScalar(1e-9).containsBox(box))
    assert.ok(Math.abs(before[i].min.z - box.min.z) < 1e-8)
  }
  assert.deepEqual(tilted, original)
})

test('Reversed float depth separates the former half-millimetre window conflict at 60 metres', () => {
  const camera = walkCamera(true)
  const z = (d) => Math.fround(new T.Vector3(0, 0, -d).applyMatrix4(camera.projectionMatrix).z)
  assert.equal(z(camera.near), 1)
  assert.ok(Math.abs(z(camera.far)) < 1e-10)
  assert.ok(z(60) > z(60.0005))
  assert.ok(camera.clone().reversedDepth)
  const normal = walkCamera(false)
  assert.ok(Math.abs(new T.Vector3(0, 0, -normal.near).applyMatrix4(normal.projectionMatrix).z + 1) < 1e-7)
})

test('Paving traces borrow resolved depth and follow the main eye and odd viewport sizes', () => {
  for (const reversed of [true, false]) {
    const camera = walkCamera(reversed)
    const hdr = new T.WebGLRenderTarget(1, 1, { depthTexture: new T.DepthTexture(1, 1) })
    const pass = floorReflection(camera, hdr)
    const { target, material } = pass
    const { source, depthMap, floorNormal, inverseLens } = material.uniforms
    assert.equal(source.value, hdr.texture)
    assert.equal(depthMap.value, hdr.depthTexture)
    assert.equal(target.depthBuffer, false)
    assert.ok(target.texture.generateMipmaps)
    assert.equal(target.texture.minFilter, T.LinearMipmapLinearFilter)
    pass.prepare()
    assert.deepEqual([target.width, target.height], [1, 1])
    hdr.setSize(2561, 1441)
    camera.aspect = hdr.width / hdr.height
    camera.updateProjectionMatrix()
    camera.position.set(4, 9, -106)
    camera.lookAt(0, 6, -95)
    camera.updateMatrixWorld()
    pass.prepare()
    assert.deepEqual([target.width, target.height], [1280, 720])
    assert.equal(inverseLens.value, camera.projectionMatrixInverse)
    const up = floorNormal.value.clone().transformDirection(camera.matrixWorld)
    assert.ok(up.distanceTo(new T.Vector3(0, 1, 0)) < 1e-6)
    const disposed = []
    for (const resource of [hdr, hdr.depthTexture, target, material])
      resource.addEventListener('dispose', () => disposed.push(resource))
    pass.dispose()
    assert.deepEqual(disposed, [material, target])
    hdr.dispose()
  }
})

test('Reflected depth clips the underside of the floor and the back of a cabin mirror', () => {
  for (const n of [new T.Vector3(0, 0, -1), new T.Vector3(0, 1, -1).normalize()]) {
    const cam = walkCamera(true)
    const plane = new T.Plane(n, -2)
    clipReflection(cam, plane)
    const z = (distance) => n.clone().multiplyScalar(distance).applyMatrix4(cam.projectionMatrix).z
    assert.ok(z(1.8) > 1)
    assert.ok(Math.abs(z(2) - 1) < 1e-7)
    assert.ok(z(3) > 0 && z(3) < 1)
    const p = new T.Vector3(1, 2, -8)
    assert.ok(
      p.clone().applyMatrix4(cam.projectionMatrix).applyMatrix4(cam.projectionMatrixInverse).distanceTo(p) <
        1e-7,
    )
  }
})
