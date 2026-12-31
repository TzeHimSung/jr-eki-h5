// AMD FidelityFX Super Resolution 3.1 Upscaler — WebGPU Compute + Present Pipeline.
// Seven-pass linear HDR temporal upscaler with 3-tile opaque WebGL2 handoff,
// full-resolution depth32float dynamic motion vectors, Lanczos-2 reconstruction,
// luma instability damping, and RCAS + ACES Filmic sRGB presentation.
import * as T from 'three'
import { gpuFrameLimit } from '../../frameQueue.ts'
import { objectMotion, type ObjectMotion } from '../../objectMotion.ts'
import {
  fsrHandoffLayout,
  fsrJitter,
  fsrJitterPhaseCount,
  fsrSharpness,
  type FsrHandoffLayout,
} from '../../renderPlan.ts'
import { velocityPass, velocityPipeline } from '../velocity.ts'
import { FSR3_UNIFORM_BYTES, FSR3_UNIFORM_FLOATS, lumaHistoryCode } from './constants.ts'
import unpackCode from './unpackAndVelocity.wgsl?raw'
import prepareCode from './prepareInputs.wgsl?raw'
import pyramidsCode from './pyramids.wgsl?raw'
import reactivityCode from './reactivityAndInstability.wgsl?raw'
import accumulateCode from './accumulate.wgsl?raw'
import rcasPresentCode from './rcasPresent.wgsl?raw'

type Surface = HTMLCanvasElement | OffscreenCanvas
declare const GPUBufferUsage: {
  UNIFORM: number
  STORAGE: number
  COPY_DST: number
}
declare const GPUTextureUsage: {
  TEXTURE_BINDING: number
  STORAGE_BINDING: number
  RENDER_ATTACHMENT: number
  COPY_DST: number
}

export interface Fsr3RenderArgs {
  camera: T.PerspectiveCamera
  renderWidth: number
  renderHeight: number
  displayWidth: number
  displayHeight: number
  state: string
  sharpness?: number
  dtSec?: number
  toneMappingExposure?: number
  draw: (layout: FsrHandoffLayout) => void
  packTile?: (tileIndex: number) => void
}

const velocityFormat = 'rg16float'
const texelBytes = { rgba16float: 8, rgba8unorm: 4, r32uint: 4, r32float: 4, r8unorm: 1 }

function dispatch(
  encoder: GPUCommandEncoder,
  descriptor: GPUComputePassDescriptor,
  pipe: GPUComputePipeline,
  group: GPUBindGroup,
  x: number,
  y: number,
) {
  const pass = encoder.beginComputePass(descriptor)
  pass.setPipeline(pipe)
  pass.setBindGroup(0, group)
  pass.dispatchWorkgroups(x, y)
  pass.end()
}

export async function fsr3Pipelines(
  device: GPUDevice,
  format: GPUTextureFormat,
  world: T.Scene,
  fail: (error: unknown) => void,
) {
  const unpackMod = device.createShaderModule({
    label: 'FSR 3.1 Unpack+Velocity+PrepareInputs',
    code: unpackCode + '\n' + prepareCode,
  })
  const pyramidsMod = device.createShaderModule({ label: 'FSR 3.1 Pyramids', code: lumaHistoryCode + pyramidsCode })
  const reactivityMod = device.createShaderModule({
    label: 'FSR 3.1 Reactivity+Instability',
    code: lumaHistoryCode + reactivityCode,
  })
  const accumulateMod = device.createShaderModule({ label: 'FSR 3.1 Accumulate', code: accumulateCode })
  const rcasMod = device.createShaderModule({ label: 'FSR 3.1 RCAS+ACES Present', code: rcasPresentCode })

  const [
    flow,
    unpackPipe,
    pyrHalfPipe,
    pyrDownPipe,
    pyrFinalizePipe,
    reactivityPipe,
    accumulatePipe,
    rcasPipe,
  ] = await Promise.all([
    velocityPipeline(device, velocityFormat),
    device.createComputePipelineAsync({ layout: 'auto', compute: { module: unpackMod, entryPoint: 'prepareInputs' } }),
    device.createComputePipelineAsync({
      layout: 'auto',
      compute: { module: pyramidsMod, entryPoint: 'buildHalfAndQuarter' },
    }),
    device.createComputePipelineAsync({
      layout: 'auto',
      compute: { module: pyramidsMod, entryPoint: 'downsamplePyramid' },
    }),
    device.createComputePipelineAsync({
      layout: 'auto',
      compute: { module: pyramidsMod, entryPoint: 'finalizeFrameInfo' },
    }),
    device.createComputePipelineAsync({ layout: 'auto', compute: { module: reactivityMod, entryPoint: 'main' } }),
    device.createRenderPipelineAsync({
      layout: 'auto',
      vertex: { module: accumulateMod, entryPoint: 'screen' },
      fragment: {
        module: accumulateMod,
        entryPoint: 'accumulate',
        targets: [{ format: 'rgba16float' }, { format: 'r8unorm' }],
      },
    }),
    device.createRenderPipelineAsync({
      layout: 'auto',
      vertex: { module: rcasMod, entryPoint: 'screen' },
      fragment: { module: rcasMod, entryPoint: 'present', targets: [{ format }] },
    }),
  ])

  return (ctx: GPUCanvasContext, canvas: Surface) => {
    const motion: ObjectMotion = objectMotion(world)
    const velocity = velocityPass(device, flow, motion, velocityFormat)
    const scene = new OffscreenCanvas(1, 1)
    const copySource = { source: scene }
    const copyTargets: GPUCopyExternalImageDestInfo[] = []
    const copySize = [1, 1]
    const unpackPass = { label: 'FSR3 Pass 0-1 Unpack+Velocity+PrepareInputs' }
    const halfPass = { label: 'FSR3 Pass 2a Luma+Shade 1/2-1/4' }
    const downPass = { label: 'FSR3 Pass 2b Luma+Shade 1/8-1/16' }
    const finalizePass = { label: 'FSR3 Pass 2c FrameInfo' }
    const reactivityPass = { label: 'FSR3 Pass 4-6 Reactivity+Instability' }
    const encoderDesc = { label: 'FSR 3.1 Frame' }
    const presentDesc: GPURenderPassDescriptor = {
      label: 'FSR3 Pass 8 RCAS+ACES Present',
      colorAttachments: [
        {
          get view() {
            return ctx.getCurrentTexture().createView()
          },
          loadOp: 'clear',
          storeOp: 'store',
        },
      ],
    }
    const submission: GPUCommandBuffer[] = []
    const linearClamp = device.createSampler({
      magFilter: 'linear',
      minFilter: 'linear',
      addressModeU: 'clamp-to-edge',
      addressModeV: 'clamp-to-edge',
    })
    const uniforms = device.createBuffer({
      label: 'FSR 3.1 Constants',
      size: FSR3_UNIFORM_BYTES,
      usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
    })
    const frameInfo = device.createBuffer({
      label: 'FSR 3.1 FrameInfo',
      size: 16,
      usage: GPUBufferUsage.STORAGE,
    })
    const cfgData = new Float32Array(FSR3_UNIFORM_FLOATS)
    const cfgWords = new Uint32Array(cfgData.buffer)
    cfgData[29] = 1 // preExposure
    cfgData[40] = 4 // pyramid levels
    cfgData[41] = 1 // reactiveScale
    cfgData[42] = 1 // transparencyScale
    let jitter: ReturnType<typeof fsrJitter>[] = []

    const currentVP = new T.Matrix4()
    const previousVP = new T.Matrix4()
    const unjitteredInverse = new T.Matrix4()
    const reprojection = new T.Matrix4()
    const eye = new T.Vector3()
    const rotation = new T.Quaternion()

    const maxTexDim = Math.min(8192, device.limits.maxTextureDimension2D)
    const storageReadUsage = GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.STORAGE_BINDING
    const renderUsage = GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.RENDER_ATTACHMENT
    const copyTexUsage = renderUsage | GPUTextureUsage.COPY_DST

    // Managed GPU allocations recreated on render/display resize.
    let allocatedRenderW = 0
    let allocatedRenderH = 0
    let allocatedOutW = 0
    let allocatedOutH = 0
    let allocationBytes = 0
    let layout: FsrHandoffLayout = fsrHandoffLayout(1, 1, maxTexDim)

    const textures: GPUTexture[] = []
    let reconPrevDepthBuf: GPUBuffer | undefined
    let wgRenderX = 0
    let wgRenderY = 0
    let wgHalfX = 0
    let wgHalfY = 0
    let wgEighthX = 0
    let wgEighthY = 0

    // Prebuilt bind groups indexed by ping-pong parity (0 or 1).
    let unpackGroups: [GPUBindGroup, GPUBindGroup] | undefined
    let pyrHalfGroups: [GPUBindGroup, GPUBindGroup] | undefined
    let pyrDownGroup: GPUBindGroup | undefined
    let pyrFinalizeGroup: GPUBindGroup | undefined
    let reactivityGroups: [GPUBindGroup, GPUBindGroup] | undefined
    let accumulateGroups: [GPUBindGroup, GPUBindGroup] | undefined
    let accumulateTargets: GPURenderPassDescriptor[]
    let rcasGroups: [GPUBindGroup, GPUBindGroup] | undefined

    let previousState = ''
    let age = 0
    let frameIndex = 0
    let prevJx = 0
    let prevJy = 0
    const stats = {
      algorithm: 'fsr3.1',
      frames: 0,
      resets: 0,
      reused: 0,
      passes: 7,
      sharpness: fsrSharpness(undefined),
      jitterPhaseCount: 18,
      memoryBytes: 0,
      handoffKind: 'vertical' as FsrHandoffLayout['kind'],
    }

    function destroyResources() {
      for (const texture of textures) texture.destroy()
      textures.length = copyTargets.length = 0
      reconPrevDepthBuf?.destroy()
    }

    function allocate(rw: number, rh: number, ow: number, oh: number) {
      if (rw === allocatedRenderW && rh === allocatedRenderH && ow === allocatedOutW && oh === allocatedOutH) return
      destroyResources()
      allocatedRenderW = rw
      allocatedRenderH = rh
      allocatedOutW = ow
      allocatedOutH = oh
      canvas.width = ow
      canvas.height = oh
      age = 0

      layout = fsrHandoffLayout(rw, rh, maxTexDim)
      stats.handoffKind = layout.kind
      wgRenderX = Math.ceil(rw / 8)
      wgRenderY = Math.ceil(rh / 8)
      wgHalfX = Math.ceil(rw / 16)
      wgHalfY = Math.ceil(rh / 16)
      wgEighthX = Math.ceil(rw / 64)
      wgEighthY = Math.ceil(rh / 64)

      const phases = fsrJitterPhaseCount(rw, ow)
      stats.jitterPhaseCount = phases
      jitter = Array.from({ length: phases }, (_, i) => fsrJitter(i, phases))
      cfgData[16] = cfgData[37] = rw
      cfgData[17] = cfgData[38] = rh
      cfgData[18] = ow
      cfgData[19] = oh
      cfgData[20] = 1 / rw
      cfgData[21] = 1 / rh
      cfgData[22] = 1 / ow
      cfgData[23] = 1 / oh
      cfgData[34] = ow / rw
      cfgData[35] = oh / rh
      cfgData[36] = layout.kind === 'vertical' ? 0 : layout.kind === 'horizontal' ? 1 : 2

      // Sum the actual extents, including ceil-sized pyramid levels and
      // placeholder tiles. Driver alignment and canvas surfaces are external.
      allocationBytes = uniforms.size + frameInfo.size
      const makeTex = (label: string, w: number, h: number, format: keyof typeof texelBytes, usage: number) => {
        const texture = device.createTexture({ label, size: [w, h], format, usage })
        textures.push(texture)
        allocationBytes += w * h * texelBytes[format]
        return texture
      }

      // All three tiles are dead after the fused dispatch. Reuse tile 0 for
      // stability until the next handoff instead of adding a full-size scratch.
      const tileUsage = copyTexUsage | GPUTextureUsage.STORAGE_BINDING
      const split = layout.kind === 'split'
      const packedInput = makeTex(
        split ? 'FSR3 packed T0' : 'FSR3 packed Atlas',
        layout.canvasWidth,
        layout.canvasHeight,
        'rgba8unorm',
        tileUsage,
      )
      const packedTile1 = makeTex('FSR3 packed T1', split ? rw : 1, split ? rh : 1, 'rgba8unorm', copyTexUsage)
      const packedTile2 = makeTex('FSR3 packed T2', split ? rw : 1, split ? rh : 1, 'rgba8unorm', copyTexUsage)
      for (const texture of [packedInput, packedTile1, packedTile2]) {
        copyTargets.push({ texture, premultipliedAlpha: true })
      }
      copySize[0] = layout.canvasWidth
      copySize[1] = layout.canvasHeight

      const vel = velocity.resize(rw, rh)
      const inputColor = makeTex('FSR3 inputColor', rw, rh, 'rgba16float', storageReadUsage)
      const expectedDepths = makeTex('FSR3 expected depths', rw, rh, 'r32uint', storageReadUsage)
      const dilatedDepth = [
        makeTex('FSR3 dilatedDepth 0', rw, rh, 'r32float', storageReadUsage),
        makeTex('FSR3 dilatedDepth 1', rw, rh, 'r32float', storageReadUsage),
      ]
      const dilatedData = makeTex('FSR3 dilatedData', rw, rh, 'rgba16float', storageReadUsage)
      const reconPrevDepthBytes = rw * rh * 4
      allocationBytes += reconPrevDepthBytes
      reconPrevDepthBuf = device.createBuffer({
        label: 'FSR3 reconPrevDepth',
        size: reconPrevDepthBytes,
        usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST,
      })

      const hw = Math.max(1, Math.ceil(rw / 2)),
        hh = Math.max(1, Math.ceil(rh / 2))
      const qw = Math.max(1, Math.ceil(hw / 2)),
        qh = Math.max(1, Math.ceil(hh / 2))
      const ew = Math.max(1, Math.ceil(qw / 2)),
        eh = Math.max(1, Math.ceil(qh / 2))
      const sw = Math.max(1, Math.ceil(ew / 2)),
        sh = Math.max(1, Math.ceil(eh / 2))

      const pyrHalf = makeTex('FSR3 pyrHalf', hw, hh, 'r32uint', storageReadUsage)
      const pyrQuarter = makeTex('FSR3 pyrQuarter', qw, qh, 'r32uint', storageReadUsage)
      const pyrEighth = makeTex('FSR3 pyrEighth', ew, eh, 'r32uint', storageReadUsage)
      const pyrSixteenth = makeTex('FSR3 pyrSixteenth', sw, sh, 'r32uint', storageReadUsage)

      const lumaHistory = [
        makeTex('FSR3 lumaHistory 0', rw, rh, 'rgba8unorm', storageReadUsage),
        makeTex('FSR3 lumaHistory 1', rw, rh, 'rgba8unorm', storageReadUsage),
      ]
      const internalUpscaled = [
        makeTex('FSR3 upscaled 0', ow, oh, 'rgba16float', renderUsage),
        makeTex('FSR3 upscaled 1', ow, oh, 'rgba16float', renderUsage),
      ]
      const lockStatus = [
        makeTex('FSR3 lockStatus 0', ow, oh, 'r8unorm', renderUsage),
        makeTex('FSR3 lockStatus 1', ow, oh, 'r8unorm', renderUsage),
      ]

      const packedV0 = packedInput.createView()
      const packedV1 = packedTile1.createView()
      const packedV2 = packedTile2.createView()
      const colorV = inputColor.createView()
      const expectedV = expectedDepths.createView()
      const dilDepthV = [dilatedDepth[0].createView(), dilatedDepth[1].createView()] as const
      const dilDataV = dilatedData.createView()
      const pyrHalfV = pyrHalf.createView()
      const pyrQuarterV = pyrQuarter.createView()
      const pyrEighthV = pyrEighth.createView()
      const pyrSixteenthV = pyrSixteenth.createView()
      const lumaHistV = [lumaHistory[0].createView(), lumaHistory[1].createView()] as const
      const upV = [internalUpscaled[0].createView(), internalUpscaled[1].createView()] as const
      const lockV = [lockStatus[0].createView(), lockStatus[1].createView()] as const

      unpackGroups = [0, 1].map((cur) =>
        device.createBindGroup({
          layout: unpackPipe.getBindGroupLayout(0),
          entries: [
            { binding: 0, resource: { buffer: uniforms } },
            { binding: 1, resource: packedV0 },
            { binding: 2, resource: packedV1 },
            { binding: 3, resource: packedV2 },
            { binding: 4, resource: vel.fieldView },
            { binding: 5, resource: vel.depthView },
            { binding: 6, resource: colorV },
            { binding: 10, resource: dilDepthV[cur] },
            { binding: 11, resource: dilDataV },
            { binding: 12, resource: expectedV },
            { binding: 13, resource: { buffer: reconPrevDepthBuf! } },
          ],
        }),
      ) as [GPUBindGroup, GPUBindGroup]

      pyrHalfGroups = [0, 1].map((cur) =>
        device.createBindGroup({
          layout: pyrHalfPipe.getBindGroupLayout(0),
          entries: [
            { binding: 0, resource: { buffer: uniforms } },
            { binding: 1, resource: colorV },
            { binding: 2, resource: lumaHistV[1 - cur] },
            { binding: 3, resource: dilDataV },
            { binding: 4, resource: linearClamp },
            { binding: 5, resource: pyrHalfV },
            { binding: 6, resource: pyrQuarterV },
          ],
        }),
      ) as [GPUBindGroup, GPUBindGroup]

      pyrDownGroup = device.createBindGroup({
        layout: pyrDownPipe.getBindGroupLayout(0),
        entries: [
          { binding: 5, resource: pyrEighthV },
          { binding: 6, resource: pyrSixteenthV },
          { binding: 8, resource: pyrQuarterV },
        ],
      })

      pyrFinalizeGroup = device.createBindGroup({
        layout: pyrFinalizePipe.getBindGroupLayout(0),
        entries: [
          { binding: 7, resource: { buffer: frameInfo } },
          { binding: 8, resource: pyrSixteenthV },
        ],
      })

      reactivityGroups = [0, 1].map((cur) =>
        device.createBindGroup({
          layout: reactivityPipe.getBindGroupLayout(0),
          entries: [
            { binding: 0, resource: { buffer: uniforms } },
            { binding: 1, resource: colorV },
            { binding: 3, resource: dilDepthV[1 - cur] },
            { binding: 4, resource: dilDataV },
            { binding: 5, resource: expectedV },
            { binding: 6, resource: { buffer: reconPrevDepthBuf! } },
            { binding: 7, resource: pyrHalfV },
            { binding: 8, resource: pyrQuarterV },
            { binding: 9, resource: lumaHistV[1 - cur] },
            { binding: 10, resource: linearClamp },
            { binding: 11, resource: lumaHistV[cur] },
            { binding: 12, resource: packedV0 },
          ],
        }),
      ) as [GPUBindGroup, GPUBindGroup]

      accumulateGroups = [0, 1].map((cur) =>
        device.createBindGroup({
          layout: accumulatePipe.getBindGroupLayout(0),
          entries: [
            { binding: 0, resource: { buffer: uniforms } },
            { binding: 1, resource: colorV },
            { binding: 2, resource: dilDataV },
            { binding: 3, resource: packedV0 },
            { binding: 4, resource: upV[1 - cur] },
            { binding: 5, resource: lockV[1 - cur] },
            { binding: 6, resource: { buffer: frameInfo } },
            { binding: 7, resource: linearClamp },
          ],
        }),
      ) as [GPUBindGroup, GPUBindGroup]

      accumulateTargets = [0, 1].map((cur): GPURenderPassDescriptor => ({
        label: 'FSR3 Pass 7 Accumulate',
        colorAttachments: [
          { view: upV[cur], loadOp: 'clear', storeOp: 'store' },
          { view: lockV[cur], loadOp: 'clear', storeOp: 'store' },
        ],
      }))

      rcasGroups = [0, 1].map((cur) =>
        device.createBindGroup({
          layout: rcasPipe.getBindGroupLayout(0),
          entries: [
            { binding: 0, resource: { buffer: uniforms } },
            { binding: 1, resource: upV[cur] },
          ],
        }),
      ) as [GPUBindGroup, GPUBindGroup]
    }

    function render({
      camera,
      renderWidth,
      renderHeight,
      displayWidth,
      displayHeight,
      state,
      sharpness,
      dtSec = 1 / 60,
      toneMappingExposure = 1.03,
      draw,
      packTile,
    }: Fsr3RenderArgs) {
      allocate(renderWidth, renderHeight, displayWidth, displayHeight)
      if (
        previousState !== state ||
        eye.distanceToSquared(camera.position) > 1 ||
        Math.abs(rotation.dot(camera.quaternion)) < 0.996
      ) {
        age = 0
      }
      const reset = age === 0
      if (reset) stats.resets++
      else stats.reused++

      const phase = jitter[age % jitter.length]
      const jx = phase[0]
      const jy = phase[1]
      const sharp = fsrSharpness(sharpness)
      stats.sharpness = sharp

      // Inject subpixel jitter into projection matrix for geometry + depth passes only.
      const lens = camera.projectionMatrix
      unjitteredInverse.copy(camera.projectionMatrixInverse)
      const saved8 = lens.elements[8],
        saved9 = lens.elements[9]
      lens.elements[8] += (2 * jx) / renderWidth
      lens.elements[9] -= (2 * jy) / renderHeight
      camera.projectionMatrixInverse.copy(lens).invert()
      try {
        draw(layout)
      } finally {
        lens.elements[8] = saved8
        lens.elements[9] = saved9
        camera.projectionMatrixInverse.copy(unjitteredInverse)
      }

      // Transfer opaque 3-Tile handoff from WebGL2 OffscreenCanvas to WebGPU.
      if (layout.kind === 'split' && packTile) {
        for (let t = 0; t < 3; t++) {
          packTile(t)
          device.queue.copyExternalImageToTexture(copySource, copyTargets[t], copySize)
        }
      } else {
        device.queue.copyExternalImageToTexture(copySource, copyTargets[0], copySize)
      }

      // Compute unjittered camera matrices for static reprojection & dynamic velocity.
      currentVP.multiplyMatrices(lens, camera.matrixWorldInverse)
      if (reset) previousVP.copy(currentVP)
      let vpDiff = 0
      if (!reset) {
        const curE = currentVP.elements
        const prevE = previousVP.elements
        for (let i = 0; i < 16; i++) vpDiff = Math.max(vpDiff, Math.abs(curE[i] - prevE[i]))
      }
      const cameraMoved = reset || vpDiff > 1e-7 ? 1 : 0
      if (!reset && cameraMoved) {
        reprojection.copy(previousVP).multiply(camera.matrixWorld).multiply(unjitteredInverse)
        reprojection.toArray(cfgData, 0)
      }
      cfgData[24] = jx
      cfgData[25] = jy
      cfgData[26] = reset ? 1 : 0
      cfgData[27] = camera.reversedDepth ? 1 : 0
      cfgData[28] = Math.max(0.001, dtSec)
      cfgData[30] = sharp
      cfgData[31] = toneMappingExposure
      cfgData[32] = camera.near
      cfgData[33] = camera.far
      cfgData[39] = frameIndex
      cfgData[44] = reset ? jx : prevJx
      cfgData[45] = reset ? jy : prevJy
      cfgData[46] = cameraMoved

      const cur = frameIndex & 1
      const encoder = device.createCommandEncoder(encoderDesc)
      if (!reset) {
        for (const { geometry, records, count } of motion.crowdBatches)
          velocity.drawCrowdInstances(geometry, records, count)
      }
      cfgWords[47] = velocity.draw(encoder, currentVP, previousVP, camera.reversedDepth, !reset) ? 1 : 0
      if (!reset && (cameraMoved || cfgWords[47])) encoder.clearBuffer(reconPrevDepthBuf!)
      device.queue.writeBuffer(uniforms, 0, cfgData)
      stats.memoryBytes = allocationBytes + velocity.memoryBytes

      dispatch(encoder, unpackPass, unpackPipe, unpackGroups![cur], wgRenderX, wgRenderY)
      dispatch(encoder, halfPass, pyrHalfPipe, pyrHalfGroups![cur], wgHalfX, wgHalfY)
      dispatch(encoder, downPass, pyrDownPipe, pyrDownGroup!, wgEighthX, wgEighthY)
      dispatch(encoder, finalizePass, pyrFinalizePipe, pyrFinalizeGroup!, 1, 1)
      dispatch(encoder, reactivityPass, reactivityPipe, reactivityGroups![cur], wgRenderX, wgRenderY)

      const accumulatePass = encoder.beginRenderPass(accumulateTargets[cur])
      accumulatePass.setPipeline(accumulatePipe)
      accumulatePass.setBindGroup(0, accumulateGroups![cur])
      accumulatePass.draw(3)
      accumulatePass.end()

      // Pass 8: RCAS sharpening (in perceptual HDR) + Three.js ACES Filmic & sRGB OETF to swapchain.
      const presentPass = encoder.beginRenderPass(presentDesc)
      presentPass.setPipeline(rcasPipe)
      presentPass.setBindGroup(0, rcasGroups![cur])
      presentPass.draw(3)
      presentPass.end()

      submission[0] = encoder.finish()
      device.queue.submit(submission)

      previousVP.copy(currentVP)
      rotation.copy(camera.quaternion)
      eye.copy(camera.position)
      prevJx = jx
      prevJy = jy
      previousState = state
      age++
      frameIndex++
      stats.frames++
    }

    function dispose() {
      velocity.dispose()
      destroyResources()
      uniforms.destroy()
      frameInfo.destroy()
      ctx.unconfigure()
      device.destroy()
    }

    const ready = () => device.queue.onSubmittedWorkDone()
    const limit = gpuFrameLimit(ready, fail)
    // Apply 2-frame-in-flight backpressure above 2M output pixels (1440p / 4K).
    const afterSubmit = () => limit(allocatedOutW * allocatedOutH > 2 ** 21)

    return {
      scene,
      maxTexDim,
      render,
      stats,
      motion,
      prepare: velocity.prepare,
      setCrowdPoseTexture: velocity.setCrowdPoseTexture,
      drawCrowdInstances: velocity.drawCrowdInstances,
      ready,
      afterSubmit,
      dispose,
    }
  }
}
