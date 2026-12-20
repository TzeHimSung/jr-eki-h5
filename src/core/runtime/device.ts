import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js'
import { disposeScene, loadTogether } from '../lifecycle.ts'
import { resetArt } from '../art.ts'
import { prepareStationMatrices } from '../stationMatrices.ts'
import { tightenBatchBounds } from '../batchBounds.ts'
import { cameraClip } from '../cameraClip.ts'
import { cameraBoom, predictBoom } from '../boom.ts'
import { firstFrameReady } from '../firstFrame.ts'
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
  const renderer = new T.WebGLRenderer({
    canvas,
    powerPreference: 'high-performance',
    reversedDepthBuffer: true,
  })
  renderer.info.autoReset = false
  const gl = renderer.getContext()
  const scene = new T.Scene(),
    cam = walkCamera(renderer.capabilities.reversedDepthBuffer)
  let image: ReturnType<typeof film> | undefined
  const textures = new KTX2Loader().setTranscoderPath('').detectSupport(renderer).setWorkerLimit(4)
  signal.addEventListener(
    'abort',
    () => {
      render.close()
      loader.close()
      textures.dispose()
      image?.dispose()
      disposeScene(scene, renderer)
      resetArt()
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
  image = film(renderer, scene, cam, signal)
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
    hooks.buildScene({
      scene,
      textures,
      display,
      signal,
      district,
      enqueueShaders: image.enqueue,
      boards: boards.request,
    }),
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
  const hero = traveller(true)
  scene.add(hero.root)
  const walkers = crowds(scene, others, looks, { renderer, signal })
  const drawTrail = trail(scene)
  let riding = false
  let reflectiveFloor: number | null = null
  scene.updateMatrixWorld(true)
  // The cabin mirror and HDR pass share the same world matrices.
  scene.matrixWorldAutoUpdate = false
  prepareStationMatrices(scene)
  const details: { mesh: T.InstancedMesh; radius: number }[] = []
  // Large cutout atlases can be out of range in every loading view.
  // Allocate their texture storage while the driver finishes linking.
  const stream = textureStream(renderer, signal)
  const cutouts = new Set<T.CanvasTexture>()
  scene.traverse((obj) => {
    if (obj instanceof T.Mesh) stream.track(obj)
    if (obj instanceof T.Mesh && obj.material instanceof T.MeshStandardMaterial) {
      const m = obj.material
      if (
        m.alphaTest > 0 &&
        m.map instanceof T.CanvasTexture &&
        m.map.image.width * m.map.image.height >= 1024 ** 2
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
      if (obj.userData.drawDistance !== undefined)
        details.push({ mesh: obj, radius: obj.userData.drawDistance })
    }
  })
  const tmp = new T.Vector3(),
    aim = new T.Vector3(),
    offset = new T.Vector3()
  let revision = -1,
    previous = 0,
    lastTime = 0,
    first = true,
    firstFrameWaitMs = 0,
    lastSubmit = 0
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
      walkers.present(frame.data, frame.count, frame.p, cam)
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
    cam.quaternion.copy(direction)
    renderer.setSize(display.width, display.height, false)
  }

  // Only test sessions explicitly request a synchronous pixel readback.
  function inspect(frame: Frame, stale: boolean) {
    const w = gl.drawingBufferWidth,
      h = gl.drawingBufferHeight
    const row = new Uint8Array(w * 4)
    gl.readPixels(0, Math.floor(h / 2), w, 1, gl.RGBA, gl.UNSIGNED_BYTE, row)
    const colors = new Set(new Uint32Array(row.buffer)).size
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
      firstFrameWaitMs,
      reflection: target && { width: target.width, height: target.height, hits },
      boards: boards.stats,
      streaming: stream.stats,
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
    const { width, height } = display
    if (!first && (canvas.width !== width || canvas.height !== height)) renderer.setSize(width, height, false)
    const { p, time } = frame
    if (cam.aspect !== frame.aspect || first) {
      cam.aspect = frame.aspect
      cam.fov = cam.aspect > 2 ? 53 : 56
      cam.updateProjectionMatrix()
    }
    cam.layers.mask = frame.layers
    cam.position.fromArray(frame.eye)
    cam.quaternion.fromArray(frame.rotation)
    hero.root.position.copy(p)
    hero.root.rotation.y = frame.yaw
    hero.applyPose(frame.player, 0)
    riding = !!frame.ride
    for (const { mesh, radius } of details) {
      mesh.visible =
        tmp.copy(mesh.boundingSphere!.center).applyMatrix4(mesh.matrixWorld).distanceTo(p) <
        radius + mesh.boundingSphere!.radius
    }
    reflectiveFloor = animate(frame)
    boards.step()
    hero.root.visible = false
    aim.set(p.x, frame.boom.aimY, p.z)
    if (!riding) {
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
    lastTime = time
    drawTrail(frame.trail, !!frame.trail.length)
  }
  function draw(frame: Frame) {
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
    walkers.present(frame.data, frame.count, p, cam)
    scene.updateMatrixWorld()
    renderer.info.reset()
    image!.render(fast, reflectiveFloor)
    if (boot.debug && frame.inspect) cam.updateMatrixWorld = original
    return stale
  }
  function reportFrame(frame: Frame, begin: number, stale: boolean) {
    const { width, height } = display
    const now = performance.now()
    const stats = {
      id: frame.id,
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
      const stale = draw(data)
      if (!first)
        stream.step(
          cam,
          data.p,
          data.time,
          uploaded !== boards.stats.uploaded || performance.now() - begin > 30,
        )
      if (first) {
        const submitted = performance.now()
        await firstFrameReady(gl, signal)
        if (signal.aborted) return
        firstFrameWaitMs = performance.now() - submitted
      }
      reportFrame(data, begin, stale)
      render.postMessage({ kind: 'submitted', id: data.id } satisfies DeviceReceipt)
    } catch (error) {
      if (signal.aborted) return
      report({ kind: 'error', error: String(error) })
    }
  }
  report({ kind: 'ready' })
}
