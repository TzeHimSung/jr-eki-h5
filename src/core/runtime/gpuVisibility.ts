import cull from './cull.wgsl?raw'
import compact from './compact.wgsl?raw'
import reduce from './min.wgsl?raw'
import depth from './depth.wgsl?raw'
import tone from './tone.wgsl?raw'

declare const GPUTextureUsage: { TEXTURE_BINDING: number; RENDER_ATTACHMENT: number; STORAGE_BINDING: number }
declare const GPUBufferUsage: {
  STORAGE: number
  COPY_DST: number
  UNIFORM: number
  INDEX: number
  VERTEX: number
  INDIRECT: number
  COPY_SRC: number
  MAP_READ: number
}
declare const GPUMapMode: { READ: number }

export function buffers(device: GPUDevice) {
  const U = GPUBufferUsage
  const make = (size: number, usage: number) => device.createBuffer({ size, usage: usage | U.COPY_DST })
  return {
    uniform: (size: number) => make(size, U.UNIFORM),
    storage: (size: number) => make(size, U.STORAGE),
    indirect: (size: number) => make(size, U.STORAGE | U.INDIRECT | U.COPY_SRC),
    read: (size: number) => make(size, U.MAP_READ),
    mesh: (size: number, index = false) => make(size, index ? U.INDEX : U.VERTEX),
  }
}
export function upload(
  device: GPUDevice,
  dest: GPUBuffer,
  data: Float32Array | Uint32Array,
  start = 0,
  n = data.length,
) {
  if (n) device.queue.writeBuffer(dest, start * 4, data.buffer, data.byteOffset, n * 4)
}
export const vertex: GPUVertexBufferLayout = {
  arrayStride: 64,
  attributes: [
    { shaderLocation: 0, offset: 0, format: 'float32x3' },
    { shaderLocation: 1, offset: 12, format: 'float32x3' },
    { shaderLocation: 2, offset: 24, format: 'float32x3' },
    { shaderLocation: 3, offset: 36, format: 'float32x2' },
    { shaderLocation: 4, offset: 44, format: 'float32x4' },
    { shaderLocation: 5, offset: 60, format: 'uint32' },
  ],
}

export type Target = {
  device: GPUDevice
  canvas: HTMLCanvasElement | OffscreenCanvas
  ctx: GPUCanvasContext
  format: GPUTextureFormat
}
export function visibility(
  target: Target,
  camera: GPUBuffer,
  models: GPUBuffer,
  ids: GPUBuffer,
  capacity: number,
  drawLimit: number,
) {
  const { device, ctx, canvas, format } = target
  const screen = (format + '-srgb') as GPUTextureFormat
  const U = GPUTextureUsage
  const buf = buffers(device)
  const module = (code: string) => device.createShaderModule({ code })
  const depthShader = module(depth),
    grade = module(tone)
  const compute = (code: string, constants: Record<string, number> = {}) =>
    device.createComputePipeline({
      layout: 'auto',
      compute: { module: module(code), entryPoint: 'main', constants },
    })
  const pack = compute(compact)
  const smaller = compute(
    reduce.replace('texture_depth_2d', 'texture_2d<f32>').replace('v=min(v,z);', 'v=min(v,z.r);'),
  )
  const first = compute(reduce)
  const firstMS = compute(
    reduce.replace('texture_depth_2d', 'texture_depth_multisampled_2d').replace(
      'v=min(v,z);',
      `v=min(v,z);
 for(var s=1;s<4;s++){v=min(v,textureLoad(src,min(limit,p+vec2i(i,j)),s));}`,
    ),
  )
  const gradePipe = device.createRenderPipeline({
    layout: 'auto',
    vertex: { module: grade, entryPoint: 'vs' },
    fragment: { module: grade, entryPoint: 'fs', targets: [{ format: screen }] },
  })
  function bind(p: GPURenderPipeline | GPUComputePipeline, ...resources: GPUBindingResource[]) {
    return device.createBindGroup({
      layout: p.getBindGroupLayout(0),
      entries: resources.map((resource, binding) => ({ resource, binding })),
    })
  }
  const tasks = buf.storage(capacity * 32),
    occluders = buf.storage(capacity * 4)
  const tileLimit = Math.ceil(capacity / 128) + drawLimit
  const tiles = buf.storage(tileLimit * 16),
    masks = buf.storage(tileLimit * 16)
  const args = buf.indirect(drawLimit * 20)
  const tileData = new Uint32Array(tileLimit * 4),
    draws = new Uint32Array(drawLimit * 5),
    large = new Uint32Array(capacity)
  let groups = 0,
    batches = 0,
    boxes = 0
  const read = buf.read(drawLimit * 20)
  let pending = false
  let tick = 0
  const stats = { triangles: 0, visible: 0, occluders: 0, indirect: 0, colors: 0, samples: 0 }
  function resize(w: number, h: number, samples: number) {
    canvas.width = w
    canvas.height = h
    const owned: GPUTexture[] = []
    function texture(format: GPUTextureFormat, scale = 1, count = 1) {
      const t = device.createTexture({
        format,
        size: [Math.ceil(w / scale), Math.ceil(h / scale)],
        sampleCount: count,
        usage: U.TEXTURE_BINDING | (scale > 1 ? U.STORAGE_BINDING : U.RENDER_ATTACHMENT),
      })
      owned.push(t)
      return t.createView()
    }
    const z = texture('depth32float', 1, samples),
      hdr = texture('rgba16float')
    const color = samples > 1 ? texture('rgba16float', 1, samples) : hdr
    const levels = [4, 16, 64].map((s) => texture('r32float', s))
    const down = levels.map((l, i) => {
      const pipe = i ? smaller : samples > 1 ? firstMS : first
      return { pipe, group: bind(pipe, i ? levels[i - 1] : z, l), scale: 8 * 4 ** (i + 1) }
    })
    const prune = compute(cull, { occlusion: 1, width: w, height: h })
    const pruneGroup = bind(
      prune,
      { buffer: camera, size: 64 },
      { buffer: tasks },
      { buffer: tiles },
      { buffer: masks },
      ...levels,
    )
    const prepass = device.createRenderPipeline({
      layout: 'auto',
      vertex: { module: depthShader, entryPoint: 'vs', buffers: [vertex] },
      primitive: { cullMode: 'back' },
      multisample: { count: samples },
      depthStencil: { format: 'depth32float', depthWriteEnabled: true, depthCompare: 'greater' },
    })
    const solid = bind(prepass, { buffer: camera, size: 64 }, { buffer: models }, { buffer: occluders })
    const finish = bind(gradePipe, hdr)
    const depthStencilAttachment: GPURenderPassDepthStencilAttachment = {
      view: z,
      depthClearValue: 0,
      depthLoadOp: 'clear',
      depthStoreOp: 'store',
    }
    const row = buf.read(w * 4)
    function begin(
      encoder: GPUCommandEncoder,
      box: { vb: GPUBuffer; ib: GPUBuffer; count: number },
      background: GPUColor,
    ) {
      upload(device, occluders, large, 0, boxes)
      upload(device, tiles, tileData, 0, groups * 4)
      upload(device, args, draws, 0, batches * 5)
      stats.occluders = boxes
      stats.indirect = batches
      if (groups) {
        const pre = encoder.beginRenderPass({ colorAttachments: [], depthStencilAttachment })
        pre.setPipeline(prepass)
        pre.setBindGroup(0, solid)
        pre.setVertexBuffer(0, box.vb)
        pre.setIndexBuffer(box.ib, 'uint32')
        pre.drawIndexed(box.count, boxes)
        pre.end()
        for (const { pipe, group, scale } of down) {
          const step = encoder.beginComputePass()
          step.setPipeline(pipe)
          step.setBindGroup(0, group)
          step.dispatchWorkgroups(Math.ceil(w / scale), Math.ceil(h / scale))
          step.end()
        }
        const pass = encoder.beginComputePass()
        pass.setPipeline(prune)
        pass.setBindGroup(0, pruneGroup)
        pass.dispatchWorkgroups(groups)
        // arrayLength in the stable prefix scan must stop at this frame's final tile.
        pass.setPipeline(pack)
        pass.setBindGroup(
          0,
          bind(pack, { buffer: tiles, size: groups * 16 }, { buffer: masks }, { buffer: args }, { buffer: ids }),
        )
        pass.dispatchWorkgroups(groups)
        pass.end()
      }
      return encoder.beginRenderPass({
        depthStencilAttachment,
        colorAttachments: [
          {
            view: color,
            resolveTarget: samples > 1 ? hdr : undefined,
            clearValue: background,
            loadOp: 'clear',
            storeOp: samples > 1 ? 'discard' : 'store',
          },
        ],
      })
    }
    function present(encoder: GPUCommandEncoder, inspect: boolean, direct: number) {
      const frame = ctx.getCurrentTexture()
      const pass = encoder.beginRenderPass({
        colorAttachments: [{ view: frame.createView({ format: screen }), loadOp: 'clear', storeOp: 'store' }],
      })
      pass.setPipeline(gradePipe)
      pass.setBindGroup(0, finish)
      pass.draw(3)
      pass.end()
      const size = batches * 20
      // Sampling is diagnostic only. Never wait for the indirect count to
      // submit a draw, or require a readback for each displayed frame.
      const sample = !pending && size > 0 && (inspect || tick++ % 6 === 0)
      if (sample) encoder.copyBufferToBuffer(args, 0, read, 0, size)
      if (inspect) encoder.copyTextureToBuffer({ texture: frame, origin: [0, h >> 1] }, { buffer: row }, [w, 1])
      device.queue.submit([encoder.finish()])
      if (sample) {
        pending = true
        const extra = direct + boxes * 12 + 1
        void read
          .mapAsync(GPUMapMode.READ, 0, size)
          .then(
            () => {
              const values = new Uint32Array(read.getMappedRange(0, size))
              let count = 0,
                tris = extra
              for (let k = 0; k < values.length; k += 5) {
                count += values[k + 1]
                tris += (values[k + 1] * values[k]) / 3
              }
              stats.visible = count
              stats.triangles = tris
              stats.samples++
              read.unmap()
            },
            () => {},
          )
          .finally(() => {
            pending = false
          })
      }
      if (inspect)
        return row.mapAsync(GPUMapMode.READ).then(() => {
          stats.colors = new Set(new Uint32Array(row.getMappedRange())).size
          row.unmap()
        })
    }
    return {
      w,
      h,
      samples,
      begin,
      present,
      dispose() {
        row.destroy()
        for (const t of owned) t.destroy()
      },
    }
  }
  let current: ReturnType<typeof resize> | undefined
  return {
    tasks,
    args,
    stats,
    reset(w: number, h: number, fast: boolean) {
      groups = batches = boxes = 0
      const samples = fast ? 1 : 4
      if (!current || current.w !== w || current.h !== h || current.samples !== samples) {
        current?.dispose()
        current = resize(w, h, samples)
      }
      return current
    },
    add(start: number, n: number, count: number, cover: number[]) {
      if (batches >= drawLimit) throw Error('Scene indirect draw budget exceeded')
      const first = groups
      draws.set([count, 0, 0, 0, start], 5 * batches)
      for (let i = 0; i < n; i += 128)
        tileData.set([start + i, Math.min(128, n - i), batches, first], 4 * groups++)
      large.set(cover, boxes)
      boxes += cover.length
      return 20 * batches++
    },
  }
}
