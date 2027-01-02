import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js'
import { disposeScene, loadTogether } from '../lifecycle.ts'
import { withDeferredPrints } from '../printedTexture.ts'
import { glass, glow, resetArt, restoreModuleCanvases, solid, steel } from '../art.ts'
import { detailVisibility, prepareStationMatrices, shadowChanges } from '../stationMatrices.ts'
import { tightenBatchBounds } from '../batchBounds.ts'
import { loadBakedLight } from '../bakedLight.ts'
import { cameraClip } from '../cameraClip.ts'
import { cameraBoom, predictBoom } from '../boom.ts'
import { firstFrameReady } from '../firstFrame.ts'
import { openPresentation } from './presentation.ts'
import { trackMovingParts } from '../objectMotion.ts'
import { prepareGlass, viewBatches } from '../viewBatches.ts'
import { fsrHandoffLayout, normalizePresentation, renderPlan, type FsrHandoffLayout, type Presentation } from '../renderPlan.ts'
import type { Fsr3RenderArgs } from './fsr3/pipeline.ts'
import { film } from '../film.ts'
import { prepareDepth, walkCamera } from '../depth.ts'
import { peopleLoader, crowds } from '../people.ts'
import { crowdReady } from '../crowdLod.ts'
import { trail } from '../trail.ts'
import { cabinLayer } from '../lift.ts'
import type { Frame } from '../frameData.ts'
import type { RenderSettings } from '../resolution.ts'
import type { StationInspectHook } from '../station.ts'
import { textureStream } from './textureStream.ts'
import { boardQueue, type BoardChannel, type BoardRequest } from './boardQueue.ts'
import {
  bodies,
  type DeviceBoot,
  type DeviceMessage,
  type DeviceReceipt,
  type VisualAssets,
} from './messages.ts'

type BitmapMaps = Map<string, ImageBitmap>
export interface SceneBuildContext<
  TGeometry = unknown, TStreets = unknown, TFace = unknown, TMaps extends VisualAssets['maps'] = BitmapMaps,
> {
  readonly scene: T.Scene
  readonly textures: KTX2Loader
  readonly display: RenderSettings
  readonly bakedKey?: readonly [number, number, number]
  readonly signal: AbortSignal
  readonly district: Promise<readonly [TStreets | undefined, { geometry: TGeometry; maps: TMaps }]>
  readonly enqueueShaders: () => void
  readonly boards: BoardRequest<TFace>
}

export interface DeviceHooks<
  TGeometry = unknown, TStreets = unknown, TFace = unknown, TMaps extends VisualAssets['maps'] = BitmapMaps,
> {
  readonly buildScene: (
    ctx: SceneBuildContext<TGeometry, TStreets, TFace, TMaps>,
  ) => Promise<(frame: Frame) => number | null>
  readonly inspectStation?: StationInspectHook
  readonly createBoardWorker?: () => BoardChannel<TFace> | null
}

function receive<T>(port: MessagePort) {
  return new Promise<T>((resolve, reject) => {
    port.onmessage = (e) => resolve(e.data)
    port.onmessageerror = () => reject(Error('Could not deserialize scene data'))
  })
}

export async function createDevice<
  TGeometry = unknown, TStreets = unknown, TFace = unknown, TMaps extends VisualAssets['maps'] = BitmapMaps,
>(
  boot: DeviceBoot,
  hooks: DeviceHooks<TGeometry, TStreets, TFace, TMaps>,
  signal: AbortSignal,
  report: (message: DeviceMessage) => void,
) {
  const { canvas, render, loader, looks, display } = boot
  const scene = new T.Scene()
  const requested = normalizePresentation(display.presentation)
  const output =
    requested !== 'gl'
      ? await openPresentation(canvas, scene, requested, signal, (error) => report({ kind: 'error', error }))
      : undefined
  signal.throwIfAborted()
  let activeMode: Presentation = output ? requested : 'gl'
  const isFsr = activeMode === 'fsr'
  const surface = output?.scene ?? canvas
  let plan = renderPlan(display, activeMode, !!output)
  const renderer = new T.WebGLRenderer({
    canvas: surface,
    // All modes depth-test the scene on the HDR target. The default buffer
    // only receives opaque fullscreen colour or the WebGPU handoff tiles.
    alpha: false,
    antialias: false,
    stencil: false,
    depth: false,
    premultipliedAlpha: true,
    powerPreference: 'high-performance',
    reversedDepthBuffer: true,
  })
  renderer.info.autoReset = false
  renderer.shadowMap.autoUpdate = false
  const gl = renderer.getContext()
  const maxHandoffDim = Math.min(renderer.capabilities.maxTextureSize, output?.maxTexDim ?? 8192, 8192)
  const cam = walkCamera(renderer.capabilities.reversedDepthBuffer)
  let image: ReturnType<typeof film> | undefined
  const textures = new KTX2Loader().setTranscoderPath('').detectSupport(renderer).setWorkerLimit(4)
  signal.addEventListener(
    'abort',
    () => {
      render.close()
      loader.close()
      textures.dispose()
      if (typeof document === 'undefined') {
        renderer.forceContextLoss()
      } else {
        image?.dispose()
        disposeScene(scene, renderer)
        resetArt()
      }
      queueMicrotask(() => report({ kind: 'closed', lost: gl.isContextLost() }))
    },
    { once: true },
  )
  report({ kind: 'context' })
  const geometry = receive<TGeometry>(render)
  const files = await receive<Map<string, Blob>>(loader)
  const district = Promise.all([receive<VisualAssets<TStreets> & { maps: TMaps }>(loader), geometry]).then(
    ([{ streets, maps }, baked]) => {
      loader.close()
      return [streets, { geometry: baked, maps }] as const
    },
  )
  signal.throwIfAborted()
  restoreModuleCanvases()
  image = film(renderer, scene, cam, signal, activeMode === 'scene' ? 'native' : activeMode)
  const urls = new Map<string, string>()
  if (typeof document === 'undefined') {
    for (const [name, blob] of files) urls.set(name, URL.createObjectURL(blob))
    T.DefaultLoadingManager.setURLModifier((url) => urls.get(url) ?? url)
  }
  const revoke = () => {
    for (const url of urls.values()) URL.revokeObjectURL(url)
    urls.clear()
    files.clear()
  }
  signal.addEventListener('abort', revoke, { once: true })
  const boardChannel = (boot.boards as BoardChannel<TFace> | undefined) ?? hooks.createBoardWorker?.() ?? null
  let native: Awaited<ReturnType<typeof import('./gpuScene.ts').openScene>> | undefined
  let inspected: Promise<void> | undefined
  const boards = boardQueue<TFace>(signal, (map) => {
    if (!native) renderer.initTexture(map)
  }, boardChannel)
  const model = peopleLoader(textures)
  const [traveller, others, { animate, baked }] = await loadTogether([
    model('traveller'),
    loadTogether(bodies.map((name) => model(name))),
    withDeferredPrints(async () => {
      // Commit to the baked path only after the entire optional file is valid,
      // and before the first precompile, including on the main-thread device.
      const baked = display.bakedLighting
        ? await loadBakedLight(display.bakedLighting, signal, renderer.capabilities.maxTextureSize)
        : undefined
      if (baked) renderer.shadowMap.enabled = false
      const animate = await hooks.buildScene({
        scene,
        textures,
        display,
        bakedKey: baked?.key,
        signal,
        district,
        enqueueShaders() {
          baked?.bind(scene)
          if (activeMode !== 'scene') image!.enqueue()
        },
        boards: boards.request,
      })
      return { animate, baked }
    }),
    crowdReady,
  ])
  revoke()
  signal.throwIfAborted()
  baked?.bind(scene)
  if (activeMode !== 'scene') image.enqueue()
  prepareDepth(scene, cam)
  scene.updateMatrixWorld(true)
  const cast = cameraClip(scene),
    predict = predictBoom(cast),
    retract = cameraBoom(cam)
  const actorStart = scene.children.length
  const hero = traveller(true)
  scene.add(hero.root)
  const walkers = crowds(scene, others, looks, {
    renderer,
    signal,
    meshDistance: activeMode === 'scene' && !!baked && cam.reversedDepth,
  })
  baked?.bind(scene)
  const drawTrail = trail(scene)
  const actors = scene.children.slice(actorStart)
  if (output?.motion && output.prepare) {
    if (walkers.poseTexture) {
      const { palette, width, height } = walkers.poseTexture
      output.setCrowdPoseTexture(palette, width, height)
    }
    trackMovingParts(hero.root, cam, output.motion)
    for (const template of [traveller, ...others])
      for (const { geo } of template.parts) output.prepare(geo)
  }
  let riding = false
  let reflectiveFloor: number | null = null
  scene.updateMatrixWorld(true)
  scene.matrixWorldAutoUpdate = false
  prepareStationMatrices(scene)
  if (activeMode === 'scene') {
    if (output?.target && baked && cam.reversedDepth) {
      try {
        const { openScene } = await import('./gpuScene.ts')
        signal.throwIfAborted()
        native = await openScene(output.target, scene, baked.data, walkers.poseTexture)
      } catch (error) {
        signal.throwIfAborted()
        console.warn('Scene pipeline unavailable', error)
      }
    }
    if (!native) {
      activeMode = 'native'
      image.enqueue()
    }
  }
  if (!native) prepareGlass(scene, glass)
  const details: T.Mesh[] = []
  const stream = textureStream(renderer, signal)
  const cutouts = new Set<T.CanvasTexture>()
  scene.traverse((obj) => {
    if (
      output?.motion &&
      (obj.userData.slideOpenX !== undefined ||
        obj.userData.liftOpenY !== undefined ||
        obj.userData.slideReach !== undefined ||
        obj.userData.dynamicMotion)
    )
      trackMovingParts(obj, cam, output.motion)
    if (obj instanceof T.Mesh) {
      stream.track(obj)
      // Alongside tracked doors and accessories, dynamic instances include
      // crowd bodies, silhouettes, traffic and conveyor treads.
      if (
        output?.prepare && !obj.userData.vertexMotion &&
        (obj.userData.__motionTracked ||
          (obj instanceof T.InstancedMesh && obj.instanceMatrix.usage === T.DynamicDrawUsage)) &&
        (Array.isArray(obj.material) ? obj.material.some((m) => m.depthWrite) : obj.material.depthWrite)
      ) output.prepare(obj.geometry)
    }
    if (obj instanceof T.Mesh && obj.material instanceof T.MeshStandardMaterial) {
      const m = obj.material
      if (
        m.alphaTest > 0 &&
        m.map instanceof T.CanvasTexture &&
        m.map.source.data.width * m.map.source.data.height >= 1024 ** 2
      )
        cutouts.add(m.map)
    }
    if (obj instanceof Reflector && obj.layers.isEnabled(cabinLayer)) {
      const draw = obj.onBeforeRender
      obj.onBeforeRender = function (renderer, scene, eye, geometry, material, group) {
        if (eye !== cam || !riding) return
        const shown = hero.root.visible
        hero.root.visible = true
        try {
          hero.root.updateMatrixWorld(true)
          draw.call(this, renderer, scene, eye, geometry, material, group)
        } finally {
          hero.root.visible = shown
        }
      }
    }
    if (obj instanceof T.InstancedMesh) tightenBatchBounds(obj)
    if (obj instanceof T.Mesh && obj.userData.drawDistance !== undefined) details.push(obj)
  })
  const batches = native ? undefined : viewBatches(scene, [solid, steel, glow])
  const updateDetails = detailVisibility(details)
  const shadowsChanged = shadowChanges(scene, cam, hero.root)
  const aim = new T.Vector3(),
    offset = new T.Vector3()
  let revision = -1,
    previous = 0,
    lastTime = 0,
    lastFrameDt = 1 / 60,
    first = true,
    firstFrameWaitMs = 0,
    lastSubmit = 0,
    previousWaitMs = 0
  const start = performance.now()

  function resizeSurface(renderW: number, renderH: number) {
    if (isFsr) {
      const layout = fsrHandoffLayout(renderW, renderH, maxHandoffDim)
      if (surface.width !== layout.canvasWidth || surface.height !== layout.canvasHeight) {
        renderer.setSize(layout.canvasWidth, layout.canvasHeight, false)
      }
      return layout
    }
    if (surface.width !== renderW || surface.height !== renderH) {
      renderer.setSize(renderW, renderH, false)
    }
    return undefined
  }

  async function warm(frame: Frame) {
    const direction = cam.quaternion.clone()
    const y = new T.Vector3(0, 1, 0)
    const rotation = new T.Quaternion()
    if (!native) for (const map of cutouts) stream.prime(map)
    cutouts.clear()
    let fadeReady = false
    const warmLayout = native ? undefined : resizeSurface(320, 180)
    for (const i of [3, 2, 4, 1, 5]) {
      cam.quaternion.copy(direction).premultiply(rotation.setFromAxisAngle(y, (i * Math.PI) / 3))
      walkers.present(frame.data, frame.count, frame.p, cam, 0, frame.time)
      const fade = !fadeReady && walkers.warmFade()
      if (fade) fadeReady = true
      scene.updateMatrixWorld()
      if (native) {
        native.render(cam, 320, 180, display.fast, false)
        await output!.ready()
        signal.throwIfAborted()
        continue
      }
      if (i === 3 || fade) {
        image!.enqueue()
        await image!.ready()
        signal.throwIfAborted()
      }
      renderer.shadowMap.needsUpdate = !baked
      image!.render(display.fast, reflectiveFloor, false, 0, 320, 180, warmLayout)
    }
    cam.quaternion.copy(direction)
    if (native) return
    stream.prepareSigns(frame.p)
    resizeSurface(plan.width, plan.height)
  }

  function inspect(frame: Frame, stale: boolean) {
    const p = plan
    const w = p.width,
      h = p.height
    const bw = gl.drawingBufferWidth,
      bh = gl.drawingBufferHeight
    const row = new Uint8Array(bw * 4)
    // Sample mid-row of Tile 0 (top tile in vertical layout) so color coverage is meaningful.
    const sampleY = isFsr && bh === h * 3 ? Math.floor(bh - h / 2) : Math.floor(bh / 2)
    if (!native) gl.readPixels(0, sampleY, bw, 1, gl.RGBA, gl.UNSIGNED_BYTE, row)
    const colors = native?.stats.visibility.colors ?? new Set(new Uint32Array(row.buffer)).size
    const attributes = gl.getContextAttributes()
    const extra = native ? {} : hooks.inspectStation?.(scene, gl, { w: bw, h: bh }) ?? {}
    const target = image!.reflectionTarget
    let hits = 0
    if (target) {
      const reflected = new Float32Array(target.width * 4)
      const saved = renderer.getRenderTarget()
      try {
        renderer.setRenderTarget(target)
        gl.readPixels(0, target.height >> 2, target.width, 1, gl.RGBA, gl.FLOAT, reflected)
        for (let i = 3; i < reflected.length; i += 4) if (reflected[i] > 0.1) hits++
      } finally {
        renderer.setRenderTarget(saved)
      }
    }
    let litSamples = 0
    const indirect = image!.indirectTarget
    if (indirect) {
      const light = new Float32Array(indirect.width * 4)
      const saved = renderer.getRenderTarget()
      try {
        renderer.setRenderTarget(indirect)
        for (const portion of [0.2, 0.5, 0.8]) {
          gl.readPixels(0, Math.floor(indirect.height * portion), indirect.width, 1, gl.RGBA, gl.FLOAT, light)
          for (let i = 0; i < light.length; i += 4) if (light[i] + light[i + 1] + light[i + 2] > 0.001) litSamples++
        }
      } finally {
        renderer.setRenderTarget(saved)
      }
    }
    const sizes: number[] = [],
      surfaces = new Set<number>()
    let cards = 0,
      shadow = 0,
      casters = 0,
      receiver = false
    scene.traverse((o) => {
      if (o instanceof T.DirectionalLight && o.castShadow) shadow = o.shadow.map?.width ?? 0
      if (o instanceof T.SkinnedMesh && o.castShadow) casters++
      if (o instanceof T.InstancedMesh) {
        if (o.name.startsWith('crowd-body-')) sizes.push(o.geometry.index!.count / 3)
        if (o.name === 'crowd-silhouettes') cards = o.count
      }
      if (o instanceof T.Mesh) {
        const m = o.material
        if (m.normalMap && m.roughnessMap && m.aoMap && m.metalnessMap) surfaces.add(m.id)
      }
      if (o.userData.bake && o.receiveShadow) receiver = true
    })
    const ext = gl.getExtension('WEBGL_debug_renderer_info')
    return {
      w,
      h,
      colors,
      ...extra,
      error: gl.getError(),
      gpu: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
      crowd: { sizes, cards, ...walkers.stats, distance: frame.distance },
      pipeline: {
        ...p,
        output: [canvas.width, canvas.height],
        handoffCanvas: isFsr ? [bw, bh] : undefined,
        webgpu: native ? { ...native.stats, handoffs: output?.stats.frames } : output?.stats,
        fsrInput: isFsr ? image!.fsrInput : undefined,
        input: !native && output && {
          opaque: row.every((byte, i) => i % 4 !== 3 || byte === 255),
          premultiplied: attributes?.premultipliedAlpha,
          depthBuffer: attributes?.depth,
        },
        vectors: output?.motion?.stats,
        probe: image!.probe.stats,
        ssgi: indirect && { width: indirect.width, height: indirect.height, litSamples, ...image!.lightHistory },
      },
      firstFrameWaitMs,
      reflection: target && { width: target.width, height: target.height, hits },
      boards: boards.stats,
      streaming: stream.stats,
      batching: batches?.stats,
      shaders: { ...image!.shaders, resident: renderer.info.programs?.length ?? 0 },
      lighting: { casters, shadowMap: shadow === 4096, receiver, pbr: surfaces.size, shadow, baked: baked?.stats() },
      layers: cam.layers.mask,
      position: cam.position.toArray(),
      d: cam.position.distanceTo(aim),
      visible: hero.root.visible,
      stale,
    }
  }

  // Presentation invokes draw synchronously, including the jittered FSR pass.
  let handoff: FsrHandoffLayout | undefined
  let sceneRevision = -1, history = 0, resetShadows = true
  const submission: Fsr3RenderArgs = {
    camera: cam, renderWidth: 0, renderHeight: 0, displayWidth: 0, displayHeight: 0,
    state: '', draw: paint, packTile: image.packTile,
  }
  function scenePass() {
    image!.render(display.fast, reflectiveFloor, display.ssgi, sceneRevision, plan.width, plan.height, handoff)
  }
  function paint(layout?: FsrHandoffLayout) {
    handoff = isFsr ? layout : undefined
    if (riding || !cam.layers.isEnabled(0)) scenePass()
    else batches!.render(scenePass)
    if (isFsr) walkers.capturePoses(hero)
  }

  function pose(frame: Frame) {
    const next = frame.display
    const resized = next.width !== display.width || next.height !== display.height ||
      next.fsrQuality !== display.fsrQuality || cam.aspect !== frame.aspect
    const effects = next.fast !== display.fast || next.probe !== display.probe || next.ssgi !== display.ssgi
    const lastFloor = reflectiveFloor, wasRiding = riding
    Object.assign(display, frame.display)
    if (resized) {
      plan = renderPlan(display, activeMode, !!output)
      if (!first && !native) resizeSurface(plan.width, plan.height)
    }
    const { p, time } = frame
    if (cam.aspect !== frame.aspect || first) {
      cam.aspect = frame.aspect
      cam.fov = cam.aspect > 2 ? 53 : 56
      cam.updateProjectionMatrix()
    }
    cam.layers.mask = frame.layers
    cam.position.fromArray(frame.eye)
    cam.quaternion.fromArray(frame.rotation)
    if (frame.exhibit) {
      const { eye, target } = frame.exhibit
      cam.position.set(eye.x, eye.y, eye.z)
      cam.lookAt(target.x, target.y, target.z)
    }
    hero.root.position.copy(p)
    hero.root.rotation.y = frame.exhibit?.faceCamera
      ? Math.atan2(cam.position.x - p.x, cam.position.z - p.z)
      : frame.yaw
    hero.applyPose(frame.player, 0)
    hero.express(0, time, frame.speed)
    riding = !!frame.ride
    updateDetails(p)
    output?.motion?.begin()
    reflectiveFloor = animate(frame)
    const sceneChanged = first || effects || lastFloor !== reflectiveFloor || wasRiding !== riding
    resetShadows = sceneChanged || resized || frame.inspect
    if (isFsr && (sceneChanged || sceneRevision !== frame.boom.revision))
      submission.state = String(++history)
    sceneRevision = frame.boom.revision
    boards.step()
    hero.root.visible = false
    aim.set(p.x, frame.boom.aimY, p.z)
    if (frame.exhibit) {
      hero.root.visible = cam.position.distanceToSquared(aim) > 1.09
    } else if (!riding) {
      cast.beginPose()
      offset.subVectors(cam.position, aim)
      let length = offset.length()
      offset.normalize()
      const dt = time - lastTime
      if (frame.boom.revision === revision && length > previous)
        length = Math.min(length, previous + 9 * dt, T.MathUtils.damp(previous, frame.boom.target, 9, dt))
      length = predict(aim, offset, length, time, frame.boom.revision)
      previous = retract(cast, aim, offset, length, frame.boom.assisted)
      revision = frame.boom.revision
      cam.position.copy(aim).addScaledVector(offset, previous)
      hero.root.visible = previous > 1.04
    }
    stream.density(cam, display.height, p, isFsr)
    lastFrameDt = Math.max(0.001, time - lastTime || 1 / 60)
    lastTime = time
    drawTrail(frame.trail, !!frame.trail.length)
  }

  const eye = new T.Vector3()
  const original = cam.updateMatrixWorld
  let stale = false
  function checkCamera(force?: boolean) {
    if (eye.distanceToSquared(cam.position) > 0.000001) stale = true
    original.call(cam, force)
  }
  function draw(frame: Frame, busy: boolean) {
    const { p } = frame
    const { fast } = display
    stale = false
    if (boot.debug && frame.inspect) {
      eye.copy(cam.position)
      cam.updateMatrixWorld = checkCamera
    }
    walkers.present(frame.data, frame.count, p, cam, 0, frame.time)
    scene.updateMatrixWorld()
    renderer.info.reset()
    if (native) {
      inspected = native.render(cam, plan.width, plan.height, fast, boot.debug && frame.inspect)
      cam.updateMatrixWorld = original
      return stale
    }
    image!.probe.update(display.probe && !fast && !riding ? reflectiveFloor : null, p, actors, busy)
    renderer.shadowMap.needsUpdate = !baked && (shadowsChanged(frame.player, walkers.stats.near) || resetShadows)
    if (output) {
      submission.renderWidth = plan.width
      submission.renderHeight = plan.height
      submission.displayWidth = display.width
      submission.displayHeight = display.height
      submission.sharpness = display.fsrSharpness
      submission.dtSec = lastFrameDt
      submission.toneMappingExposure = renderer.toneMappingExposure
      if (isFsr) image!.configureFsr(plan.width, display.width)
      output.render(submission)
    } else paint()
    if (output && isFsr) {
      // Dynamically adjust static atlas residency soft budget for high-VRAM 4K FSR modes.
      const input = image!.fsrInput
      const fsrOverhead =
        (output.stats.memoryBytes ?? 0) +
        (input?.hdrComposedBytes ?? 0) +
        (input?.reactiveBytes ?? 0)
      stream.setBudget(896 * 1024 ** 2 - Math.max(0, fsrOverhead - 200 * 1024 ** 2))
    }
    if (boot.debug && frame.inspect) cam.updateMatrixWorld = original
    return stale
  }

  function reportFrame(frame: Frame, begin: number, stale: boolean) {
    const { width, height } = display
    const now = performance.now()
    const stats = {
      id: frame.id,
      presentation: activeMode,
      width,
      height,
      calls: native?.stats.calls ?? renderer.info.render.calls,
      triangles: native?.stats.visibility.triangles ?? renderer.info.render.triangles,
      textures: native ? native.stats.textures.resident : renderer.info.memory.textures,
      geometries: native?.stats.geometries ?? renderer.info.memory.geometries,
      deviceStart: performance.timeOrigin + begin,
      deviceMs: now - begin,
      frameBytes: frame.player.byteLength + frame.data.byteLength + frame.cars.byteLength,
      prepMs: frame.prepMs,
      stamp: now - start,
      interval: lastSubmit ? now - lastSubmit : 0,
      ...(boot.debug ? { previousWaitMs } : {}),
      ...(boot.debug && !riding ? { cameraDistance: previous } : {}),
    }
    first = false
    lastSubmit = now
    report({
      kind: 'frame',
      stats,
      pixels: boot.debug && frame.inspect ? inspect(frame, stale) : undefined,
    })
  }
  render.onmessageerror = () => report({ kind: 'error', error: 'Invalid render frame' })
  render.onmessage = async ({ data }: MessageEvent<Frame>) => {
    if (signal.aborted) return
    try {
      const begin = performance.now()
      const uploaded = boards.stats.uploaded
      pose(data)
      if (first) {
        await warm(data)
        if (signal.aborted) return
        report({ kind: 'warmed' })
      }
      const faces = image!.probe.stats.faces
      const uploading = uploaded !== boards.stats.uploaded
      const stale = draw(data, uploading || performance.now() - begin > 7)
      if (inspected) await inspected
      if (!first && !native)
        stream.step(
          cam,
          data.p,
          data.time,
          uploading || faces !== image!.probe.stats.faces || performance.now() - begin > 30,
        )
      if (first) {
        const submitted = performance.now()
        await firstFrameReady(gl, signal)
        await output?.ready()
        if (signal.aborted) return
        firstFrameWaitMs = performance.now() - submitted
      }
      const pending = !first && output?.afterSubmit ? output.afterSubmit() : undefined
      reportFrame(data, begin, stale)
      previousWaitMs = 0
      if (pending) {
        const waiting = boot.debug ? performance.now() : 0
        await pending
        if (boot.debug) previousWaitMs = performance.now() - waiting
        if (signal.aborted) return
      }
      const poses = data.data.buffer
      render.postMessage({ kind: 'submitted', id: data.id, poses } satisfies DeviceReceipt, [poses])
    } catch (error) {
      if (signal.aborted) return
      report({ kind: 'error', error: String(error) })
    }
  }
  report({ kind: 'ready' })
}
