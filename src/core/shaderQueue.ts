import * as T from 'three'
import { withStationPCF } from './shadows.ts'
import { withStationSpecularAA } from './specularAA.ts'

// One queue per WebGL context and visit. A batch issues its link requests now,
// while later scene builders are still doing CPU work. Only the first draw
// needs to wait for completion. Three owns the actual program cache.
export function shaderQueue(renderer: T.WebGLRenderer, signal: AbortSignal) {
  const parallel = renderer.extensions.has('KHR_parallel_shader_compile')
  const stats = { parallel, batches: 0, programs: 0, submitMs: 0, waitMs: 0 }
  const seen = new WeakMap<T.Object3D, T.Material | T.Material[]>()
  const colored = new WeakMap<T.Material, WeakSet<T.BufferGeometry>>()
  const pending: Promise<unknown>[] = []
  const gl = renderer.getContext()

  function submit(batch: T.Object3D, camera: T.Camera, target: T.WebGLRenderTarget | null, scene?: T.Scene) {
    signal.throwIfAborted()
    const start = performance.now()
    const previous = renderer.getRenderTarget()
    const count = renderer.info.programs?.length ?? 0
    try {
      renderer.setRenderTarget(target)
      // compileAsync creates programs synchronously, then polls the driver.
      // Never leave shared chunks or the framebuffer changed across an await.
      if (parallel) {
        const task = withStationPCF(() => withStationSpecularAA(() => renderer.compileAsync(batch, camera, scene)))
        // Observe early failures even if loading is cancelled before drain().
        task.catch(() => {})
        pending.push(task)
        gl.flush()
      } else {
        withStationPCF(() => withStationSpecularAA(() => renderer.compile(batch, camera, scene)))
      }
      stats.batches++
      stats.programs += (renderer.info.programs?.length ?? 0) - count
    } finally {
      renderer.setRenderTarget(previous)
      stats.submitMs += performance.now() - start
    }
  }

  function collect(scene: T.Scene, camera: T.Camera, target: T.WebGLRenderTarget) {
    signal.throwIfAborted()
    const batch = new T.Group()
    scene.traverse((object) => {
      if (
        !(
          object instanceof T.Mesh ||
          object instanceof T.Sprite ||
          object instanceof T.Line ||
          object instanceof T.Points
        )
      )
        return
      // A rig can acquire a different fade material between loading views.
      // Distinct objects sharing one material can have different vertex layouts.
      if (seen.get(object) === object.material) return
      seen.set(object, object.material)
      // Static station batches repeatedly use the same colored unit box.
      // Let Three handle every other layout (plain, skinned, morphs, etc.).
      if (
        object instanceof T.InstancedMesh &&
        object.instanceColor &&
        !object.morphTexture &&
        !Array.isArray(object.material)
      ) {
        let shapes = colored.get(object.material)
        if (!shapes) colored.set(object.material, (shapes = new WeakSet()))
        if (shapes.has(object.geometry)) return
        shapes.add(object.geometry)
      }
      // Borrow the drawables for compile() only. add() would reparent them.
      batch.children.push(object)
    })
    if (batch.children.length) submit(batch, camera, target, scene)
  }

  async function waitForLinks() {
    signal.throwIfAborted()
    const lost = Error('WebGL context lost while preparing shaders')
    if (gl.isContextLost()) throw lost
    if (!pending.length) return
    const start = performance.now()
    let cancel!: (reason: unknown) => void
    const interrupted = new Promise<never>((_, reject) => {
      cancel = reject
    })
    const abort = () => cancel(signal.reason)
    const onLost = () => cancel(lost)
    signal.addEventListener('abort', abort, { once: true })
    renderer.domElement.addEventListener('webglcontextlost', onLost, { once: true })
    try {
      await Promise.race([Promise.all(pending.splice(0)), interrupted])
      signal.throwIfAborted()
      if (gl.isContextLost()) throw lost
    } finally {
      signal.removeEventListener('abort', abort)
      renderer.domElement.removeEventListener('webglcontextlost', onLost)
      stats.waitMs += performance.now() - start
    }
  }
  async function drain() {
    await waitForLinks()
    signal.throwIfAborted()
    // Three defers uniform and attribute discovery until first use. A cold
    // lookup during a turn can block behind all the draws already submitted.
    for (const program of renderer.info.programs ?? []) program.getUniforms()
  }
  return { collect, submit, drain, stats }
}
