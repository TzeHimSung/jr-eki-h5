import type * as T from 'three'
import code from './fsr.wgsl?raw'
import { gpuFrameLimit } from '../frameQueue.ts'
import { fsrBands, fsrSharpness, maxFsrBands } from '../renderPlan.ts'

type Surface = HTMLCanvasElement | OffscreenCanvas
declare const GPUBufferUsage: { UNIFORM: number; COPY_DST: number }
declare const GPUTextureUsage: { TEXTURE_BINDING: number; RENDER_ATTACHMENT: number; COPY_DST: number }

// FSR 1 reconstructs a single frame. It needs neither subpixel jitter nor
// a second history surface, bone palettes, or motion-vector attachments.
export async function spatialPipelines(
  device: GPUDevice,
  format: GPUTextureFormat,
  fail: (error: unknown) => void,
) {
  const module = device.createShaderModule({ label: 'FSR 1', code })
  function create(entryPoint: string) {
    return device.createRenderPipelineAsync({
      layout: 'auto',
      vertex: { module, entryPoint: 'screen' },
      fragment: { module, entryPoint, targets: [{ format }] },
    })
  }
  // Use the canvas's 8-bit format for scratch too, so the same EASU pipeline
  // can write straight to the display when sharpening is disabled.
  const [easu, rcas] = await Promise.all([create('easu'), create('rcas')])
  return (ctx: GPUCanvasContext, canvas: Surface) => {
    const scene = new OffscreenCanvas(1, 1)
    const stride = Math.max(16, device.limits.minUniformBufferOffsetAlignment)
    const dimensions = device.createBuffer({
      size: maxFsrBands * stride, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
    })
    const params = new Float32Array(maxFsrBands * stride / 4)
    const usage = GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.RENDER_ATTACHMENT
    let source: GPUTexture
    let bands: { top: number; rows: number; origin: number; input: GPUBindGroup }[] = []
    let scratchHeight = 0
    let scratch: { texture: GPUTexture; view: GPUTextureView; groups: GPUBindGroup[] } | undefined
    const stats = {
      frames: 0, algorithm: 'fsr1', easu: 0, rcas: 0, bands: 0, scratchBytes: 0, sharpness: fsrSharpness(undefined),
    }
    function bind(pipeline: GPURenderPipeline, view: GPUTextureView, index: number) {
      return device.createBindGroup({
        layout: pipeline.getBindGroupLayout(0),
        entries: [
          { binding: 0, resource: view },
          { binding: 1, resource: { buffer: dimensions, offset: index * stride, size: 16 } },
        ],
      })
    }
    function prepare(width: number, height: number, sharpness: number) {
      if (source?.width !== scene.width || source.height !== scene.height ||
          canvas.width !== width || canvas.height !== height) {
        canvas.width = width
        canvas.height = height
        source?.destroy()
        scratch?.texture.destroy()
        scratch = undefined
        source = device.createTexture({
          size: [scene.width, scene.height], format: 'rgba8unorm', usage: usage | GPUTextureUsage.COPY_DST,
        })
        const input = source.createView()
        const plan = fsrBands(width, height)
        scratchHeight = plan.scratchHeight
        bands = plan.bands.map((band, i) => ({ ...band, input: bind(easu, input, i) }))
      } else if (stats.sharpness === sharpness) return
      // Allocate on first use, then retain across slider changes, including zero.
      if (sharpness && !scratch) {
        const texture = device.createTexture({ size: [width, scratchHeight], format, usage })
        const view = texture.createView()
        scratch = { texture, view, groups: bands.map((_, i) => bind(rcas, view, i)) }
      }
      stats.scratchBytes = scratch ? width * scratchHeight * 4 : 0
      stats.sharpness = sharpness
      stats.bands = sharpness ? bands.length : 1
      for (let i = 0; i < stats.bands; i++) {
        params.set([width, height, sharpness ? bands[i].origin : 0, sharpness], i * stride / 4)
      }
      device.queue.writeBuffer(dimensions, 0, params, 0, stats.bands * stride / 4)
    }
    function render(
      _camera: T.Camera, width: number, height: number, _state: string, draw: () => void,
      sharpness?: number,
    ) {
      prepare(width, height, fsrSharpness(sharpness))
      draw()
      device.queue.copyExternalImageToTexture(
        { source: scene }, { texture: source, premultipliedAlpha: true }, [scene.width, scene.height],
      )
      const encoder = device.createCommandEncoder()
      const target = ctx.getCurrentTexture().createView()
      function run(
        pipeline: GPURenderPipeline, group: GPUBindGroup, view: GPUTextureView, top = 0, rows = 0,
      ) {
        const pass = encoder.beginRenderPass({
          colorAttachments: [{ view, loadOp: top ? 'load' : 'clear', storeOp: 'store' }],
        })
        if (rows) pass.setScissorRect(0, top, width, rows)
        pass.setPipeline(pipeline)
        pass.setBindGroup(0, group)
        pass.draw(3)
        pass.end()
      }
      if (stats.sharpness && scratch) {
        for (let i = 0; i < bands.length; i++) {
          const { input, top, rows } = bands[i]
          run(easu, input, scratch.view)
          run(rcas, scratch.groups[i], target, top, rows)
        }
        stats.rcas++
      } else {
        run(easu, bands[0].input, target)
      }
      device.queue.submit([encoder.finish()])
      stats.easu++
      stats.frames++
    }
    function dispose() {
      ctx.unconfigure()
      source?.destroy()
      scratch?.texture.destroy()
      dimensions.destroy()
      device.destroy()
    }
    const ready = () => device.queue.onSubmittedWorkDone()
    const limit = gpuFrameLimit(ready, fail)
    // Large outputs still need backpressure in single-pass EASU mode.
    const afterSubmit = () => limit(bands.length > 1)
    return { scene, render, stats, motion: undefined, ready, afterSubmit, dispose }
  }
}
