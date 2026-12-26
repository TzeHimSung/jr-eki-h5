import * as T from 'three'
import { objectMotion, type ObjectMotion } from '../objectMotion.ts'
import { velocityPass, velocityPipeline } from './velocity.ts'
import code from './reconstruct.wgsl?raw'
import { jitter } from '../renderPlan.ts'
import { spatialPipelines } from './fsr.ts'

// The DOM declarations type flag values but omit the WebGPU namespaces.
declare const GPUBufferUsage: { UNIFORM: number; COPY_DST: number }
declare const GPUTextureUsage: { TEXTURE_BINDING: number; RENDER_ATTACHMENT: number; COPY_DST: number }

type Surface = HTMLCanvasElement | OffscreenCanvas

// Do all fallible adapter and shader work before taking ownership of the
// display canvas. A browser without WebGPU can still create WebGL on it.
export async function openPresentation(
  canvas: Surface,
  world: T.Scene,
  spatial: boolean,
  signal: AbortSignal,
  fail: (error: string) => void,
) {
  const gpu = navigator.gpu
  if (!gpu || typeof OffscreenCanvas === 'undefined') return
  let device: GPUDevice | undefined
  try {
    const adapter = await gpu.requestAdapter({ powerPreference: 'high-performance' })
    if (!adapter || adapter.info?.isFallbackAdapter || signal.aborted) return
    device = await adapter.requestDevice()
    const format = gpu.getPreferredCanvasFormat()
    const build = spatial
      ? await spatialPipelines(device, format, error => {
          if (!signal.aborted) fail(String(error))
        })
      : await temporalPipelines(device, format, world)
    signal.throwIfAborted()
    const ctx = canvas.getContext('webgpu') as GPUCanvasContext | null
    if (!ctx) throw Error('No WebGPU canvas context')
    ctx.configure({ device, format, alphaMode: 'opaque' })
    const output = build(ctx, canvas)
    void device.lost.then(({ reason, message }) => {
      if (!signal.aborted && reason !== 'destroyed') fail('WebGPU device lost: ' + message)
    })
    device.addEventListener('uncapturederror', (e) => {
      if (!signal.aborted) fail('WebGPU: ' + e.error.message)
    })
    signal.addEventListener('abort', output.dispose, { once: true })
    return output
  } catch (e) {
    device?.destroy()
    signal.throwIfAborted()
    console.warn('WebGPU unavailable, using WebGL2', e)
  }
}

async function temporalPipelines(device: GPUDevice, format: GPUTextureFormat, world: T.Scene) {
  const module = device.createShaderModule({ label: 'Station reconstruction', code })
  const [flow, pipeline] = await Promise.all([
    velocityPipeline(device),
    device.createRenderPipelineAsync({
      layout: 'auto',
      vertex: { module, entryPoint: 'vertex' },
      fragment: { module, entryPoint: 'reconstruct', targets: [{ format }, { format: 'rgba8unorm' }] },
    }),
  ])
  return (ctx: GPUCanvasContext, canvas: Surface) =>
    presenter(device, ctx, pipeline, canvas, flow, objectMotion(world))
}

function presenter(
  device: GPUDevice, ctx: GPUCanvasContext, pipeline: GPURenderPipeline, canvas: Surface,
  flow: GPURenderPipeline, motion: ObjectMotion,
) {
  const velocity = velocityPass(device, flow, motion)
  const current = new T.Matrix4()
  const scene = new OffscreenCanvas(1, 1)
  const sampler = device.createSampler({ magFilter: 'linear', minFilter: 'linear' })
  const data = new Float32Array(24)
  const uniforms = device.createBuffer({
    size: data.byteLength, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
  })
  const previous = new T.Matrix4()
  const eye = new T.Vector3()
  const rotation = new T.Quaternion()
  const transform = new T.Matrix4()
  let input: GPUTexture | undefined
  let history: GPUTexture[] = []
  let groups: GPUBindGroup[] = []
  let previousPass = ''
  const stats = { frames: 0, resets: 0, reused: 0 }
  let age = 0

  function allocate(width: number, height: number) {
    if (input?.width === scene.width && input.height === scene.height &&
        width === canvas.width && height === canvas.height) return
    canvas.width = width
    canvas.height = height
    age = 0
    input?.destroy()
    for (const texture of history) texture.destroy()
    const usage = GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.RENDER_ATTACHMENT
    input = device.createTexture({
      size: [scene.width, scene.height], format: 'rgba8unorm', usage: usage | GPUTextureUsage.COPY_DST,
    })
    const vectors = velocity.resize(scene.width, scene.height)
    const view = input.createView()
    history = [0, 1].map(() => device.createTexture({ size: [width, height], format: 'rgba8unorm', usage }))
    groups = history.map((texture) => device.createBindGroup({
      layout: pipeline.getBindGroupLayout(0),
      entries: [
        { binding: 0, resource: view },
        { binding: 1, resource: texture.createView() },
        { binding: 2, resource: sampler },
        { binding: 3, resource: { buffer: uniforms } },
        { binding: 4, resource: vectors },
      ],
    }))
  }

  function render(
    camera: T.PerspectiveCamera, width: number, height: number, state: string, draw: () => void,
  ) {
    allocate(width, height)
    if (previousPass !== state || eye.distanceToSquared(camera.position) > 1 ||
        Math.abs(rotation.dot(camera.quaternion)) < 0.996) age = 0
    if (!age) stats.resets++
    else stats.reused++
    const [x, y] = jitter(age)
    const jx = x / scene.width, jy = y / scene.height
    // Keep the base lens unchanged for collision, culling, mirror setup and
    // reprojection. Jitter only the geometry and its dependent depth passes.
    const lens = camera.projectionMatrix
    const a = lens.elements[8], b = lens.elements[9]
    lens.elements[8] += 2 * jx
    lens.elements[9] -= 2 * jy
    camera.projectionMatrixInverse.copy(lens).invert()
    try {
      draw()
    } finally {
      lens.elements[8] = a
      lens.elements[9] = b
      camera.projectionMatrixInverse.copy(lens).invert()
    }
    // Import before returning to the event loop (the WebGL drawing buffer
    // need not be preserved). No pixel readback or JS image conversion.
    device.queue.copyExternalImageToTexture(
      { source: scene }, { texture: input!, premultipliedAlpha: false }, [scene.width, scene.height],
    )
    transform.copy(previous).multiply(camera.matrixWorld).multiply(camera.projectionMatrixInverse)
    transform.toArray(data)
    data.set([jx, jy, age ? 1 : 0, camera.reversedDepth ? 1 : 0,
              1 / scene.width, 1 / scene.height, width, height], 16)
    device.queue.writeBuffer(uniforms, 0, data)
    const encoder = device.createCommandEncoder()
    current.multiplyMatrices(lens, camera.matrixWorldInverse)
    velocity.draw(encoder, current, previous, camera.reversedDepth, age > 0)
    const index = age & 1
    const pass = encoder.beginRenderPass({
      colorAttachments: [ctx.getCurrentTexture(), history[1 - index]].map(texture => ({
        view: texture.createView(), loadOp: 'clear' as const, storeOp: 'store' as const,
      })),
    })
    pass.setPipeline(pipeline)
    pass.setBindGroup(0, groups[index])
    pass.draw(3)
    pass.end()
    device.queue.submit([encoder.finish()])
    previous.copy(current)
    rotation.copy(camera.quaternion)
    eye.copy(camera.position)
    previousPass = state
    age++
    stats.frames++
  }

  function dispose() {
    velocity.dispose()
    ctx.unconfigure()
    for (const texture of history) texture.destroy()
    uniforms.destroy()
    input?.destroy()
    device.destroy()
  }
  return { scene, render, stats, motion, prepare: velocity.prepare, ready: () => device.queue.onSubmittedWorkDone(), dispose }
}
