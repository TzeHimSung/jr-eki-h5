import * as T from 'three'
import { advanceAtlas, needsPrint, signSheet, resizeSign } from '../printedTexture.ts'
import { projectedMip } from './textureDensity.ts'
import type { Pos } from '../world.ts'

// Reuse the actual group switch for signage with its own activation zone.
// Prediction never mutates a group's visibility, even for the next floor.
const activation = new WeakMap<T.Object3D, (p: Pos) => boolean>()
export function predictActivation(group: T.Group, test: (p: Pos) => boolean) {
  activation.set(group, test)
}
export function visibleNear(group: T.Group, test: (p: Pos) => boolean) {
  predictActivation(group, test)
  return (p: Pos) => {
    group.visible = test(p)
  }
}

const stripBytes = 2 * 1024 ** 2
const speculativeBytes = 48 * 1024 ** 2
// A soft limit for large static atlases only. Leave room for the scene,
// shadows and full-resolution HDR/history buffers on a 4 GiB GPU.
const defaultResidentBytes = 896 * 1024 ** 2
const minResidentBytes = 512 * 1024 ** 2
type Entry = {
  map: T.CanvasTexture
  meshes: T.Mesh[]
  version: number
  row: number
  size: number
  retired?: boolean
  pinned?: boolean
}

function visible(mesh: T.Mesh) {
  for (let node: T.Object3D | null = mesh; node; node = node.parent) {
    if (!node.visible) return false
  }
  return true
}

// Keep live displays and KTX2 maps on the renderer's ordinary update path.
export function textureStream(renderer: T.WebGLRenderer, signal: AbortSignal) {
  const pending = new Map<T.CanvasTexture, Entry>()
  const signs = new Map<Entry, T.Sphere[]>()
  const resident = new Map<Entry, number>()
  const stats = {
    prepared: 0,
    preparedBytes: 0,
    scaled: 0,
    promotions: 0,
    tracked: 0,
    warm: 0,
    streamed: 0,
    chunks: 0,
    inkFrames: 0,
    signFrames: 0,
    signPreloads: 0,
    bytes: 0,
    fallback: 0,
    demand: 0,
    used: 0,
    evicted: 0,
    residentBytes: 0,
    retired: 0,
  }
  // Several small maps can be revealed by the same group switch. Refresh
  // these candidates at the same cadence as the approach prediction.
  const incoming: Entry[] = []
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
      incoming.length = 0
      signs.clear()
      resident.clear()
      stats.residentBytes = 0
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
        retain(item)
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
    const { width, height } = map.source.data
    const max = renderer.capabilities.maxTextureSize
    if (
      width * height < 65536 ||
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
    if (signSheet(map)) signs.set(entry, [])
    stats.tracked++
    watch(entry)
  }

  function watch(entry: Entry) {
    const { map, size } = entry
    pending.set(map, entry)
    map.onUpdate = () => {
      if (!map.source.dataReady) return
      if (entry.row) {
        stats.fallback++
        reserved -= size
      } else if (last === -Infinity) stats.warm++
      else stats.demand++
      remove(entry)
      retain(entry)
    }
  }

  function retain(item: Entry) {
    if (item.version !== item.map.version) return
    stats.residentBytes += item.size
    resident.set(item, -1)
  }

  // Explicitly preloaded cutouts may be hidden from every warm-up view.
  // Charge them to the budget but keep their storage for the first approach.
  function prime(map: T.CanvasTexture) {
    const item = pending.get(map)
    if (item) item.pinned = true
    renderer.initTexture(map)
  }

  // Screen/frustum visibility changes on every turn. Only retire a texture
  // when *all* its owners are switched off, even across multiple floors.
  let residentLimit = defaultResidentBytes
  function setBudget(bytes: number) {
    residentLimit = Math.max(minResidentBytes, Math.min(defaultResidentBytes, Math.floor(bytes)))
  }
  let checked = -Infinity
  function trim(time: number) {
    if (stats.residentBytes <= residentLimit || time - checked < 0.16) return
    checked = time
    let count = 0
    for (const [item, since] of resident) {
      const { map } = item
      const live = map.version !== item.version || map.onUpdate !== null
      if (!live) {
        if (item.pinned) continue
        if (item.meshes.some(visible)) {
          if (since >= 0) resident.set(item, -1)
          continue
        }
        if (since < 0) {
          resident.set(item, time)
          continue
        }
        if (time - since < 2 || count >= 12 || stats.residentBytes <= residentLimit) continue
        // Keep the source canvas for regular drawing or strip prefetch on return.
        map.dispose()
        item.row = 0
        item.retired = true
        watch(item)
        stats.retired++
        count++
      }
      resident.delete(item)
      stats.residentBytes -= item.size
    }
  }

  const previous = new T.Vector3(),
    ahead = new T.Vector3(),
    approach = new T.Vector3(),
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
    // Leave time to rasterize large shelves before the first strip. Only
    // extend the lead when an actual hidden owner predicts its activation.
    approach.copy(p).sub(previous).multiplyScalar(2.75 / dt).clampLength(0, 10).add(p)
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
    incoming.length = 0
    for (const item of pending.values()) {
      const small = item.map.source.data.width * item.map.source.data.height < 500000
      if (reserved + item.size > speculativeBytes) continue
      if (item.map.version !== item.version) {
        remove(item)
        continue
      }
      for (const mesh of item.meshes) {
        // Outside an approaching activation boundary, small maps stay on
        // the normal draw path. Skip computing any bounds for those maps.
        if (small && (!mesh.parent || mesh.parent.visible || !activation.has(mesh.parent))) continue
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
        const guard = parent && activation.get(parent)
        const entering = guard && (guard(ahead) || ((small || needsPrint(item.map)) && guard(approach)))
        if (small) {
          if (entering) {
            incoming.push(item)
            break
          }
          continue
        }
        const boundary = limit !== undefined && d >= limit - 6
        if (item.retired && !entering && (parent || !mesh.visible)) continue
        // Proximity alone predicts many shops directly above or below
        // a concourse. Only their actual activation zone can invite a
        // hidden atlas into the upload queue.
        if (parent && !entering) continue
        const along = Math.max(relative.dot(forward), relative.x * x + relative.z * z)
        if (!entering && along + sphere.radius < 0.4 * d) continue
        // Prioritize crossing an actual LOD or activation boundary.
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
    if (signal.aborted) return
    trim(time)
    // A sign upload can block the GL thread for several milliseconds.
    // Submit the current image first. Share the upload slot with atlas
    // prefetch and yield once to probe faces or a busy display board.
    if (afterSubmit) {
      if (busy && !yielded) {
        yielded = true
        return
      }
      afterSubmit = yielded = false
      if (advanceDensity(anchor.copy(p), lastFocal, false)) {
        stats.signFrames++
        return
      }
    }
    if ((!pending.size && !speculative.size) || busy) return
    if (!active && upcoming && preloadSign()) return
    if (!active && time - last >= 0.16) choose(camera, p, time)
    while (!active && incoming.length) {
      const next = incoming.pop()!
      // A normal draw, a resize or another upload may have won the slot.
      if (pending.get(next.map) === next && reserved + next.size <= speculativeBytes) active = next
    }
    if (!active) return
    const item = active
    const { map, row } = item
    if (map.version !== item.version) {
      if (row) reserved -= item.size
      remove(item)
      return
    }
    // Rasterizing an entire shop atlas and transferring the first strip
    // together can stall the device. Never submit partially painted ink.
    if (!row && advanceAtlas(map, 1.6)) {
      stats.inkFrames++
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
  // These signs are static even when their parent floor is switched off.
  // Treat instances separately. A single sphere enclosing a train platform
  // would keep every sign at full resolution at every point along the tracks.
  const anchor = new T.Vector3()
  const lastEye = new T.Vector3(Infinity, 0, 0)
  const matrix = new T.Matrix4()
  let lastFocal = 0
  let upcoming: MapIterator<Entry> | undefined
  let sweep: ReturnType<typeof signs.entries> | undefined
  let afterSubmit = false, yielded = false
  function density(camera: T.PerspectiveCamera, outputHeight: number, p: Pos, defer = false) {
    const focal = 0.5 * outputHeight * camera.projectionMatrix.elements[5]
    // Anchor to the player, with clearance for the camera boom. Orbiting
    // must not repeatedly repaint the same cluster of signs.
    const eye = anchor.copy(p)
    const travel = eye.distanceToSquared(lastEye)
    const immediate = lastFocal !== focal || travel >= 16
    if (!immediate && !sweep && travel < 2.25) return
    if (immediate || !sweep) {
      lastFocal = focal
      lastEye.copy(eye)
      sweep = signs.entries()
      upcoming = defer ? signs.keys() : undefined
    }
    afterSubmit = defer && !immediate
    if (!afterSubmit) {
      yielded = false
      advanceDensity(eye, focal, immediate)
    }
  }
  function advanceDensity(eye: T.Vector3, focal: number, immediate: boolean) {
    if (!sweep) return false
    // The mip threshold includes 4 m of approach margin. During a walk
    // advance the iterator over cold maps, replacing at most one resident
    // texture each frame. A warp or resize restarts at full priority.
    for (let next = sweep.next(); !next.done; next = sweep.next()) {
      const [entry, bounds] = next.value
      const { map } = entry
      if (active === entry || speculative.has(entry) || map.version !== entry.version) continue
      const sheet = signSheet(map)
      if (!sheet) continue
      if (!bounds.length) {
        for (const mesh of entry.meshes) {
          const g = mesh.geometry
          if (!g.boundingSphere) g.computeBoundingSphere()
          if (!g.boundingSphere) continue
          if (mesh instanceof T.InstancedMesh) {
            for (let i = 0; i < mesh.count; i++) {
              mesh.getMatrixAt(i, matrix)
              bounds.push(g.boundingSphere.clone().applyMatrix4(matrix.premultiply(mesh.matrixWorld)))
            }
          } else bounds.push(g.boundingSphere.clone().applyMatrix4(mesh.matrixWorld))
        }
      }
      const mip = projectedMip(bounds, eye, focal, Math.max(sheet.width, sheet.height), sheet.mip, 9)
      if (mip === sheet.mip) continue
      // Keep a resident full-size image until the coarsest level would
      // suffice. Avoid disposing and re-uploading it at each intermediate step.
      if (mip === 1 && !sheet.mip && resident.has(entry)) continue
      const loaded = resident.delete(entry)
      if (loaded) stats.residentBytes -= entry.size
      if (mip < sheet.mip) stats.promotions++
      stats.scaled += Number(mip > 0) - Number(sheet.mip > 0)
      resizeSign(map, mip)
      entry.size = Math.ceil(map.source.data.width * map.source.data.height * 4 * (map.generateMipmaps ? 4 / 3 : 1))
      entry.version = map.version
      entry.row = 0
      watch(entry)
      if (loaded && !immediate) {
        if (entry.meshes.some(visible)) renderer.initTexture(map)
        return true
      }
    }
    sweep = undefined
    return false
  }
  const allowance = 20 * 1024 ** 2
  function smallSign(entry: Entry) {
    return entry.size <= 128 * 1024 && stats.preparedBytes + entry.size <= allowance
  }
  // Newly enabled groups can turn into view together. Spend only the
  // unused entry allowance, one distant sign per free frame. A live group
  // and the mesh's distance flag must both agree before preloading.
  function preloadSign() {
    while (upcoming) {
      const next = upcoming.next()
      if (next.done) {
        upcoming = undefined
        break
      }
      const entry = next.value
      const { map } = entry
      if (!pending.has(map) || !smallSign(entry) || map.version !== entry.version ||
          signSheet(map)?.mip !== 2 || !needsPrint(map) || !entry.meshes.some(visible)) continue
      renderer.initTexture(map)
      if (resident.has(entry)) {
        stats.preparedBytes += entry.size
        stats.signPreloads++
      }
      return true
    }
    return false
  }
  // A group may reveal an entire platform in a single frame. Prepare the
  // ink of adjacent platforms during entry, after the five camera views.
  // Only small, already downsampled signs get a short upload head start.
  // Charge them to residency and leave strip reservations for large atlases.
  function prepareSigns(p: Pos) {
    const origin = anchor.copy(p)
    for (const [entry, bounds] of signs) {
      if (!pending.has(entry.map) || !needsPrint(entry.map)) continue
      if (entry.map.userData.prepaint || bounds.some(({ center, radius }) =>
        Math.abs(center.y - p.y) <= 12 + radius && center.distanceTo(origin) < 155 + radius,
      )) {
        const { map, size } = entry
        if (signSheet(map)?.mip && smallSign(entry)) {
          renderer.initTexture(map)
          if (resident.has(entry)) {
            stats.preparedBytes += size
            resident.set(entry, 4)
          }
        } else {
          void map.image
        }
        stats.prepared++
      }
    }
  }
  return { track, prime, step, density, prepareSigns, setBudget, stats }
}
