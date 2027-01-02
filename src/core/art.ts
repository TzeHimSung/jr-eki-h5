import { random } from './random.ts'
import { drawingSurface, context2D, label } from './canvas.ts'
export { font, label } from './canvas.ts'
import * as T from 'three'
import { finishBoxFaces } from './faces.ts'

export const V = T.Vector3
// Three normally traverses every hidden skeleton as well as visible ones.
// Only use on actors whose visibility is decided before the world update.
export class AnimatedGroup extends T.Group {
  override updateMatrixWorld(force?: boolean) {
    if (this.visible) super.updateMatrixWorld(force)
  }
}
export type Color = string | number
export { random }
export let rand = random(7462)
export const solid = new T.MeshStandardMaterial({ roughness: 0.78, metalness: 0.0 })
export const steel = new T.MeshStandardMaterial({ roughness: 0.28, metalness: 0.84 })

// Moving and rotated parts keep their own UV axes. Stationary panels can
// instead share a world origin so joints continue across separate instances.
export function applyInstancedWorldUv(m: T.MeshStandardMaterial, scale = 3.0, worldAligned = false) {
  // Three already disables blending for opaque surfaces. Make that explicit
  // so it need not compile a separate OPAQUE variant just to force alpha to 1.
  if (!m.transparent && m.blending === T.NormalBlending) m.blending = T.NoBlending
  m.userData.uvMeters = worldAligned ? -scale : scale
  m.customProgramCacheKey = () => 'instanced-world-uv'
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uWorldUvScale = { value: scale }
    shader.uniforms.uWorldUvAligned = { value: worldAligned }
    // The albedo owns the course aspect ratio. Shared relief maps must
    // follow its joints without mutating their own texture transforms.
    shader.vertexShader = `
      uniform float uWorldUvScale;
      uniform bool uWorldUvAligned;
    ` + shader.vertexShader.replace('#include <uv_vertex>', `
      #include <uv_vertex>
      #if defined(USE_INSTANCING) && defined(USE_MAP)
        vec2 tileUv;
        if (uWorldUvAligned) {
          vec3 p = (modelMatrix * (instanceMatrix * vec4(position, 1.0))).xyz;
          vec3 n = abs(normalize(mat3(modelMatrix) * (mat3(instanceMatrix) * normal)));
          tileUv = n.y > .7 ? p.xz : n.x > .7 ? p.zy : p.xy;
        } else {
          vec3 span = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
          tileUv = uv * vec2(abs(normal.x) > .7 ? span.z : span.x, abs(normal.y) > .7 ? span.z : span.y);
        }
        vMapUv = (mapTransform * vec3(tileUv / uWorldUvScale, 1.0)).xy;
        #ifdef USE_NORMALMAP
          vNormalMapUv = vMapUv;
        #endif
        #ifdef USE_ROUGHNESSMAP
          vRoughnessMapUv = vMapUv;
        #endif
        #ifdef USE_METALNESSMAP
          vMetalnessMapUv = vMapUv;
        #endif
        #ifdef USE_AOMAP
          vAoMapUv = vMapUv;
        #endif
      #endif
    `)
  }
  m.needsUpdate = true
  return m
}

// Keep auxiliary floor maps out of Material.userData. Three serializes that
// object during clone(), and these textures already belong to the scene.
export const floorLighting = new WeakMap<T.Material, {
  spill: T.Texture
  transform: T.Vector3
  inlay?: readonly [number, number, number, number, number]
}>()

export const glow = new T.MeshBasicMaterial({ toneMapped: false, color: new T.Color(2.3, 2.3, 2.3) })
export const glass = new T.MeshStandardMaterial({
  userData: { glazing: true },
  transparent: true,
  opacity: 0.27,
  depthWrite: false,
  metalness: 0.62,
  roughness: 0.1,
  side: T.DoubleSide,
})
export const cube = new T.BoxGeometry()
const rod = new T.CylinderGeometry(0.5, 0.5, 1, 8)
export const rod16 = new T.CylinderGeometry(0.5, 0.5, 1, 16)
const ball = new T.SphereGeometry(0.5, 16, 12)
const leaf = new T.DodecahedronGeometry(0.5, 0)
const quad = new T.PlaneGeometry()
const obj = new T.Object3D()
const up = new V(0, 1, 0)
export class Batch {
  parent: T.Object3D
  batches = new Map<
    string,
    { geo: T.BufferGeometry; mat: T.Material; matrices: T.Matrix4[]; colors: T.Color[] }
  >()
  constructor(parent: T.Object3D) {
    this.parent = parent
  }
  put(geo: T.BufferGeometry, mat: T.Material, c: Color) {
    const k = geo.id + '/' + mat.id
    let set = this.batches.get(k)
    if (!set) {
      set = { geo, mat, matrices: [], colors: [] }
      this.batches.set(k, set)
    }
    obj.updateMatrix()
    set.matrices.push(obj.matrix.clone())
    set.colors.push(new T.Color(c))
  }
  block(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: Color,
    m: T.Material = solid,
    ry = 0,
    rx = 0,
    rz = 0,
    g: T.BufferGeometry = cube,
  ) {
    obj.position.set(x, y, z)
    obj.rotation.set(rx, ry, rz, 'YXZ')
    obj.scale.set(w, h, d)
    this.put(g, m, c)
  }
  pipe(
    x: number,
    y: number,
    z: number,
    X: number,
    Y: number,
    Z: number,
    d: number,
    c: Color,
    m: T.Material = solid,
    rect = false,
    smooth = false,
  ) {
    obj.position.set((x + X) / 2, (y + Y) / 2, (z + Z) / 2)
    const axis = new V(X - x, Y - y, Z - z)
    obj.scale.set(d, axis.length(), d)
    obj.quaternion.setFromUnitVectors(up, axis.normalize())
    this.put(rect ? cube : smooth ? rod16 : rod, m, c)
  }
  dot(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: Color,
    m: T.Material = solid,
    low = false,
  ) {
    this.block(x, y, z, w, h, d, c, m, rand() * 6, 0, 0, low ? leaf : ball)
  }
  wall(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    rot: number,
    m: T.Material,
    tint: Color = 0xffffff,
  ) {
    this.block(x, y, z, w, h, 1, tint, m, rot, 0, 0, quad)
  }
  finish(distance = Infinity, options?: { castShadow?: boolean }) {
    finishBoxFaces(this.batches.values(), cube)
    for (const { geo, mat, matrices, colors } of this.batches.values()) {
      const mesh = new T.InstancedMesh(geo, mat, matrices.length)
      for (let i = 0; i < matrices.length; i++) {
        mesh.setMatrixAt(i, matrices[i])
        mesh.setColorAt(i, colors[i])
      }
      mesh.computeBoundingSphere()
      if (mat === shadow && geo === quad) mesh.userData.floorContact = true
      if (mat instanceof T.MeshStandardMaterial && !mat.transparent) {
        mesh.receiveShadow = true
        if (!geo.boundingBox) geo.computeBoundingBox()
        const box = geo.boundingBox!
        const height = box.max.y - box.min.y
        const geoHeight = box.isEmpty() || !Number.isFinite(height) ? 1 : height
        mesh.castShadow = options?.castShadow ?? (
          geo !== quad && matrices.some((m) => {
            const e = m.elements
            return geoHeight * Math.hypot(e[4], e[5], e[6]) > 0.24
          })
        )
      }
      this.parent.add(mesh)
      if (distance < Infinity) mesh.userData.drawDistance = distance
    }
    this.batches.clear()
  }
}
type Painter = (ctx: CanvasRenderingContext2D) => void
function paintSurface(w: number, h: number, draw: Painter) {
  const el = drawingSurface(w, h)
  draw(context2D(el))
  return el
}
export function canvas(w: number, h: number, draw: Painter) {
  const t = new T.CanvasTexture(paintSurface(w, h, draw)) as T.CanvasTexture
  t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 4
  return t
}

// Only for module constants. Per-visit textures must not be retained here.
const moduleSurfaces: { map: T.CanvasTexture<ReturnType<typeof drawingSurface>>; w: number; h: number; draw: Painter }[] = []
export function moduleCanvas(w: number, h: number, draw: Painter) {
  const map = canvas(w, h, draw)
  if (typeof document !== 'undefined') moduleSurfaces.push({ map, w, h, draw })
  return map
}

// The fallback device reuses imported materials after disposeScene has
// released their pixels. Keep texture identity, sampler settings and clones.
export function restoreModuleCanvases() {
  for (const { map, w, h, draw } of moduleSurfaces) {
    if (map.image.width || map.image.height) continue
    map.image = paintSurface(w, h, draw)
    map.needsUpdate = true
  }
}

const signs = new Map<string, T.MeshBasicMaterial>()
const resetHooks: (() => void)[] = []
export function onResetArt(fn: () => void) {
  resetHooks.push(fn)
}
export function resetArt() {
  signs.clear()
  for (const hook of resetHooks) hook()
  for (const material of [steel, solid]) {
    material.map = material.normalMap = material.metalnessMap = material.aoMap = material.roughnessMap = null
  }
  rand = random(7462)
}
export function board(
  top: string,
  bottom: string,
  bg = '#162431',
  fg = '#fff9ed',
  accent = '#ffbb32',
  arrow = '',
) {
  const key = [top, bottom, bg, fg, accent, arrow].join(':')
  if (!signs.has(key)) {
    const map = canvas(1024, 216, (c) => {
      c.fillStyle = bg
      c.fillRect(0, 0, 1024, 216)
      // Numbered exits and line codes share the arrow column.
      const slot = Math.min(392, 156 + Math.max(0, Array.from(arrow).length - 1) * 49)
      const offset = arrow ? slot + 34 : 45
      if (arrow) {
        c.fillStyle = accent
        c.fillRect(0, 0, slot, 216)
        label(c, arrow, slot / 2, 102, 121, '#162431', 900, 'center', slot - 18)
      }
      label(c, top, offset, bottom ? 69 : 102, bottom ? 82 : 100, fg, 700, 'left', 990 - offset)
      if (bottom) label(c, bottom, offset, 164, 47, fg, 500, 'left', 990 - offset)
    })
    signs.set(key, new T.MeshBasicMaterial({ map, toneMapped: false }))
  }
  return signs.get(key)!
}
export function hanging(
  b: Batch,
  x: number,
  y: number,
  z: number,
  name: string,
  en: string,
  arrow = '↑',
  rot = 0,
  w = 5.6,
  accent = '#ffbb32',
  opposite?: readonly [name: string, en: string, arrow: string],
  ceiling?: number,
) {
  b.block(x, y, z, w + 0.09, w * 0.211 + 0.08, 0.18, 0x18232b, steel, rot)
  // A second face serves people walking in the opposite direction.
  // A down arrow still means below; a forward arrow is not reversible.
  const reverse = arrow === '←' ? '→' : arrow === '→' ? '←' : arrow === '↓' ? '↓' : ''
  for (const d of [-1, 1]) {
    const u = Math.sin(rot),
      v = Math.cos(rot)
    const [jp, english, mark] = d > 0 ? [name, en, arrow] : (opposite ?? [name, en, reverse])
    b.wall(
      x + d * u * 0.095,
      y,
      z + d * v * 0.095,
      w,
      w * 0.211,
      rot + (d < 0 ? Math.PI : 0),
      board(jp, english, '#111e2a', '#fffdf3', accent, mark),
    )
    const leg = ceiling === undefined ? 2 : ceiling - y - 0.35
    b.block(x + d * v * w * 0.39, y + 0.35 + leg / 2, z - d * u * w * 0.39, 0.042, leg, 0.042, 0x3d4d5d)
  }
}
export function billboard(s: string, small: string, bg: string, fg: string, pattern: number) {
  const map = canvas(512, 704, (c) => {
    c.fillStyle = bg
    c.fillRect(0, 0, 512, 704)
    c.save()
    c.beginPath()
    c.rect(18, 18, 476, 668)
    c.clip()
    if (pattern === 0) {
      for (let j = 0; j < 15; j++) {
        c.strokeStyle = j % 2 ? fg : '#f7b669'
        c.lineWidth = 12
        c.beginPath()
        c.ellipse(360, 534, 50 + j * 21, 30 + j * 13, -1, 0, Math.PI * 2)
        c.stroke()
      }
    } else if (pattern === 1) {
      c.fillStyle = '#ec6647'
      c.beginPath()
      c.arc(294, 410, 163, 0, 7)
      c.fill()
      for (let j = 0; j < 14; j++) {
        c.strokeStyle = j % 2 ? fg : '#528294'
        c.lineWidth = 9
        c.beginPath()
        c.moveTo(0, 430 + j * 16)
        c.bezierCurveTo(180, 276 + j * 13, 270, 700 + j * 7, 512, 360 + j * 17)
        c.stroke()
      }
    } else {
      c.translate(233, 422)
      c.fillStyle = fg
      for (let j = 0; j < 15; j++) {
        c.rotate((Math.PI * 2) / 15)
        c.beginPath()
        c.ellipse(0, -121, 16 + j, 100, 0, 0, 7)
        c.fill()
      }
    }
    c.restore()
    label(c, s, 29, 80, 68, fg, 850, 'left', 450)
    label(c, small, 32, 163, 31, fg, 500, 'left', 445)
    c.fillStyle = fg
    c.fillRect(30, 210, 450, 3)
  })
  return new T.MeshBasicMaterial({ map })
}

const haloMap = moduleCanvas(128, 128, (c) => {
  const g = c.createRadialGradient(64, 64, 0, 64, 64, 64)
  g.addColorStop(0, '#fff6d9cf')
  g.addColorStop(0.14, '#ffe18e62')
  g.addColorStop(0.46, '#ffb45b22')
  g.addColorStop(1, '#ffb76d00')
  c.fillStyle = g
  c.fillRect(0, 0, 128, 128)
})
const haloMat = new T.SpriteMaterial({
  map: haloMap,
  transparent: true,
  depthWrite: false,
  blending: T.AdditiveBlending,
})
export function halo(parent: T.Object3D, x: number, y: number, z: number, size: number) {
  const spot = new T.Sprite(haloMat)
  spot.position.set(x, y, z)
  spot.scale.set(size, size, 1)
  parent.add(spot)
}
const shadowMap = moduleCanvas(128, 128, (c) => {
  const g = c.createRadialGradient(64, 64, 0, 64, 64, 64)
  g.addColorStop(0, '#000c')
  g.addColorStop(0.45, '#0006')
  g.addColorStop(1, '#0000')
  c.fillStyle = g
  c.fillRect(0, 0, 128, 128)
})
export const shadow = new T.MeshBasicMaterial({ map: shadowMap, transparent: true, depthWrite: false })
export function contact(b: Batch, x: number, y: number, z: number, w: number, d: number) {
  b.block(x, y + 0.023, z, w, d, 1, 0xffffff, shadow, 0, -Math.PI / 2, 0, quad)
}
export function greenery(b: Batch, x: number, y: number, z: number, scale: number) {
  const trunk = 0x523b2b
  b.pipe(x, y, z, x + 0.13 * scale, y + 2.5 * scale, z, 0.14 * scale, trunk)
  for (let i = 0; i < 12; i++) {
    const a = rand() * Math.PI * 2,
      r = rand() * 1.2 * scale
    const X = x + Math.cos(a) * r,
      Z = z + Math.sin(a) * r,
      Y = y + scale * (2.65 + rand() * 0.87) - r * 0.33
    b.pipe(x, y + scale * (1.25 + rand() * 0.86), z, X, Y, Z, 0.046 * scale, trunk)
    for (let j = 0; j < 6; j++) {
      b.dot(
        X + scale * (rand() - 0.5),
        Y + scale * (rand() - 0.5) * 0.75,
        Z + scale * (rand() - 0.5),
        scale * (rand() * 0.9 + 0.23),
        scale * (0.28 + rand() * 0.46),
        scale * 0.7,
        [0x729441, 0x396840, 0x588641, 0x416d38, 0x9baa57][Math.floor(rand() * 5)],
        solid,
        true,
      )
    }
  }
  contact(b, x, y, z, scale * 3, scale * 2.5)
}
export const steelGray = 0x8e9fac
export const dark = 0x233245
export const warm = 0xffe4af

// Extrude the shoe along local X. Only the run stretches; the two folded
// shoulders and the recessed glazing pocket keep their section at corners.
const shoeProfile = new T.Shape([
  [-0.5, 0], [0.5, 0], [0.5, 0.84], [0.34, 1], [-0.02, 1], [-0.02, 0.7],
  [-0.31, 0.7], [-0.31, 1], [-0.36, 1], [-0.5, 0.86],
].map(([x, y]) => new T.Vector2(x, y)))
const railShoe = new T.ExtrudeGeometry(shoeProfile, { depth: 1, bevelEnabled: false })
  .translate(0, 0, -0.5).rotateY(Math.PI / 2)

export function railing(
  b: Batch, x: number, y: number, z: number, X: number, Z: number, profile: 'deck' | 'landing' = 'deck',
) {
  const length = Math.hypot(X - x, Z - z)
  if (!length) return
  const dx = (X - x) / length, dz = (Z - z) / length
  const yaw = Math.atan2(-dz, dx)
  const px = (u: number, v = 0) => x + dx * u - dz * v
  const pz = (u: number, v = 0) => z + dz * u + dx * v
  const landing = profile === 'landing'
  const cap = y + (landing ? 1.053 : 1.13)
  const foot = y + (landing ? 0.037 : 0.006)
  // The deck's full section must still fit inside the original 68 mm tube.
  const shoe = landing ? 0.08 : 0.068
  const trim = Math.min(shoe / 2, length / 5)
  const raw = Math.max(1, Math.round(length / 1.5))
  const n = raw % 2 === 0 ? raw + 1 : raw, pitch = length / n
  const bottom = foot + 0.056, top = cap - 0.109
  b.block(px(length / 2), foot, pz(length / 2), length - 2 * trim, 0.08, shoe, 0x574e48, steel, yaw, 0, 0, railShoe)
  b.pipe(x, cap, z, X, cap, Z, landing ? 0.074 : 0.068, 0xc5ced1, steel, false, true)
  if (!landing) b.pipe(x, y + 1.04, z, X, y + 1.04, Z, 0.027, warm, glow)

  for (let i = 0; i < n; i++) {
    const a = i ? i * pitch + 0.0075 : trim
    const c = i + 1 < n ? (i + 1) * pitch - 0.0075 : length - trim
    const u = (a + c) / 2
    b.block(px(u, 0.011), (top + bottom) / 2, pz(u, 0.011), c - a, top - bottom, 0.016,
      landing ? 0x87a6af : 0x97c6d2, glass, yaw)
  }
  // One shared post behind each 15 mm reveal. Two wings support adjacent
  // panes, but the terminal fittings always return into their own bay.
  const inset = Math.min(0.065, pitch / 4), reach = Math.min(0.083, pitch / 6)
  for (let i = 0; i <= n; i++) {
    const u = i === 0 ? inset : i === n ? length - inset : i * pitch
    const a = i ? u - reach : u, c = i < n ? u + reach : u
    const postX = px(u, -0.016), postZ = pz(u, -0.016)
    b.block(postX, (bottom + top) / 2, postZ, 0.036, top - bottom + 0.016, 0.028, 0x506069, steel, yaw)
    const tip = u + (i === n ? -reach : reach)
    b.pipe(postX, top, postZ, px(tip), cap, pz(tip), 0.026, steelGray, steel)
    for (const h of [bottom + 0.135, top - 0.09]) {
      const center = (a + c) / 2
      b.block(px(center, -0.009), h, pz(center, -0.009), c - a + 0.025, 0.024, 0.016, steelGray, steel, yaw)
      for (const t of [a, c]) {
        if (t === u) continue
        b.block(px(t, 0.004), h, pz(t, 0.004), 0.045, 0.05, 0.045, 0xe0e4e3, steel, yaw, Math.PI / 2, 0, rod)
      }
    }
  }
}
