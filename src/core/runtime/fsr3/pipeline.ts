// AMD FidelityFX Super Resolution 3.1 Upscaler — WebGPU Compute + Present Pipeline.
// Full 8-pass linear HDR temporal upscaler with 3-tile opaque WebGL2 handoff,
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
import {
  buildLanczos2Lut,
  float32ToFloat16,
  FSR3_LANCZOS_LUT_SIZE,
  FSR3_UNIFORM_BYTES,
  FSR3_UNIFORM_FLOATS,
} from './constants.ts'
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

export async function fsr3Pipelines(
  device: GPUDevice,
  format: GPUTextureFormat,
  world: T.Scene,
  fail: (error: unknown) => void,
) {
  const unpackMod = device.createShaderModule({ label: 'FSR 3.1 Unpack+Velocity', code: unpackCode })
  const prepareMod = device.createShaderModule({ label: 'FSR 3.1 PrepareInputs', code: prepareCode })
  const pyramidsMod = device.createShaderModule({ label: 'FSR 3.1 Pyramids', code: pyramidsCode })
  const reactivityMod = device.createShaderModule({ label: 'FSR 3.1 Reactivity+Instability', code: reactivityCode })
  const accumulateMod = device.createShaderModule({ label: 'FSR 3.1 Accumulate', code: accumulateCode })
  const rcasMod = device.createShaderModule({ label: 'FSR 3.1 RCAS+ACES Present', code: rcasPresentCode })

  const [
    flow,
    unpackPipe,
    preparePipe,
    pyrHalfPipe,
    pyrDownPipe,
    pyrFinalizePipe,
    reactivityPipe,
    accumulatePipe,
    rcasPipe,
  ] = await Promise.all([
    velocityPipeline(device),
    device.createComputePipelineAsync({ layout: 'auto', compute: { module: unpackMod, entryPoint: 'main' } }),
    device.createComputePipelineAsync({ layout: 'auto', compute: { module: prepareMod, entryPoint: 'main' } }),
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
    device.createComputePipelineAsync({ layout: 'auto', compute: { module: accumulateMod, entryPoint: 'main' } }),
    device.createRenderPipelineAsync({
      layout: 'auto',
      vertex: { module: rcasMod, entryPoint: 'screen' },
      fragment: { module: rcasMod, entryPoint: 'present', targets: [{ format }] },
    }),
  ])

  const lanczosTex = device.createTexture({
    label: 'FSR 3.1 Lanczos-2 LUT',
    size: [FSR3_LANCZOS_LUT_SIZE, 1],
    format: 'rgba16float',
    usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST,
  })
  const lutHalf = float32ToFloat16(buildLanczos2Lut())
  device.queue.writeTexture(
    { texture: lanczosTex },
    lutHalf,
    { bytesPerRow: FSR3_LANCZOS_LUT_SIZE * 8 },
    [FSR3_LANCZOS_LUT_SIZE, 1],
  )
  const lanczosView = lanczosTex.createView()

  return (ctx: GPUCanvasContext, canvas: Surface) => {
    const motion: ObjectMotion = objectMotion(world)
    const velocity = velocityPass(device, flow, motion)
    const scene = new OffscreenCanvas(1, 1)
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
      usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST,
    })
    device.queue.writeBuffer(frameInfo, 0, new Float32Array([1.0, 0.5, 0.0, 1.0]))
    const cfgData = new Float32Array(FSR3_UNIFORM_FLOATS)

    const currentVP = new T.Matrix4()
    const previousVP = new T.Matrix4()
    const reprojection = new T.Matrix4()
    const eye = new T.Vector3()
    const rotation = new T.Quaternion()

    const maxTexDim = Math.min(8192, device.limits.maxTextureDimension2D)
    const storageReadUsage = GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.STORAGE_BINDING
    const copyTexUsage = GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_DST

    // Managed GPU allocations recreated on render/display resize.
    let allocatedRenderW = 0
    let allocatedRenderH = 0
    let allocatedOutW = 0
    let allocatedOutH = 0
    let layout: FsrHandoffLayout = fsrHandoffLayout(1, 1, maxTexDim)

    let packedInput: GPUTexture | undefined
    let packedTile1: GPUTexture | undefined
    let packedTile2: GPUTexture | undefined
    let inputColor: [GPUTexture, GPUTexture] | undefined
    let inputDepth: GPUTexture | undefined
    let inputMasks: GPUTexture | undefined
    let inputMotion: GPUTexture | undefined
    let dilatedDepth: [GPUTexture, GPUTexture] | undefined
    let dilatedData: GPUTexture | undefined
    let reconPrevDepthBuf: GPUBuffer | undefined
    let reconPrevDepthBytes = 0
    let pyrHalf: GPUTexture | undefined
    let pyrQuarter: GPUTexture | undefined
    let pyrEighth: GPUTexture | undefined
    let pyrSixteenth: GPUTexture | undefined
    let lumaHistory: [GPUTexture, GPUTexture] | undefined
    let stabilityTex: GPUTexture | undefined
    let internalUpscaled: [GPUTexture, GPUTexture] | undefined
    let lockStatus: [GPUTexture, GPUTexture] | undefined

    // Prebuilt bind groups indexed by ping-pong parity (0 or 1).
    let unpackGroups: [GPUBindGroup, GPUBindGroup] | undefined
    let prepareGroups: [GPUBindGroup, GPUBindGroup] | undefined
    let pyrHalfGroups: [GPUBindGroup, GPUBindGroup] | undefined
    let pyrDownGroup: GPUBindGroup | undefined
    let pyrFinalizeGroup: GPUBindGroup | undefined
    let reactivityGroups: [GPUBindGroup, GPUBindGroup] | undefined
    let accumulateGroups: [GPUBindGroup, GPUBindGroup] | undefined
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
      passes: 8,
      sharpness: fsrSharpness(undefined),
      jitterPhaseCount: 18,
      memoryBytes: 0,
      handoffKind: 'vertical' as FsrHandoffLayout['kind'],
    }

    function destroyResources() {
      packedInput?.destroy()
      packedTile1?.destroy()
      packedTile2?.destroy()
      inputColor?.[0].destroy()
      inputColor?.[1].destroy()
      inputDepth?.destroy()
      inputMasks?.destroy()
      inputMotion?.destroy()
      dilatedDepth?.[0].destroy()
      dilatedDepth?.[1].destroy()
      dilatedData?.destroy()
      reconPrevDepthBuf?.destroy()
      pyrHalf?.destroy()
      pyrQuarter?.destroy()
      pyrEighth?.destroy()
      pyrSixteenth?.destroy()
      lumaHistory?.[0].destroy()
      lumaHistory?.[1].destroy()
      stabilityTex?.destroy()
      internalUpscaled?.[0].destroy()
      internalUpscaled?.[1].destroy()
      lockStatus?.[0].destroy()
      lockStatus?.[1].destroy()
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

      const makeTex = (label: string, w: number, h: number, fmt: GPUTextureFormat, usage: number) =>
        device.createTexture({ label, size: [Math.max(1, w), Math.max(1, h)], format: fmt, usage })

      if (layout.kind === 'split') {
        packedInput = makeTex('FSR3 packed T0', rw, rh, 'rgba8unorm', copyTexUsage)
        packedTile1 = makeTex('FSR3 packed T1', rw, rh, 'rgba8unorm', copyTexUsage)
        packedTile2 = makeTex('FSR3 packed T2', rw, rh, 'rgba8unorm', copyTexUsage)
      } else {
        packedInput = makeTex('FSR3 packed Atlas', layout.canvasWidth, layout.canvasHeight, 'rgba8unorm', copyTexUsage)
        packedTile1 = makeTex('FSR3 dummy T1', 1, 1, 'rgba8unorm', copyTexUsage)
        packedTile2 = makeTex('FSR3 dummy T2', 1, 1, 'rgba8unorm', copyTexUsage)
      }

      const vel = velocity.resize(rw, rh)
      inputColor = [
        makeTex('FSR3 inputColor 0', rw, rh, 'rgba16float', storageReadUsage),
        makeTex('FSR3 inputColor 1', rw, rh, 'rgba16float', storageReadUsage),
      ]
      inputDepth = makeTex('FSR3 inputDepth', rw, rh, 'r32float', storageReadUsage)
      inputMasks = makeTex('FSR3 inputMasks', rw, rh, 'rgba8unorm', storageReadUsage)
      inputMotion = makeTex('FSR3 inputMotion', rw, rh, 'rgba16float', storageReadUsage)
      dilatedDepth = [
        makeTex('FSR3 dilatedDepth 0', rw, rh, 'r32float', storageReadUsage),
        makeTex('FSR3 dilatedDepth 1', rw, rh, 'r32float', storageReadUsage),
      ]
      dilatedData = makeTex('FSR3 dilatedData', rw, rh, 'rgba16float', storageReadUsage)
      reconPrevDepthBytes = Math.max(4, rw * rh * 4)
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

      pyrHalf = makeTex('FSR3 pyrHalf', hw, hh, 'rgba16float', storageReadUsage)
      pyrQuarter = makeTex('FSR3 pyrQuarter', qw, qh, 'rgba16float', storageReadUsage)
      pyrEighth = makeTex('FSR3 pyrEighth', ew, eh, 'rgba16float', storageReadUsage)
      pyrSixteenth = makeTex('FSR3 pyrSixteenth', sw, sh, 'rgba16float', storageReadUsage)

      lumaHistory = [
        makeTex('FSR3 lumaHistory 0', rw, rh, 'rgba16float', storageReadUsage),
        makeTex('FSR3 lumaHistory 1', rw, rh, 'rgba16float', storageReadUsage),
      ]
      stabilityTex = makeTex('FSR3 stability', rw, rh, 'rgba8unorm', storageReadUsage)
      internalUpscaled = [
        makeTex('FSR3 upscaled 0', ow, oh, 'rgba16float', storageReadUsage),
        makeTex('FSR3 upscaled 1', ow, oh, 'rgba16float', storageReadUsage),
      ]
      lockStatus = [
        makeTex('FSR3 lockStatus 0', ow, oh, 'rgba8unorm', storageReadUsage),
        makeTex('FSR3 lockStatus 1', ow, oh, 'rgba8unorm', storageReadUsage),
      ]

      const packedV0 = packedInput.createView()
      const packedV1 = packedTile1.createView()
      const packedV2 = packedTile2.createView()
      const colorV = [inputColor[0].createView(), inputColor[1].createView()] as const
      const depthV = inputDepth.createView()
      const masksV = inputMasks.createView()
      const motionV = inputMotion.createView()
      const dilDepthV = [dilatedDepth[0].createView(), dilatedDepth[1].createView()] as const
      const dilDataV = dilatedData.createView()
      const pyrHalfV = pyrHalf.createView()
      const pyrQuarterV = pyrQuarter.createView()
      const pyrEighthV = pyrEighth.createView()
      const pyrSixteenthV = pyrSixteenth.createView()
      const lumaHistV = [lumaHistory[0].createView(), lumaHistory[1].createView()] as const
      const stabV = stabilityTex.createView()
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
            { binding: 6, resource: colorV[cur] },
            { binding: 7, resource: depthV },
            { binding: 8, resource: masksV },
            { binding: 9, resource: motionV },
          ],
        }),
      ) as [GPUBindGroup, GPUBindGroup]

      prepareGroups = [0, 1].map((cur) =>
        device.createBindGroup({
          layout: preparePipe.getBindGroupLayout(0),
          entries: [
            { binding: 0, resource: { buffer: uniforms } },
            { binding: 1, resource: depthV },
            { binding: 2, resource: motionV },
            { binding: 3, resource: masksV },
            { binding: 4, resource: dilDepthV[cur] },
            { binding: 5, resource: dilDataV },
            { binding: 6, resource: { buffer: reconPrevDepthBuf! } },
          ],
        }),
      ) as [GPUBindGroup, GPUBindGroup]

      pyrHalfGroups = [0, 1].map((cur) =>
        device.createBindGroup({
          layout: pyrHalfPipe.getBindGroupLayout(0),
          entries: [
            { binding: 0, resource: { buffer: uniforms } },
            { binding: 1, resource: colorV[cur] },
            { binding: 2, resource: colorV[1 - cur] },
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
          { binding: 1, resource: pyrQuarterV },
          { binding: 5, resource: pyrEighthV },
          { binding: 6, resource: pyrSixteenthV },
        ],
      })

      pyrFinalizeGroup = device.createBindGroup({
        layout: pyrFinalizePipe.getBindGroupLayout(0),
        entries: [
          { binding: 1, resource: pyrSixteenthV },
          { binding: 7, resource: { buffer: frameInfo } },
        ],
      })

      reactivityGroups = [0, 1].map((cur) =>
        device.createBindGroup({
          layout: reactivityPipe.getBindGroupLayout(0),
          entries: [
            { binding: 0, resource: { buffer: uniforms } },
            { binding: 1, resource: colorV[cur] },
            { binding: 2, resource: dilDepthV[cur] },
            { binding: 3, resource: dilDepthV[1 - cur] },
            { binding: 4, resource: dilDataV },
            { binding: 5, resource: motionV },
            { binding: 6, resource: { buffer: reconPrevDepthBuf! } },
            { binding: 7, resource: pyrHalfV },
            { binding: 8, resource: pyrQuarterV },
            { binding: 9, resource: lumaHistV[1 - cur] },
            { binding: 10, resource: linearClamp },
            { binding: 11, resource: lumaHistV[cur] },
            { binding: 12, resource: stabV },
          ],
        }),
      ) as [GPUBindGroup, GPUBindGroup]

      accumulateGroups = [0, 1].map((cur) =>
        device.createBindGroup({
          layout: accumulatePipe.getBindGroupLayout(0),
          entries: [
            { binding: 0, resource: { buffer: uniforms } },
            { binding: 1, resource: colorV[cur] },
            { binding: 2, resource: dilDataV },
            { binding: 3, resource: stabV },
            { binding: 4, resource: upV[1 - cur] },
            { binding: 5, resource: lockV[1 - cur] },
            { binding: 6, resource: lanczosView },
            { binding: 7, resource: { buffer: frameInfo } },
            { binding: 8, resource: linearClamp },
            { binding: 9, resource: upV[cur] },
            { binding: 10, resource: lockV[cur] },
          ],
        }),
      ) as [GPUBindGroup, GPUBindGroup]

      rcasGroups = [0, 1].map((cur) =>
        device.createBindGroup({
          layout: rcasPipe.getBindGroupLayout(0),
          entries: [
            { binding: 0, resource: { buffer: uniforms } },
            { binding: 1, resource: upV[cur] },
          ],
        }),
      ) as [GPUBindGroup, GPUBindGroup]

      // Accurate total WebGPU allocation footprint (bytes).
      const packedBytes =
        layout.kind === 'split' ? rw * rh * 4 * 3 : layout.canvasWidth * layout.canvasHeight * 4
      const renderBytes =
        rw * rh * (8 * 2 + 4 + 4 + 8 + 4 * 2 + 8 + 4 + 8 * 2 + 4) +
        (hw * hh + qw * qh + ew * eh + sw * sh) * 8
      const outputBytes = ow * oh * (8 * 2 + 4 * 2)
      stats.memoryBytes = packedBytes + renderBytes + outputBytes + velocity.memoryBytes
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

      const phaseCount = fsrJitterPhaseCount(renderWidth, displayWidth)
      stats.jitterPhaseCount = phaseCount
      const [jx, jy] = fsrJitter(age, phaseCount)
      const sharp = fsrSharpness(sharpness)
      stats.sharpness = sharp

      // Inject subpixel jitter into projection matrix for geometry + depth passes only.
      const lens = camera.projectionMatrix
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
        camera.projectionMatrixInverse.copy(lens).invert()
      }

      // Transfer opaque 3-Tile handoff from WebGL2 OffscreenCanvas to WebGPU.
      if (layout.kind === 'split' && packTile) {
        const targets = [packedInput!, packedTile1!, packedTile2!]
        for (let t = 0; t < 3; t++) {
          packTile(t)
          device.queue.copyExternalImageToTexture(
            { source: scene },
            { texture: targets[t], premultipliedAlpha: true },
            [renderWidth, renderHeight],
          )
        }
      } else {
        device.queue.copyExternalImageToTexture(
          { source: scene },
          { texture: packedInput!, premultipliedAlpha: true },
          [layout.canvasWidth, layout.canvasHeight],
        )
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
      reprojection.copy(previousVP).multiply(camera.matrixWorld).multiply(camera.projectionMatrixInverse)
      reprojection.toArray(cfgData, 0)
      cfgData.set(
        [
          renderWidth,
          renderHeight,
          displayWidth,
          displayHeight,
          1 / renderWidth,
          1 / renderHeight,
          1 / displayWidth,
          1 / displayHeight,
          jx,
          jy,
          reset ? 1 : 0,
          camera.reversedDepth ? 1 : 0,
          Math.max(0.001, dtSec),
          1.0, // preExposure
          sharp,
          toneMappingExposure,
          camera.near,
          camera.far,
          displayWidth / renderWidth,
          displayHeight / renderHeight,
          layout.kind === 'vertical' ? 0 : layout.kind === 'horizontal' ? 1 : 2,
          renderWidth,
          renderHeight,
          frameIndex,
          4, // pyramid levels
          1.0, // reactiveScale
          1.0, // transparencyScale
          0, // debugMode
          reset ? jx : prevJx,
          reset ? jy : prevJy,
          cameraMoved,
          0,
        ],
        16,
      )
      device.queue.writeBuffer(uniforms, 0, cfgData)

      const cur = frameIndex & 1
      const encoder = device.createCommandEncoder({ label: 'FSR 3.1 Frame' })
      // Clear atomic previous depth scatter buffer before Pass 1.
      encoder.clearBuffer(reconPrevDepthBuf!, 0, reconPrevDepthBytes)

      // Dynamic object motion vector rasterization (full internal render resolution + depth32float).
      velocity.draw(encoder, currentVP, previousVP, camera.reversedDepth, !reset)

      const wgRenderX = Math.ceil(renderWidth / 8)
      const wgRenderY = Math.ceil(renderHeight / 8)
      const wgHalfX = Math.ceil(Math.ceil(renderWidth / 2) / 8)
      const wgHalfY = Math.ceil(Math.ceil(renderHeight / 2) / 8)
      const wgEighthX = Math.ceil(Math.ceil(renderWidth / 8) / 8)
      const wgEighthY = Math.ceil(Math.ceil(renderHeight / 8) / 8)
      const wgOutX = Math.ceil(displayWidth / 8)
      const wgOutY = Math.ceil(displayHeight / 8)

      const dispatch = (label: string, pipe: GPUComputePipeline, group: GPUBindGroup, x: number, y: number) => {
        const pass = encoder.beginComputePass({ label })
        pass.setPipeline(pipe)
        pass.setBindGroup(0, group)
        pass.dispatchWorkgroups(Math.max(1, x), Math.max(1, y))
        pass.end()
      }

      // Pass 0: Unpack RGB9E5 HDR + bfloat24 depth + masks & fuse full-res motion vectors.
      dispatch('FSR3 Pass 0 Unpack+Velocity', unpackPipe, unpackGroups![cur], wgRenderX, wgRenderY)
      // Pass 1: Dilate depth/motion + scatter reconstructed previous nearest depth.
      dispatch('FSR3 Pass 1 PrepareInputs', preparePipe, prepareGroups![cur], wgRenderX, wgRenderY)
      // Pass 2 & 3: Deterministic Luma & Shading Change Pyramid + auto-exposure FrameInfo.
      dispatch('FSR3 Pass 2a Luma+Shade 1/2-1/4', pyrHalfPipe, pyrHalfGroups![cur], wgHalfX, wgHalfY)
      dispatch('FSR3 Pass 2b Luma+Shade 1/8-1/16', pyrDownPipe, pyrDownGroup!, wgEighthX, wgEighthY)
      dispatch('FSR3 Pass 2c FrameInfo', pyrFinalizePipe, pyrFinalizeGroup!, 1, 1)
      // Pass 4, 5, 6: Shading change, depth disocclusion, thin locks & 4-frame luma instability.
      dispatch('FSR3 Pass 4-6 Reactivity+Instability', reactivityPipe, reactivityGroups![cur], wgRenderX, wgRenderY)
      // Pass 7: Full output-resolution Lanczos-2 + YCoCg variance-clipped temporal accumulation.
      dispatch('FSR3 Pass 7 Accumulate', accumulatePipe, accumulateGroups![cur], wgOutX, wgOutY)

      // Pass 8: RCAS sharpening (in perceptual HDR) + Three.js ACES Filmic & sRGB OETF to swapchain.
      const presentPass = encoder.beginRenderPass({
        label: 'FSR3 Pass 8 RCAS+ACES Present',
        colorAttachments: [
          {
            view: ctx.getCurrentTexture().createView(),
            loadOp: 'clear',
            storeOp: 'store',
          },
        ],
      })
      presentPass.setPipeline(rcasPipe)
      presentPass.setBindGroup(0, rcasGroups![cur])
      presentPass.draw(3)
      presentPass.end()

      device.queue.submit([encoder.finish()])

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
      lanczosTex.destroy()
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
      ready,
      afterSubmit,
      dispose,
    }
  }
}
