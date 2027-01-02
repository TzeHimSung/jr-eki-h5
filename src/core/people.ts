import * as T from 'three'
import { motionSource } from './objectMotion.ts'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import type { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { AnimatedGroup, Batch, dark, shadow, solid, V, rand } from './art.ts'
import { type Pos, type WalkMap } from './world.ts'
import { humanSkeleton, actorPose, winterShader } from './human.ts'
import { interactionPose, palmOffset } from './interactionPose.ts'
import { tailorBody } from './wardrobe.ts'
import { fitExpressions, expression, shadeMouth } from './expression.ts'
import { conversationCue } from './conversation.ts'
import { crowdBatches } from './crowdLod.ts'
import {
  animator,
  motionStride,
  packWalkers,
  poseOffset,
  stride,
  costumes,
  type Costume,
} from './frameData.ts'
import { applyPlayerPose, travellerScale } from './playerPose.ts'
import { pedestrians } from './pedestrians.ts'
import { shoulderVisibility } from './crowdView.ts'
import { retainMaterial } from './lifecycle.ts'
import { sharedModelPath } from './assets.ts'

const sole = new T.PlaneGeometry(1.26, 1.75)
const pack = new RoundedBoxGeometry(1, 1, 1, 3, 0.13)
function backpack(parent: T.Object3D) {
  const b = new Batch(parent)
  const amber = 0xec9326
  b.block(0, 0.43, -1.43, 3.21, 4.22, 1.47, dark, solid, 0, -0.04, 0, pack)
  b.block(0, 0.6, -1.83, 3.14, 3.96, 1.15, amber, solid, 0, -0.04, 0, pack)
  b.block(0, -0.94, -2.03, 3.15, 1.16, 1, 0x493d34, solid, 0, -0.04, 0, pack)
  b.block(0, -0.15, -2.4, 2.64, 1.88, 0.62, 0x382f29, solid, 0, 0, 0, pack)
  b.block(0, -0.18, -2.44, 2.63, 1.79, 0.66, 0xc47421, solid, 0, 0, 0, pack)
  b.block(0, 1.53, -2.43, 0.64, 0.61, 0.07, 0xf1c57c, solid, 0, 0, 0.785)
  for (const d of [-1, 1]) {
    b.block(d * 0.117, 1.54, -2.472, 0.046, 0.36, 0.05, 0x554035)
    b.pipe(d * 1.04, 2, -1.48, d * 1.36, 2.73, 0.54, 0.35, 0x262d37, solid, true)
    b.pipe(d * 1.36, 2.73, 0.54, d * 1.51, 0.13, 1.37, 0.3, 0x242936, solid, true)
    b.pipe(d * 1.51, 0.13, 1.37, d * 1.59, -1, -1.27, 0.26, 0x242936, solid, true)
    b.block(d * 1.43, 0.14, -2.15, 0.12, 2.6, 0.12, 0x634429)
    b.block(d * 1.12, 0.46, -2.78, 0.11, 0.35, 0.055, 0xffd170)
    b.pipe(d * 0.5, 2.37, -1.55, d * 0.4, 2.93, -1.5, 0.145, 0x302a26)
  }
  b.pipe(-0.4, 2.93, -1.5, 0.4, 2.93, -1.5, 0.145, 0x302a26)
  b.finish()
}
function luggage(root: T.Group, kind: number) {
  const b = new Batch(root)
  const tint = [0xb64e38, 0x365767, 0xcbbca0, 0x494046, 0x414846][Math.floor(rand() * 5)]
  if (kind === 1) {
    b.block(0.36, 0.36, -0.22, 0.32, 0.54, 0.23, tint, solid, 0, 0, 0, pack)
    for (const dx of [-0.095, 0.095]) {
      b.pipe(0.36 + dx, 0.6, -0.22, 0.36 + dx, 0.88, -0.1, 0.014, 0xc5cbce)
      b.dot(0.36 + dx, 0.056, -0.22, 0.052, 0.089, 0.089, dark)
    }
    b.block(0.36, 0.88, -0.1, 0.23, 0.028, 0.04, dark)
    for (let j = 0; j < 6; j++) b.block(0.25 + j * 0.043, 0.346, -0.333, 0.012, 0.402, 0.016, 0x38404a)
  } else if (kind === 2) {
    b.block(0.36, 0.6, 0.033, 0.19, 0.33, 0.31, 0xdec193)
    b.block(0.36, 0.74, 0.033, 0.193, 0.044, 0.312, tint)
    for (const d of [-1, 1]) b.pipe(0.36, 0.73, d * 0.097, 0.36, 0.9, 0, 0.009, dark)
  } else if (kind === 3) {
    b.block(0.104, 1.17, 0.313, 0.08, 0.148, 0.018, 0x161819, solid, 0, -0.48, 0, pack)
    b.block(0.104, 1.17, 0.3, 0.065, 0.121, 0.012, 0x9fcdde, solid, 0, -0.48)
  } else if (kind === 4) {
    b.block(0, 1.18, -0.166, 0.285, 0.364, 0.14, tint, solid, 0, 0, 0, pack)
    b.block(0, 1.11, -0.224, 0.227, 0.157, 0.078, 0x3b3430, solid, 0, 0, 0, pack)
    for (const d of [-1, 1]) b.pipe(d * 0.1, 1.34, -0.15, d * 0.126, 1.39, 0.057, 0.033, dark)
  }
  b.finish()
}
function carry(root: T.Group, body: T.Group, bones: T.Bone[], gear: number) {
  const grip = new T.Group(),
    item = new T.Group()
  grip.name = 'Hand grip'
  root.add(grip)
  grip.add(item)
  luggage(item, gear)
  if (gear === 1) item.position.set(-0.36, -0.88, 0.1)
  if (gear === 2) item.position.set(-0.36, -0.9, 0)
  if (gear === 3) item.position.set(-0.104, -1.13, -0.311)
  if (gear === 3) grip.rotation.set(0.46, 0.74, 0)
  // Palm centre in the fitted forearm's rest frame. Compose the local
  // chain so bags stay upright even as the elbow and shoulders swing.
  const chain = [bones[6], bones[5], bones[1], bones[0]]
  return () => {
    const hand = palmOffset(grip.position, 1)
    for (const b of chain) hand.applyQuaternion(b.quaternion).add(b.position)
    hand.multiply(body.scale).add(body.position)
    if (gear === 1) grip.scale.y = hand.y / 0.88
  }
}
// Folded collar and ends share the same two draws for each scarf.
const scarf = new T.LatheGeometry(
  [
    [0.34, 0.25], [0.4, -0.41], [0.87, -0.45], [1.05, -0.28],
    [1.07, -0.19], [0.95, -0.08], [1.01, 0.06], [1, 0.12],
    [0.92, 0.18], [0.97, 0.32], [0.89, 0.37], [0.34, 0.25],
  ].map(([r, y]) => new T.Vector2(r, y)),
  20,
)
const fold = new RoundedBoxGeometry(1, 1, 1, 1, 0.17)
const knit = new T.MeshStandardMaterial({ roughness: 0.93 })
const frames = new T.TorusGeometry(0.232, 0.021, 4, 14)
const hat = new T.SphereGeometry(0.5, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.56)
const band = new T.CylinderGeometry(0.5, 0.5, 1, 18)
const wool = [0x834033, 0x262b34, 0x3d594a, 0xf1e3cc, 0xa76d39, 0x4c576f]
function headwear(style: number) {
  return style % 7 === 0 ? 1 : style % 4 === 1 ? 2 : 0
}
function accessories(head: T.Bone, chest: T.Bone, style: number) {
  const color = wool[style % wool.length],
    b = new Batch(head)
  if (headwear(style) === 1) {
    const tilt = style % 2 ? -0.083 : 0.065
    b.block(0, 1.856, 0.28, 1.982, 2.09, 2.373, color, knit, 0, 0.103, tilt, hat)
    b.block(0, 1.94, 0.28, 2.05, 0.40, 2.41, color, knit, 0, 0.103, tilt, band)
    b.block(0, 1.87, 0.28, 2.08, 0.05, 2.44, 0xbbab91, knit, 0, 0.103, tilt, band)
  } else if (headwear(style) === 2) {
    for (const side of [-1, 1]) {
      b.block(side * 0.312, 1.262, 1.29, 1.12, 0.82, 1, 0x302924, solid, side * 0.17, 0, 0, frames)
      b.pipe(side * 0.56, 1.295, 1.25, side * 0.82, 1.283, 0.35, 0.047, 0x322e2b)
    }
    b.pipe(-0.076, 1.28, 1.33, 0.076, 1.28, 1.33, 0.04, 0x34272a)
  }
  b.finish()
  if (style % 3 !== 1) {
    const neck = new Batch(chest)
    const side = style % 2 ? 1 : -1
    neck.block(0, 3.18, 0.16, 1.16, 1, 1.24, color, knit, 0, 0.18, 0.064 * side, scarf)
    const length = style % 3 === 0 ? 1.64 : 1.13
    neck.block(-side * 0.25, 2.45, 1.30, 0.59, 1.13, 0.14, color, knit, 0, -0.29, 0.22 * side, fold)
    // Place bands in the fabric's local coordinates so they stay flush.
    const tail = (down: number, height: number, tint: number, depth: number) => {
      neck.block(side * (0.17 + 0.14 * down), 3 - down, 1.25 + 0.244 * down,
        0.64, height, depth, tint, knit, 0, -0.24, 0.14 * side, fold)
    }
    tail(length / 2, length, color, 0.18)
    tail(length - 0.15, 0.044, 0xdbbf98, 0.193)
    tail(length - 0.248, 0.076, 0xdbbf98, 0.193)
    neck.finish()
  }
}
const apron = new T.LatheGeometry(
  [
    [-2.41, 1.73],
    [-1.5, 1.72],
    [-0.12, 1.76],
    [0.98, 1.72],
    [1.72, 1.51],
  ].map(([y, r]) => new T.Vector2(r, y)),
  16,
  -1.11,
  2.22,
)
function uniform(chest: T.Bone, food: boolean, style: number) {
  const b = new Batch(chest)
  if (food) {
    const c = style % 2 ? 0x25282b : 0x214737
    b.block(0, 0, 0, 1, 1, 1, c, solid, 0, 0, 0, apron)
    for (const d of [-1, 1]) {
      b.pipe(d * 0.81, 1.6, 1.32, d * 0.86, 2.21, 1.13, 0.136, c, solid, true)
      b.pipe(d * 0.86, 2.21, 1.13, d * 0.89, 2.83, 0.42, 0.136, c, solid, true)
    }
    b.block(0, -0.087, 1.726, 1.021, 0.59, 0.081, style % 2 ? 0x303034 : 0x344540)
    b.block(0, 0.18, 1.769, 1.02, 0.043, 0.026, 0xa7865b)
    b.block(0.32, 0.032, 1.77, 0.062, 0.49, 0.032, 0xc3c7c6)
  }
  b.block(-0.648, 1.097, 1.59, 0.61, 0.336, 0.046, 0xf7eddb, solid, -0.38)
  b.block(-0.666, 1.144, 1.624, 0.46, 0.047, 0.018, 0x232f35, solid, -0.38)
  b.block(-0.666, 1.006, 1.624, 0.61, 0.045, 0.018, food ? 0xb17847 : 0x4c7ca0, solid, -0.38)
  b.finish()
}

function winterMaterial(template: T.MeshStandardMaterial, tint: number, fabric: number) {
  const m = template.clone()
  m.userData.cloth = { tint: new T.Color(tint).toArray(), fabric }
  m.onBeforeCompile = (shader) => {
    shader.uniforms.outerwear = { value: new T.Color(tint) }
    shader.uniforms.fabric = { value: fabric }
    winterShader(shader)
    shadeMouth(shader)
  }
  return m
}

// 六套原始手型都是五指张开的绑定姿势。在前臂坐标系内一次性放松指节。
const palmFrame = new T.Quaternion().setFromEuler(new T.Euler(0.8, 0, -0.73))
const inversePalm = palmFrame.clone().invert()
function relaxHand(p: T.Vector3) {
  const side = Math.sign(p.x)
  p.set(Math.abs(p.x) - 3.13, p.y - 11.81, p.z - 0.13).applyQuaternion(palmFrame)
  const tip = Math.max(0, -p.y - 3.02)
  p.z *= 1 - 0.28 * T.MathUtils.smoothstep(-p.y, 2.56, 3.78)
  p.x -= 0.24 * Math.sin(1.8 * tip) ** 2
  p.y += 0.46 * tip * tip
  p.applyQuaternion(inversePalm)
  p.set(side * (3.13 + p.x), p.y + 11.81, p.z + 0.13)
}

export function peopleLoader(textures: KTX2Loader) {
  const loader = new GLTFLoader().setKTX2Loader(textures).setMeshoptDecoder(MeshoptDecoder)
  return async (file: string) => {
    const traveller = file === 'traveller'
    const model = (await loader.loadAsync(sharedModelPath(file))).scene
    model.updateMatrixWorld()
    const parts: { geo: T.BufferGeometry; mat: T.MeshStandardMaterial }[] = []
    const materials = new Map<string, T.MeshStandardMaterial>()
    model.traverse((src) => {
      if (!(src instanceof T.Mesh)) return
      // Meshopt may have encoded a different dequantization transform for each mesh.
      const geometry = src.geometry.clone()
      const mat = src.material as T.MeshStandardMaterial
      mat.alphaTest = 0.38
      mat.side = T.DoubleSide
      const g = geometry.getAttribute('position')
      const pos = new Float32Array(g.count * 3),
        ids = new Uint16Array(g.count * 4),
        weights = new Float32Array(ids.length)
      const clamp = T.MathUtils.clamp
      for (let i = 0; i < g.count; i++) {
        const p = new V().fromBufferAttribute(g, i).applyMatrix4(src.matrixWorld)
        const x = Math.abs(p.x),
          y = p.y - 8.32,
          side = p.x > 0 ? 0 : 4
        let joint = 0,
          parent = 0,
          mix = 0
        if (y < 0.91 && x < 3) {
          joint = 3 + side
          mix = clamp((0.91 - y) / 1.42, 0, 1)
          if (y < -3.05) {
            parent = joint
            joint++
            mix = clamp((-3.05 - y) / 1.23, 0, 1)
            if (traveller && p.y < 1.85) {
              parent = joint
              joint = side ? 12 : 11
              mix = 1 - T.MathUtils.smoothstep(p.y, 0.94, 1.85)
            }
          }
        } else if (y > 5.86) {
          joint = 2
          parent = 1
          mix = clamp((y - 5.86) * 2, 0, 1)
        } else if (x > 1.45 && y <= 5.86 && x > 2.75 - 0.21 * y) {
          joint = 5 + side
          parent = 1
          mix = clamp((x - 1.35) / 1.02, 0, 1)
          if (x > 2.79) {
            parent = joint
            joint++
            mix = clamp((x - 2.79) / 0.73, 0, 1)
          }
        } else {
          joint = 1
          mix = clamp((y - 0.6) / 2, 0, 1)
        }
        ids[i * 4] = joint
        ids[i * 4 + 1] = parent
        weights[i * 4] = mix
        weights[i * 4 + 1] = 1 - mix
        if (x > 3.6) relaxHand(p)
        p.toArray(pos, i * 3)
      }
      geometry.setAttribute('position', new T.BufferAttribute(pos, 3))
      geometry.setAttribute('skinIndex', new T.BufferAttribute(ids, 4))
      geometry.setAttribute('skinWeight', new T.BufferAttribute(weights, 4))
      tailorBody(file, geometry)
      fitExpressions(geometry, file)
      geometry.computeBoundingSphere()
      parts.push({ geo: geometry, mat })
    })
    const create = (hero = false, tint = 0xffffff, gear = 0, style = 0) => {
      const root = new AnimatedGroup(),
        body = new T.Group()
      root.add(body)
      body.position.y = hero && traveller ? 0 : -0.067
      body.scale.setScalar(hero ? travellerScale : 0.095 + rand() * 0.015)
      if (!hero) body.scale.x *= 0.9 + rand() * 0.21
      const skeleton = humanSkeleton(traveller)
      const { bones } = skeleton
      const meshes = parts.map(({ geo, mat }) => {
        const mesh = new T.SkinnedMesh(geo, mat)
        mesh.bind(skeleton, new T.Matrix4())
        mesh.frustumCulled = false
        mesh.castShadow = true
        mesh.receiveShadow = true
        body.add(mesh)
        return mesh
      })
      function dress(color: number, variant: number) {
        const fabric = hero ? 5 : variant % 5
        for (const [i, mesh] of meshes.entries()) {
          const mat = parts[i].mat
          const key = mat.id + ':' + color + ':' + fabric
          if (!materials.has(key)) materials.set(key, winterMaterial(mat, color, fabric))
          mesh.material = materials.get(key)!
        }
      }
      dress(tint, style)
      body.add(bones[0])
      const hold = gear >= 1 && gear <= 3 ? carry(root, body, bones, gear) : undefined
      if (hero) backpack(bones[1])
      else if (gear === 5 || gear === 6) uniform(bones[1], gear === 5, style)
      else {
        if (gear === 4) luggage(root, gear)
        accessories(bones[2], bones[1], style)
      }
      const shade = new T.Mesh(sole, shadow)
      shade.rotation.x = -Math.PI / 2
      shade.position.set(0.05, 0.026, -0.09)
      root.add(shade)
      if (hero && traveller) shade.material = shadow.clone()
      let phase = hero ? 0 : rand() * 6.28,
        pace = 0
      function express(id: number, time: number, speed: number, speaking = 0, listening = 0) {
        for (const mesh of meshes) {
          if (mesh.morphTargetInfluences)
            expression(mesh.morphTargetInfluences, id, time, speed, speaking, listening)
        }
      }
      function animate(dt: number, speed: number, time: number, cycle?: number) {
        pace = cycle === undefined ? T.MathUtils.damp(pace, speed, 12, dt) : speed
        const run = T.MathUtils.clamp((pace - 2) / 3, 0, 1)
        phase = cycle ?? phase + dt * (5.9 + run * 4.7 + Math.min(1, pace) * 1.4)
        actorPose(bones, phase, pace, time, gear)
        if (!hero) interactionPose(bones, gear, time, style, 0, 0, 0, 0)
        express(style, time, pace)
        hold?.()
      }
      function applyPose(data: Float32Array, offset: number) {
        if (hero && traveller) {
          // 车站以 root 识别楼层和接触阴影，跳跃只抬高带有背包的身体。
          const height = applyPlayerPose(bones, data)
          body.position.y = height
          shade.material.opacity = 1 / (1 + 2.4 * height)
          shade.scale.setScalar(1 + 0.37 * height)
          return
        }
        bones[0].position.y = data[offset++]
        for (const bone of bones) {
          bone.quaternion.fromArray(data, offset)
          offset += 4
        }
        hold?.()
      }
      animate(0, 0, 0)
      return { root, body, dress, animate, applyPose, express }
    }
    return Object.assign(create, { parts })
  }
}
export type Person = ReturnType<Awaited<ReturnType<ReturnType<typeof peopleLoader>>>>

// A passer-by between the player and the shoulder camera must not replace
// the player in the frame. Use hashed coverage at the edges, reserving
// variants only for meshes that fade at the same time. The winter tint
// shader and shared clothing textures stay intact.
function crowdFade(scene: T.Scene) {
  const pools = new Map<T.Material, { frame: number; count: number; copies: T.Material[] }>()
  const changed: T.Mesh[] = [],
    originals: (T.Material | T.Material[])[] = []
  let frame = 0,
    coverage = 1
  function variant(base: T.Material) {
    let pool = pools.get(base)
    if (!pool) {
      pool = { frame, count: 0, copies: [] }
      pools.set(base, pool)
      retainMaterial(scene, base)
    }
    if (pool.frame !== frame) {
      pool.frame = frame
      pool.count = 0
    }
    let copy = pool.copies[pool.count++]
    if (!copy) {
      copy = base.clone()
      copy.onBeforeCompile = base.onBeforeCompile
      copy.customProgramCacheKey = base.customProgramCacheKey
      copy.alphaHash = !base.transparent
      pool.copies.push(copy)
      retainMaterial(scene, copy)
    }
    copy.opacity = base.opacity * coverage
    copy.alphaTest = base.alphaTest * coverage
    return copy
  }
  function apply(o: T.Object3D) {
    if (!(o instanceof T.Mesh)) return
    changed.push(o)
    originals.push(o.material)
    o.material = Array.isArray(o.material) ? o.material.map(variant) : variant(o.material)
  }
  function reset() {
    for (let i = 0; i < changed.length; i++) changed[i].material = originals[i]
    changed.length = originals.length = 0
    frame++
  }
  function fade(root: T.Group, amount: number) {
    coverage = amount
    root.traverse(apply)
  }
  return { reset, fade }
}

export function crowds(
  scene: T.Scene,
  templates: Awaited<ReturnType<ReturnType<typeof peopleLoader>>>[],
  source: WalkMap | Costume[],
  gpu?: { renderer: T.WebGLRenderer; signal: AbortSignal; meshDistance?: boolean },
) {
  // Geometry-only tests can run the same producers synchronously.
  const local = Array.isArray(source) ? undefined : pedestrians(source)
  const outfits = Array.isArray(source) ? source : costumes(local!.agents, templates.length)
  const prepare = local && animator(outfits, !!gpu)
  const scratch = local && new Float32Array(outfits.length * motionStride)
  const occlusion = crowdFade(scene)
  const population = templates.map(() => 0)
  const list = outfits.map(({ profile, color, size, width, gear, style }, index) => {
    population[profile]++
    const look = { profile, tint: new T.Color(color), size, width, style }
    const trim = gear >= 5 ? style % 2 : headwear(style) * wool.length + (style % wool.length)
    const key = (profile * 8 + gear) * (3 * wool.length) + trim
    return { index, look, color, gear, style, key }
  })
  const batches =
    gpu &&
    crowdBatches(
      scene,
      gpu.renderer,
      gpu.signal,
      templates.map((t) => t.parts[0]),
      population,
      gpu.meshDistance,
    )
  const active = new Map<number, Person>()
  const pool = new Map<number, Person[]>()
  const stats = { total: list.length, rigs: 0, near: 0, medium: 0, low: 0, distant: 0 }
  const settings = { distance: batches ? 150 : 55 }
  function acquire(entry: (typeof list)[number]) {
    const { index, key, gear, color, style, look } = entry
    let person = active.get(index)
    if (person) return person
    person = pool.get(key)?.pop()
    if (person) {
      for (const child of person.body.children) {
        if (child instanceof T.SkinnedMesh) retainMaterial(scene, child.material as T.Material)
      }
      person.dress(color, style)
    } else {
      person = templates[look.profile](false, color, gear, style)
      scene.add(person.root)
      stats.rigs++
    }
    if (person.body) person.body.scale.set(look.size * look.width, look.size, look.size)
    active.set(index, person)
    return person
  }
  // CPU-only scenes can supply arbitrary actors without a common skinned mesh.
  if (!batches) for (const entry of list) acquire(entry).root.visible = false
  const frustum = new T.Frustum(),
    clip = new T.Matrix4(),
    bounds = new T.Sphere(new V(), 1.21)
  const a = { x: 0, y: 0, z: 0, yaw: 0 }
  const cue = { yaw: 0, pitch: 0, speaking: 0, listening: 0 }
  function present(data: Float32Array, count: number, p: Pos, camera: T.Camera, dt = 0, time = 0) {
    occlusion.reset()
    batches?.begin()
    stats.near = stats.medium = stats.low = stats.distant = 0
    for (const person of active.values()) person.root.visible = false
    camera.updateMatrixWorld()
    frustum.setFromProjectionMatrix(
      clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
      camera.coordinateSystem,
      camera.reversedDepth,
    )
    for (let i = 1; i <= count; i++) {
      const k = i * stride
      const entry = list[data[k]]
      const x = (a.x = data[k + 1]),
        y = (a.y = data[k + 2]),
        z = (a.z = data[k + 3])
      a.yaw = data[k + 4]
      bounds.center.set(x, y + 0.9, z)
      if (!frustum.intersectsSphere(bounds)) continue
      const eyeDistance = camera.position.distanceToSquared(bounds.center)
      if (eyeDistance <= 0.82) continue
      const speed = data[k + 5],
        cycle = data[k + 7],
        tier = data[k + 8]
      if (batches && tier) {
        if (tier === 1) stats.medium++
        else if (tier === 2) stats.low++
        else stats.distant++
        batches.put(a, entry.look, cycle, speed > 0.22, tier, camera.position, data, k + poseOffset)
        continue
      }
      const separation = (x - p.x) ** 2 + (z - p.z) ** 2 + 4 * (y - p.y) ** 2
      const coverage = shoulderVisibility(p, camera.position, a) * T.MathUtils.smoothstep(eyeDistance, 0.82, 1.75)
        * T.MathUtils.smoothstep(separation, 0.36 ** 2, 0.64 ** 2)
      if (coverage === 0) continue
      const person = acquire(entry)
      const root = person.root
      root.visible = true
      stats.near++
      if (coverage < 1) occlusion.fade(root, coverage)
      root.position.set(x, y, z)
      root.rotation.y = a.yaw
      if (person.applyPose) {
        person.applyPose(data, k + poseOffset)
        const role = outfits[entry.index].social
        if (role) {
          conversationCue(role, time, cue)
          person.express(entry.index, time, speed, cue.speaking, cue.listening)
        } else person.express(entry.index, time, speed)
      } else person.animate(dt, speed, time + entry.index, cycle)
    }
    if (!batches) return
    batches.finish()
    for (const [id, person] of active) {
      if (person.root.visible) continue
      active.delete(id)
      const { key } = list[id]
      if (!pool.has(key)) pool.set(key, [])
      pool.get(key)!.push(person)
    }
  }
  function update(dt: number, time: number, p: Pos, camera: T.Camera) {
    if (!local || !scratch || !prepare) throw Error('A device scene requires a prepared frame')
    const motion = packWalkers(scratch, local.step(dt, p, settings.distance, time), p, settings.distance)
    const { data, count } = prepare(motion, time, 0, undefined, p)
    present(data, count, p, camera, dt, time)
  }
  // Loading views only. A real draw primes the skinned coat and the instanced
  // accessories together, including driver work deferred past compile().
  // The next present() restores the originals before assigning any new poses.
  function warmFade() {
    for (const { root } of active.values()) {
      if (!root.visible || !root.getObjectByProperty('isInstancedMesh', true)) continue
      occlusion.reset()
      occlusion.fade(root, 0.5)
      return true
    }
    return false
  }
  const motion = motionSource(scene)
  const partKeys = new WeakMap<object, object[]>()
  function capture(person: Person, id: object) {
    if (!motion || !person.root.visible) return
    let keys = partKeys.get(id)
    if (!keys) partKeys.set(id, keys = [])
    let part = 0
    for (const mesh of person.body.children) {
      if (!(mesh instanceof T.SkinnedMesh)) continue
      // The rig binds with the identity matrix. After the colour pass the
      // skeleton contains the world-space transforms that were actually drawn.
      const { boneMatrices, bones } = mesh.skeleton
      if (boneMatrices)
        motion.skin(keys[part] ??= {}, mesh.geometry, boneMatrices, 0, bones.length, undefined, mesh.morphTargetInfluences)
      part++
    }
  }
  function capturePoses(hero: Person) {
    capture(hero, hero)
    for (const [index, person] of active) capture(person, list[index])
  }
  return Object.assign(update, { stats, settings, present, warmFade, capturePoses, poseTexture: batches?.poseTexture })
}
