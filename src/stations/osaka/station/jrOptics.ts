import * as T from 'three'
import { moduleCanvas, type Batch } from '../../../core/art.ts'

export const westGateRings = { x: -208.5, z: -5, radii: [1.35, 2.75, 4.15], tube: 0.048 } as const

export const umekitaLight = new T.MeshBasicMaterial({
  name: 'Indirect light', color: new T.Color(1.32, 1.44, 1.62), toneMapped: false,
})

const additive = {
  blending: T.AdditiveBlending, transparent: true, depthTest: true, depthWrite: false, toneMapped: false,
} as const

// The straight platform coves use the whole profile; the island rims use
// just the outer half, starting at the edge of the opaque light return.
export const coveWash = new T.MeshBasicMaterial({
  ...additive,
  name: 'Umekita cove wash',
  map: moduleCanvas(4, 128, c => {
    const g = c.createLinearGradient(0, 0, 0, 128)
    g.addColorStop(0, '#b6dcff00')
    g.addColorStop(0.25, '#c0e4ff17')
    g.addColorStop(0.5, '#e4f5ff53')
    g.addColorStop(0.75, '#c0e4ff17')
    g.addColorStop(1, '#b6dcff00')
    c.fillStyle = g
    c.fillRect(0, 0, 4, 128)
  }),
})

// A short up-throw onto the cap and a longer, widening fan down the face.
const pierWash = new T.MeshBasicMaterial({
  ...additive,
  name: 'West Gate pier wash',
  map: moduleCanvas(96, 120, c => {
    for (let row = 0; row < 120; row++) {
      const t = Math.abs(row - 24) / (row < 24 ? 24 : 96)
      const r = 12 + 36 * t
      const g = c.createLinearGradient(48 - r, 0, 48 + r, 0)
      g.addColorStop(0, '#ffb45900')
      g.addColorStop(0.5, '#ffda98')
      g.addColorStop(1, '#ffb45900')
      c.globalAlpha = 0.34 * (1 - t) ** 2
      c.fillStyle = g
      c.fillRect(0, row, 96, 1)
    }
  }),
})

export function washPier(b: Batch, x: number, y: number, z: number, yaw: number, width: number) {
  b.wall(x, y - 0.24, z, width, 0.8, yaw, pierWash)
}

// Face the viewer in view space without updating hundreds of sprites on the CPU.
// Keep the fixture's depth, so beams, columns and passing trains occlude the glow.
const flare = new T.ShaderMaterial({
  userData: { radialFlare: true },
  ...additive,
  vertexShader: `
    varying vec2 offset;
    varying vec3 tint;
    void main() {
      vec4 center = modelViewMatrix * instanceMatrix[3];
      center.xy += position.xy * vec2(instanceMatrix[0].x, instanceMatrix[1].y);
      gl_Position = projectionMatrix * center;
      offset = position.xy * 2.0;
      tint = instanceColor;
    }`,
  fragmentShader: `
    varying vec2 offset;
    varying vec3 tint;
    void main() {
      float r2 = min(dot(offset, offset), 1.0);
      float falloff = (1.0 - r2) * (1.0 - r2) / (1.0 + 8.0 * r2);
      gl_FragColor = vec4(tint, 0.32 * falloff);
      #include <colorspace_fragment>
    }`,
})
const quad = new T.PlaneGeometry()
export type Flare = [x: number, y: number, z: number, width: number, height: number, color: number]

export function lightFlares(parent: T.Object3D, name: string, lights: Flare[], distance = Infinity) {
  const mesh = new T.InstancedMesh(quad, flare, lights.length)
  const pose = new T.Matrix4(), tint = new T.Color()
  for (const [i, [x, y, z, w, h, color]] of lights.entries()) {
    mesh.setMatrixAt(i, pose.makeScale(w, h, 1).setPosition(x, y, z))
    mesh.setColorAt(i, tint.setHex(color))
  }
  mesh.name = name
  mesh.userData.cameraIgnore = true
  if (distance < Infinity) mesh.userData.drawDistance = distance
  mesh.computeBoundingSphere()
  parent.add(mesh)
}
