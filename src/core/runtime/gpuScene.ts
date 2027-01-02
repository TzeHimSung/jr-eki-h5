import * as T from 'three'
import { packVelocity } from '../objectMotion.ts'
import { rigidPalette } from '../rigidPalette.ts'
import { cube, solid, steel } from '../art.ts'
import type { decodeLight } from '../bakedLight.ts'
import { gpuSurface } from './gpuSurface.ts'
import { buffers, upload, vertex, visibility, type Target } from './gpuVisibility.ts'

type Palette = { palette: Float32Array; width: number; height: number }
type Geometry = { vb: GPUBuffer; ib: GPUBuffer; count: number; version: number; index: number }
type Slot = {
  start: number
  world: T.Matrix4
  matrixVersion: number
  colorVersion: number
  n: number
  material: Float32Array
  large: number[]
  indirect: boolean
  geo: T.BufferGeometry
}
type Draw = {
  geo: Geometry
  pipeline: GPURenderPipeline
  texture: GPUBindGroup
  offset: number
  count: number
  start: number
  n: number
  index: number
  order: number
  distance: number
}

export async function openScene(
  target: Target,
  scene: T.Scene,
  data: ReturnType<typeof decodeLight>,
  palette?: Palette,
) {
  const { device } = target
  device.pushErrorScope('validation')
  device.pushErrorScope('out-of-memory')
  try {
    return await create(target, scene, data, palette)
  } finally {
    const memory = await device.popErrorScope()
    const error = await device.popErrorScope()
    if (memory || error) throw Error((memory ?? error)!.message)
  }
}

async function create(target: Target, scene: T.Scene, data: ReturnType<typeof decodeLight>, palette?: Palette) {
  const { device } = target
  let capacity = 32768,
    drawLimit = 1024
  scene.traverse((o) => {
    if (!(o instanceof T.Mesh)) return
    const groups = Array.isArray(o.material) ? o.geometry.groups.length : 1
    capacity += groups * (o instanceof T.InstancedMesh ? o.instanceMatrix.count : 1)
    drawLimit += groups
  })
  if (
    capacity * 96 > device.limits.maxStorageBufferBindingSize ||
    Math.ceil(capacity / 128) + drawLimit > device.limits.maxComputeWorkgroupsPerDimension
  )
    throw Error(
      'Scene exceeds adapter storage or dispatch capacity: ' + capacity + ' instances, ' + drawLimit + ' draws',
    )
  const buf = buffers(device)
  const camera = buf.uniform(1024),
    models = buf.storage(capacity * 64),
    ids = buf.storage(capacity * 4)
  const materials = buf.storage(capacity * 96),
    poses = buf.storage(8 << 20)
  const skeletons = new Map<T.Skeleton, number>()
  // The low half holds dynamic joints and rigid poses. The high half
  // stores immutable sparse expression deltas packed by the motion pass.
  const bones = new Float32Array(poses.size / 8)
  let deltaStart = bones.length / 4
  if (palette) upload(device, poses, palette.palette)
  const palettes = new Map<Float32Array, number>()
  const parents: T.Matrix4[] = []
  let poseStart = (palette?.palette.length ?? 0) / 16
  scene.traverse((o) => {
    const frames = o instanceof T.InstancedMesh && rigidPalette.get(o)
    if (!frames || palettes.has(frames)) return
    palettes.set(frames, poseStart)
    poseStart += frames.length / 4
  })
  // Car poses are relative to the moving consist. Each slot belongs to
  // exactly one rigid group, even when multiple materials share it.
  scene.traverse((o) => {
    if (!(o instanceof T.InstancedMesh)) return
    const frames = rigidPalette.get(o)
    if (!frames) return
    const base = palettes.get(frames)!
    for (let i = 0; i < o.count; i++) parents[base + o.instanceMatrix.array[i * 16 + 3]] = o.matrixWorld
  })
  const rigStart = (palette?.palette.length ?? 0) / 16
  if (poseStart * 16 > bones.length) throw Error('Rigid palette capacity exceeded')
  let nextBone = poseStart
  const surface = gpuSurface(device, scene, data, camera, models, ids, materials, poses)
  const module = device.createShaderModule({ label: 'Station surface', code: surface.code })
  const errors = (await module.getCompilationInfo()).messages.filter((m) => m.type === 'error')
  if (errors.length) throw Error(errors.map((e) => e.lineNum + ' ' + e.message).join('\n'))
  const pipelines = new Map<number, GPURenderPipeline>()
  function pipeline(m: T.Material, samples: number) {
    const additive = m.blending === T.AdditiveBlending
    const key =
      Number(additive) * 512 +
      m.side +
      4 * (+m.transparent + 2 * (+m.depthWrite + 2 * (+m.depthTest + 2 * samples)))
    let pipe = pipelines.get(key)
    if (!pipe) {
      pipe = device.createRenderPipeline({
        layout: surface.layout,
        vertex: { module, entryPoint: 'vs', buffers: [vertex] },
        fragment: {
          module,
          entryPoint: 'fs',
          targets: [
            {
              format: 'rgba16float',
              blend: m.transparent
                ? {
                    color: { srcFactor: 'src-alpha', dstFactor: additive ? 'one' : 'one-minus-src-alpha' },
                    alpha: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha' },
                  }
                : undefined,
            },
          ],
        },
        primitive: { cullMode: m.side === T.DoubleSide ? 'none' : m.side === T.BackSide ? 'front' : 'back' },
        depthStencil: {
          format: 'depth32float',
          depthWriteEnabled: m.depthWrite,
          depthCompare: m.depthTest ? 'greater-equal' : 'always',
        },
        multisample: { count: samples },
      })
      pipelines.set(key, pipe)
    }
    return pipe
  }
  const culling = visibility(target, camera, models, ids, capacity, drawLimit)
  const stats = {
    algorithm: 'scene',
    textures: surface.textureStats,
    frames: 0,
    geometries: 0,
    calls: 0,
    candidates: 0,
    skinned: 0,
    transparent: 0,
    resident: 0,
    visibility: culling.stats,
  }
  const geometries = new WeakMap<T.BufferGeometry, Geometry>()
  const slots = new WeakMap<T.Mesh, Slot[]>()
  function geometry(g: T.BufferGeometry) {
    let cached = geometries.get(g)
    const { position: p, normal: n, uv, skinIndex: joint, skinWeight: weight } = g.attributes
    const c = g.attributes.front ?? g.attributes.color
    const version = p instanceof T.BufferAttribute ? p.version : p.data.version
    const count = g.index?.count ?? p.count
    if (cached && cached.version === version && cached.index === (g.index?.version ?? 0) && cached.count === count)
      return cached
    const v = new Float32Array(p.count * 16)
    if (g.morphAttributes.position?.length) {
      const ranges = new Uint32Array(p.count * 6)
      const deltas = packVelocity(g, ranges.buffer)
      if (deltas) {
        if (deltaStart * 16 + deltas.byteLength > poses.size) throw Error('Expression capacity exceeded')
        upload(device, poses, deltas, deltaStart * 4)
        const words = new Uint32Array(v.buffer)
        for (let i = 0; i < p.count; i++) {
          const range = ranges[i * 6 + 5]
          if (range) words[i * 16 + 15] = range + deltaStart
        }
        deltaStart += deltas.length / 4
      }
    }
    for (let i = 0; i < p.count; i++) {
      const k = i * 16
      v[k] = p.getX(i)
      v[k + 1] = p.getY(i)
      v[k + 2] = p.getZ(i)
      v[k + 3] = n?.getX(i) ?? 0
      v[k + 4] = n?.getY(i) ?? 1
      v[k + 5] = n?.getZ(i) ?? 0
      v[k + 6] = c?.getX(i) ?? g.attributes.garment?.getX(i) ?? 1
      v[k + 7] = c?.getY(i) ?? 1
      v[k + 8] = c?.getZ(i) ?? 1
      v[k + 9] = uv?.getX(i) ?? 0
      v[k + 10] = uv?.getY(i) ?? 0
      v[k + 11] = joint?.getX(i) ?? 0
      v[k + 12] = joint?.getY(i) ?? 0
      v[k + 13] = weight?.getX(i) ?? 1
      v[k + 14] = weight?.getY(i) ?? 0
    }
    const indices = g.index ? new Uint32Array(g.index.array) : Uint32Array.from({ length: p.count }, (_, i) => i)
    if (!cached || cached.vb.size !== v.byteLength || cached.ib.size !== indices.byteLength) {
      if (cached) {
        cached.vb.destroy()
        cached.ib.destroy()
      } else stats.geometries++
      cached = { vb: buf.mesh(v.byteLength), ib: buf.mesh(indices.byteLength, true), count, version, index: 0 }
      geometries.set(g, cached)
    }
    cached.version = version
    cached.index = g.index?.version ?? 0
    upload(device, cached.vb, v)
    upload(device, cached.ib, indices)
    return cached
  }
  const box = geometry(cube)
  const identity = Uint32Array.from({ length: capacity }, (_, i) => i)
  upload(device, ids, identity)
  const model = new T.Matrix4(),
    bone = new T.Matrix4(),
    center = new T.Vector3(),
    size = new T.Vector3()
  const base = new Float32Array(24),
    bounds = new T.Box3()
  let transforms = new Float32Array(0),
    paint = new Float32Array(0),
    tasks = new Float32Array(0)
  let next = 0
  const opaque: Draw[] = [],
    translucent: Draw[] = []
  const frustum = new T.Frustum(),
    vp = new T.Matrix4()
  const origin = new T.Vector3()
  function submit(
    mesh: T.Mesh,
    material: T.Material,
    part: number,
    index: number,
    length: number,
    cam: T.Camera,
    samples: number,
  ) {
    const inst = mesh instanceof T.InstancedMesh ? mesh : undefined
    const n = inst?.count ?? 1
    if (!material.visible || !n || length <= 0) return
    const g = mesh.geometry
    const geo = geometry(g)
    const start = Math.max(index, g.drawRange.start)
    const count = Math.min(index + length, geo.count, g.drawRange.start + g.drawRange.count) - start
    if (count <= 0) return
    let list = slots.get(mesh)
    if (!list) slots.set(mesh, (list = []))
    let slot = list[part]
    if (!slot) {
      const reserved = inst?.instanceMatrix.count ?? 1
      slot = list[part] = {
        start: next,
        world: new T.Matrix4(),
        matrixVersion: -1,
        colorVersion: -1,
        n: -1,
        material: new Float32Array(24),
        large: [],
        indirect: false,
        geo: g,
      }
      next += reserved
      if (next > capacity) throw Error('Native instance capacity exceeded')
    }
    const outfit = g.attributes.outfit
    const rigid = inst && rigidPalette.get(inst)
    const indirect =
      !!inst &&
      n >= 8 &&
      !material.transparent &&
      !outfit &&
      !mesh.userData.vertexMotion &&
      mesh.frustumCulled &&
      !Array.isArray(mesh.material) &&
      start === 0 &&
      count === geo.count &&
      inst.instanceMatrix.usage === T.StaticDrawUsage
    const matrixVersion = inst?.instanceMatrix.version ?? 0,
      colorVersion = inst?.instanceColor?.version ?? 0
    const changed =
      slot.geo !== g ||
      slot.n !== n ||
      slot.indirect !== indirect ||
      slot.matrixVersion !== matrixVersion ||
      (!rigid && !slot.world.equals(mesh.matrixWorld))
    surface.write(base, 0, material, mesh)
    base[23] = 0
    base[20] = -1
    base[21] = material.opacity
    base[22] = material.alphaTest
    if (rigid) base[20] = -2
    if (mesh instanceof T.SkinnedMesh) {
      const sk = mesh.skeleton
      let first = skeletons.get(sk)
      if (first === undefined) {
        first = nextBone + 1
        nextBone = first + sk.bones.length
        if (nextBone * 16 > bones.length) throw Error('Skeleton palette capacity exceeded')
        skeletons.set(sk, first)
        sk.update()
        const weights = (first - 1) * 16
        bones.fill(0, weights, weights + 16)
        if (mesh.morphTargetInfluences) bones.set(mesh.morphTargetInfluences, weights)
        for (let j = 0; j < sk.bones.length; j++) {
          bone
            .fromArray(sk.boneMatrices!, j * 16)
            .premultiply(mesh.bindMatrixInverse)
            .multiply(mesh.bindMatrix)
          bone.toArray(bones, (first + j) * 16)
        }
      }
      base[20] = first
    }
    let repaint: boolean = changed || slot.colorVersion !== colorVersion || !!outfit
    for (let i = 0; !repaint && i < base.length; i++) repaint = base[i] !== slot.material[i]
    const offset = slot.start
    if (repaint) {
      if (paint.length < n * 24) {
        const capacity = Math.max(n, 512)
        transforms = new Float32Array(capacity * 16)
        paint = new Float32Array(capacity * 24)
        tasks = new Float32Array(capacity * 8)
      }
      if (indirect && changed && !g.boundingBox) g.computeBoundingBox()
      if (changed) slot.large.length = 0
      const occluder =
        indirect &&
        g === cube &&
        (material === solid || material === steel) &&
        material.side === T.FrontSide &&
        material.depthWrite &&
        !material.alphaTest &&
        !material.alphaHash
      const colors = inst?.instanceColor
      for (let i = 0; i < n; i++) {
        const k = i * 24
        paint.set(base, k)
        if (colors) {
          paint[k] *= colors.getX(i)
          paint[k + 1] *= colors.getY(i)
          paint[k + 2] *= colors.getZ(i)
        }
        if (outfit && palette) {
          paint[k + 4] = outfit.getX(i)
          paint[k + 5] = outfit.getY(i)
          paint[k + 6] = outfit.getZ(i)
          paint[k + 23] = 1 + Math.floor(outfit.getW(i) / palette.height)
          paint[k + 20] = ((outfit.getW(i) % palette.height) * palette.width) / 4
        }
        if (!changed) continue
        if (inst) {
          inst.getMatrixAt(i, model)
          if (rigid) {
            model.elements[3] += palettes.get(rigid)!
          } else model.premultiply(mesh.matrixWorld)
        } else model.copy(mesh.matrixWorld)
        model.toArray(transforms, i * 16)
        if (indirect) {
          bounds.copy(g.boundingBox!).applyMatrix4(model)
          bounds.getCenter(center).toArray(tasks, i * 8)
          bounds
            .getSize(size)
            .multiplyScalar(0.5)
            .toArray(tasks, i * 8 + 4)
          const cover = occluder && size.x * size.y + size.y * size.z + size.x * size.z >= 2
          tasks[i * 8 + 7] = +cover
          if (cover) slot.large.push(offset + i)
        }
      }
      upload(device, materials, paint, offset * 24, n * 24)
      if (changed) {
        upload(device, models, transforms, offset * 16, n * 16)
        if (indirect) upload(device, culling.tasks, tasks, offset * 8, n * 8)
        else if (slot.indirect) upload(device, ids, identity.subarray(offset, offset + n), offset)
      }
      slot.world.copy(mesh.matrixWorld)
      slot.n = n
      slot.geo = g
      slot.indirect = indirect
      slot.matrixVersion = matrixVersion
      slot.colorVersion = colorVersion
      slot.material.set(base)
    }
    const texture = surface.texture((material as T.MeshStandardMaterial).map ?? null, material)
    const dest = material.transparent ? translucent : opaque
    // Transparent instance vertices can be far from their parent origin.
    const sphere = inst?.boundingSphere ?? g.boundingSphere
    const distance = material.transparent
      ? (sphere
          ? origin.copy(sphere.center).applyMatrix4(mesh.matrixWorld)
          : origin.setFromMatrixPosition(mesh.matrixWorld)
        ).distanceToSquared(cam.position)
      : 0
    dest.push({
      geo,
      pipeline: pipeline(material, samples),
      texture,
      n,
      index: start,
      count,
      start: offset,
      offset: indirect ? culling.add(offset, n, count, slot.large) : -1,
      order: mesh.renderOrder,
      distance,
    })
    if (indirect) stats.candidates += n
  }
  function render(cam: T.Camera, w: number, h: number, fast: boolean, inspect: boolean) {
    const frame = culling.reset(w, h, fast)
    cam.updateMatrixWorld()
    vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)
    frustum.setFromProjectionMatrix(vp, cam.coordinateSystem, true)
    surface.update(cam, vp)
    opaque.length = translucent.length = 0
    stats.candidates = 0
    skeletons.clear()
    nextBone = poseStart
    scene.traverseVisible((o) => {
      if (!(o instanceof T.Mesh) || !o.layers.test(cam.layers) || !o.geometry.attributes.position?.count) return
      if (o.frustumCulled && !o.intersectsFrustum(frustum)) return
      const m = o.material
      if (Array.isArray(m)) {
        o.geometry.groups.forEach((group: { materialIndex?: number; start: number; count: number }, i: number) => {
          const mat = m[group.materialIndex ?? 0]
          if (mat) submit(o, mat, i, group.start, group.count, cam, frame.samples)
        })
      } else submit(o, m, 0, 0, Infinity, cam, frame.samples)
    })
    for (const [frames, start] of palettes) {
      for (let j = 0; j < frames.length; j += 4) {
        const c = frames[j],
          s = frames[j + 1]
        bone.set(c, 0, -s, frames[j + 2], 0, 1, 0, 0, s, 0, c, frames[j + 3], 0, 0, 0, 1)
        const parent = parents[start + j / 4]
        if (parent) bone.premultiply(parent)
        bone.toArray(bones, (start + j / 4) * 16)
      }
    }
    upload(device, poses, bones.subarray(rigStart * 16, nextBone * 16), rigStart * 16)
    const encoder = device.createCommandEncoder()
    const bg = scene.background instanceof T.Color ? scene.background : (scene.fog?.color ?? new T.Color(0x647b96))
    const pass = frame.begin(encoder, box, [bg.r, bg.g, bg.b, 1])
    opaque.sort((a, b) => a.order - b.order)
    translucent.sort((a, b) => a.order - b.order || b.distance - a.distance)
    let direct = 0,
      last: Draw | undefined
    for (const list of [opaque, translucent])
      for (const d of list) {
        if (last?.pipeline !== d.pipeline) pass.setPipeline(d.pipeline)
        if (!last) pass.setBindGroup(0, surface.group)
        if (last?.texture !== d.texture) pass.setBindGroup(1, d.texture)
        if (last?.geo !== d.geo) {
          pass.setVertexBuffer(0, d.geo.vb)
          pass.setIndexBuffer(d.geo.ib, 'uint32')
        }
        if (d.offset < 0) {
          pass.drawIndexed(d.count, d.n, d.index, 0, d.start)
          direct += (d.count * d.n) / 3
        } else pass.drawIndexedIndirect(culling.args, d.offset)
        last = d
      }
    pass.end()
    stats.frames++
    stats.calls = opaque.length + translucent.length + 1 + Number(stats.candidates > 0)
    stats.skinned = skeletons.size
    stats.transparent = translucent.length
    stats.resident = next
    return frame.present(encoder, inspect, direct)
  }
  return { stats, render }
}
