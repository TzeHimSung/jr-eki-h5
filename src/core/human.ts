import * as T from 'three'

const V = T.Vector3

export function humanSkeleton() {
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
  return new T.Skeleton(bones)
}

// The CPU rig and the baked GPU clips use the same stride and bind pose.
export function humanPose(bones: T.Bone[], phase: number, walk: number, run: number, time: number) {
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
    bones[i + 2].rotation.set(stride * d * (0.38 + 0.27 * run) + 0.11, 0, -d * (0.45 - 0.06 * run), 'XZY')
    bones[i + 3].rotation.set(0.61 - run * 0.76 - 0.16 * walk, 0, -0.05 * d)
  }
}

export function actorPose(bones: T.Bone[], phase: number, speed: number, time: number, gear: number) {
  const run = T.MathUtils.clamp((speed - 2) / 3, 0, 1)
  humanPose(bones, phase, Math.min(1, speed / 1.2), run, time)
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

export const winterShader = `#include <map_fragment>
      if(tailoring.x<.33333 && tailoring.y<.5){
        float f=dot(diffuseColor.rgb,vec3(.28,.58,.14));
        vec3 cloth=outerwear*(.24+min(1.08,sqrt(max(f,.0))*1.61));
        diffuseColor.rgb=mix(diffuseColor.rgb*1.21,mix(cloth,diffuseColor.rgb,.17),smoothstep(8.37,9.33,tailoring.z));
      }else if(tailoring.x>.66667){
        diffuseColor.rgb*=hairTint;
      }`
