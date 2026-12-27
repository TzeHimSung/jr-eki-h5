import type * as T from 'three'
import code from './fsr.wgsl?raw'
import { gpuFrameLimit } from '../frameQueue.ts'
import { fsrBands, maxFsrBands } from '../renderPlan.ts'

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
  function create(entryPoint: string, target: GPUTextureFormat) {
    return device.createRenderPipelineAsync({
      layout: 'auto',
      vertex: { module, entryPoint: 'screen' },
      fragment: { module, entryPoint, targets: [{ format: target }] },
    })
  }
  const [easu, rcas] = await Promise.all([create('easu', 'rgba8unorm'), create('rcas', format)])
  return (ctx: GPUCanvasContext, canvas: Surface) => {
    const scene = new OffscreenCanvas(1, 1)
    const stride = Math.max(16, device.limits.minUniformBufferOffsetAlignment)
    const dimensions = device.createBuffer({
      size: maxFsrBands * stride, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
    })
    let source: GPUTexture, expanded: GPUTexture
    let intermediate: GPUTextureView
    let bands: { top: number; rows: number; first: GPUBindGroup; second: GPUBindGroup }[] = []
    const stats = { frames: 0, algorithm: 'fsr1', easu: 0, rcas: 0, bands: 0, scratchBytes: 0 }
    function resize(width: number, height: number) {
      if (source?.width === scene.width && source.height === scene.height &&
          canvas.width === width && canvas.height === height) return
      canvas.width = width
      canvas.height = height
      source?.destroy()
      expanded?.destroy()
      const usage = GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.RENDER_ATTACHMENT
      source = device.createTexture({
        size: [scene.width, scene.height], format: 'rgba8unorm', usage: usage | GPUTextureUsage.COPY_DST,
      })
      const plan = fsrBands(width, height)
      expanded = device.createTexture({ size: [width, plan.scratchHeight], format: 'rgba8unorm', usage })
      intermediate = expanded.createView()
      const input = source.createView()
      const params = new Float32Array(plan.bands.length * stride / 4)
      bands = plan.bands.map(({ top, rows, origin }, index) => {
        const offset = index * stride
        params.set([width, height, origin, 0], offset / 4)
        const bind = (pipeline: GPURenderPipeline, view: GPUTextureView) => device.createBindGroup({
          layout: pipeline.getBindGroupLayout(0),
          entries: [
            { binding: 0, resource: view },
            { binding: 1, resource: { buffer: dimensions, offset, size: 16 } },
          ],
        })
        return { top, rows, first: bind(easu, input), second: bind(rcas, intermediate) }
      })
      device.queue.writeBuffer(dimensions, 0, params)
      stats.bands = bands.length
      stats.scratchBytes = width * plan.scratchHeight * 4
    }
    function render(
      _camera: T.Camera, width: number, height: number, _state: string, draw: () => void,
    ) {
      resize(width, height)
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
      for (const { first, second, top, rows } of bands) {
        run(easu, first, intermediate)
        run(rcas, second, target, top, rows)
      }
      device.queue.submit([encoder.finish()])
      stats.easu++
      stats.rcas++
      stats.frames++
    }
    function dispose() {
      ctx.unconfigure()
      source?.destroy()
      expanded?.destroy()
      dimensions.destroy()
      device.destroy()
    }
    const ready = () => device.queue.onSubmittedWorkDone()
    const limit = gpuFrameLimit(ready, fail)
    const afterSubmit = () => limit(bands.length > 1)
    return { scene, render, stats, motion: undefined, ready, afterSubmit, dispose }
  }
}
