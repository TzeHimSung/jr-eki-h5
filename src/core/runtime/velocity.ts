import type * as T from 'three'
import { packVelocity, type ObjectMotion } from '../objectMotion.ts'
import code from './velocity.wgsl?raw'

declare const GPUBufferUsage: {
  VERTEX: number
  INDEX: number
  STORAGE: number
  UNIFORM: number
  COPY_DST: number
}
declare const GPUTextureUsage: { TEXTURE_BINDING: number; RENDER_ATTACHMENT: number }

type VelocityFormat = 'rg16float' | 'rgba16float'
export const CROWD_VELOCITY_FLOATS = 34

function descriptor(device: GPUDevice, format: VelocityFormat, crowd: boolean): GPURenderPipelineDescriptor {
  const module = device.createShaderModule({ label: 'Dynamic motion', code })
  const instances: GPUVertexBufferLayout = crowd
    ? {
        arrayStride: CROWD_VELOCITY_FLOATS * 4,
        stepMode: 'instance',
        attributes: [
          ...Array.from({ length: 8 }, (_, i) => ({
            shaderLocation: 5 + i,
            offset: 16 * i,
            format: 'float32x4' as const,
          })),
          { shaderLocation: 2, offset: 128, format: 'float32x2' },
        ],
      }
    : {
        arrayStride: 4,
        stepMode: 'instance',
        attributes: [{ shaderLocation: 2, offset: 0, format: 'uint32' }],
      }
  return {
    layout: 'auto',
    vertex: {
      module,
      entryPoint: crowd ? 'crowdVertex' : 'velocityVertex',
      buffers: [
        {
          arrayStride: 24,
          attributes: [
            { shaderLocation: 0, offset: 0, format: 'float32x3' },
            { shaderLocation: 1, offset: 12, format: 'uint16x2' },
            { shaderLocation: 3, offset: 16, format: 'float32' },
            { shaderLocation: 4, offset: 20, format: 'uint32' },
          ],
        },
        instances,
      ],
    },
    depthStencil: { format: 'depth32float', depthCompare: 'greater', depthWriteEnabled: true },
    fragment: {
      module,
      entryPoint: format === 'rg16float' ? 'velocityRG' : 'velocityFragment',
      targets: [{ format }],
    },
  }
}

// Standalone clients read back four half-floats per texel. FSR explicitly
// requests the compact format; neither path allocates the other attachment.
export function velocityPipeline(device: GPUDevice, format: VelocityFormat = 'rgba16float') {
  return device.createRenderPipelineAsync(descriptor(device, format, false))
}

// Full internal render-resolution dynamic object velocity & depth32float pass.
// Only moving meshes enter this pass; static geometry is resolved analytically
// from camera matrices and 24-bit scene depth in FSR 3.1 Pass 0.
export function velocityPass(
  device: GPUDevice,
  pipeline: GPURenderPipeline,
  motion: ObjectMotion,
  format: VelocityFormat = 'rgba16float',
) {
  const data = new Float32Array(36)
  const camera = device.createBuffer({
    size: data.byteLength,
    usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
  })
  let jointsSize = motion.transforms.byteLength
  let joints = device.createBuffer({
    size: jointsSize,
    usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST,
  })
  let offsetsSize = motion.offsets.byteLength
  let offsets = device.createBuffer({
    size: offsetsSize,
    usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST,
  })
  const empty = device.createBuffer({ size: 16, usage: GPUBufferUsage.STORAGE })
  const bind = (deltas: GPUBuffer) =>
    device.createBindGroup({
      layout: pipeline.getBindGroupLayout(0),
      entries: [
        { binding: 0, resource: { buffer: camera } },
        { binding: 1, resource: { buffer: joints } },
        { binding: 2, resource: { buffer: deltas } },
      ],
    })
  let plain = bind(empty)
  let meshBytes = 0
  const meshes = new Map<
    T.BufferGeometry,
    {
      vertices: GPUBuffer
      indices: GPUBuffer
      count: number
      group: GPUBindGroup
      deltas?: GPUBuffer
    }
  >()

  function syncBuffers() {
    if (motion.transforms.byteLength > jointsSize) {
      joints.destroy()
      jointsSize = motion.transforms.byteLength
      joints = device.createBuffer({
        size: jointsSize,
        usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST,
      })
      plain = bind(empty)
      for (const mesh of meshes.values()) mesh.group = mesh.deltas ? bind(mesh.deltas) : plain
    }
    if (motion.offsets.byteLength > offsetsSize) {
      offsets.destroy()
      offsetsSize = motion.offsets.byteLength
      offsets = device.createBuffer({
        size: offsetsSize,
        usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST,
      })
    }
  }

  let field: GPUTexture, depth: GPUTexture
  let fieldView: GPUTextureView, depthView: GPUTextureView
  let target: GPURenderPassDescriptor
  function resize(w: number, h: number) {
    field?.destroy()
    depth?.destroy()
    const size = [Math.max(1, w), Math.max(1, h)]
    field = device.createTexture({
      label: 'FSR3 dynamic velocity',
      size,
      format,
      usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.RENDER_ATTACHMENT,
    })
    depth = device.createTexture({
      label: 'FSR3 dynamic velocity depth',
      size,
      format: 'depth32float',
      usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.RENDER_ATTACHMENT,
    })
    fieldView = field.createView()
    depthView = depth.createView()
    target = {
      label: 'FSR3 dynamic velocity',
      colorAttachments: [{ view: fieldView, loadOp: 'clear', clearValue: [0, 0, 0, 0], storeOp: 'store' }],
      depthStencilAttachment: {
        view: depthView,
        depthLoadOp: 'clear',
        depthClearValue: 0,
        depthStoreOp: 'store',
      },
    }
    return { fieldView, depthView, width: size[0], height: size[1] }
  }

  function prepare(geometry: T.BufferGeometry) {
    const cached = meshes.get(geometry)
    if (cached) return cached
    const { position } = geometry.attributes
    const count = geometry.index?.count ?? position.count
    const vertices = device.createBuffer({
      size: position.count * 24,
      usage: GPUBufferUsage.VERTEX,
      mappedAtCreation: true,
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
    meshBytes += vertices.size + indices.size + (deltas?.size ?? 0)
    return mesh
  }

  // Optional baked crowd path. The atlas has four RGBA texels per bone
  // and one row per frame (32 walk poses + idle), already column-major.
  let crowdPipeline: GPURenderPipeline | undefined
  let crowdGroup: GPUBindGroup | undefined
  let poses: GPUBuffer | undefined
  let poseRows = 0
  let crowdCount = 0
  let crowdBytes = 0
  const crowdBatches: { mesh: ReturnType<typeof prepare>; instances: GPUBuffer; count: number }[] = []

  function setCrowdPoseTexture(palette: Float32Array, width: number, height: number) {
    if (
      !Number.isInteger(width) || width <= 0 || width % 4 !== 0 ||
      !Number.isInteger(height) || height <= 0 || palette.length !== width * height * 4
    ) throw Error('Invalid crowd pose palette')
    if (crowdCount) throw Error('Cannot replace a queued crowd palette')
    crowdPipeline ??= device.createRenderPipeline(descriptor(device, format, true))
    if (poses) {
      crowdBytes -= poses.size
      poses.destroy()
    }
    poses = device.createBuffer({
      label: 'FSR3 baked crowd poses',
      size: palette.byteLength,
      usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST,
    })
    device.queue.writeBuffer(poses, 0, palette.buffer, palette.byteOffset, palette.byteLength)
    crowdBytes += poses.size
    data[35] = width / 4
    poseRows = height
    crowdGroup = device.createBindGroup({
      layout: crowdPipeline.getBindGroupLayout(0),
      entries: [
        { binding: 0, resource: { buffer: camera } },
        { binding: 3, resource: { buffer: poses } },
      ],
    })
  }

  // Queue one geometry for the next draw. Each record is nowWorld[16],
  // oldWorld[16], nowRow, oldRow. Copy immediately so the caller can reuse
  // one typed array across batches; retain the GPU slots across frames.
  function drawCrowdInstances(
    geometry: T.BufferGeometry,
    records: Float32Array,
    count = records.length / CROWD_VELOCITY_FLOATS,
  ) {
    if (count === 0) return
    if (!poses) throw Error('Missing crowd pose palette')
    const floats = count * CROWD_VELOCITY_FLOATS
    if (!Number.isInteger(count) || count < 0 || floats > records.length) throw Error('Invalid crowd instance count')
    for (let i = 32; i < floats; i += CROWD_VELOCITY_FLOATS) {
      const now = records[i]
      const old = records[i + 1]
      if (!Number.isInteger(now) || !Number.isInteger(old) || now < 0 || old < 0 || now >= poseRows || old >= poseRows)
        throw Error('Invalid crowd pose row')
    }
    const mesh = prepare(geometry)
    const bytes = floats * 4
    let batch = crowdBatches[crowdCount]
    if (!batch || batch.instances.size < bytes) {
      if (batch) {
        crowdBytes -= batch.instances.size
        batch.instances.destroy()
      }
      const instances = device.createBuffer({
        label: 'FSR3 crowd motion instances',
        size: 2 ** Math.ceil(Math.log2(bytes)),
        usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST,
      })
      crowdBytes += instances.size
      batch = { mesh, instances, count }
      crowdBatches[crowdCount] = batch
    } else {
      batch.mesh = mesh
      batch.count = count
    }
    device.queue.writeBuffer(batch.instances, 0, records.buffer, records.byteOffset, bytes)
    crowdCount++
  }

  function draw(
    encoder: GPUCommandEncoder,
    current: T.Matrix4,
    previous: T.Matrix4,
    reversed: boolean,
    valid: boolean,
  ) {
    const queued = crowdCount
    crowdCount = 0
    if (!valid || (!motion.bytes && !queued)) return false

    current.toArray(data)
    previous.toArray(data, 16)
    data[32] = 1 / field.width
    data[33] = 1 / field.height
    data[34] = reversed ? 1 : 0
    device.queue.writeBuffer(camera, 0, data)
    const pass = encoder.beginRenderPass(target)
    if (motion.bytes) {
      syncBuffers()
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
    if (queued) {
      pass.setPipeline(crowdPipeline!)
      pass.setBindGroup(0, crowdGroup!)
      for (let i = 0; i < queued; i++) {
        const { mesh, instances, count } = crowdBatches[i]
        pass.setVertexBuffer(0, mesh.vertices)
        pass.setVertexBuffer(1, instances)
        pass.setIndexBuffer(mesh.indices, 'uint32')
        pass.drawIndexed(mesh.count, count)
      }
    }
    pass.end()
    return true
  }

  function dispose() {
    for (const mesh of meshes.values()) {
      mesh.vertices.destroy()
      mesh.indices.destroy()
      mesh.deltas?.destroy()
    }
    meshes.clear()
    for (const batch of crowdBatches) batch.instances.destroy()
    crowdBatches.length = 0
    poses?.destroy()
    meshBytes = crowdBytes = crowdCount = 0
    empty.destroy()
    field?.destroy()
    depth?.destroy()
    camera.destroy()
    joints.destroy()
    offsets.destroy()
  }

  return {
    resize,
    draw,
    prepare,
    setCrowdPoseTexture,
    drawCrowdInstances,
    dispose,
    get memoryBytes() {
      const targets = field ? field.width * field.height * (format === 'rg16float' ? 8 : 12) : 0
      return targets + camera.size + empty.size + jointsSize + offsetsSize + meshBytes + crowdBytes
    },
  }
}
