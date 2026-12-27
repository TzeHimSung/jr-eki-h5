import { BufferAttribute, MathUtils, type BufferGeometry, type WebGLProgramParametersWithUniforms } from 'three'

const { smoothstep, clamp } = MathUtils
const channels = ['blink', 'smile', 'jawOpen', 'browRaise', 'pucker', 'lookRight']

// Rest-shape offsets in the decoded bind space. Keep the eye sockets,
// glasses and the moving lip seam registered to the same landmarks.
const profiles: Record<string, readonly number[]> = {
  // Jaw width, chin drop, cheek fullness, nose projection.
  traveller: [0, 0, 0, 0],
  office: [0.12, 0.034, 0.04, 0.045],
  pedestrian: [-0.05, -0.062, 0.056, -0.02],
  commuter: [0.035, 0.079, -0.026, 0.065],
  tailored: [0.075, -0.041, 0.026, 0.012],
  visitor: [-0.1, 0.026, -0.038, 0.032],
}

// The six decimated winter meshes have different topology but share a bind
// space and UV layout. Fit deltas once per template, before skinning. The
// reduced instanced bodies intentionally omit these attributes.
export function fitExpressions(geometry: BufferGeometry, file: string) {
  const p = geometry.getAttribute('position'), uv = geometry.getAttribute('uv')
  if (!uv) return
  const [width, drop, fullness, nose] = profiles[file] ?? profiles.traveller
  const targets = channels.map(name => {
    const delta = new BufferAttribute(new Float32Array(3 * p.count), 3)
    delta.name = name
    return delta
  })
  const [blink, smile, jaw, brow, pucker, gaze] = targets
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), u = Math.abs(x)
    if (y < 14.2 || u > 0.83 || z < 0.56) continue
    const tile = Math.floor(uv.getX(i) * 3) + 3 * Math.floor(uv.getY(i) * 2)
    const seam = 15.587 + 0.018 * (u - 0.32)
    if (tile === 4) {
      // Retract the eyeball under the lids, never through the cheek.
      blink.setXYZ(i, 0, (seam - y) * 0.74, -0.092)
      gaze.setXYZ(i, 0.029, 0, -0.19 * (x - Math.sign(x) * 0.316))
    } else if (tile === 5) {
      const inner = 1 - smoothstep(u, 0.1, 0.57)
      p.setXYZ(i, x, y + 0.048 * inner, z + (file === 'tailored' ? 0.053 : 0.027))
      brow.setXYZ(i, 0, 0.034 + 0.026 * inner, 0.022)
      smile.setY(i, -0.016 * (1 - inner))
    } else if (tile === 1) {
      const lid = smoothstep(u, 0.06, 0.19) * (1 - smoothstep(u, 0.45, 0.57))
        * (1 - smoothstep(Math.abs(y - seam), 0.068, 0.17)) * smoothstep(z, 1.02, 1.18)
      blink.setXYZ(i, 0, (seam - y) * lid, 0.028 * lid)
      const forehead = (1 - smoothstep(Math.abs(y - 15.79), 0.035, 0.19)) * (1 - smoothstep(u, 0.38, 0.67))
      brow.setY(i, 0.047 * forehead)
      const face = smoothstep(z, 0.76, 1.22) * (1 - smoothstep(u, 0.36, 0.72))
      const lips = face * (1 - smoothstep(Math.abs(y - 14.93), 0.062, 0.205))
      const corner = smoothstep(u, 0.028, 0.245) * lips
      const cheek = face * (1 - smoothstep(Math.abs(y - 15.28), 0, 0.32)) * smoothstep(u, 0.15, 0.42)
      const skin = smoothstep(z, 0.56, 0.9) * smoothstep(y, 14.2, 14.48) * (1 - smoothstep(u, 0.61, 0.83))
      const jawline = skin * (1 - smoothstep(y, 14.85, 15.36)) * smoothstep(u, 0.21, 0.46)
      const chin = skin * (1 - smoothstep(y, 14.56, 14.89))
      const bridge = (1 - smoothstep(u, 0.045, 0.16)) * (1 - smoothstep(Math.abs(y - 15.24), 0.04, 0.26))
      p.setXYZ(i, x * (1 + width * jawline + fullness * cheek), y - drop * chin,
        z + nose * bridge * face + fullness * cheek)
      smile.setXYZ(i, Math.sign(x) * 0.032 * corner, 0.051 * corner + 0.039 * cheek + 0.012 * lid,
        0.029 * cheek - 0.038 * corner)
      // Drop the lip faster than the chin, with a gentle backward jaw arc.
      const lower = (1 - smoothstep(y, 14.907, 14.944)) * smoothstep(y, 14.23, 14.6) * face
      jaw.setXYZ(i, -0.054 * x * lips, -0.122 * lower + 0.012 * lips, -0.035 * lower)
      pucker.setXYZ(i, -0.235 * x * lips, (14.936 - y) * 0.17 * lips, 0.067 * lips)
    }
  }
  geometry.morphTargetsRelative = true
  geometry.morphAttributes.position = targets
}

// The source lips form a closed shell. Shade the opening on that moving
// surface, before skinning, without a floating mouth mesh or a second draw.
export function shadeMouth(shader: WebGLProgramParametersWithUniforms) {
  const varying = 'varying vec4 mouth;\n'
  shader.vertexShader = varying + shader.vertexShader.replace('#include <morphtarget_vertex>', `
    #include <morphtarget_vertex>
    mouth = vec4(0.);
    #ifdef USE_MORPHTARGETS
      float jaw = morphTargetInfluences[2];
      float corner = smoothstep(.03, .24, abs(position.x)) * morphTargetInfluences[1];
      mouth = vec4(transformed.x, transformed.y - 14.933 - .051*corner + .048*jaw, position.z, jaw);
    #endif
  `)
  shader.fragmentShader = varying + shader.fragmentShader.replace('#include <color_fragment>', `
    #include <color_fragment>
    if (mouth.w > .03 && mouth.z > 1.14 && abs(mouth.x) < .29 && abs(mouth.y) < .14) {
      float span = .19 + .034 * mouth.w;
      float edge = .063 * mouth.w * max(0., 1. - pow(abs(mouth.x)/span, 2.));
      float cavity = smoothstep(0., .012, edge - abs(mouth.y));
      vec3 lining = mix(vec3(.033,.006,.005),vec3(.23,.046,.04),smoothstep(.0,.062,-mouth.y));
      lining = mix(lining, vec3(.58,.47,.36),smoothstep(.018,.032,mouth.y)*smoothstep(.4,.81,mouth.w));
      diffuseColor.rgb = mix(diffuseColor.rgb, lining, cavity);
    }
  `)
}

// Write all weights on every sample: hidden actors can return on another
// skeleton. No frame counters or random draws on the presentation thread.
export function expression(weights: number[], id: number, time: number, speed: number, speaking: number, listening: number) {
  const t = time + id * 1.793
  const period = 3.07 + (id % 7) * 0.293
  const blink = (t + 0.185 * Math.sin(t * 1.48)) % period
  weights[0] = smoothstep(blink, 0, 0.067) * (1 - smoothstep(blink, 0.083, 0.198))
  const response = smoothstep(Math.sin(t * 1.61 + 0.3), -0.68, 0.86)
  weights[1] = 0.095 + 0.115 * response + (0.24 + 0.51 * response) * (speaking * 0.62 + listening)
  const syllable = 24 * t + 1.7 * Math.sin(t * 3.9)
  const voice = speaking * smoothstep(Math.cos(5.3 * t), -0.97, -0.48)
  const breath = smoothstep(speed, 2.1, 4.8) * (0.12 + 0.08 * Math.sin(4.4 * t))
  weights[2] = Math.max(breath, voice * (0.48 + 0.36 * Math.sin(syllable) + 0.135 * Math.cos(10 * t)))
  weights[3] = 0.07 + response * (0.12 + 0.63 * speaking + 0.39 * listening)
  weights[4] = voice * smoothstep(Math.sin(t * 8.7), -0.35, 0.8) * 0.78
  weights[5] = (1 - weights[0]) * clamp(0.41 * Math.sin(t * 2.1) + 0.29 * Math.sin(t * 4.6), -1, 1)
}
