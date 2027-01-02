import * as T from 'three'
import { motionSource } from './objectMotion.ts'
import { prefixUpload } from './viewBatches.ts'
import { MeshoptSimplifier } from 'meshoptimizer/simplifier'
import { humanPose, humanSkeleton, winterShader } from './human.ts'
import { shadow } from './art.ts'
import type { Pos } from './world.ts'

export const crowdReady = MeshoptSimplifier.ready
type Part = { geo: T.BufferGeometry; mat: T.MeshStandardMaterial }
type Agent = Pos & { yaw: number }
export type Outfit = { profile: number; tint: T.Color; size: number; width: number; style?: number }
const frames = 32
const tau = Math.PI * 2

// One shared walk cycle, plus a final standing pose. Each row stores the
// complete set of bind-relative matrices in the body's local coordinates.
export function bakeStride() {
  const rig = humanSkeleton()
  const width = rig.bones.length * 4
  const data = new Float32Array(width * 4 * (frames + 1))
  for (let i = 0; i <= frames; i++) {
    humanPose(rig.bones, (tau * i) / frames, i === frames ? 0 : 1, 0, 0)
    rig.bones[0].updateMatrixWorld(true)
    rig.update()
    data.set(rig.boneMatrices!, i * 4 * width)
  }
  rig.dispose()
  const texture = new T.DataTexture(data, width, frames + 1, T.RGBAFormat, T.FloatType)
  texture.needsUpdate = true
  return texture
}

// The GLBs have different quantisation transforms. Simplify the decoded
// positions once per template and retain original UVs and joint weights.
export function reduceBody(source: T.BufferGeometry, triangles: number) {
  const geo = new T.BufferGeometry()
  const position = source.getAttribute('position')
  const uv = source.getAttribute('uv')
  const coords = new Float32Array(uv.count * 2)
  for (let i = 0; i < uv.count; i++) {
    coords[i * 2] = uv.getX(i)
    coords[i * 2 + 1] = uv.getY(i)
  }
  const original = source.index
    ? new Uint32Array(source.index.array)
    : Uint32Array.from({ length: position.count }, (_, i) => i)
  const [index] = MeshoptSimplifier.simplifyWithAttributes(
    original,
    position.array as Float32Array,
    3,
    coords,
    2,
    [0.08, 0.08],
    null,
    Math.min(triangles * 3, original.length),
    0.08,
    ['Permissive', 'Prune'],
  )
  geo.setIndex(new T.BufferAttribute(position.count > 65535 ? index : new Uint16Array(index), 1))
  for (const name of ['position', 'normal', 'uv', 'skinIndex', 'skinWeight']) {
    geo.setAttribute(name, source.getAttribute(name))
  }
  if (source.hasAttribute('garment')) geo.setAttribute('garment', source.getAttribute('garment'))
  return geo
}

function animatedMaterial(base: T.MeshStandardMaterial, poses: T.DataTexture) {
  const material = base.clone()
  material.onBeforeCompile = (shader) => {
    shader.uniforms.poses = { value: poses }
    shader.vertexShader =
      `uniform highp sampler2D poses;
      attribute vec4 skinIndex, skinWeight, outfit;
      flat varying vec3 outerwear;
      flat varying float fabric;
      mat4 joint(float bone) {
        ivec2 at = ivec2(int(bone)*4, int(outfit.w) % ${frames + 1});
        return mat4(texelFetch(poses,at,0), texelFetch(poses,at+ivec2(1,0),0),
          texelFetch(poses,at+ivec2(2,0),0), texelFetch(poses,at+ivec2(3,0),0));
      }\n` +
      shader.vertexShader
        .replace(
          '#include <beginnormal_vertex>',
          `
          mat4 pose = joint(skinIndex.x)*skinWeight.x + joint(skinIndex.y)*skinWeight.y;
          vec3 objectNormal = mat3(pose)*normal;`,
        )
        .replace(
          '#include <begin_vertex>',
          `
          vec3 transformed = (pose*vec4(position,1.)).xyz;
          fabric = float(int(outfit.w) / ${frames + 1});
          outerwear = outfit.rgb;`,
        )
    winterShader(shader, true)
  }
  return material
}

function instances(geometry: T.BufferGeometry, material: T.Material, capacity: number, name: string) {
  const mesh = new T.InstancedMesh(geometry, material, capacity)
  mesh.name = name
  // Draw after opaque station architecture so its depth rejects hidden people
  // before the lighting shader runs. Transparent glass is still drawn last.
  mesh.renderOrder = 1
  mesh.frustumCulled = false // each walker has already passed the view and floor tests
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.count = 0
  return mesh
}

function prepareUpload(mesh: T.InstancedMesh) {
  const matrices = prefixUpload(mesh.instanceMatrix)
  const attr = mesh.geometry.getAttribute('outfit')
  const outfit = attr instanceof T.InstancedBufferAttribute ? prefixUpload(attr) : undefined
  return () => {
    mesh.visible = mesh.count > 0
    if (!mesh.visible) return
    matrices(mesh.count)
    outfit?.(mesh.count)
  }
}

const matrix = new T.Matrix4()
const scale = new T.Vector3()
function bodyBatch(part: Part, limit: number, capacity: number, poses: T.DataTexture) {
  const geometry = reduceBody(part.geo, limit)
  const outfit = new T.InstancedBufferAttribute(new Float32Array(capacity * 4), 4).setUsage(
    T.DynamicDrawUsage,
  )
  geometry.setAttribute('outfit', outfit)
  const mesh = instances(geometry, animatedMaterial(part.mat, poses), capacity, 'crowd-body-' + limit)
  mesh.receiveShadow = limit > 1000
  function put(a: Agent, look: Outfit, frame: number, data?: Float32Array, offset = 0) {
    const { size, tint, width } = look
    if (data) matrix.fromArray(data, offset)
    else {
      matrix.makeRotationY(a.yaw).scale(scale.set(size * width, size, size))
      matrix.setPosition(a.x, a.y - 0.067, a.z)
    }
    // Pack the fabric index with the row to preserve the single instance stream.
    const fabric = (look.style ?? 0) % 5
    outfit.setXYZW(mesh.count, tint.r, tint.g, tint.b, frame + fabric * (frames + 1))
    mesh.setMatrixAt(mesh.count++, matrix)
  }
  return { mesh, put }
}

// Bake the actual commuter mesh once into 8 view directions and 8 walking
// frames plus idle. The atlas stays on the GPU, with no external sprite files.
const views = 8,
  steps = 8,
  cellWidth = 1.44,
  cellHeight = 2.16
function silhouettes(renderer: T.WebGLRenderer, part: Part, poses: T.DataTexture) {
  const target = new T.WebGLRenderTarget(views * 64, (steps + 1) * 96, {
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
  })
  const stage = new T.Scene()
  const camera = new T.OrthographicCamera(0, views * cellWidth, (steps + 1) * cellHeight, 0, 0.1, 8)
  camera.position.z = 4
  const batch = bodyBatch(part, 2200, views * (steps + 1), poses)
  const light = new T.DirectionalLight(0xffedd2, 1.5)
  light.position.set(-2, 4, 3)
  stage.add(batch.mesh, new T.HemisphereLight(0xe1eeff, 0xb4b3c3, 1.65), light)
  const coat = { size: 0.1, width: 1, tint: new T.Color(0xbbbbc4), profile: 0 }
  for (let j = 0; j <= steps; j++) {
    for (let i = 0; i < views; i++) {
      const a = { x: (i + 0.5) * cellWidth, y: j * cellHeight + 0.1, z: 0, yaw: (i * tau) / views }
      batch.put(a, coat, (j * frames) / steps)
    }
  }
  const previous = renderer.getRenderTarget()
  const clear = renderer.getClearColor(new T.Color())
  const alpha = renderer.getClearAlpha()
  try {
    renderer.setRenderTarget(target)
    renderer.setClearColor(0, 0)
    renderer.render(stage, camera)
  } finally {
    renderer.setRenderTarget(previous)
    renderer.setClearColor(clear, alpha)
    batch.mesh.dispose()
    batch.mesh.geometry.dispose()
    batch.mesh.material.dispose()
  }
  return target
}

function distantBatch(map: T.Texture, capacity: number) {
  const quad = new T.PlaneGeometry(cellWidth, cellHeight).translate(0, cellHeight / 2 - 0.1, 0)
  const outfit = new T.InstancedBufferAttribute(new Float32Array(capacity * 4), 4).setUsage(
    T.DynamicDrawUsage,
  )
  quad.setAttribute('outfit', outfit)
  const mat = new T.MeshBasicMaterial({ map, alphaTest: 0.36 })
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'attribute vec4 outfit; varying vec3 coat; varying vec2 localUV; flat varying vec2 cell;\n' +
      shader.vertexShader.replace(
        '#include <uv_vertex>',
        `
        #include <uv_vertex>
        coat = outfit.rgb;
        localUV = uv;
        cell = vec2(mod(outfit.w,8.),floor(outfit.w/8.));`,
      )
    shader.fragmentShader =
      'varying vec3 coat; varying vec2 localUV; flat varying vec2 cell;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
        // Keep trilinear taps within this animation cell. Above level 4 the
        // 64 x 96 cells would be too small to separate adjacent poses.
        vec2 pixels = vec2(64.,96.);
        vec2 uvPixels = localUV*pixels;
        float footprint = max(length(dFdx(uvPixels)),length(dFdy(uvPixels)));
        float lod = clamp(log2(max(footprint,1.)),0.,4.);
        vec2 pad = .5*exp2(ceil(lod))/pixels;
        vec2 atlasUV = (cell+clamp(localUV,pad,1.-pad))/vec2(8.,9.);
        vec4 sprite = textureLod(map,atlasUV,lod);
        // The atlas was rendered onto transparent black.
        diffuseColor *= vec4(sprite.rgb/max(sprite.a,.36),sprite.a);
        float torso = smoothstep(.30,.43,localUV.y)*(1.-smoothstep(.65,.77,localUV.y));
        diffuseColor.rgb *= mix(vec3(1.), .16+1.65*coat, torso);`,
      )
  }
  const mesh = instances(quad, mat, capacity, 'crowd-silhouettes')
  function put(a: Agent, look: Outfit, frame: number, eye: Pos) {
    const facing = Math.atan2(eye.x - a.x, eye.z - a.z)
    const direction = T.MathUtils.euclideanModulo(Math.round(((a.yaw - facing) * views) / tau), views)
    const tile = direction + Math.floor((frame * steps) / frames) * views
    const { tint, size, width } = look
    matrix.makeRotationY(facing).scale(scale.set(size * 10 * width, size * 10, 1))
    matrix.setPosition(a.x, a.y, a.z)
    outfit.setXYZW(mesh.count, tint.r, tint.g, tint.b, tile)
    mesh.setMatrixAt(mesh.count++, matrix)
  }
  return { mesh, put }
}

export function crowdBatches(
  scene: T.Scene,
  renderer: T.WebGLRenderer,
  signal: AbortSignal,
  parts: Part[],
  population: number[],
  meshDistance = false,
) {
  const motion = motionSource(scene)
  const poses = bakeStride()
  const { data: palette, width, height } = poses.image
  const total = population.reduce((a, b) => a + b, 0)
  const atlas = meshDistance ? undefined : silhouettes(renderer, parts[0], poses)
  signal.addEventListener(
    'abort',
    () => {
      poses.dispose()
      atlas?.dispose()
    },
    { once: true },
  )
  const medium = parts.map((part, i) => bodyBatch(part, 2000, population[i], poses))
  const low = parts.map((part, i) => bodyBatch(part, 480, population[i], poses))
  const cards = atlas && distantBatch(atlas.texture, total)
  const ground = new T.PlaneGeometry(1.26, 1.75).rotateX(-Math.PI / 2)
  const contact = instances(ground, shadow, total, 'crowd-contacts')
  const meshes = [...medium, ...low].map((b) => b.mesh)
  if (motion) for (const mesh of meshes) motion.prepareCrowd(mesh.geometry, mesh.instanceMatrix.count)
  if(cards)meshes.push(cards.mesh)
  meshes.push(contact)
  const uploads = meshes.map(prepareUpload)
  scene.add(...meshes)
  return {
    poseTexture: { palette: palette as Float32Array, width, height },
    begin() {
      for (const mesh of meshes) mesh.count = 0
    },
    put(
      a: Agent,
      look: Outfit,
      cycle: number,
      walking: boolean,
      tier: number,
      eye: Pos,
      data: Float32Array,
      offset: number,
    ) {
      const frame = walking ? Math.floor(((cycle / tau) % 1) * frames) : frames
      if (tier === 3 && cards) {
        cards.put(a, look, frame, eye)
        motion?.rigid(look, cards.mesh.geometry, matrix)
      } else {
        const batch = tier === 1 ? medium : low
        const body = batch[look.profile]
        // The furthest tier has no transform in the frame packet. Build it
        // from the agent when the scene uses mesh LOD instead of GL cards.
        body.put(a, look, frame, tier === 3 ? undefined : data, offset)
        motion?.crowd(look, body.mesh.geometry, matrix, frame)
        matrix.makeRotationY(a.yaw).setPosition(a.x, a.y + 0.026, a.z)
        contact.setMatrixAt(contact.count++, matrix)
      }
    },
    finish() {
      for (const upload of uploads) upload()
    },
  }
}
