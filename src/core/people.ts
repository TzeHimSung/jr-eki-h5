import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import type { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { Batch, dark, shadow, solid, V, rand } from './art.ts'
import { rampPoint, type Pos, type WalkMap } from './world.ts'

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
export function peopleLoader(textures: KTX2Loader) {
  const loader = new GLTFLoader().setKTX2Loader(textures).setMeshoptDecoder(MeshoptDecoder)
  return async (file: string) => {
    const model = (await loader.loadAsync('./' + file + '.glb')).scene
    model.updateMatrixWorld()
    const parts: { geo: T.BufferGeometry; mat: T.MeshStandardMaterial; outfit: boolean }[] = []
    model.traverse((src) => {
      if (!(src instanceof T.Mesh)) return
      // Meshopt may have encoded a different dequantization transform for each mesh.
      const geometry = src.geometry.clone()
      const mat = src.material as T.MeshStandardMaterial
      if (/bob|short|eyebrow/.test(mat.name)) {
        mat.alphaTest = 0.4
        mat.side = T.DoubleSide
        mat.color.set(0x5c5055)
      }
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
        p.toArray(pos, i * 3)
      }
      geometry.setAttribute('position', new T.BufferAttribute(pos, 3))
      geometry.setAttribute('skinIndex', new T.BufferAttribute(ids, 4))
      geometry.setAttribute('skinWeight', new T.BufferAttribute(weights, 4))
      geometry.computeBoundingSphere()
      parts.push({ geo: geometry, mat, outfit: mat.name.includes('suit') })
    })
    return (hero = false, tint = 0xffffff, gear = 0) => {
      const root = new T.Group(),
        body = new T.Group()
      root.add(body)
      body.position.y = -0.067
      body.scale.setScalar(hero ? 0.106 : 0.095 + rand() * 0.015)
      if (!hero) body.scale.x *= 0.9 + rand() * 0.21
      const bones: T.Bone[] = []
      function bone(x: number, y: number, z: number, parent = -1) {
        const joint = new T.Bone()
        joint.position.set(x, y + 8.32, z)
        if (parent >= 0) {
          joint.position.sub(bones[parent].getWorldPosition(new V()))
          bones[parent].add(joint)
        }
        bones.push(joint)
      }
      bone(0, 0.49, 0.12)
      bone(0, 2.8, 0.26, 0)
      bone(0, 6, 0.3, 1)
      for (const d of [1, -1]) {
        bone(d * 1.1, 0.49, 0.12, 0)
        bone(d * 1.58, -3.69, 0.32, bones.length - 1)
        bone(d * 1.68, 5.25, 0.15, 1)
        bone(d * 3.13, 3.49, 0.13, bones.length - 1)
      }
      bones[0].updateMatrixWorld(true)
      const skeleton = new T.Skeleton(bones)
      for (const { geo, mat, outfit } of parts) {
        const m = outfit ? mat.clone() : mat
        if (outfit && !hero) {
          m.color.set(tint)
          m.onBeforeCompile = (shader) => {
            shader.vertexShader =
              'varying float altitude;\n' +
              shader.vertexShader.replace(
                '#include <begin_vertex>',
                '#include <begin_vertex>\n altitude=position.y;',
              )
            shader.fragmentShader =
              'varying float altitude;\n' +
              shader.fragmentShader.replace(
                '#include <map_fragment>',
                `
              #include <map_fragment>
              float fabric=dot(diffuseColor.rgb/max(diffuse,vec3(.002)),vec3(.3,.56,.14));
              vec3 top=diffuse*(.31+min(.97,2.7*fabric));
              diffuseColor.rgb=mix(diffuseColor.rgb*1.35,top,smoothstep(8.6,9.12,altitude));`,
              )
          }
        }
        const mesh = new T.SkinnedMesh(geo, m)
        mesh.bind(skeleton, new T.Matrix4())
        mesh.frustumCulled = false
        mesh.castShadow = true
        mesh.receiveShadow = true
        body.add(mesh)
      }
      body.add(bones[0])
      if (hero) backpack(bones[1])
      else if (gear) luggage(root, gear)
      const shade = new T.Mesh(new T.PlaneGeometry(1.26, 1.75), shadow)
      shade.rotation.x = -Math.PI / 2
      shade.position.set(0.05, 0.026, -0.09)
      root.add(shade)
      let phase = hero ? 0 : rand() * 6.28,
        pace = 0
      function animate(dt: number, speed: number, time: number) {
        pace = T.MathUtils.damp(pace, speed, 12, dt)
        const walk = Math.min(1, pace / 1.2),
          run = T.MathUtils.clamp((pace - 2) / 3, 0, 1)
        phase += dt * (5.9 + run * 4.7 + Math.min(1, pace) * 1.4)
        const amp = 0.45 + run * 0.35
        const stride = Math.sin(phase) * walk
        bones[0].position.y =
          8.81 + walk * (0.31 + 0.17 * run) * Math.abs(Math.cos(phase)) + 0.031 * Math.sin(time * 2)
        bones[0].rotation.y = stride * 0.095
        bones[1].rotation.set(0.037 + run * 0.2 + Math.sin(time * 2) * 0.012, -stride * 0.19, stride * 0.025)
        bones[2].rotation.set(-0.016 - run * 0.14, 0.09 * Math.sin(time * 0.87) + stride * 0.042, 0)
        for (const d of [1, -1]) {
          const i = d === 1 ? 3 : 7
          const flex = walk * (0.42 + 0.57 * run) * Math.max(0, d * Math.cos(phase))
          bones[i].rotation.set(-stride * d * amp - flex * 0.5 - 0.05, 0, -0.118 * d, 'ZXY')
          bones[i + 1].rotation.x = 0.085 + flex
          bones[i + 2].rotation.set(
            stride * d * (0.38 + 0.27 * run) + 0.11,
            0,
            -d * (0.45 - 0.06 * run),
            'XZY',
          )
          bones[i + 3].rotation.set(0.61 - run * 0.76 - 0.16 * walk, 0, -0.05 * d)
        }
        if (gear === 3) {
          bones[2].rotation.x = 0.35
          bones[5].rotation.set(0.04, 0, -0.35, 'XZY')
          bones[6].rotation.set(-0.79, 0.18, 0.34)
        }
        if (gear === 1 || gear === 2) bones[5].rotation.x = 0.23
      }
      animate(0, 0, 0)
      return { root, animate }
    }
  }
}
export type Person = ReturnType<Awaited<ReturnType<ReturnType<typeof peopleLoader>>>>
export function crowds(
  scene: T.Scene,
  templates: Awaited<ReturnType<ReturnType<typeof peopleLoader>>>[],
  world: WalkMap,
) {
  const { walkY } = world
  const list: {
    person: Person
    speed: number
    ax: number
    az: number
    bx: number
    bz: number
    ratio: number
    dir: number
    index: number
    y: number
    facing?: number
    ramp?: WalkMap['ramps'][number]
    offset: number
  }[] = []
  const palettes = [
    0xe9e9de, 0x90644e, 0x26394e, 0x227b7a, 0x58677a, 0xe5c6a5, 0xbc4c41, 0x667763, 0x364473, 0xefba61,
    0xa7c1cd, 0x403743,
  ]
  function lane(
    y: number,
    x: number,
    z: number,
    X: number,
    Z: number,
    n: number,
    facing?: number,
    ramp?: WalkMap['ramps'][number],
  ) {
    for (let i = 0; i < n; i++) {
      const stationary = facing !== undefined
      const off = (rand() - 0.5) * (ramp || stationary ? 0 : 1.9)
      const dir = rand() < 0.5 ? -1 : 1
      const gear = stationary && rand() < 0.49 ? 3 : [0, 0, 1, 2, 4][Math.floor(rand() * 5)]
      const person = templates[rand() < 0.5 ? 0 : 1](
        false,
        palettes[Math.floor(rand() * palettes.length)],
        gear,
      )
      person.root.visible = false
      scene.add(person.root)
      const u = x === X ? off : 0,
        v = z === Z ? off : 0
      list.push({
        person,
        ratio: (i + rand() * 0.8) / n,
        dir,
        speed: stationary ? 0 : ramp ? 1.03 : 0.9 + rand() * 0.79,
        ax: x + u,
        az: z + v,
        bx: X + u,
        bz: Z + v,
        index: i,
        y,
        ramp,
        facing,
        offset: ramp ? ramp.w * 0.75 * dir : 0,
      })
    }
  }
  for (const track of world.lanes) lane(...track)
  for (const t of world.tracks) {
    const side = t.number % 2 ? -1 : 1
    const d = side * 3.24
    for (const offset of [-45, -25, 5, 35]) {
      if (t.axis === 'x') lane(t.y, offset, t.z + d, offset + 3, t.z + d, 3, side < 0 ? 0 : Math.PI)
      else lane(t.y, t.x + d, t.z + offset, t.x + d, t.z + offset + 3, 3, (-side * Math.PI) / 2)
    }
  }
  for (const r of world.ramps)
    if (r.moving) lane(r.from.y, r.from.x, r.from.z, r.to.x, r.to.z, 4, undefined, r)
  const frustum = new T.Frustum(),
    clip = new T.Matrix4(),
    bounds = new T.Sphere(new V(), 1.36)
  return (dt: number, t: number, p: Pos, camera: T.Camera) => {
    camera.updateMatrixWorld()
    frustum.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
    for (const l of list) {
      const group = l.person.root
      l.ratio += (l.speed * dt * l.dir) / Math.hypot(l.bx - l.ax, l.bz - l.az)
      if (l.ratio <= 0 || l.ratio >= 1) {
        if (l.ramp) l.ratio = (l.ratio + 1) % 1
        else {
          l.dir *= -1
          l.ratio = T.MathUtils.clamp(l.ratio, 0, 1)
        }
      }
      const { x, y, z } = l.ramp
        ? rampPoint(l.ramp, l.ratio * l.ramp.length, l.offset)
        : { x: T.MathUtils.lerp(l.ax, l.bx, l.ratio), z: T.MathUtils.lerp(l.az, l.bz, l.ratio), y: l.y }
      const d = Math.hypot(p.x - x, p.z - z, (p.y - y) * 2)
      bounds.center.set(x, y + 0.9, z)
      group.visible =
        frustum.intersectsSphere(bounds) &&
        d < 55 &&
        d > 1.15 &&
        Math.abs(y - p.y) < 5.9 &&
        camera.position.distanceToSquared(bounds.center) > 2.7 &&
        (!!l.ramp || walkY(x, y, z) === y)
      if (!group.visible) continue
      group.position.set(x, y, z)
      group.rotation.y = l.facing ?? Math.atan2((l.bx - l.ax) * l.dir, (l.bz - l.az) * l.dir)
      l.person.animate(dt, l.ramp ? 0 : l.speed, t + l.index)
    }
  }
}
