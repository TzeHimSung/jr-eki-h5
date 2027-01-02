import * as T from 'three'
import { floorLighting } from '../art.ts'
import type { decodeLight } from '../bakedLight.ts'
import atlasCode from './atlas.wgsl?raw'
import surfaceCode from './surface.wgsl?raw'

declare const GPUTextureUsage: { TEXTURE_BINDING: number; COPY_DST: number; RENDER_ATTACHMENT: number }
declare const GPUBufferUsage: { UNIFORM: number; COPY_DST: number }
declare const GPUShaderStage: { VERTEX: number; FRAGMENT: number }

type Maps = Partial<Pick<T.MeshStandardMaterial, 'map' | 'normalMap' | 'roughnessMap' | 'metalnessMap' | 'aoMap'>>
type Picture = {
  view: GPUTextureView
  texture: GPUTexture
  version: number
  width: number
  height: number
  last: number
  bytes: number
}
type Image = { width: number; height: number; data?: Uint8Array | Uint16Array }

function address(wrap: T.Wrapping): GPUAddressMode {
  return wrap === T.RepeatWrapping
    ? 'repeat'
    : wrap === T.MirroredRepeatWrapping
      ? 'mirror-repeat'
      : 'clamp-to-edge'
}

function facadeAtlas(material?: T.Material): T.Texture | null {
  if (!material?.userData.nightFacade || !(material instanceof T.ShaderMaterial)) return null
  return material.uniforms.atlas.value
}

function textureCache(device: GPUDevice, layout: GPUBindGroupLayout) {
  // One resident per source, including clones that point at the same atlas.
  // Keep full resolution while visible, retire only after two seconds unused.
  const images = new Map<T.Texture['source'], Picture>()
  const budget = 768 * 1024 ** 2
  const stats = {
    bytes: 0,
    uploaded: 0,
    retired: 0,
    get resident() {
      return images.size
    },
  }
  let now = 0,
    checked = -Infinity
  function trim() {
    now = performance.now()
    if (stats.bytes <= budget || now - checked < 160) return
    checked = now
    let count = 0
    for (const [source, pic] of images) {
      if (!pic.bytes || now - pic.last < 2000) continue
      images.delete(source)
      pic.texture.destroy()
      stats.retired++
      stats.bytes -= pic.bytes
      if (++count >= 12 || stats.bytes <= budget) break
    }
  }
  const groups = new WeakMap<
    object,
    {
      base: GPUTextureView
      normal: GPUTextureView
      arm: GPUTextureView
      spill: GPUTextureView
      group: GPUBindGroup
    }
  >()
  const samplers = new Map<number, GPUSampler>()
  const usage = GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST
  function constant(r: number, g: number, b: number) {
    const texture = device.createTexture({ size: [1, 1], format: 'rgba8unorm', usage })
    device.queue.writeTexture({ texture }, new Uint8Array([r, g, b, 255]), {}, [1, 1])
    return texture.createView()
  }
  const white = constant(255, 255, 255),
    flat = constant(128, 128, 255)
  function get(t: T.Texture | null | undefined, fallback: GPUTextureView): GPUTextureView {
    if (!t) return fallback
    const source = t.source,
      old = images.get(source)
    if (old) {
      old.last = now
      if (old.version === source.version) return old.view
    }
    // Reading the getter triggers the project's deferred canvas painters.
    const image = t.image as Image
    if (!image?.width || !image.height) return old?.view ?? fallback
    const { width, height } = image
    const srgb = t.colorSpace === T.SRGBColorSpace
    const bc =
      t.format === T.RGBA_BPTC_Format
        ? 'bc7-rgba-unorm'
        : t.format === T.RGBA_S3TC_DXT5_Format
          ? 'bc3-rgba-unorm'
          : t.format === T.RGB_S3TC_DXT1_Format || t.format === T.RGBA_S3TC_DXT1_Format
            ? 'bc1-rgba-unorm'
            : null
    const mips = t.mipmaps as Array<{ width: number; height: number; data: Uint8Array }> | undefined
    const channels = t.format === T.RGFormat ? 2 : t.format === T.RedFormat ? 1 : 4
    const half = t.type === T.HalfFloatType
    const stride = channels * (half ? 2 : 1)
    const prefix = channels === 2 ? 'rg' : channels === 1 ? 'r' : 'rgba'
    const raw = prefix + (half ? '16float' : '8unorm')
    const format = ((bc ?? raw) + (srgb && !half && channels === 4 ? '-srgb' : '')) as GPUTextureFormat
    const external = !bc && !image.data
    const same = old && width === old.width && height === old.height && old.texture.format === format
    const texture = same
      ? old.texture
      : device.createTexture({
          size: [width, height],
          format,
          mipLevelCount: bc ? mips!.length : 1,
          usage: usage | (external ? GPUTextureUsage.RENDER_ATTACHMENT : 0),
        })
    if (bc) {
      for (const [mipLevel, mip] of mips!.entries()) {
        const w = Math.ceil(mip.width / 4) * 4,
          h = Math.ceil(mip.height / 4) * 4
        const bytesPerRow = w * (bc === 'bc1-rgba-unorm' ? 2 : 4)
        device.queue.writeTexture({ texture, mipLevel }, mip.data, { bytesPerRow }, [w, h])
      }
    } else if (image.data) {
      if (image.data.byteLength < width * height * stride) throw Error('Incomplete texture ' + format)
      // writeTexture takes raw row order, unlike copyExternalImageToTexture.
      const pixels = new Uint8Array(image.data.buffer, image.data.byteOffset, image.data.byteLength)
      const bytesPerRow = width * stride
      const upload = t.flipY ? new Uint8Array(bytesPerRow * height) : pixels
      if (t.flipY) {
        for (let row = 0; row < height; row++) {
          upload.set(pixels.subarray(row * bytesPerRow, (row + 1) * bytesPerRow), (height - row - 1) * bytesPerRow)
        }
      }
      device.queue.writeTexture({ texture }, upload, { bytesPerRow }, [width, height])
    } else {
      device.queue.copyExternalImageToTexture(
        { source: image as GPUCopyExternalImageSource, flipY: t.flipY },
        { texture, premultipliedAlpha: t.premultiplyAlpha },
        [width, height],
      )
    }
    stats.uploaded++
    if (same) {
      old.version = source.version
      return old.view
    }
    const view = texture.createView()
    const bytes = bc ? 0 : width * height * stride
    stats.bytes += bytes - (old?.bytes ?? 0)
    images.set(source, { texture, view, width, height, version: source.version, last: now, bytes })
    return view
  }
  const empty = {}
  function floorParams(floor?: ReturnType<typeof floorLighting.get>) {
    const values = new Float32Array(8)
    if (floor) {
      floor.transform.toArray(values)
      if (floor.inlay) values.set(floor.inlay, 3)
    }
    const buffer = device.createBuffer({
      size: values.byteLength,
      usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
    })
    device.queue.writeBuffer(buffer, 0, values)
    return { buffer }
  }
  const noFloor = floorParams()
  function texture(map: T.Texture | null, material?: T.Material) {
    map ??= facadeAtlas(material)
    const m = material as Maps | undefined
    const key = material ?? map ?? empty
    const base = get(map, white),
      normal = get(m?.normalMap, flat),
      arm = get(m?.roughnessMap ?? m?.metalnessMap ?? m?.aoMap, white)
    const floor = material && floorLighting.get(material)
    const spill = get(floor?.spill, white)
    const cached = groups.get(key)
    if (cached && cached.base === base && cached.normal === normal && cached.arm === arm && cached.spill === spill)
      return cached.group
    const u = map?.wrapS ?? T.ClampToEdgeWrapping,
      v = map?.wrapT ?? T.ClampToEdgeWrapping
    const id = u * 4096 + v
    let sampler = samplers.get(id)
    if (!sampler) {
      sampler = device.createSampler({
        minFilter: 'linear',
        magFilter: 'linear',
        mipmapFilter: 'linear',
        addressModeU: address(u),
        addressModeV: address(v),
        maxAnisotropy: 4,
      })
      samplers.set(id, sampler)
    }
    const group = device.createBindGroup({
      layout,
      entries: [base, normal, arm, sampler, spill, floor ? floorParams(floor) : noFloor].map(
        (resource, binding) => ({ binding, resource }),
      ),
    })
    groups.set(key, { base, normal, arm, spill, group })
    return group
  }
  return { texture, trim, stats }
}

export function gpuSurface(
  device: GPUDevice,
  scene: T.Scene,
  data: ReturnType<typeof decodeLight>,
  camera: GPUBuffer,
  models: GPUBuffer,
  ids: GPUBuffer,
  materials: GPUBuffer,
  poses: GPUBuffer,
) {
  const { header, layout: grid } = data
  const usage = GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST
  const V = GPUShaderStage.VERTEX,
    F = GPUShaderStage.FRAGMENT
  function sampled(binding: number, viewDimension: GPUTextureViewDimension = '2d'): GPUBindGroupLayoutEntry {
    return { binding, visibility: F, texture: { viewDimension } }
  }
  const world = device.createBindGroupLayout({
    entries: [
      { binding: 0, visibility: V | F, buffer: { type: 'uniform' } },
      ...[1, 2, 3, 15].map(
        (binding): GPUBindGroupLayoutEntry => ({ binding, visibility: V, buffer: { type: 'read-only-storage' } }),
      ),
      { binding: 4, visibility: F, buffer: { type: 'uniform' } },
      sampled(5, '3d'),
      sampled(6),
      sampled(7),
      { binding: 8, visibility: F, sampler: {} },
      sampled(14),
    ],
  })
  const maps = device.createBindGroupLayout({
    entries: [
      sampled(0),
      sampled(1),
      sampled(2),
      { binding: 3, visibility: F, sampler: {} },
      sampled(4),
      { binding: 5, visibility: F, buffer: { type: 'uniform' } },
    ],
  })
  const layout = device.createPipelineLayout({ bindGroupLayouts: [world, maps] })
  const [x, y, z] = header.key
  const params = new Float32Array([
    ...header.origin,
    0,
    -x / y,
    -z / y,
    0,
    0,
    ...grid.rows.flatMap((r) => [r.first, r.top, r.columns, r.scale]),
  ])
  const atlas = device.createBuffer({
    size: params.byteLength,
    usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
  })
  device.queue.writeBuffer(atlas, 0, params)
  function upload(bytes: Uint8Array, size: number[], single = false) {
    const texture = device.createTexture({
      size,
      dimension: size.length === 3 ? '3d' : '2d',
      format: single ? 'r8unorm' : 'rgba8unorm',
      usage,
    })
    device.queue.writeTexture(
      { texture },
      bytes,
      { bytesPerRow: size[0] * (single ? 1 : 4), rowsPerImage: size[1] },
      size,
    )
    return texture.createView()
  }
  const env = scene.environment?.image as Image | undefined
  const ew = env?.width ?? 1,
    eh = env?.height ?? 1
  const levels = Math.min(8, 1 + Math.floor(Math.log2(Math.min(ew, eh))))
  const sky = device.createTexture({ format: 'rgba16float', size: [ew, eh], mipLevelCount: levels, usage })
  let pixels = env?.data instanceof Uint16Array ? env.data : new Uint16Array(ew * eh * 4)
  for (let k = 0, w = ew, h = eh; k < levels; k++, w >>= 1, h >>= 1) {
    device.queue.writeTexture({ texture: sky, mipLevel: k }, pixels, { bytesPerRow: w * 8 }, [w, h])
    if (k + 1 === levels) break
    const mip = new Uint16Array((w >> 1) * (h >> 1) * 4)
    const linear = T.DataUtils.fromHalfFloat
    for (let j = 0; j < h >> 1; j++)
      for (let i = 0; i < w >> 1; i++)
        for (let c = 0; c < 4; c++) {
          const p = (j * w + i) * 8 + c
          mip[(j * (w >> 1) + i) * 4 + c] = T.DataUtils.toHalfFloat(
            (linear(pixels[p]) +
              linear(pixels[p + 4]) +
              linear(pixels[p + 4 * w]) +
              linear(pixels[p + 4 * w + 4])) /
              4,
          )
        }
    pixels = mip
  }
  const resources: GPUBindingResource[] = [
    { buffer: camera },
    { buffer: models },
    { buffer: ids },
    { buffer: materials },
    { buffer: atlas },
    upload(data.pages, [...header.size]),
    upload(data.depth, [grid.width, grid.height], true),
    upload(data.bounce, [grid.probeWidth, grid.probeHeight]),
    device.createSampler({ minFilter: 'linear', magFilter: 'linear', mipmapFilter: 'linear' }),
  ]
  const group = device.createBindGroup({
    layout: world,
    entries: [
      ...resources.map((resource, binding) => ({ resource, binding })),
      { binding: 14, resource: sky.createView() },
      { binding: 15, resource: { buffer: poses } },
    ],
  })
  const cache = textureCache(device, maps)
  const directions = scene.children.filter((o): o is T.DirectionalLight => o instanceof T.DirectionalLight)
  const lamps = scene.children.filter((o): o is T.PointLight => o instanceof T.PointLight)
  const hemi = scene.children.find((o): o is T.HemisphereLight => o instanceof T.HemisphereLight)
  const frame = new Float32Array(104),
    tmp = new T.Vector3(),
    target = new T.Vector3()
  function color(c: T.Color, scale: number, i: number) {
    frame[i] = c.r * scale
    frame[i + 1] = c.g * scale
    frame[i + 2] = c.b * scale
  }
  function update(cam: T.Camera, vp: T.Matrix4) {
    cache.trim()
    vp.toArray(frame)
    tmp.setFromMatrixPosition(cam.matrixWorld).toArray(frame, 16)
    frame[19] = 1
    if (scene.fog instanceof T.FogExp2) {
      color(scene.fog.color, 1, 20)
      frame[23] = scene.fog.density
    }
    if (hemi) {
      color(hemi.color, hemi.intensity, 24)
      color(hemi.groundColor, hemi.intensity, 28)
    }
    frame[27] = scene.environmentIntensity
    for (let i = 0; i < 8; i++) {
      const l = i < 2 ? directions[i] : lamps[i - 2],
        start = 32 + 8 * i
      if (!l) continue
      tmp.setFromMatrixPosition(l.matrixWorld)
      if (l instanceof T.DirectionalLight) tmp.sub(target.setFromMatrixPosition(l.target.matrixWorld))
      tmp.toArray(frame, start)
      frame[start + 3] = l instanceof T.PointLight ? l.distance || 1e5 : 1
      color(l.color, l.visible ? l.intensity : 0, start + 4)
    }
    tmp.setFromMatrixColumn(cam.matrixWorld, 0).toArray(frame, 96)
    tmp.setFromMatrixColumn(cam.matrixWorld, 1).toArray(frame, 100)
    device.queue.writeBuffer(camera, 0, frame)
  }
  return {
    code: atlasCode + '\n' + surfaceCode,
    layout,
    group,
    texture: cache.texture,
    textureStats: cache.stats,
    update,
    write,
  }
}

function write(out: Float32Array, i: number, material: T.Material, mesh: T.Mesh) {
  const m = material as T.MeshStandardMaterial
  const pbr = !!m.isMeshStandardMaterial
  out[i] = m.color?.r ?? 1
  out[i + 1] = m.color?.g ?? 1
  out[i + 2] = m.color?.b ?? 1
  out[i + 3] = m.roughness ?? 1
  out[i + 4] = (m.emissive?.r ?? 0) * (m.emissiveIntensity ?? 0)
  out[i + 5] = (m.emissive?.g ?? 0) * (m.emissiveIntensity ?? 0)
  out[i + 6] = (m.emissive?.b ?? 0) * (m.emissiveIntensity ?? 0)
  out[i + 7] = m.metalness ?? 0
  out[i + 8] = +(pbr && mesh.receiveShadow && !m.transparent)
  out[i + 9] = +m.vertexColors
  out[i + 10] = m.userData.nightSky ? 2 : m.userData.nightFacade ? 3 : m.userData.radialFlare ? 4 : +!pbr
  out[i + 11] =
    (m.map || facadeAtlas(material) ? 1 : 0) |
    (m.normalMap ? 2 : 0) |
    (m.roughnessMap ? 4 : 0) |
    (m.metalnessMap ? 8 : 0) |
    (m.aoMap ? 16 : 0) |
    (m.alphaHash ? 32 : 0) |
    (m.transparent ? 64 : 0) |
    (floorLighting.has(m) ? 128 : 0)
  const cloth = m.userData.cloth
  if (cloth) {
    out.set(cloth.tint, i + 4)
    out[i + 11] |= (cloth.fabric + 1) << 8
  }
  if (m.map?.matrixAutoUpdate) m.map.updateMatrix()
  const uv = m.map?.matrix.elements
  out[i + 12] = uv?.[0] ?? 1
  out[i + 13] = uv?.[3] ?? 0
  out[i + 14] = uv?.[6] ?? 0
  out[i + 15] = m.normalScale?.x ?? 0
  out[i + 16] = uv?.[1] ?? 0
  out[i + 17] = uv?.[4] ?? 1
  out[i + 18] = uv?.[7] ?? 0
  out[i + 19] = mesh instanceof T.InstancedMesh && m.map ? (m.userData.uvMeters ?? 0) : 0
}
