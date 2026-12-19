import * as T from 'three'
import type { Pos } from '../../core/world.ts'

// Reuse the actual group switch for signage with its own activation zone.
// Prediction never mutates a group's visibility, even for the next floor.
const activation = new WeakMap<T.Object3D, (p: Pos) => boolean>()
export function visibleNear(group: T.Group, test: (p: Pos) => boolean) {
  activation.set(group, test)
  return (p: Pos) => {
    group.visible = test(p)
  }
}

const stripBytes = 2 * 1024 ** 2
const speculativeBytes = 48 * 1024 ** 2
type Entry = {
  map: T.CanvasTexture
  meshes: T.Mesh[]
  version: number
  row: number
  size: number
}

// Only predict first use. Live displays, KTX2 maps and images already seen
// during warm-up continue to use the renderer's ordinary update path.
export function textureStream(renderer: T.WebGLRenderer, signal: AbortSignal) {
  const pending = new Map<T.CanvasTexture, Entry>()
  const stats = {
    tracked: 0,
    warm: 0,
    streamed: 0,
    chunks: 0,
    bytes: 0,
    fallback: 0,
    demand: 0,
    used: 0,
    evicted: 0,
  }
  let active: Entry | undefined
  let reserved = 0
  const speculative = new Map<Entry, { origin: T.Vector3; release: () => void }>()
  let last = -Infinity
  function remove(item: Entry) {
    if (active === item) active = undefined
    pending.delete(item.map)
    item.map.onUpdate = null
  }
  signal.addEventListener(
    'abort',
    () => {
      for (const item of pending.values()) remove(item)
      for (const { release } of speculative.values()) release()
    },
    { once: true },
  )

  // Charge only images not yet drawn. The first real material draw (including
  // mirrors) returns its reservation. Retire unused predictions after a walk
  // to a different area. A later visit to the same sign still uploads normally.
  function observe(item: Entry, p: Pos) {
    const hooks = new Map<T.Material, T.Material['onBeforeRender']>()
    function release() {
      for (const [material, prior] of hooks) material.onBeforeRender = prior
      speculative.delete(item)
      reserved -= item.size
    }
    for (const { material } of item.meshes) {
      if (Array.isArray(material) || !('map' in material) || material.map !== item.map || hooks.has(material))
        continue
      const before = material.onBeforeRender
      hooks.set(material, before)
      material.onBeforeRender = function (...args) {
        release()
        stats.used++
        before.apply(this, args)
      }
    }
    speculative.set(item, { origin: new T.Vector3().copy(p), release })
  }

  function track(mesh: T.Mesh) {
    if (signal.aborted || Array.isArray(mesh.material) || !('map' in mesh.material)) return
    const map = mesh.material.map
    if (!(map instanceof T.CanvasTexture)) return
    const { width, height } = map.image
    const max = renderer.capabilities.maxTextureSize
    if (
      width * height < 500000 ||
      width > max ||
      height > max ||
      !map.source.dataReady ||
      map.type !== T.UnsignedByteType ||
      map.format !== T.RGBAFormat ||
      map.mipmaps.length ||
      !map.mipmapsAutoUpdate
    )
      return
    const item = pending.get(map)
    if (item) {
      item.meshes.push(mesh)
      return
    }
    if (map.onUpdate) return
    const size = Math.ceil(width * height * 4 * (map.generateMipmaps ? 4 / 3 : 1))
    const entry = { map, meshes: [mesh], version: map.version, row: 0, size }
    pending.set(map, entry)
    stats.tracked++
    map.onUpdate = () => {
      if (!map.source.dataReady) return
      if (entry.row) {
        stats.fallback++
        reserved -= size
      } else if (last === -Infinity) stats.warm++
      else stats.demand++
      remove(entry)
    }
  }

  const previous = new T.Vector3(),
    ahead = new T.Vector3(),
    forward = new T.Vector3(),
    relative = new T.Vector3()
  const sphere = new T.Sphere()
  let yaw = 0
  function choose(camera: T.PerspectiveCamera, p: Pos, time: number) {
    const dt = time - last
    last = time
    ahead
      .copy(p)
      .sub(previous)
      .multiplyScalar(1.5 / dt)
      .clampLength(0, 8)
      .add(p)
    previous.copy(p)
    forward.set(0, 0, -1).applyQuaternion(camera.quaternion)
    const angle = Math.atan2(forward.x, forward.z)
    const x = Math.sin(angle),
      z = Math.cos(angle)
    const velocity = Math.atan2(Math.sin(angle - yaw), Math.cos(angle - yaw)) / dt
    yaw = angle
    const look = angle + T.MathUtils.clamp(velocity * 0.45, -1.3, 1.3)
    forward.set(Math.sin(look), 0, Math.cos(look))
    for (const [item, { origin, release }] of speculative) {
      if (origin.distanceToSquared(p) > 32 ** 2) {
        release()
        item.map.dispose()
        stats.evicted++
      }
    }
    let best = Infinity
    for (const item of pending.values()) {
      if (reserved + item.size > speculativeBytes) continue
      if (item.map.version !== item.version) {
        remove(item)
        continue
      }
      for (const mesh of item.meshes) {
        if (!camera.layers.test(mesh.layers)) continue
        const shape = mesh instanceof T.InstancedMesh ? mesh : mesh.geometry
        if (!shape.boundingSphere) shape.computeBoundingSphere()
        if (!shape.boundingSphere) continue
        sphere.copy(shape.boundingSphere).applyMatrix4(mesh.matrixWorld)
        relative.subVectors(sphere.center, ahead)
        const d = relative.length() - sphere.radius
        const limit = mesh.userData.drawDistance
        if (d > (limit ?? 125) + 2) continue
        let parent = mesh.parent
        while (parent?.visible) parent = parent.parent
        const entering = parent && activation.get(parent)?.(ahead)
        const boundary = limit !== undefined && d >= limit - 6
        if (parent && !entering) {
          // Avoid filling the queue with hidden floors and remote districts.
          if (Math.abs(relative.y) > 10 || (!boundary && !mesh.userData.vertexMotion && d > 45)) continue
        }
        const along = Math.max(relative.dot(forward), relative.x * x + relative.z * z)
        if (!entering && along + sphere.radius < 0.4 * d) continue
        // Prioritize crossing an actual LOD boundary over a distant sign
        // hidden by a parent whose activation distance is unknown.
        const score = d + 0.35 * (d - along) + (parent ? 30 : 0) - (entering || boundary ? 160 : 0)
        if (score < best) {
          best = score
          active = item
        }
      }
    }
  }

  // The source is never bound as a GPU texture. WebGL2 copies just the
  // specified rows directly from the canvas, without reading pixels into JS.
  const source = new T.Texture()
  const box = new T.Box2(),
    offset = new T.Vector2()
  function step(camera: T.PerspectiveCamera, p: Pos, time: number, busy: boolean) {
    if (signal.aborted || (!pending.size && !speculative.size) || busy) return
    if (!active && time - last >= 0.16) choose(camera, p, time)
    if (!active) return
    const item = active
    const { map, row } = item
    if (map.version !== item.version) {
      reserved -= item.size
      remove(item)
      return
    }
    const { width, height } = map.image
    const rows = Math.min(height - row, Math.floor(stripBytes / (width * 4)))
    const done = row + rows === height
    if (!row) reserved += item.size
    source.image = map.image
    box.min.set(0, row)
    box.max.set(width, row + rows)
    offset.set(0, row)
    try {
      // Reserve storage without a full source upload. Reuse it across strips.
      map.source.dataReady = false
      map.mipmapsAutoUpdate = false
      renderer.initTexture(map)
      map.mipmapsAutoUpdate = done
      renderer.copyTextureToTexture(source, map, box, offset)
    } finally {
      map.source.dataReady = true
      map.mipmapsAutoUpdate = true
      source.image = null
    }
    item.row += rows
    stats.chunks++
    stats.bytes += rows * width * 4
    if (done) {
      stats.streamed++
      remove(item)
      observe(item, p)
    } else {
      // Leave partial textures dirty between frames. A sudden turn, mirror
      // or shadow draw therefore uploads the complete image before sampling.
      map.needsUpdate = true
      item.version = map.version
    }
  }
  return { track, step, stats }
}
