import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js'
import { disposeScene, loadTogether } from '../lifecycle.ts'
import { withDeferredPrints } from '../printedTexture.ts'
import { glass, glow, resetArt, restoreModuleCanvases, solid, steel } from '../art.ts'
import { detailVisibility, prepareStationMatrices } from '../stationMatrices.ts'
import { tightenBatchBounds } from '../batchBounds.ts'
import { cameraClip } from '../cameraClip.ts'
import { cameraBoom, predictBoom } from '../boom.ts'
import { firstFrameReady } from '../firstFrame.ts'
import { openPresentation } from './presentation.ts'
import { trackMovingParts } from '../objectMotion.ts'
import { prepareGlass, viewBatches } from '../viewBatches.ts'
import { renderPlan } from '../renderPlan.ts'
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

export interface SceneBuildContext<TGeometry = unknown, TStreets = unknown, TFace = unknown> {
  readonly scene: T.Scene
  readonly textures: KTX2Loader
  readonly display: RenderSettings
  readonly signal: AbortSignal
  readonly district: Promise<readonly [TStreets | undefined, { geometry: TGeometry; maps: Map<string, ImageBitmap> }]>
  readonly enqueueShaders: () => void
  readonly boards: BoardRequest<TFace>
}

export interface DeviceHooks<TGeometry = unknown, TStreets = unknown, TFace = unknown> {
  readonly buildScene: (
    ctx: SceneBuildContext<TGeometry, TStreets, TFace>,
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

export async function createDevice<TGeometry = unknown, TStreets = unknown, TFace = unknown>(
  boot: DeviceBoot,
  hooks: DeviceHooks<TGeometry, TStreets, TFace>,
  signal: AbortSignal,
  report: (message: DeviceMessage) => void,
) {
  const { canvas, render, loader, looks, display } = boot
  const scene = new T.Scene()
  const requested = display.presentation
  const output = renderPlan(display, requested, true).gpu
    ? await openPresentation(canvas, scene, requested === 'fsr', signal, (error) => report({ kind: 'error', error }))
    : undefined
  signal.throwIfAborted()
  const spatial = !!output && requested === 'fsr'
  const surface = output?.scene ?? canvas
  const plan = () => renderPlan(display, requested, !!output)
  const renderer = new T.WebGLRenderer({
    canvas: surface,
    alpha: !!output,
    // FSR only consumes opaque display RGB. Depth testing happens on the
    // HDR render target, never on the full-screen handoff to WebGPU.
    depth: !spatial,
    premultipliedAlpha: !output || spatial,
    powerPreference: 'high-performance',
    reversedDepthBuffer: true,
  })
  renderer.info.autoReset = false
  const gl = renderer.getContext()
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
        // This worker is dedicated to one visit. Losing its entire context
        // releases all GL allocations together. Walking thousands of material
        // and canvas disposers first can outlast the worker shutdown deadline
        // after a long visit. The owner terminates this realm on 'closed'.
        renderer.forceContextLoss()
      } else {
        // The fallback realm survives, including its module-level art caches.
        image?.dispose()
        disposeScene(scene, renderer)
        resetArt()
      }
      // The receiver may terminate this worker immediately. Let later abort
      // listeners close their nested workers and images before acknowledging.
      queueMicrotask(() => report({ kind: 'closed', lost: gl.isContextLost() }))
    },
    { once: true },
  )
  report({ kind: 'context' })
  const geometry = receive<TGeometry>(render)
  const files = await receive<Map<string, Blob>>(loader)
  const district = Promise.all([receive<VisualAssets<TStreets>>(loader), geometry]).then(
    ([{ streets, maps }, baked]) => {
      loader.close()
      return [streets, { geometry: baked, maps }] as const
    },
  )
  signal.throwIfAborted()
  restoreModuleCanvases()
  image = film(renderer, scene, cam, signal, !!output, spatial)
  // Loaders use document-relative names. Keep the blob aliases local to
  // this visit and let Three's own worker pool transcode compressed maps.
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
  const boards = boardQueue<TFace>(signal, (map) => renderer.initTexture(map), boardChannel)
  const model = peopleLoader(textures)
  const [traveller, others, animate] = await loadTogether([
    model('traveller'),
    loadTogether(bodies.map((name) => model(name))),
    withDeferredPrints(() =>
      hooks.buildScene({
        scene,
        textures,
        display,
        signal,
        district,
        enqueueShaders: image!.enqueue,
        boards: boards.request,
      }),
    ),
    crowdReady,
  ])
  revoke()
  signal.throwIfAborted()
  image.enqueue()
  prepareDepth(scene, cam)
  scene.updateMatrixWorld(true)
  const cast = cameraClip(scene),
    predict = predictBoom(cast),
    retract = cameraBoom(cam)
  const actorStart = scene.children.length
  const hero = traveller(true)
  scene.add(hero.root)
  const walkers = crowds(scene, others, looks, { renderer, signal })
  const drawTrail = trail(scene)
  const actors = scene.children.slice(actorStart)
  if (output?.motion) {
    trackMovingParts(hero.root, cam, output.motion)
    for (const template of [traveller, ...others])
      for (const { geo } of template.parts) output.prepare(geo)
    for (const mesh of actors)
      if (mesh instanceof T.InstancedMesh && mesh.geometry.attributes.skinWeight) output.prepare(mesh.geometry)
  }
  let riding = false
  let reflectiveFloor: number | null = null
  scene.updateMatrixWorld(true)
  // The cabin mirror and HDR pass share the same world matrices.
  scene.matrixWorldAutoUpdate = false
  prepareStationMatrices(scene)
  prepareGlass(scene, glass)
  const details: T.InstancedMesh[] = []
  // Large cutout atlases can be out of range in every loading view.
  // Allocate their texture storage while the driver finishes linking.
  const stream = textureStream(renderer, signal)
  const cutouts = new Set<T.CanvasTexture>()
  scene.traverse((obj) => {
    if (output?.motion && (obj.userData.slideOpenX !== undefined || obj.userData.liftOpenY !== undefined ||
        obj.userData.slideReach !== undefined)) trackMovingParts(obj, cam, output.motion)
    if (obj instanceof T.Mesh) stream.track(obj)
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
      // Keep the first-person camera out of the passenger's head, but
      // include their pose in the cabin mirror's secondary view.
      const draw = obj.onBeforeRender
      obj.onBeforeRender = function (...args) {
        if (args[2] !== cam || !riding) return
        const shown = hero.root.visible
        hero.root.visible = true
        try {
          hero.root.updateMatrixWorld(true)
          draw.apply(this, args)
        } finally {
          hero.root.visible = shown
        }
      }
    }
    if (obj instanceof T.InstancedMesh) {
      tightenBatchBounds(obj)
      if (obj.userData.drawDistance !== undefined) details.push(obj)
    }
  })
  const batches = viewBatches(scene, [solid, steel, glow])
  const updateDetails = detailVisibility(details)
  const aim = new T.Vector3(),
    offset = new T.Vector3()
  let revision = -1,
    previous = 0,
    lastTime = 0,
    first = true,
    firstFrameWaitMs = 0,
    lastSubmit = 0,
    previousWaitMs = 0
  const start = performance.now()
  // Compile the views behind the initial camera and initialize their texture
  // storage before showing the station. This never advances simulation time.
  async function warm(frame: Frame) {
    const direction = cam.quaternion.clone()
    const y = new T.Vector3(0, 1, 0)
    const rotation = new T.Quaternion()
    for (const map of cutouts) stream.prime(map)
    cutouts.clear()
    let fadeReady = false
    renderer.setSize(320, 180, false)
    // Start behind the player where the near crowd is dense, so the fade
    // programs can link alongside the first batch of character shaders.
    for (const i of [3, 2, 4, 1, 5]) {
      cam.quaternion.copy(direction).premultiply(rotation.setFromAxisAngle(y, (i * Math.PI) / 3))
      walkers.present(frame.data, frame.count, frame.p, cam, 0, frame.time)
      const fade = !fadeReady && walkers.warmFade()
      if (fade) fadeReady = true
      scene.updateMatrixWorld()
      if (i === 3 || fade) {
        image!.enqueue()
        await image!.ready()
        signal.throwIfAborted()
      }
      image!.render(display.fast, reflectiveFloor)
    }
    stream.prepareSigns(frame.p)
    cam.quaternion.copy(direction)
    renderer.setSize(plan().width, plan().height, false)
  }

  // Only test sessions explicitly request a synchronous pixel readback.
  function inspect(frame: Frame, stale: boolean) {
    const w = gl.drawingBufferWidth,
      h = gl.drawingBufferHeight
    const row = new Uint8Array(w * 4)
    gl.readPixels(0, Math.floor(h / 2), w, 1, gl.RGBA, gl.UNSIGNED_BYTE, row)
    const colors = new Set(new Uint32Array(row.buffer)).size
    const attributes = gl.getContextAttributes()
    const extra = hooks.inspectStation?.(scene, gl, { w, h }) ?? {}
    // A non-empty confidence row distinguishes working SSR from a pass
    // that compiled successfully but missed every ray (e.g. reversed depth).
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
        ...plan(), output: [canvas.width, canvas.height], webgpu: output?.stats,
        fsrInput: spatial ? image!.fsrInput : undefined,
        input: output && {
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
      batching: batches.stats,
      shaders: { ...image!.shaders, resident: renderer.info.programs?.length ?? 0 },
      lighting: { casters, shadowMap: shadow === 4096, receiver, pbr: surfaces.size, shadow },
      layers: cam.layers.mask,
      position: cam.position.toArray(),
      d: cam.position.distanceTo(aim),
      visible: hero.root.visible,
      stale,
    }
  }
  function pose(frame: Frame) {
    Object.assign(display, frame.display)
    const { width, height } = plan()
    if (!first && (surface.width !== width || surface.height !== height)) renderer.setSize(width, height, false)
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
    boards.step()
    hero.root.visible = false
    aim.set(p.x, frame.boom.aimY, p.z)
    if (frame.exhibit) {
      // The lens for an installation has a surveyed line of sight. The
      // ordinary orbit, its sweep history and the player are left in place.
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
    stream.density(cam, display.height, p, spatial)
    lastTime = time
    drawTrail(frame.trail, !!frame.trail.length)
  }
  function draw(frame: Frame, busy: boolean) {
    const { p } = frame
    const { fast } = display
    let stale = false
    const original = cam.updateMatrixWorld
    if (boot.debug && frame.inspect) {
      const eye = cam.position.clone()
      cam.updateMatrixWorld = function (force) {
        if (eye.distanceTo(this.position) > 0.001) stale = true
        original.call(this, force)
      }
    }
    walkers.present(frame.data, frame.count, p, cam, 0, frame.time)
    scene.updateMatrixWorld()
    renderer.info.reset()
    image!.probe.update(display.probe && !fast && !riding ? reflectiveFloor : null, p, actors, busy)
    const scenePass = () => image!.render(fast, reflectiveFloor, display.ssgi, frame.boom.revision)
    const paint = () => riding || !cam.layers.isEnabled(0) ? scenePass() : batches.render(scenePass)
    if (output && !output.motion) {
      image!.configureFsr(display.width)
      output.render(cam, display.width, display.height, '', paint, display.fsrSharpness)
    } else if (output) {
      const state = [fast, reflectiveFloor, riding, frame.boom.revision, display.probe, display.ssgi].join('/')
      output.render(cam, display.width, display.height, state, () => {
        paint()
        walkers.capturePoses(hero)
      })
    } else paint()
    if (boot.debug && frame.inspect) cam.updateMatrixWorld = original
    return stale
  }
  function reportFrame(frame: Frame, begin: number, stale: boolean) {
    const { width, height } = display
    const now = performance.now()
    const stats = {
      id: frame.id,
      presentation: output ? requested! : 'gl',
      width,
      height,
      calls: renderer.info.render.calls,
      triangles: renderer.info.render.triangles,
      textures: renderer.info.memory.textures,
      geometries: renderer.info.memory.geometries,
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
      }
      const faces = image!.probe.stats.faces
      const uploading = uploaded !== boards.stats.uploaded
      const stale = draw(data, uploading || performance.now() - begin > 7)
      if (!first)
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
      // The first frame has already drained the queue. For banded FSR,
      // report submission immediately and pace the following receipt.
      const pending = !first && output && 'afterSubmit' in output ? output.afterSubmit() : undefined
      reportFrame(data, begin, stale)
      // Attribute the wait to the following interval, which includes it.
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
