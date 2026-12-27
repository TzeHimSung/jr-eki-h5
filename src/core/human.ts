import * as T from 'three'

const V = T.Vector3

export function humanSkeleton(withAnkles = false) {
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
  // 只有主角需要独立脚踝。保留行人 GPU 动画的骨骼数量和顺序。
  if (withAnkles) {
    bone(2.17, -7.39, 0.06, 4)
    bone(-2.17, -7.39, 0.06, 8)
  }
  bones[0].updateMatrixWorld(true)
  return new T.Skeleton(bones)
}

// 一个完整步幅 13.2 个模型单位。两腿相差半圈，接触段按鞋底后移量标定，
// 摆动段依次折膝收脚、越过支撑腿、伸膝迎地。近景和远景烘焙共用同一组弧度。
const hipAngles = [
  -0.393, -0.274, -0.255, -0.2, -0.068, 0.065, 0.16, 0.181,
  0.17, 0.168, 0.068, -0.111, -0.313, -0.469, -0.536, -0.502,
]
const kneeAngles = [
  0.088, 0.038, 0.165, 0.23, 0.157, 0.078, 0.068, 0.197,
  0.385, 0.538, 0.866, 1.071, 1.031, 0.803, 0.493, 0.244,
]

function gaitAngle(keys: number[], i: number, t: number) {
  const a = keys[(i - 1) & 15], b = keys[i & 15], c = keys[(i + 1) & 15], d = keys[(i + 2) & 15]
  return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)))
}

export function humanPose(bones: T.Bone[], phase: number, walk: number, run: number, time: number) {
  const frame = phase * (8 / Math.PI)
  const index = Math.floor(frame), t = frame - index
  const twist = Math.cos(phase) * walk, sway = Math.sin(phase) * walk
  bones[0].rotation.y = -0.08 * twist
  bones[1].rotation.set(0.037 + 0.035 * walk + 0.17 * run + 0.012 * Math.sin(time * 2), 0.205 * twist, -0.036 * sway)
  bones[2].rotation.set(-0.025 - 0.14 * run, 0.08 * Math.sin(time * 0.87) - 0.088 * twist, 0.022 * sway)
  const arm = Math.cos(phase + 0.28) * walk
  const elbow = Math.cos(phase - 0.21) * walk
  let support = 0
  for (const d of [1, -1]) {
    const i = d === 1 ? 3 : 7
    const key = d === 1 ? index : index + 8
    const hip = T.MathUtils.lerp(-0.05, gaitAngle(hipAngles, key, t), walk)
    const knee = T.MathUtils.lerp(0.085, gaitAngle(kneeAngles, key, t), walk)
    bones[i].rotation.set(hip, 0, -0.118 * d, 'ZXY')
    // 鞋和小腿共用骨骼。抵消骨盆扭转和腿部内收，让鞋尖在行进方向上略微外展。
    const c = Math.cos(hip + knee), s = Math.sin(hip + knee)
    const toeOut = c * (0.108 * d - bones[0].rotation.y) + 0.118 * d * s
    bones[i + 1].rotation.set(knee, toeOut, 0)

    // 起停时步幅缩短，仍按鞋跟、前掌和鞋尖的投影调整站立高度。
    if (walk < 1) {
      const sole = Math.max(4.665 * c - 0.804 * s, 4.781 * c + 1.083 * s, 4.572 * c + 1.707 * s)
      const reach = 4.18 * Math.cos(hip) + 0.2 * Math.sin(hip) + sole
      // 两脚接近等高时平滑交接，避免直接取最大值形成折角。
      support = d === 1 ? reach : (reach + support + Math.hypot(reach - support, 0.06)) * 0.5
    }

    bones[i + 2].rotation.set(0.085 + d * arm * (0.34 + 0.27 * run), 0, -d * (0.45 - 0.06 * run), 'XZY')
    bones[i + 3].rotation.set(0.61 - run * 0.76 - 0.14 * walk + 0.13 * d * elbow, 0, -0.05 * d)
  }
  // 每一步接重时缓缓屈膝，髋高随步相连续变化，避免换支撑脚时突然下坠。
  const height = 9.055 - 0.09 * (1 + Math.sin(phase * 2 + 0.33)) ** 2
  const standing = 0.48 * Math.sin(0.118) + Math.cos(0.118) * support
  bones[0].position.y = 0.67 + T.MathUtils.lerp(standing, height, T.MathUtils.smoothstep(walk, 0.8, 1))
}

export function actorPose(bones: T.Bone[], phase: number, speed: number, time: number, gear: number) {
  const run = T.MathUtils.clamp((speed - 2) / 3, 0, 1)
  humanPose(bones, phase, Math.min(1, speed / 0.85), run, time)
  if (gear === 3) {
    bones[2].rotation.x = 0.35
    bones[5].rotation.set(0.04, 0, -0.35, 'XZY')
    bones[6].rotation.set(-0.79, 0.18, 0.34)
  }
  if (gear === 1 || gear === 2) {
    bones[5].rotation.x = gear === 1 ? 0.38 : 0.16
    bones[5].rotation.z = -0.34
  }
  if (gear >= 5) {
    bones[2].rotation.x = 0.09 + 0.12 * Math.sin(time * 0.71)
    bones[1].rotation.y = 0.17 * Math.sin(time * 0.44)
    bones[6].rotation.x = -0.74 + 0.11 * Math.cos(time * 1.36)
  }
}

// Garment panels and patterns stay in the rest pose during skinning.
// The close-up rig and the two instanced tiers use the same atlas and finish.
export function winterShader(shader: T.WebGLProgramParametersWithUniforms, batched = false) {
  const panels = 'flat varying float panel; varying vec3 cutPosition;\n'
  shader.vertexShader = 'attribute float garment;\n' + panels + shader.vertexShader.replace(
    '#include <uv_vertex>',
    '#include <uv_vertex>\n panel = garment; cutPosition = position;',
  )
  shader.fragmentShader =
    (batched ? 'flat varying' : 'uniform') + ' vec3 outerwear;\n' +
    (batched ? 'flat varying' : 'uniform') + ' float fabric;\n' +
    panels + shader.fragmentShader.replace('#include <map_fragment>', `
      #include <map_fragment>
      if (panel == 1.) {
        vec3 original = diffuseColor.rgb;
        float lightness = dot(original, vec3(.28,.58,.14));
        vec3 base = outerwear * (.19 + min(1.15,sqrt(lightness)*1.87));
        // Leave highlights, fasteners and the traveller's original print intact.
        float accent = smoothstep(.18,.54,lightness);
        vec3 coat = fabric == 5. ? original : mix(base, original, .13 + .87*accent);
        vec2 weave = vec2(cutPosition.x + .5*cutPosition.z, cutPosition.y);
        // Filter narrow stripes out before they alias in the distance.
        vec2 footprint = fwidth(weave);
        if (fabric == 1.) {
          vec2 grid = abs(fract(weave*1.32)-.5);
          vec2 mask = 1.-smoothstep(vec2(.025),vec2(.05)+footprint,grid);
          mask *= 1.-smoothstep(vec2(.03),vec2(.18),footprint);
          float check = mask.x + mask.y;
          coat = coat*(1.-.19*check) + vec3(.026,.021,.015)*check;
        } else if (fabric == 2.) {
          float band = abs(fract(weave.y*1.59)-.5);
          float seam = (1.-smoothstep(.01,.14 + footprint.y,band))*(1.-smoothstep(.04,.23,footprint.y));
          coat *= (1.-.36*seam)*(1.-.32*smoothstep(12.58,12.64,weave.y));
        } else if (fabric == 3.) {
          float stripe = abs(fract(weave.x*3.2)-.5);
          coat += .028*(1.-smoothstep(.025,.09+footprint.x,stripe))*(1.-smoothstep(.02,.09,footprint.x));
        } else if (fabric == 4.) {
          float twill = abs(fract(weave.x*2.5)-.5) + weave.y*3.;
          coat *= 1.+.105*sin(twill*6.283185)*(1.-smoothstep(.025,.09,max(footprint.x,footprint.y)));
        }
        diffuseColor.rgb = coat;
      } else if (panel == 2.) {
        // Denim, graphite, warm twill and dark navy trousers.
        vec3 tint = fabric == 1. ? vec3(.43,.40,.42) : fabric == 2. ? vec3(1.13,.87,.68) :
          fabric == 3. ? vec3(.55,.68,.87) : vec3(1.);
        diffuseColor.rgb *= tint;
      } else if (panel == 3.) {
        vec3 hair = fabric == 0. ? vec3(.31,.26,.24) : fabric == 1. ? vec3(.14,.12,.12) :
          fabric == 2. ? vec3(.19,.16,.16) : fabric == 3. ? vec3(.46,.28,.20) :
          fabric == 4. ? vec3(.45,.44,.43) : vec3(1.);
        diffuseColor.rgb *= hair;
      } else if (panel == 4. && (fabric == 2. || fabric == 3.)) {
        diffuseColor.rgb = diffuseColor.rgb*vec3(1.6,1.1,.87) + vec3(.023,.009,.004);
      }
    `).replace('#include <roughnessmap_fragment>', `
      #include <roughnessmap_fragment>
      if (panel == 1.) roughnessFactor = fabric == 2. ? .50 : fabric == 3. ? .71 : .91;
      else if (panel == 2.) roughnessFactor = .87;
      else if (panel == 4.) roughnessFactor = .42;
    `)
}
