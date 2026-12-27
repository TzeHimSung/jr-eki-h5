import type * as T from 'three'
import { packVelocity, type ObjectMotion } from '../objectMotion.ts'
import code from './velocity.wgsl?raw'

declare const GPUBufferUsage: {
  VERTEX: number; INDEX: number; STORAGE: number; UNIFORM: number; COPY_DST: number
}
declare const GPUTextureUsage: { TEXTURE_BINDING: number; RENDER_ATTACHMENT: number }

export function velocityPipeline(device: GPUDevice) {
  const module = device.createShaderModule({ label: 'Dynamic motion', code })
  return device.createRenderPipelineAsync({
    layout: 'auto',
    vertex: {
      module, entryPoint: 'velocityVertex',
      buffers: [{
        arrayStride: 24,
        attributes: [
          { shaderLocation: 0, offset: 0, format: 'float32x3' },
          { shaderLocation: 1, offset: 12, format: 'uint16x2' },
          { shaderLocation: 3, offset: 16, format: 'float32' },
          { shaderLocation: 4, offset: 20, format: 'uint32' },
        ],
      }, {
        arrayStride: 4, stepMode: 'instance',
        attributes: [{ shaderLocation: 2, offset: 0, format: 'uint32' }],
      }],
    },
    depthStencil: { format: 'depth16unorm', depthCompare: 'greater', depthWriteEnabled: true },
    fragment: { module, entryPoint: 'velocityFragment', targets: [{ format: 'rgba16float' }] },
  })
}

// Only moving meshes enter this pass. Station occlusion is resolved against
// the scene's actual depth during reconstruction. No GL readback or second
// canvas copy is needed.
export function velocityPass(device: GPUDevice, pipeline: GPURenderPipeline, motion: ObjectMotion) {
  const data = new Float32Array(36)
  const camera = device.createBuffer({
    size: data.byteLength, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
  })
  const joints = device.createBuffer({
    size: motion.transforms.byteLength, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST,
  })
  const offsets = device.createBuffer({
    size: motion.offsets.byteLength, usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST,
  })
  const bind = (deltas: GPUBuffer) => device.createBindGroup({
    layout: pipeline.getBindGroupLayout(0),
    entries: [
      { binding: 0, resource: { buffer: camera } },
      { binding: 1, resource: { buffer: joints } },
      { binding: 2, resource: { buffer: deltas } },
    ],
  })
  const empty = device.createBuffer({ size: 16, usage: GPUBufferUsage.STORAGE })
  const plain = bind(empty)
  const meshes = new Map<T.BufferGeometry, {
    vertices: GPUBuffer; indices: GPUBuffer; count: number; group: GPUBindGroup; deltas?: GPUBuffer
  }>()
  let field: GPUTexture, depth: GPUTexture
  let target: GPURenderPassDescriptor
  function resize(w: number, h: number) {
    field?.destroy()
    depth?.destroy()
    const size = [Math.ceil(w / 2), Math.ceil(h / 2)]
    field = device.createTexture({
      size, format: 'rgba16float', usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.RENDER_ATTACHMENT,
    })
    depth = device.createTexture({ size, format: 'depth16unorm', usage: GPUTextureUsage.RENDER_ATTACHMENT })
    const view = field.createView()
    target = {
      colorAttachments: [{ view, loadOp: 'clear', clearValue: [0, 0, 0, 0], storeOp: 'store' }],
      depthStencilAttachment: {
        view: depth.createView(), depthLoadOp: 'clear', depthClearValue: 0, depthStoreOp: 'discard',
      },
    }
    return view
  }

  function prepare(geometry: T.BufferGeometry) {
    const cached = meshes.get(geometry)
    if (cached) return cached
    const { position } = geometry.attributes
    const count = geometry.index?.count ?? position.count
    const vertices = device.createBuffer({
      size: position.count * 24, usage: GPUBufferUsage.VERTEX, mappedAtCreation: true,
    })
    const indices = device.createBuffer({ size: count * 4, usage: GPUBufferUsage.INDEX, mappedAtCreation: true })
    const packed = packVelocity(geometry, vertices.getMappedRange())
    let deltas: GPUBuffer | undefined
    if (packed) {
      deltas = device.createBuffer({ size: packed.byteLength, usage: GPUBufferUsage.STORAGE, mappedAtCreation: true })
      new Float32Array(deltas.getMappedRange()).set(packed)
      deltas.unmap()
    }
    const ix = new Uint32Array(indices.getMappedRange())
    if (geometry.index) ix.set(geometry.index.array)
    else for (let i = 0; i < count; i++) ix[i] = i
    vertices.unmap()
    indices.unmap()
    const mesh = { vertices, indices, count, deltas, group: deltas ? bind(deltas) : plain }
    meshes.set(geometry, mesh)
    return mesh
  }

  function draw(
    encoder: GPUCommandEncoder, current: T.Matrix4, previous: T.Matrix4, reversed: boolean, valid: boolean,
  ) {
    const pass = encoder.beginRenderPass(target)
    if (valid && motion.bytes) {
      current.toArray(data)
      previous.toArray(data, 16)
      data.set([1 / field.width, 1 / field.height, reversed ? 1 : 0], 32)
      device.queue.writeBuffer(camera, 0, data)
      device.queue.writeBuffer(joints, 0, motion.transforms.buffer, 0, motion.bytes)
      pass.setPipeline(pipeline)
      let bound: GPUBindGroup | undefined
      const batches = motion.batch()
      device.queue.writeBuffer(offsets, 0, motion.offsets.buffer, 0, motion.draws.length * 4)
      pass.setVertexBuffer(1, offsets)
      for (const { geometry, start, count } of batches) {
        const mesh = prepare(geometry)
        if (mesh.group !== bound) {
          bound = mesh.group
          pass.setBindGroup(0, bound)
        }
        pass.setVertexBuffer(0, mesh.vertices)
        pass.setIndexBuffer(mesh.indices, 'uint32')
        pass.drawIndexed(mesh.count, count, 0, 0, start)
      }
    }
    pass.end()
  }
  function dispose() {
    for (const mesh of meshes.values()) {
      mesh.vertices.destroy()
      mesh.indices.destroy()
      mesh.deltas?.destroy()
    }
    meshes.clear()
    empty.destroy()
    field?.destroy()
    depth?.destroy()
    camera.destroy()
    joints.destroy()
    offsets.destroy()
  }
  return { resize, draw, prepare, dispose }
}
