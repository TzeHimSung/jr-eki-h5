import * as T from 'three'
import {
  atlasLayout, border, highProbe, lowProbe, probeRange, probeSize, reach, shadowWidth, tileSize,
  type LightHeader,
} from './lightAtlas.ts'

function readHeader(bytes: Uint8Array, limit: number) {
  const end = bytes.subarray(0, 512).indexOf(10, 6)
  const text = new TextDecoder()
  if (end < 0 || text.decode(bytes.subarray(0, 6)) !== 'JRGL1\n') throw Error('Unknown lighting format')
  const header: LightHeader = JSON.parse(text.decode(bytes.subarray(6, end)))
  return { header, layout: atlasLayout(header, limit), offset: end + 1 }
}

export function decodeLight(bytes: Uint8Array, limit: number) {
  const { header, layout, offset } = readHeader(bytes, limit)
  const body = bytes.subarray(offset)
  if (body.length !== layout.bytes) throw Error('Incorrect lighting payload size')
  const pages = body.subarray(0, layout.pageBytes)
  for (let i = 0; i < pages.length; i += 4) {
    if (!pages[i + 3]) continue
    const tier = (pages[i + 3] & 3) - 1, id = pages[i] + 256 * pages[i + 1]
    const row = layout.rows[tier]
    if (!row || id < row.first || id >= row.first + header.counts[tier] ||
        pages[i + 2] >= header.size[1] || pages[i + 3] > 39) throw Error('Invalid light atlas page')
  }
  const split = layout.pageBytes + layout.width * layout.height
  return { header, layout, pages, depth: body.subarray(layout.pageBytes, split), bounce: body.subarray(split) }
}

// A world-space lookup also works on the matrices emitted by viewBatches,
// skinned poses, and the mirror camera. Never use the visitor's floor index.
const lookup = `
uniform highp sampler3D bakedPages;
uniform sampler2D bakedDepth;
uniform sampler2D bakedBounce;
uniform vec3 bakedOrigin;
uniform vec2 bakedSlope;
uniform vec4 bakedBands[3];
vec4 readStationLight(vec3 p, vec3 n, out float ambient) {
  ambient = 1.;
  vec4 emptyLight = vec4(0., 0., 0., 1.);
  ivec3 cell = ivec3(floor(vec3(p.x / ${tileSize}., (p.y + .018) * 2., p.z / ${tileSize}.) - bakedOrigin));
  if (any(lessThan(cell, ivec3(0))) || any(greaterThanEqual(cell, textureSize(bakedPages, 0)))) return emptyLight;
  ivec4 page = ivec4(texelFetch(bakedPages, cell, 0) * 255. + .5);
  if (page.a == 0) return emptyLight;
  float h = p.y - (float(page.b) + bakedOrigin.y) * .5 - float(page.a >> 2) * .05;
  if (h < -.02 || h >= ${reach}.) return emptyLight;
  float weight = 1. - smoothstep(${reach - 0.5}, ${reach}., h);
  float id = float(page.r + page.g * 256);
  vec4 band = bakedBands[(page.a & 3) - 1];
  vec2 local = mod(p.xz, ${tileSize}.);
  float span = ${tileSize + 2 * border}. * band.w;
  vec2 base = vec2(mod(id - band.x, band.z), floor((id - band.x) / band.z)) * span + vec2(0., band.y);
  vec2 grid = (local + bakedSlope * h + ${border}.) * band.w + n.xz * .65 - .5;
  grid = clamp(grid, vec2(0.), vec2(span - 1.001));
  ivec2 xy = ivec2(base + floor(grid));
  vec2 f = fract(grid);
  // Compare before interpolating. Interpolated heights would fill gaps under
  // handrails and cast long false shadows across neighbouring landing edges.
  vec4 d = vec4(texelFetch(bakedDepth, xy, 0).r, texelFetch(bakedDepth, xy+ivec2(1,0), 0).r,
                texelFetch(bakedDepth, xy+ivec2(0,1), 0).r, texelFetch(bakedDepth, xy+ivec2(1), 0).r);
  vec4 blocked = step(vec4((h + .032 + .08 / band.w) / ${reach}.), d);
  float shadow = mix(mix(blocked.x, blocked.y, f.x), mix(blocked.z, blocked.w, f.x), f.y);
  vec2 dims = vec2(textureSize(bakedBounce, 0));
  float columns = dims.x / ${probeSize}.;
  vec2 uv = vec2(mod(id, columns), 2. * floor(id / columns)) * ${probeSize}. + local + 1. + n.xz * .4;
  vec4 low = textureLod(bakedBounce, uv / dims, 0.);
  vec4 high = textureLod(bakedBounce, (uv + vec2(0., ${probeSize}.)) / dims, 0.);
  vec4 light = mix(low, high, max(smoothstep(${lowProbe}, ${highProbe}, h), .55 * (1. - max(n.y, 0.))));
  // Replace a fraction of the uniform hemisphere on obstructed directions.
  // Point lights, reflections, AO, and the optional SSGI stay independent.
  ambient -= .45 * light.a * weight;
  return vec4(light.rgb * ${probeRange}. * weight, 1. - .84 * shadow * weight);
}
`

// Only the first directional light is the key. The fill does not cast.
const anchor = 'getDirectionalLightInfo( directionalLight, directLight );'
const lights = T.ShaderChunk.lights_fragment_begin.replace(anchor, `${anchor}
  #if UNROLLED_LOOP_INDEX == 0
    directLight.color *= stationLight.a;
  #endif`)
const begin = `
  float stationAmbient = 1.;
  vec4 stationLight = vec4(0., 0., 0., 1.);
  if (receiveShadow) stationLight = readStationLight(cameraPosition - vViewPosition * mat3(viewMatrix),
    nonPerturbedNormal * mat3(viewMatrix), stationAmbient);
  ${lights}
  irradiance *= stationAmbient;
  irradiance += stationLight.rgb;
`

function install(data: ReturnType<typeof decodeLight>, signal: AbortSignal) {
  const { header, layout } = data
  const pages = new T.Data3DTexture(data.pages, ...header.size)
  const depth = new T.DataTexture(data.depth, layout.width, layout.height, T.RedFormat)
  const bounce = new T.DataTexture(data.bounce, layout.probeWidth, layout.probeHeight)
  bounce.minFilter = bounce.magFilter = T.LinearFilter
  for (const map of [pages, depth, bounce]) map.needsUpdate = true
  const [x, y, z] = header.key
  const uniforms = {
    bakedOrigin: { value: new T.Vector3(...header.origin) },
    bakedSlope: { value: new T.Vector2(-x / y, -z / y) },
    bakedBands: { value: layout.rows.map(r => new T.Vector4(r.first, r.top, r.columns, r.scale)) },
    bakedPages: { value: pages }, bakedDepth: { value: depth }, bakedBounce: { value: bounce },
  }
  const restore = new Map<T.MeshStandardMaterial, () => void>()
  signal.addEventListener('abort', () => {
    for (const reset of restore.values()) reset()
    restore.clear()
    for (const map of [pages, depth, bounce]) map.dispose()
  }, { once: true })
  function bind(scene: T.Scene) {
    signal.throwIfAborted()
    scene.traverse(o => {
      if (!(o instanceof T.Mesh) || !o.receiveShadow) return
      const m = o.material
      if (!(m instanceof T.MeshStandardMaterial) || m.transparent || restore.has(m)) return
      const before = m.onBeforeCompile, previousKey = m.customProgramCacheKey
      const key = previousKey.call(m) + '/jrgl1'
      m.customProgramCacheKey = () => key
      m.onBeforeCompile = function (shader, renderer) {
        before.call(this, shader, renderer)
        // Tread and finish shaders can delegate to an already wrapped base.
        if (shader.uniforms.bakedDepth || !shader.fragmentShader.includes('#include <lights_fragment_begin>')) return
        Object.assign(shader.uniforms, uniforms)
        shader.fragmentShader = lookup + shader.fragmentShader.replace('#include <lights_fragment_begin>', begin)
      }
      m.needsUpdate = true
      restore.set(m, () => {
        m.onBeforeCompile = before
        m.customProgramCacheKey = previousKey
        m.needsUpdate = true
      })
    })
  }
  return { data, key: header.key, bind, stats: () => ({ pages: layout.count, bytes: layout.bytes, materials: restore.size }) }
}

export async function loadBakedLight(url: string, signal: AbortSignal, limit: number) {
  signal.throwIfAborted()
  try {
    if (!lights.includes('stationLight.a')) throw Error('Unsupported Three.js lighting chunk')
    if (limit < shadowWidth) throw Error('Light atlas exceeds device limits')
    const response = await fetch(url, { signal })
    if (!response.ok || !response.body) throw Error(`Lighting request failed (${response.status})`)
    const reader = response.body.pipeThrough(new DecompressionStream('gzip'), { signal }).getReader()
    // Parse a bounded prefix even if the gzip stream splits a line. Stream
    // directly into the three textures' shared buffer, without a second copy.
    const prefix = new Uint8Array(512)
    let bytes: Uint8Array | undefined, cursor = 0
    try {
      for (;;) {
        const { done, value } = await reader.read()
        if (done) break
        if (!bytes) {
          prefix.set(value.subarray(0, prefix.length - cursor), cursor)
          if (cursor + value.length < prefix.length && prefix.indexOf(10, 6) < 0) {
            cursor += value.length
            continue
          }
          const { offset, layout } = readHeader(prefix, limit)
          bytes = new Uint8Array(offset + layout.bytes)
          bytes.set(prefix.subarray(0, cursor))
        }
        if (cursor + value.length > bytes.length) throw Error('Oversize lighting payload')
        bytes.set(value, cursor)
        cursor += value.length
      }
    } finally {
      await reader.cancel().catch(() => {})
    }
    signal.throwIfAborted()
    if (!bytes || cursor !== bytes.length) throw Error('Truncated lighting payload')
    return install(decodeLight(bytes, limit), signal)
  } catch (error) {
    signal.throwIfAborted()
    console.warn('Baked lighting unavailable. Using real-time shadows.', error)
  }
}
