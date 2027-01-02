import type * as T from 'three'
import { gpuFrameLimit } from '../frameQueue.ts'
import type { Presentation } from '../renderPlan.ts'
import { fsr3Pipelines, type Fsr3RenderArgs } from './fsr3/pipeline.ts'

declare const GPUTextureUsage: {
  TEXTURE_BINDING: number
  RENDER_ATTACHMENT: number
  COPY_DST: number
  COPY_SRC: number
}

type Surface = HTMLCanvasElement | OffscreenCanvas

const blitCode = `
@group(0) @binding(0) var src: texture_2d<f32>;

@vertex fn screen(@builtin(vertex_index) i: u32) -> @builtin(position) vec4f {
  let p = vec2f(f32((i << 1u) & 2u), f32(i & 2u));
  return vec4f(p * 2.0 - 1.0, 0.0, 1.0);
}

@fragment fn present(@builtin(position) pos: vec4f) -> @location(0) vec4f {
  let hi = vec2i(textureDimensions(src)) - 1;
  let c = textureLoad(src, clamp(vec2i(pos.xy), vec2i(0), hi), 0).rgb;
  return vec4f(c, 1.0);
}
`

// Clean pass-through presenter for WebGPU · Native (1.0x, no temporal history or upscaling).
async function nativePipelines(
  device: GPUDevice,
  format: GPUTextureFormat,
  fail: (error: unknown) => void,
) {
  const module = device.createShaderModule({ label: 'WebGPU Native Blit', code: blitCode })
  const pipeline = await device.createRenderPipelineAsync({
    layout: 'auto',
    vertex: { module, entryPoint: 'screen' },
    fragment: { module, entryPoint: 'present', targets: [{ format }] },
  })
  return (ctx: GPUCanvasContext, canvas: Surface) => {
    const scene = new OffscreenCanvas(1, 1)
    const usage = GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_DST
    let source: GPUTexture | undefined
    let group: GPUBindGroup | undefined
    const stats = { algorithm: 'native', frames: 0, memoryBytes: 0 }

    function allocate(width: number, height: number) {
      if (source?.width === width && source.height === height && canvas.width === width && canvas.height === height)
        return
      canvas.width = width
      canvas.height = height
      source?.destroy()
      source = device.createTexture({ label: 'WebGPU Native Input', size: [width, height], format: 'rgba8unorm', usage })
      group = device.createBindGroup({
        layout: pipeline.getBindGroupLayout(0),
        entries: [{ binding: 0, resource: source.createView() }],
      })
      stats.memoryBytes = width * height * 4
    }

    function render({ displayWidth, displayHeight, draw }: Fsr3RenderArgs) {
      allocate(displayWidth, displayHeight)
      draw({ kind: 'split', canvasWidth: displayWidth, canvasHeight: displayHeight, tiles: [[0, 0], [0, 0], [0, 0]] })
      device.queue.copyExternalImageToTexture(
        { source: scene },
        { texture: source!, premultipliedAlpha: true },
        [displayWidth, displayHeight],
      )
      const encoder = device.createCommandEncoder()
      const pass = encoder.beginRenderPass({
        colorAttachments: [{ view: ctx.getCurrentTexture().createView(), loadOp: 'clear', storeOp: 'store' }],
      })
      pass.setPipeline(pipeline)
      pass.setBindGroup(0, group!)
      pass.draw(3)
      pass.end()
      device.queue.submit([encoder.finish()])
      stats.frames++
    }

    function dispose() {
      ctx.unconfigure()
      source?.destroy()
      device.destroy()
    }

    const ready = () => device.queue.onSubmittedWorkDone()
    const limit = gpuFrameLimit(ready, fail)
    const afterSubmit = () => limit(canvas.width * canvas.height > 2 ** 21)
    return {
      scene,
      maxTexDim: Math.min(8192, device.limits.maxTextureDimension2D),
      render,
      stats,
      motion: undefined,
      prepare: undefined,
      setCrowdPoseTexture: undefined,
      ready,
      afterSubmit,
      dispose,
    }
  }
}

// Do all fallible adapter and shader work before taking ownership of the
// display canvas. A browser without WebGPU can still create WebGL on it.
export async function openPresentation(
  canvas: Surface,
  world: T.Scene,
  mode: Exclude<Presentation, 'gl'>,
  signal: AbortSignal,
  fail: (error: string) => void,
) {
  const gpu = navigator.gpu
  if (!gpu || typeof OffscreenCanvas === 'undefined') return
  let device: GPUDevice | undefined
  try {
    const adapter = await gpu.requestAdapter({ powerPreference: 'high-performance' })
    if (!adapter || adapter.info?.isFallbackAdapter || signal.aborted) return
    const features: GPUFeatureName[] = ['indirect-first-instance', 'texture-compression-bc']
    device = await adapter.requestDevice(
      mode === 'scene'
        ? {
            requiredFeatures: features,
            requiredLimits: {
              maxStorageBufferBindingSize: Math.min(256 << 20, adapter.limits.maxStorageBufferBindingSize),
            },
          }
        : {},
    )
    const format = gpu.getPreferredCanvasFormat()
    const onFail = (error: unknown) => {
      if (!signal.aborted) fail(String(error))
    }
    const build =
      mode === 'fsr'
        ? await fsr3Pipelines(device, format, world, onFail)
        : await nativePipelines(device, format, onFail)
    signal.throwIfAborted()
    const ctx = canvas.getContext('webgpu') as GPUCanvasContext | null
    if (!ctx) throw Error('No WebGPU canvas context')
    ctx.configure({
      device,
      format,
      alphaMode: 'opaque',
      ...(mode === 'scene'
        ? {
            viewFormats: [(format + '-srgb') as GPUTextureFormat],
            usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC,
          }
        : {}),
    })
    const output = build(ctx, canvas)
    void device.lost.then(({ reason, message }) => {
      if (!signal.aborted && reason !== 'destroyed') fail('WebGPU device lost: ' + message)
    })
    device.addEventListener('uncapturederror', (e) => {
      if (!signal.aborted) fail('WebGPU: ' + e.error.message)
    })
    signal.addEventListener('abort', output.dispose, { once: true })
    return { ...output, target: mode === 'scene' ? { device, canvas, ctx, format } : undefined }
  } catch (e) {
    device?.destroy()
    signal.throwIfAborted()
    console.warn('WebGPU unavailable, using WebGL2', e)
  }
}
