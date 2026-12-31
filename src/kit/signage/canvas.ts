import * as T from 'three'
import { printedAtlas, printedTexture, signSheet } from '../../core/printedTexture.ts'
import { onResetArt } from '../../core/art.ts'
import { projectedMip } from '../../core/runtime/textureDensity.ts'
import { predictActivation } from '../../core/runtime/textureStream.ts'
import type { Pos } from '../../core/world.ts'
import type { ArrowDir, Ink } from './types.ts'

export type SignMeta<TTheme extends string = string> = {
  readonly key: string
  readonly worldW: number
  readonly worldH: number
  readonly canvasW: number
  readonly canvasH: number
  readonly theme?: TTheme
  readonly arrows?: readonly ArrowDir[]
  readonly texts?: readonly string[]
  readonly role?: string
}

export type SignMaterialOpts<TTheme extends string = string> = {
  readonly pxPerMeter?: number
  readonly maxW?: number
  readonly maxH?: number
  readonly minSide?: number
  readonly lit?: boolean
  readonly transparent?: boolean
  readonly name?: string
  readonly theme?: TTheme
  readonly arrows?: readonly ArrowDir[]
  readonly texts?: readonly string[]
  readonly role?: string
}

const cache = new Map<string, T.MeshBasicMaterial>()
const defaultDensity = 220
let owner = globalThis.document
onResetArt(() => cache.clear())

function snap8(n: number) {
  return Math.max(32, Math.round(n / 8) * 8)
}

// Computes canvas dimensions matching worldW/worldH within <= 5% aspect error
// while keeping GPU texture memory proportional to sign area.
export function aspectCanvasSize(
  worldW: number,
  worldH: number,
  opts: Pick<SignMaterialOpts, 'pxPerMeter' | 'maxW' | 'maxH' | 'minSide'> = {},
) {
  const safeW = Math.max(0.05, worldW)
  const safeH = Math.max(0.05, worldH)
  const aspect = safeW / safeH
  const pxPerMeter = opts.pxPerMeter ?? defaultDensity
  const maxW = opts.maxW ?? 1280
  const maxH = opts.maxH ?? 768
  const minSide = opts.minSide ?? 128

  let w = safeW * pxPerMeter
  let h = safeH * pxPerMeter
  if (Math.min(w, h) < minSide) {
    const up = minSide / Math.min(w, h)
    w *= up
    h *= up
  }
  if (w > maxW) {
    const down = maxW / w
    w *= down
    h *= down
  }
  if (h > maxH) {
    const down = maxH / h
    w *= down
    h *= down
  }
  // Keep aspect intact when snapping to multiples of 8.
  let width = snap8(w)
  let height = snap8(width / aspect)
  if (height > maxH) {
    height = snap8(maxH)
    width = snap8(height * aspect)
  }
  if (width > maxW) {
    width = snap8(maxW)
    height = snap8(width / aspect)
  }
  return { width: Math.max(32, width), height: Math.max(32, height) }
}

export function signMaterial<TTheme extends string = string>(
  key: string,
  worldW: number,
  worldH: number,
  draw: (ctx: Ink, w: number, h: number) => void,
  opts: SignMaterialOpts<TTheme> = {},
) {
  // Cached textures belong to the drawing document that created their canvas.
  if (owner !== globalThis.document) {
    owner = globalThis.document
    cache.clear()
  }
  const { width, height } = aspectCanvasSize(worldW, worldH, opts)
  const fullKey = `${key}|${width}x${height}|${opts.lit === false ? '0' : '1'}`
  const existing = cache.get(fullKey)
  if (existing) return existing

  const map = printedTexture(width, height, (ctx) => draw(ctx, width, height), true)
  const mat = new T.MeshBasicMaterial({
    map,
    toneMapped: opts.lit === false,
    transparent: opts.transparent ?? false,
    name: opts.name ?? '',
  })
  const meta: SignMeta<TTheme> = {
    key: fullKey,
    worldW,
    worldH,
    canvasW: width,
    canvasH: height,
    theme: opts.theme,
    arrows: opts.arrows,
    texts: opts.texts,
    role: opts.role,
  }
  mat.userData.signMeta = meta
  cache.set(fullKey, mat)
  return mat
}

export function signCacheSize() {
  return cache.size
}

const pageLimit = 2048, gutter = 8
const identity = new T.Matrix4()
type Panel = {
  mesh: T.InstancedMesh
  material: T.MeshBasicMaterial
  meta: SignMeta
  paint: (ctx: CanvasRenderingContext2D) => void
  x: number
  y: number
}

function paintPanel(c: CanvasRenderingContext2D, panel: Panel, scale: number) {
  const { meta } = panel
  const x = panel.x * scale, y = panel.y * scale, pad = gutter * scale
  const w = meta.canvasW * scale, h = meta.canvasH * scale
  c.save()
  c.translate(x, y)
  c.scale(scale, scale)
  c.beginPath()
  c.rect(0, 0, meta.canvasW, meta.canvasH)
  c.clip()
  panel.paint(c)
  c.restore()
  // Extend the actual edge texels through the gutter, including the corners.
  c.save()
  c.imageSmoothingEnabled = false
  for (const dx of [0, w - 1]) {
    c.drawImage(c.canvas, x + dx, y, 1, h, x + (dx ? w : -pad), y, pad, h)
  }
  for (const dy of [0, h - 1]) {
    const left = x - pad, span = w + 2 * pad
    c.drawImage(c.canvas, left, y + dy, span, 1, left, y + (dy ? h : -pad), span, pad)
  }
  c.restore()
}

type PageUpdate = (p: Pos) => void
function mergePage(panels: Panel[], width: number, height: number, updates: PageUpdate[]) {
  if (panels.length < 2) return
  const first = panels[0].mesh, parent = first.parent!
  parent.updateWorldMatrix(true, false)
  const world = parent.matrixWorld.clone()
  const position: number[] = [], uv: number[] = [], index: number[] = [], color: number[] = []
  const faces: SignMeta[] = []
  const sizes: { bounds: T.Sphere[]; pixels: number }[] = []
  const matrix = new T.Matrix4(), point = new T.Vector3(), tint = new T.Color()
  for (const { mesh, meta, x, y } of panels) {
    const bounds: T.Sphere[] = []
    sizes.push({ bounds, pixels: Math.max(meta.canvasW, meta.canvasH) })
    const u0 = (x + 0.5) / width, u1 = (x + meta.canvasW - 0.5) / width
    const v0 = 1 - (y + meta.canvasH - 0.5) / height, v1 = 1 - (y + 0.5) / height
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, matrix)
      mesh.getColorAt(i, tint)
      const base = position.length / 3
      for (let j = 0; j < 4; j++) {
        point.fromBufferAttribute(mesh.geometry.attributes.position, j).applyMatrix4(matrix)
        position.push(point.x, point.y, point.z)
        color.push(tint.r, tint.g, tint.b)
      }
      const center = new T.Vector3().fromArray(position, base * 3).lerp(point, 0.5)
      bounds.push(new T.Sphere(center, center.distanceTo(point) + 0.001).applyMatrix4(world))
      uv.push(u0, v1, u1, v1, u0, v0, u1, v0)
      index.push(base, base + 2, base + 1, base + 2, base + 3, base + 1)
      faces.push(meta)
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setAttribute('color', new T.Float32BufferAttribute(color, 3))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  geometry.computeBoundingSphere()
  // The page dimensions use the kit's reference density. Individual panels
  // retain their own authored sizes, text, arrows and native canvas metrics.
  const metadata = {
    key: 'atlas|' + panels[0].meta.key, role: 'wayfinding-atlas', panels: panels.map(p => p.meta),
    worldW: width / defaultDensity, worldH: height / defaultDensity,
    texts: panels.flatMap(p => p.meta.texts ?? []), arrows: panels.flatMap(p => p.meta.arrows ?? []),
  }
  function level(scale: number) {
    const map = printedAtlas(width * scale, height * scale, panels, (c, panel) => paintPanel(c, panel, scale))
    const material = new T.MeshBasicMaterial({
      name: 'Wayfinding atlas', vertexColors: true, toneMapped: panels[0].material.toneMapped, map,
    })
    material.userData.signMeta = { ...metadata, canvasW: width * scale, canvasH: height * scale } satisfies SignMeta
    const mesh = new T.Mesh(geometry, material)
    // One record per placement, in triangle-pair order, including repeated faces.
    mesh.userData.signMeta = faces
    // The empty span between distant signs must not demand a whole page.
    mesh.intersectsFrustum = (frustum) => {
      if (!mesh.matrixWorld.equals(world)) return frustum.intersectsObject(mesh)
      for (const { bounds } of sizes) for (const sphere of bounds) if (frustum.intersectsSphere(sphere)) return true
      return false
    }
    return new T.Group().add(mesh)
  }
  for (const panel of panels) parent.remove(panel.mesh)
  // Atlases are streamed, not resized as whole signs. Keep independent
  // residency for the two resolutions and promote if ANY face needs it.
  // 4096 focal pixels covers even portrait 4K; allow the full 9 m boom.
  const full = level(1), half = level(0.5), eye = new T.Vector3()
  const near = (p: Pos) => {
    if (!parent.matrixWorld.equals(world)) return true
    eye.copy(p)
    return sizes.some(({ bounds, pixels }) => projectedMip(bounds, eye, 4096, pixels, full.visible ? 0 : 1, 9) === 0)
  }
  half.visible = false
  parent.add(full, half)
  predictActivation(full, near)
  predictActivation(half, p => !near(p))
  updates.push((p) => {
    full.visible = near(p)
    half.visible = !full.visible
  })
}

// The device has deferred immutable painters. Offline builds retain their
// individual planes for raycast/name audits. Never bake moving door stickers,
// live displays, or signs with independent distance switches into a floor.
export function packSignQuads(scene: T.Scene, roles: ReadonlySet<string>) {
  const updates: PageUpdate[] = []
  const zones = new Map<string, Panel[]>()
  const uses = new Map<T.Material, number>()
  scene.traverse((mesh) => {
    if (!(mesh instanceof T.InstancedMesh) || !mesh.parent || !mesh.visible || mesh.children.length ||
        mesh.renderOrder || mesh.layers.mask !== 1 || !mesh.frustumCulled || mesh.castShadow || mesh.receiveShadow ||
        !mesh.instanceColor || mesh.instanceMatrix.usage !== T.StaticDrawUsage ||
        mesh.instanceColor.usage !== T.StaticDrawUsage || mesh.userData.drawDistance !== undefined ||
        mesh.userData.vertexMotion || mesh.onBeforeRender !== T.Object3D.prototype.onBeforeRender ||
        !(mesh.geometry instanceof T.PlaneGeometry) || mesh.geometry.attributes.position.count !== 4) return
    const mat = mesh.material
    if (!(mat instanceof T.MeshBasicMaterial) || !mat.visible || mat.transparent || mat.side !== T.FrontSide ||
        !(mat.map instanceof T.CanvasTexture) || mat.onBeforeCompile !== T.Material.prototype.onBeforeCompile) return
    const meta: SignMeta | undefined = mat.userData.signMeta
    if (!meta?.role || !roles.has(meta.role) || cache.get(meta.key) !== mat ||
        Math.max(meta.canvasW, meta.canvasH) + 2 * gutter > pageLimit) return
    const sheet = signSheet(mat.map)
    if (!sheet) return
    if (mesh.matrixAutoUpdate) mesh.updateMatrix()
    if (!mesh.matrix.equals(identity)) return
    if (!mesh.boundingSphere) mesh.computeBoundingSphere()
    const { x, y, z } = mesh.boundingSphere!.center
    const key = [mesh.parent.id, mat.toneMapped, Math.round(x / 80), Math.floor(y / 3), Math.round(z / 80)].join('/')
    let zone = zones.get(key)
    if (!zone) zones.set(key, zone = [])
    zone.push({ mesh, material: mat, meta, paint: sheet.paint, x: 0, y: 0 })
    uses.set(mat, (uses.get(mat) ?? 0) + 1)
  })
  for (const zone of zones.values()) {
    // Shelf pack at the original texel density. Crop the page to the used
    // rectangle and start another page instead of shrinking any artwork.
    let page: Panel[] = [], x = 0, y = 0, width = 0, height = 0
    for (const panel of zone.sort((a, b) => b.meta.canvasH - a.meta.canvasH)) {
      if (uses.get(panel.material) !== 1) continue
      const w = panel.meta.canvasW + 2 * gutter, h = panel.meta.canvasH + 2 * gutter
      if (x + w > pageLimit) {
        x = 0
        y = height
      }
      if (y + h > pageLimit) {
        mergePage(page, width, height, updates)
        page = []
        x = y = width = height = 0
      }
      panel.x = x + gutter
      panel.y = y + gutter
      page.push(panel)
      x += w
      width = Math.max(width, x)
      height = Math.max(height, y + h)
    }
    mergePage(page, width, height, updates)
  }
  return (p: Pos) => { for (const update of updates) update(p) }
}

export function drawLedGrid(c: Ink, x: number, y: number, w: number, h: number, pitch = 6) {
  c.save()
  c.fillStyle = 'rgba(0, 0, 0, 0.24)'
  for (let py = y; py < y + h; py += pitch) c.fillRect(x, py, w, 1.5)
  c.fillStyle = 'rgba(0, 0, 0, 0.14)'
  for (let px = x; px < x + w; px += pitch) c.fillRect(px, y, 1, h)
  c.restore()
}
