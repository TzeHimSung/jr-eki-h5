import test from 'node:test'
import assert from 'node:assert/strict'
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { MeshoptDecoder } from 'meshoptimizer'
import { BufferGeometry, Float32BufferAttribute, Matrix4, Vector3 } from 'three'
import { tailorBody } from '../../src/core/wardrobe.ts'

test('Winter cuts stay on the garment islands of all six decoded models', async () => {
  await MeshoptDecoder.ready
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
    .registerDependencies({ 'meshopt.decoder': MeshoptDecoder })
  const hem = {}
  for (const name of ['traveller', 'office', 'tailored', 'commuter', 'visitor', 'pedestrian']) {
    const doc = await io.read('public/shared/models/' + name + '.glb')
    const node = doc.getRoot().listNodes().find(n => n.getMesh())
    const toBody = new Matrix4().fromArray(node.getWorldMatrix())
    const mesh = node.getMesh().listPrimitives()[0]
    const points = mesh.getAttribute('POSITION'), uv = mesh.getAttribute('TEXCOORD_0')
    const count = points.getCount()
    const geo = new BufferGeometry()
    const p = new Float32BufferAttribute(new Float32Array(count * 3), 3)
    const tex = new Float32BufferAttribute(new Float32Array(count * 2), 2)
    for (let i = 0; i < count; i++) {
      const v = new Vector3().fromArray(points.getElement(i, [])).applyMatrix4(toBody)
      p.setXYZ(i, v.x, v.y, v.z)
      tex.setXY(i, ...uv.getElement(i, []))
    }
    geo.setAttribute('position', p).setAttribute('uv', tex)
    const before = p.clone()
    tailorBody(name, geo)
    const panel = geo.getAttribute('garment')
    const index = mesh.getIndices().getArray()
    for (let i = 0; i < index.length; i++)
      assert.equal(panel.getX(index[i]), panel.getX(index[i - i % 3]), name + ' mixed panel')
    hem[name] = Infinity
    for (let i = 0; i < count; i++) {
      const atlas = Math.floor(tex.getX(i) * 3) + 3 * Math.floor(tex.getY(i) * 2)
      const offset = new Vector3().fromBufferAttribute(p, i)
        .distanceTo(new Vector3().fromBufferAttribute(before, i))
      if (atlas !== 0 && atlas !== 2) assert.equal(offset, 0, name + ' face or footwear')
      assert.ok(offset < 1.8, name + ' excessive stretch')
      if (panel.getX(i) === 1) hem[name] = Math.min(hem[name], p.getY(i))
    }
    assert.ok(hem[name] > 6 && hem[name] < 10, name)
  }
  assert.ok(hem.tailored < hem.office - 0.7)
  assert.ok(hem.pedestrian < hem.traveller - 0.5)
})
