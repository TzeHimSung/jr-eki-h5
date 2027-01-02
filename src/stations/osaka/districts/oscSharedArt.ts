import * as T from 'three'
import { applyInstancedWorldUv, Batch, canvas, label, onResetArt, random, steel } from '../../../core/art.ts'
import { printedAtlas } from '../../../core/printedTexture.ts'
import { releaseDrawingSurface } from '../../../core/canvas.ts'
import { visibleNear } from '../../../core/runtime/textureStream.ts'
import { localPoint, type Pos } from '../../../core/world.ts'
import { aspectCanvasSize, signMaterial, type Ink, type SignMeta, type SignThemeId } from '../signage/index.ts'

// ============================================================================
// Shared 4K Rendering, Visibility Culling, Packed Signage Atlas, Retail PBR
// Palette & Architectural Hoarding Toolkit for Osaka Station City (Phases 1–6)
// — LUCUA, LUCUA 1100, Daimaru Umeda, LUCUA SOUTH & Hotel Granvia Osaka.
//
// Performance & VRAM Guardrails:
//   - Strict per-floor vertical + horizontal culling via visibleNear() so
//     textureStream.ts prefetches ahead and retires hidden floor atlases (>2 s)
//     well below the 896 MiB static canvas VRAM budget.
//   - Packed per-floor signage atlases (OscSignAtlas): 20–32 fascias/banners
//     on one 2048 x <=2048 CanvasTexture, strictly FrontSide, <=12% aspect err.
//   - Shared lazily-cached PBR retail material palette (oscRetailPbr), cleanly
//     disposed and nulled on resetArt() for leak-free station re-entry.
//   - Zero coplanar / z-fighting architectural hoardings (addOscHoarding) with
//     disjoint Y tiers and >= 0.02 m proud graphic offsets.
// ============================================================================

export const OSC_PALETTE = {
  warmOak: 0xc59768,
  walnut: 0x5c3e2b,
  champagneLimestone: 0xe6dccb,
  travertine: 0xddd2be,
  darkCharcoal: 0x26292e,
  brushedBronze: 0x9f815c,
  brushedAluminum: 0xc9ced4,
  matteWhite: 0xf3f1eb,
  hoardingIvory: 0xf4f0e7,
  hoardingGreige: 0xece6dc,
  hoardingSeam: 0xb2aba0,
  hoardingBaseboard: 0x3b3530,
  daimaruBrown: 0x4e3f35,
  daimaruGold: 0xd6b87c,
  lucuaInk: 0x1e2024,
  lucuaOrange: 0xe85a1c,
} as const

// ----------------------------------------------------------------------------
// 1. Strict Per-Floor Visibility Guard (oscFloorVisibility)
// ----------------------------------------------------------------------------

export interface OscFloorVisibilityOpts {
  readonly floorY: number
  readonly x0: number
  readonly x1: number
  readonly z0: number
  readonly z1: number
  /** Horizontal pad around footprint for mainGroup (default 65 m). */
  readonly pad?: number
  /** Vertical half-band around floorY for mainGroup (default 4.8 m). */
  readonly dy?: number
  /** Horizontal pad around footprint for detailGroup (default 45 m). */
  readonly detailPad?: number
  /** Vertical half-band around floorY for detailGroup (default 3.6 m). */
  readonly detailDy?: number
  /** Horizontal pad around footprint for lightweight atriumEdgeGroup (default 160 m). */
  readonly atriumPad?: number
  /** Minimum player Y for atriumEdgeGroup visibility (default 0 m). */
  readonly atriumMinY?: number
}

export interface OscFloorVisibilityGuard {
  readonly mainTest: (p: Pos) => boolean
  readonly detailTest: (p: Pos) => boolean
  readonly atriumEdgeTest: (p: Pos) => boolean
  attach(
    mainGroup: T.Group,
    detailGroup?: T.Group | null,
    atriumEdgeGroup?: T.Group | null,
  ): (p: Pos) => void
}

export function oscFloorVisibility(opts: OscFloorVisibilityOpts): OscFloorVisibilityGuard {
  const minX = Math.min(opts.x0, opts.x1)
  const maxX = Math.max(opts.x0, opts.x1)
  const minZ = Math.min(opts.z0, opts.z1)
  const maxZ = Math.max(opts.z0, opts.z1)
  const floorY = opts.floorY
  const pad = opts.pad ?? 65
  const dy = opts.dy ?? 6.8
  const detailPad = opts.detailPad ?? 45
  const detailDy = opts.detailDy ?? 4.2
  const atriumPad = opts.atriumPad ?? 160
  const atriumMinY = opts.atriumMinY ?? 0

  const inBox = (p: Pos, margin: number) =>
    p.x >= minX - margin && p.x <= maxX + margin && p.z >= minZ - margin && p.z <= maxZ + margin

  const mainTest = (p: Pos) => Math.abs(p.y - floorY) < dy && inBox(p, pad)
  const detailTest = (p: Pos) => Math.abs(p.y - floorY) < detailDy && inBox(p, detailPad)
  const atriumEdgeTest = (p: Pos) => p.y >= atriumMinY && inBox(p, atriumPad)

  return {
    mainTest,
    detailTest,
    atriumEdgeTest,
    attach(mainGroup, detailGroup = null, atriumEdgeGroup = null) {
      const updateMain = visibleNear(mainGroup, mainTest)
      const updateDetail = detailGroup ? visibleNear(detailGroup, detailTest) : null
      const updateAtrium = atriumEdgeGroup ? visibleNear(atriumEdgeGroup, atriumEdgeTest) : null
      return (p: Pos) => {
        updateMain(p)
        if (updateDetail) updateDetail(p)
        if (updateAtrium) updateAtrium(p)
      }
    },
  }
}

// ----------------------------------------------------------------------------
// 2. Packed Per-Floor Signage Atlas Builder (OscSignAtlas)
// ----------------------------------------------------------------------------

export type OscPanelDraw = (ctx: Ink, w: number, h: number) => void

export interface OscSignAtlasOpts {
  readonly name?: string
  /** Atlas canvas width in pixels (default 2048). */
  readonly atlasWidth?: number
  /** Maximum atlas canvas height in pixels (default 2048). */
  readonly maxAtlasHeight?: number
  /** Default texel density in px/m (default 160). */
  readonly pxPerMeter?: number
  /** Maximum single-panel width in pixels (default 1024). */
  readonly maxPanelW?: number
  /** Maximum single-panel height in pixels (default 512). */
  readonly maxPanelH?: number
  /** Minimum single-panel side in pixels before auto-fit downscaling (default 64). */
  readonly minPanelSide?: number
  /** Gutter in pixels around packed panels to prevent mipmap bleeding (default 6). */
  readonly gutter?: number
  /** Lit/emissive unlit display (toneMapped: false when true; default true). */
  readonly lit?: boolean
  /** Enable alpha blending (default false). */
  readonly transparent?: boolean
  /** Signage audit theme token (default 'osc'). */
  readonly theme?: SignThemeId
}

export interface OscPanelOpts {
  readonly pxPerMeter?: number
  readonly texts?: readonly string[]
}

export interface OscPanelPlacementOpts {
  readonly w?: number
  readonly h?: number
  readonly pitch?: number
  readonly roll?: number
  readonly drawDistance?: number
}

export interface OscAtlasPanelMetrics {
  readonly id: string
  readonly worldW: number
  readonly worldH: number
  readonly x: number
  readonly y: number
  readonly pixelW: number
  readonly pixelH: number
  readonly u0: number
  readonly v0: number
  readonly u1: number
  readonly v1: number
  readonly aspectError: number
}

type QueuedPanel = {
  readonly id: string
  readonly worldW: number
  readonly worldH: number
  readonly drawFn: OscPanelDraw
  readonly pxPerMeter: number
  readonly texts: readonly string[]
}

type PackedRect = {
  readonly spec: QueuedPanel
  readonly x: number
  readonly y: number
  readonly pw: number
  readonly ph: number
}

type PendingStamp = {
  readonly id: string
  readonly x: number
  readonly y: number
  readonly z: number
  readonly rotY: number
  readonly opts?: OscPanelPlacementOpts
}

const liveAtlases = new Set<OscSignAtlas>()

export function oscAtlasCount(): number {
  return liveAtlases.size
}

function snap4(n: number) {
  return Math.max(16, Math.round(n / 4) * 4)
}

function packShelf(
  items: readonly { spec: QueuedPanel; pw: number; ph: number }[],
  atlasWidth: number,
  gutter: number,
): { rects: PackedRect[]; height: number } {
  const sorted = [...items].sort((a, b) => b.ph - a.ph || b.pw - a.pw)
  let cx = gutter
  let cy = gutter
  let rowBottom = gutter
  const rects: PackedRect[] = []
  for (const item of sorted) {
    if (cx + item.pw + gutter > atlasWidth && cx > gutter) {
      cx = gutter
      cy = rowBottom + gutter
    }
    rects.push({ spec: item.spec, x: cx, y: cy, pw: item.pw, ph: item.ph })
    cx += item.pw + gutter
    rowBottom = Math.max(rowBottom, cy + item.ph)
  }
  const height = Math.max(64, Math.ceil((rowBottom + gutter) / 16) * 16)
  return { rects, height }
}

const _stampEuler = new T.Euler(0, 0, 0, 'YXZ')
const _stampQuat = new T.Quaternion()
const _stampVec = new T.Vector3()
const _stampNorm = new T.Vector3()

export class OscSignAtlas {
  readonly name: string
  readonly atlasWidth: number
  readonly maxAtlasHeight: number
  private readonly defaultPxPerMeter: number
  private readonly maxPanelW: number
  private readonly maxPanelH: number
  private readonly minPanelSide: number
  private readonly gutter: number
  private readonly lit: boolean
  private readonly transparent: boolean
  private readonly theme: SignThemeId

  private readonly panels = new Map<string, QueuedPanel>()
  private readonly packed = new Map<string, OscAtlasPanelMetrics>()
  private readonly stamps: PendingStamp[] = []
  private material: T.MeshBasicMaterial | null = null
  private texture: T.CanvasTexture | null = null
  private builtHeight = 0

  constructor(opts: OscSignAtlasOpts = {}) {
    this.name = opts.name ?? 'OSC Floor Sign Atlas'
    this.atlasWidth = Math.max(256, Math.min(4096, Math.round((opts.atlasWidth ?? 2048) / 16) * 16))
    this.maxAtlasHeight = Math.max(256, Math.min(4096, Math.round((opts.maxAtlasHeight ?? 2048) / 16) * 16))
    this.defaultPxPerMeter = opts.pxPerMeter ?? 160
    this.gutter = Math.max(2, opts.gutter ?? 6)
    this.maxPanelW = Math.min(opts.maxPanelW ?? 1024, this.atlasWidth - 2 * this.gutter)
    this.maxPanelH = Math.min(opts.maxPanelH ?? 512, this.maxAtlasHeight - 2 * this.gutter)
    this.minPanelSide = opts.minPanelSide ?? 64
    this.lit = opts.lit ?? true
    this.transparent = opts.transparent ?? false
    this.theme = opts.theme ?? 'osc'
  }

  get size(): number {
    return this.panels.size
  }

  get atlasHeight(): number {
    return this.builtHeight
  }

  hasPanel(id: string): boolean {
    return this.panels.has(id)
  }

  addPanel(
    id: string,
    wMeters: number,
    hMeters: number,
    drawFn: OscPanelDraw,
    opts: OscPanelOpts = {},
  ): this {
    if (!id) throw new Error('OscSignAtlas.addPanel: panel id must be non-empty')
    if (this.material) {
      throw new Error(`OscSignAtlas.addPanel("${id}"): cannot add panels after buildMaterial()`)
    }
    if (this.panels.has(id)) {
      throw new Error(`OscSignAtlas.addPanel("${id}"): duplicate panel id`)
    }
    if (!(wMeters > 0) || !(hMeters > 0)) {
      throw new Error(`OscSignAtlas.addPanel("${id}"): dimensions must be positive`)
    }
    this.panels.set(id, {
      id,
      worldW: wMeters,
      worldH: hMeters,
      drawFn,
      pxPerMeter: opts.pxPerMeter ?? this.defaultPxPerMeter,
      texts: opts.texts ?? [],
    })
    return this
  }

  private sizePanels(scale: number) {
    const out: { spec: QueuedPanel; pw: number; ph: number }[] = []
    for (const spec of this.panels.values()) {
      const aspect = spec.worldW / spec.worldH
      const sized = aspectCanvasSize(spec.worldW, spec.worldH, {
        pxPerMeter: spec.pxPerMeter * scale,
        maxW: Math.max(32, Math.floor(this.maxPanelW * scale)),
        maxH: Math.max(32, Math.floor(this.maxPanelH * scale)),
        minSide: Math.max(24, Math.floor(this.minPanelSide * scale)),
      })
      let pw = Math.min(this.atlasWidth - 2 * this.gutter, snap4(sized.width))
      let ph = snap4(pw / aspect)
      if (ph > this.maxAtlasHeight - 2 * this.gutter) {
        ph = snap4(this.maxAtlasHeight - 2 * this.gutter)
        pw = Math.min(this.atlasWidth - 2 * this.gutter, snap4(ph * aspect))
      }
      out.push({ spec, pw, ph })
    }
    return out
  }

  buildMaterial(): T.MeshBasicMaterial {
    if (this.material) return this.material
    if (this.panels.size === 0) {
      throw new Error(`OscSignAtlas("${this.name}"): cannot build empty atlas`)
    }

    let scale = 1
    let layout = packShelf(this.sizePanels(scale), this.atlasWidth, this.gutter)
    for (let attempt = 0; attempt < 5 && layout.height > this.maxAtlasHeight; attempt++) {
      scale *= Math.min(0.85, Math.sqrt(this.maxAtlasHeight / layout.height) * 0.94)
      layout = packShelf(this.sizePanels(scale), this.atlasWidth, this.gutter)
    }

    const atlasW = this.atlasWidth
    const atlasH = layout.height
    this.builtHeight = atlasH
    this.packed.clear()

    const allTexts: string[] = []
    const tex = printedAtlas(atlasW, atlasH, layout.rects, (c, rect, index) => {
      if (!index && !this.transparent) {
        c.fillStyle = '#181b20'
        c.fillRect(0, 0, atlasW, atlasH)
      }
      c.save()
      c.translate(rect.x, rect.y)
      c.beginPath()
      c.rect(0, 0, rect.pw, rect.ph)
      c.clip()
      rect.spec.drawFn(c, rect.pw, rect.ph)
      c.restore()
    })
    // Clamp edges cleanly to prevent mipmap wrap artifacts across atlas bounds.
    tex.wrapS = T.ClampToEdgeWrapping
    tex.wrapT = T.ClampToEdgeWrapping

    const inset = 0.5
    for (const rect of layout.rects) {
      const u0 = (rect.x + inset) / atlasW
      const u1 = (rect.x + rect.pw - inset) / atlasW
      const v0 = 1 - (rect.y + rect.ph - inset) / atlasH
      const v1 = 1 - (rect.y + inset) / atlasH
      const worldAspect = rect.spec.worldW / rect.spec.worldH
      const pixelAspect = rect.pw / rect.ph
      const aspectError = Math.abs(pixelAspect / worldAspect - 1)
      this.packed.set(rect.spec.id, {
        id: rect.spec.id,
        worldW: rect.spec.worldW,
        worldH: rect.spec.worldH,
        x: rect.x,
        y: rect.y,
        pixelW: rect.pw,
        pixelH: rect.ph,
        u0,
        v0,
        u1,
        v1,
        aspectError,
      })
      for (const text of rect.spec.texts) allTexts.push(text)
    }

    const mat = new T.MeshBasicMaterial({
      map: tex,
      side: T.FrontSide,
      toneMapped: !this.lit,
      transparent: this.transparent,
      name: this.name,
    })

    const meta: SignMeta = {
      key: `osc-atlas|${this.name}|${atlasW}x${atlasH}`,
      worldW: atlasW / this.defaultPxPerMeter,
      worldH: atlasH / this.defaultPxPerMeter,
      canvasW: atlasW,
      canvasH: atlasH,
      theme: this.theme,
      texts: allTexts,
      role: 'osc-sign-atlas',
    }
    mat.userData.signMeta = meta
    mat.userData.oscAtlasPanels = [...this.packed.values()]

    this.texture = tex
    this.material = mat
    liveAtlases.add(this)
    return mat
  }

  getPanel(id: string): OscAtlasPanelMetrics {
    if (!this.material) this.buildMaterial()
    const metrics = this.packed.get(id)
    if (!metrics) throw new Error(`OscSignAtlas("${this.name}"): unknown panel "${id}"`)
    return metrics
  }

  panelMetrics(): readonly OscAtlasPanelMetrics[] {
    if (!this.material) this.buildMaterial()
    return [...this.packed.values()]
  }

  place(
    group: T.Object3D,
    id: string,
    x: number,
    y: number,
    z: number,
    rotY = 0,
    opts: OscPanelPlacementOpts = {},
  ): T.Mesh {
    const mat = this.buildMaterial()
    const m = this.getPanel(id)
    const w = opts.w ?? m.worldW
    const h = opts.h ?? m.worldH
    const geo = new T.PlaneGeometry(w, h)
    // PlaneGeometry vertex order: TL(0,1), TR(1,1), BL(0,0), BR(1,0)
    const uv = geo.getAttribute('uv') as T.BufferAttribute
    uv.setXY(0, m.u0, m.v1)
    uv.setXY(1, m.u1, m.v1)
    uv.setXY(2, m.u0, m.v0)
    uv.setXY(3, m.u1, m.v0)
    uv.needsUpdate = true

    const mesh = new T.Mesh(geo, mat)
    mesh.name = `${this.name}: ${id}`
    mesh.position.set(x, y, z)
    mesh.rotation.set(opts.pitch ?? 0, rotY, opts.roll ?? 0, 'YXZ')
    if (opts.drawDistance !== undefined) mesh.userData.drawDistance = opts.drawDistance
    group.add(mesh)
    return mesh
  }

  /**
   * Queues a panel placement to be merged into a single 1-draw-call mesh via flush().
   */
  stamp(
    id: string,
    x: number,
    y: number,
    z: number,
    rotY = 0,
    opts?: OscPanelPlacementOpts,
  ): this {
    if (!this.panels.has(id)) {
      throw new Error(`OscSignAtlas("${this.name}").stamp: unknown panel "${id}"`)
    }
    this.stamps.push({ id, x, y, z, rotY, opts })
    return this
  }

  /**
   * Emits all queued stamp() panels into one merged FrontSide BufferGeometry mesh (1 draw call).
   */
  flush(group: T.Object3D, drawDistance?: number): T.Mesh | null {
    if (this.stamps.length === 0) return null
    const mat = this.buildMaterial()
    const pos: number[] = []
    const norm: number[] = []
    const uv: number[] = []
    const ix: number[] = []

    for (const s of this.stamps) {
      const m = this.getPanel(s.id)
      const w = s.opts?.w ?? m.worldW
      const h = s.opts?.h ?? m.worldH
      _stampEuler.set(s.opts?.pitch ?? 0, s.rotY, s.opts?.roll ?? 0, 'YXZ')
      _stampQuat.setFromEuler(_stampEuler)
      _stampNorm.set(0, 0, 1).applyQuaternion(_stampQuat)

      const base = pos.length / 3
      const corners: readonly [number, number][] = [
        [-w / 2, -h / 2],
        [w / 2, -h / 2],
        [w / 2, h / 2],
        [-w / 2, h / 2],
      ]
      for (const [lx, ly] of corners) {
        _stampVec.set(lx, ly, 0).applyQuaternion(_stampQuat)
        pos.push(s.x + _stampVec.x, s.y + _stampVec.y, s.z + _stampVec.z)
        norm.push(_stampNorm.x, _stampNorm.y, _stampNorm.z)
      }
      uv.push(m.u0, m.v0, m.u1, m.v0, m.u1, m.v1, m.u0, m.v1)
      ix.push(base, base + 1, base + 2, base + 2, base + 3, base)
    }
    this.stamps.length = 0

    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    geo.setAttribute('normal', new T.Float32BufferAttribute(norm, 3))
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    geo.setIndex(ix)
    geo.computeBoundingSphere()

    const mesh = new T.Mesh(geo, mat)
    mesh.name = `${this.name} (batched)`
    if (drawDistance !== undefined) mesh.userData.drawDistance = drawDistance
    group.add(mesh)
    return mesh
  }

  dispose(): void {
    liveAtlases.delete(this)
    if (this.texture) {
      this.texture.dispose()
      releaseDrawingSurface(this.texture.source.data)
      this.texture = null
    }
    if (this.material) {
      this.material.map = null
      this.material.dispose()
      this.material = null
    }
    this.packed.clear()
    this.stamps.length = 0
    this.builtHeight = 0
  }
}

export interface OscFasciaSpec {
  readonly title: string
  readonly sub?: string
  readonly bg: string
  readonly fg: string
  readonly subColor?: string
  readonly accent?: string
  readonly align?: CanvasTextAlign
}

/**
 * Reusable painter for crisp, non-squished retail shop fascia panels inside OscSignAtlas.
 */
export function drawOscFascia(ctx: Ink, w: number, h: number, spec: OscFasciaSpec) {
  ctx.fillStyle = spec.bg
  ctx.fillRect(0, 0, w, h)
  if (spec.accent) {
    const barH = Math.max(3, Math.round(h * 0.06))
    ctx.fillStyle = spec.accent
    ctx.fillRect(0, 0, w, barH)
  }
  const align = spec.align ?? 'center'
  const tx = align === 'left' ? w * 0.06 : align === 'right' ? w * 0.94 : w * 0.5
  const maxW = w * 0.88
  if (spec.sub) {
    label(ctx, spec.title, tx, h * 0.4, h * 0.36, spec.fg, 740, align, maxW)
    label(ctx, spec.sub, tx, h * 0.76, h * 0.2, spec.subColor ?? spec.fg, 540, align, maxW)
  } else {
    label(ctx, spec.title, tx, h * 0.52, h * 0.44, spec.fg, 740, align, maxW)
  }
}

// ----------------------------------------------------------------------------
// 3. Shared PBR Retail Material Palette (oscRetailPbr)
// ----------------------------------------------------------------------------

export interface OscRetailPbrPalette {
  /** Warm honey oak wood grain (pass 0xffffff to Batch.block for calibrated tone). */
  readonly warmOak: T.MeshStandardMaterial
  /** Rich dark walnut wood grain (pass 0xffffff to Batch.block for calibrated tone). */
  readonly walnut: T.MeshStandardMaterial
  /** Honed champagne limestone (pass 0xffffff to Batch.block for calibrated tone). */
  readonly champagneLimestone: T.MeshStandardMaterial
  /** Linear-veined warm travertine (pass 0xffffff to Batch.block for calibrated tone). */
  readonly travertine: T.MeshStandardMaterial
  /** Architectural dark charcoal aluminum/steel frame (FrontSide). */
  readonly darkCharcoalFrame: T.MeshStandardMaterial
  /** Brushed architectural bronze trim (FrontSide). */
  readonly brushedBronze: T.MeshStandardMaterial
  /** Brushed architectural silver aluminum trim (FrontSide). */
  readonly brushedAluminum: T.MeshStandardMaterial
  /** Matte warm-white retail ceiling plaster/panel (FrontSide). */
  readonly matteWhiteCeiling: T.MeshStandardMaterial
  /** Clear architectural shopfront/balustrade glass (FrontSide). */
  readonly clearGlass: T.MeshStandardMaterial
  /** Frosted architectural partition/lightbox glass (FrontSide). */
  readonly frostedGlass: T.MeshStandardMaterial
}

let cachedPbr: OscRetailPbrPalette | null = null

const OSC_PBR_SIZE = 256
const OSC_TAU = Math.PI * 2
const oscRng = random(20261209)
const oscLattice = Float32Array.from({ length: OSC_PBR_SIZE * OSC_PBR_SIZE }, () => oscRng() - 0.5)

function oscNoise(u: number, v: number, nx: number, ny = nx): number {
  const x = (u - Math.floor(u)) * nx
  const y = (v - Math.floor(v)) * ny
  const i = Math.floor(x)
  const j = Math.floor(y)
  const right = (i + 1) % nx
  const below = ((j + 1) % ny) * OSC_PBR_SIZE
  const a = x - i
  const b = y - j
  const s = a * a * (3 - 2 * a)
  const t = b * b * (3 - 2 * b)
  return (
    (oscLattice[j * OSC_PBR_SIZE + i] * (1 - s) + oscLattice[j * OSC_PBR_SIZE + right] * s) * (1 - t) +
    (oscLattice[below + i] * (1 - s) + oscLattice[below + right] * s) * t
  )
}

function oscSeam(x: number, width: number): number {
  return Math.max(0, 1 - Math.abs(x - Math.round(x)) / width)
}

type OscRelief = (
  u: number,
  v: number,
  grit: number,
) => [r: number, g: number, b: number, heightMm: number, roughness: number, ao?: number]

function makeOscPbrMaterial(
  name: string,
  meters: number,
  roughness: number,
  metalness: number,
  sample: OscRelief,
  emissiveHex = 0x000000,
  emissiveIntensity = 0,
): T.MeshStandardMaterial {
  let pixels: { diffuse: ImageData; normal: ImageData; arm: ImageData } | null | undefined

  const paintAll = (c: CanvasRenderingContext2D) => {
    const diffuse = c.createImageData?.(OSC_PBR_SIZE, OSC_PBR_SIZE)
    if (!diffuse?.data?.length) return null
    const normal = c.createImageData(OSC_PBR_SIZE, OSC_PBR_SIZE)
    const arm = c.createImageData(OSC_PBR_SIZE, OSC_PBR_SIZE)
    const rgb = diffuse.data
    const n = normal.data
    const packed = arm.data
    const height = new Float32Array(OSC_PBR_SIZE * OSC_PBR_SIZE)
    for (let y = 0; y < OSC_PBR_SIZE; y++) {
      for (let x = 0; x < OSC_PBR_SIZE; x++) {
        const i = y * OSC_PBR_SIZE + x
        const k = i * 4
        const [r, g, b, mm, rough, ao = 1] = sample(
          (x + 0.5) / OSC_PBR_SIZE,
          (y + 0.5) / OSC_PBR_SIZE,
          oscLattice[i],
        )
        rgb[k] = Math.max(0, Math.min(255, r))
        rgb[k + 1] = Math.max(0, Math.min(255, g))
        rgb[k + 2] = Math.max(0, Math.min(255, b))
        height[i] = mm
        packed[k] = Math.max(0, Math.min(255, 255 * ao))
        packed[k + 1] = Math.max(0, Math.min(255, 255 * rough))
        packed[k + 2] = 255
        rgb[k + 3] = packed[k + 3] = n[k + 3] = 255
      }
    }
    const slope = OSC_PBR_SIZE / (2000 * meters)
    for (let y = 0; y < OSC_PBR_SIZE; y++) {
      const row = y * OSC_PBR_SIZE
      const above = ((y + OSC_PBR_SIZE - 1) % OSC_PBR_SIZE) * OSC_PBR_SIZE
      const below = ((y + 1) % OSC_PBR_SIZE) * OSC_PBR_SIZE
      for (let x = 0; x < OSC_PBR_SIZE; x++) {
        const k = (row + x) * 4
        const dx =
          (height[row + ((x + OSC_PBR_SIZE - 1) % OSC_PBR_SIZE)] - height[row + ((x + 1) % OSC_PBR_SIZE)]) * slope
        const dy = (height[below + x] - height[above + x]) * slope
        const unit = 127.5 / Math.sqrt(dx * dx + dy * dy + 1)
        n[k] = 127.5 + unit * dx
        n[k + 1] = 127.5 + unit * dy
        n[k + 2] = 127.5 + unit
      }
    }
    return { diffuse, normal, arm }
  }

  const layer = (channel: 'diffuse' | 'normal' | 'arm') => {
    const tex = canvas(OSC_PBR_SIZE, OSC_PBR_SIZE, (c) => {
      if (pixels === undefined) pixels = paintAll(c)
      if (!pixels) return
      c.putImageData(pixels[channel], 0, 0)
    })
    tex.wrapS = tex.wrapT = T.RepeatWrapping
    if (channel !== 'diffuse') tex.colorSpace = T.NoColorSpace
    return tex
  }

  const map = layer('diffuse')
  const normalMap = layer('normal')
  const arm = layer('arm')
  pixels = null

  const mat = new T.MeshStandardMaterial({
    name,
    map,
    normalMap,
    roughnessMap: arm,
    aoMap: arm,
    metalnessMap: arm,
    roughness,
    metalness,
    emissive: emissiveHex,
    emissiveIntensity,
    side: T.FrontSide,
  })
  applyInstancedWorldUv(mat, meters)
  return mat
}

const oscWarmOakRelief: OscRelief = (u, v, grit) => {
  const board = v * 10
  const groove = oscSeam(board, 0.05)
  const bend = oscNoise(u, v, 3, 9) + 0.2 * oscNoise(u, v, 8, 24)
  const rings = Math.sin(OSC_TAU * (v * 38 + bend * 1.3))
  const pore = oscNoise(u, v + bend * 0.01, 18, 148)
  const g = 8 * rings + 16 * pore + 7 * grit + 18 * oscLattice[Math.floor(board) * 7] - 38 * groove
  return [200 + g, 156 + g * 0.92, 108 + g * 0.78, 0.42 * pore + 0.16 * rings - 2.4 * groove, 0.94 - 0.05 * rings + 0.05 * groove, 1 - 0.24 * groove]
}

const oscWalnutRelief: OscRelief = (u, v, grit) => {
  const board = v * 10
  const groove = oscSeam(board, 0.05)
  const bend = oscNoise(u, v, 3, 8) + 0.18 * oscNoise(u, v, 9, 26)
  const rings = Math.sin(OSC_TAU * (v * 42 + bend * 1.5))
  const pore = oscNoise(u, v + bend * 0.01, 20, 156)
  const g = 6 * rings + 13 * pore + 5 * grit + 12 * oscLattice[Math.floor(board) * 11] - 26 * groove
  return [96 + g, 66 + g * 0.85, 46 + g * 0.7, 0.45 * pore + 0.18 * rings - 2.5 * groove, 0.93 - 0.06 * rings + 0.06 * groove, 1 - 0.26 * groove]
}

const oscLimestoneRelief: OscRelief = (u, v, grit) => {
  const bevel = Math.max(oscSeam(u * 2, 0.018), oscSeam(v * 2, 0.018))
  const bed = oscNoise(u, v, 4, 6)
  const vein = oscSeam(u + 2 * v + bed * 0.48 + oscNoise(u, v, 14, 24) * 0.08, 0.045)
  const m = 11 * bed + 6 * oscNoise(u, v, 24, 64) + 5 * grit - 13 * vein - 28 * bevel
  return [231 + m, 222 + m, 208 + m, 0.22 * grit + 0.18 * bed - 0.22 * vein - 2.2 * bevel, 0.95 + 0.06 * bed + 0.05 * bevel, 1 - 0.2 * bevel]
}

const oscTravertineRelief: OscRelief = (u, v, grit) => {
  const bevel = Math.max(oscSeam(u * 2, 0.018), oscSeam(v * 2, 0.018))
  const strata = oscNoise(u, v, 3, 28)
  const pit = Math.max(0, oscNoise(u, v, 24, 96) - 0.26)
  const m = 13 * strata + 4 * grit - 24 * pit - 28 * bevel
  return [222 + m, 211 + m, 191 + m, 0.28 * strata - 1.6 * pit - 2.3 * bevel, 0.94 + 0.08 * pit + 0.05 * bevel, 1 - 0.22 * bevel - 0.14 * pit]
}

const oscCharcoalMetalRelief: OscRelief = (u, v, grit) => {
  const brush = oscNoise(u, v, 4, 140) + 0.35 * grit
  const seam = Math.max(oscSeam(u, 0.012), oscSeam(v, 0.012))
  const t = 42 + 6 * brush - 10 * seam
  return [t, t + 3, t + 7, 0.22 * brush - 1.1 * seam, 0.92 - 0.06 * brush + 0.06 * seam, 1 - 0.16 * seam]
}

const oscBronzeRelief: OscRelief = (u, v, grit) => {
  const brush = oscNoise(u, v, 5, 160) + 0.3 * grit
  const seam = Math.max(oscSeam(u, 0.01), oscSeam(v, 0.01))
  const t = 10 * brush - 18 * seam
  return [164 + t, 134 + t * 0.88, 96 + t * 0.72, 0.2 * brush - 1.0 * seam, 0.92 - 0.07 * brush, 1 - 0.15 * seam]
}

const oscAluminumRelief: OscRelief = (u, v, grit) => {
  const brush = oscNoise(u, v, 5, 160) + 0.3 * grit
  const seam = Math.max(oscSeam(u, 0.01), oscSeam(v, 0.01))
  const t = 10 * brush - 20 * seam
  return [205 + t, 210 + t, 214 + t, 0.18 * brush - 1.0 * seam, 0.91 - 0.07 * brush, 1 - 0.16 * seam]
}

const oscCeilingRelief: OscRelief = (u, v, grit) => {
  const stipple = oscNoise(u, v, 64, 64) + 0.4 * grit
  const seam = Math.max(oscSeam(u * 2, 0.02), oscSeam(v * 2, 0.02))
  const t = 243 + 3.5 * stipple - 20 * seam
  return [t, t - 1.5, t - 4, 0.2 * stipple - 1.2 * seam, 0.94 + 0.05 * seam, 1 - 0.14 * seam]
}

export function oscRetailPbr(): OscRetailPbrPalette {
  if (cachedPbr) return cachedPbr

  cachedPbr = {
    warmOak: makeOscPbrMaterial('OSC Shared Warm Oak', 1.6, 0.50, 0.02, oscWarmOakRelief),
    walnut: makeOscPbrMaterial('OSC Shared Walnut', 1.6, 0.44, 0.02, oscWalnutRelief),
    champagneLimestone: makeOscPbrMaterial('OSC Shared Champagne Limestone', 1.8, 0.58, 0.02, oscLimestoneRelief, 0x2a2620, 0.02),
    travertine: makeOscPbrMaterial('OSC Shared Travertine', 1.8, 0.64, 0.02, oscTravertineRelief, 0x2a2620, 0.02),
    darkCharcoalFrame: makeOscPbrMaterial('OSC Shared Dark Charcoal Frame', 1.2, 0.36, 0.58, oscCharcoalMetalRelief),
    brushedBronze: makeOscPbrMaterial('OSC Shared Brushed Bronze', 1.2, 0.28, 0.78, oscBronzeRelief),
    brushedAluminum: makeOscPbrMaterial('OSC Shared Brushed Aluminum', 1.2, 0.26, 0.76, oscAluminumRelief),
    matteWhiteCeiling: makeOscPbrMaterial('OSC Shared Matte White Ceiling', 1.2, 0.84, 0.02, oscCeilingRelief, 0x3a3732, 0.04),
    clearGlass: new T.MeshStandardMaterial({
      userData: { glazing: true },
      name: 'OSC Shared Clear Architectural Glass',
      color: 0xb4c4ca,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
      roughness: 0.08,
      metalness: 0.26,
      side: T.FrontSide,
    }),
    frostedGlass: new T.MeshStandardMaterial({
      name: 'OSC Shared Frosted Architectural Glass',
      color: 0xe4eaed,
      transparent: true,
      opacity: 0.44,
      depthWrite: false,
      roughness: 0.52,
      metalness: 0.10,
      side: T.FrontSide,
    }),
  }

  return cachedPbr
}

export function isOscPbrCached(): boolean {
  return cachedPbr !== null
}

onResetArt(() => {
  for (const atlas of [...liveAtlases]) atlas.dispose()
  liveAtlases.clear()

  if (cachedPbr) {
    const textures = new Set<T.CanvasTexture>()
    for (const mat of Object.values(cachedPbr)) {
      for (const tex of [mat.map, mat.normalMap, mat.roughnessMap, mat.aoMap, mat.metalnessMap]) {
        if (tex instanceof T.CanvasTexture) textures.add(tex)
      }
      mat.map = null
      mat.normalMap = null
      mat.roughnessMap = null
      mat.aoMap = null
      mat.metalnessMap = null
      mat.dispose()
    }
    for (const tex of textures) {
      tex.dispose()
      releaseDrawingSurface(tex.source.data)
    }
    cachedPbr = null
  }
})

// ----------------------------------------------------------------------------
// 4. Architectural Hoarding Builder (addOscHoarding)
// ----------------------------------------------------------------------------

export type OscHoardingVariant = 'comingSoon' | 'renovation'

export interface OscHoardingOpts {
  /** Center X of the hoarding wall in local/world batch coordinates. */
  readonly x: number
  /** Floor elevation Y (base of baseboard sits at y). */
  readonly y: number
  /** Center Z of the hoarding wall. */
  readonly z: number
  /** Wall span length in meters. */
  readonly length: number
  /** Wall total height in meters (from floor y to top of cornice). */
  readonly height: number
  /** Wall orientation around Y (front face points along local +Z). */
  readonly rotY?: number
  /** Wall core thickness in meters (default 0.12 m). */
  readonly depth?: number
  /**
   * Authentic 2026 hoarding graphic preset:
   * - 'comingSoon': LUCUA SOUTH 10F–13F & 13F SQUARE ENIX NEXUS (2026.12.23 OPEN)
   * - 'renovation': Daimaru 4F/5F/9F & LUCUA 1100 4F ("改装中 / 2027年春リニューアルオープン予定")
   */
  readonly variant: OscHoardingVariant
  /** Optional brand/floor eyebrow (e.g. 'LUCUA SOUTH 13F', '大丸梅田店 DAIMARU UMEDA', 'LUCUA 1100 4F'). */
  readonly brand?: string
  /** Optional primary graphic headline override (e.g. 'SQUARE ENIX NEXUS'). */
  readonly title?: string
  /** Optional Japanese/date subtitle override (e.g. '2026.12.23 OPEN'). */
  readonly subtitle?: string
  /** Optional English/secondary footer note override. */
  readonly note?: string
  /** Render seams and graphics on front face only (default) or both faces. */
  readonly sides?: 'front' | 'both'
  /** Optional explicit graphic count along wall length (auto-spaced by default). */
  readonly signCount?: number
  /** Optional sign offset proud of core wall face in meters (clamped >= 0.024 m). */
  readonly signOffset?: number
  /** Optional signage theme override for audit metadata. */
  readonly theme?: SignThemeId
}

function hoardingGraphicMaterial(
  variant: OscHoardingVariant,
  w: number,
  h: number,
  opts: Pick<OscHoardingOpts, 'brand' | 'title' | 'subtitle' | 'note' | 'theme'>,
): T.MeshBasicMaterial {
  const isComingSoon = variant === 'comingSoon'
  const brand = opts.brand ?? (isComingSoon ? 'LUCUA SOUTH' : '大丸梅田店  DAIMARU UMEDA')
  const title = opts.title ?? (isComingSoon ? 'coming soon' : '改装中')
  const subtitle =
    opts.subtitle ?? (isComingSoon ? 'NEW SHOP OPENING SOON' : '2027年春リニューアルオープン予定')
  const note =
    opts.note ??
    (isComingSoon
      ? '大阪ステーションシティ サウスゲートビルディング'
      : 'UNDER RENOVATION · REOPENING SPRING 2027')
  const theme: SignThemeId = opts.theme ?? (isComingSoon ? 'oscLight' : 'daimaru')
  const key = `osc-hoarding|${variant}|${brand}|${title}|${subtitle}|${note}`

  return signMaterial(
    key,
    w,
    h,
    (c, cw, ch) => {
      if (isComingSoon) {
        // Warm ivory LUCUA SOUTH architectural hoarding graphic
        c.fillStyle = '#f6f2ea'
        c.fillRect(0, 0, cw, ch)
        // Subtle architectural double border + warm terracotta/gold accent bar
        c.strokeStyle = '#d3c8b8'
        c.lineWidth = Math.max(2, Math.round(ch * 0.015))
        c.strokeRect(cw * 0.025, ch * 0.05, cw * 0.95, ch * 0.9)
        c.fillStyle = '#e85a1c'
        c.fillRect(cw * 0.025, ch * 0.05, cw * 0.95, Math.max(4, Math.round(ch * 0.032)))

        label(c, brand, cw * 0.5, ch * 0.22, ch * 0.125, '#6a5b4e', 700, 'center', cw * 0.84)
        label(c, title, cw * 0.5, ch * 0.49, ch * 0.24, '#231e1a', 800, 'center', cw * 0.86)
        c.fillStyle = '#c89e64'
        c.fillRect(cw * 0.32, ch * 0.64, cw * 0.36, Math.max(2, Math.round(ch * 0.012)))
        label(c, subtitle, cw * 0.5, ch * 0.75, ch * 0.115, '#c94c16', 720, 'center', cw * 0.86)
        label(c, note, cw * 0.5, ch * 0.88, ch * 0.082, '#6f655c', 540, 'center', cw * 0.86)
      } else {
        // Authentic 2026 Daimaru / LUCUA renovation hoarding graphic
        c.fillStyle = '#f2ede4'
        c.fillRect(0, 0, cw, ch)
        // Refined bronze-taupe header band
        c.fillStyle = '#4e3f35'
        c.fillRect(0, 0, cw, ch * 0.23)
        c.fillStyle = '#d6b87c'
        c.fillRect(0, ch * 0.23, cw, Math.max(3, Math.round(ch * 0.022)))
        c.strokeStyle = '#c7bcb0'
        c.lineWidth = Math.max(2, Math.round(ch * 0.012))
        c.strokeRect(cw * 0.02, ch * 0.28, cw * 0.96, ch * 0.66)

        label(c, brand, cw * 0.5, ch * 0.118, ch * 0.115, '#fbf7ef', 740, 'center', cw * 0.88)
        label(c, title, cw * 0.5, ch * 0.46, ch * 0.21, '#2b241f', 820, 'center', cw * 0.86)
        label(c, subtitle, cw * 0.5, ch * 0.70, ch * 0.125, '#4e3f35', 700, 'center', cw * 0.88)
        label(c, note, cw * 0.5, ch * 0.86, ch * 0.082, '#75685d', 560, 'center', cw * 0.88)
      }
    },
    {
      pxPerMeter: 200,
      lit: false,
      theme,
      role: 'hoarding',
      name: `OSC Hoarding (${variant}: ${title})`,
      texts: [brand, title, subtitle, note],
    },
  )
}

/**
 * Builds an authentic 2026 Osaka Station City architectural hoarding wall with
 * disjoint Y tiers (baseboard, panel core, top cornice), proud vertical seams,
 * and crisp graphic panels (>= 0.024 m proud of wall -> zero z-fighting/coplanar).
 */
export function addOscHoarding(b: Batch, opts: OscHoardingOpts): void {
  const { x, y, z, length, height, variant } = opts
  if (length <= 0.1 || height <= 0.5) return

  const rotY = opts.rotY ?? 0
  const depth = Math.max(0.06, opts.depth ?? 0.12)
  const hd = depth / 2
  const pbr = oscRetailPbr()

  // Strictly disjoint vertical tiers prevent any coplanar overlap on X± / Y± / Z± faces.
  const baseH = Math.min(0.18, height * 0.12)
  const corniceH = Math.min(0.14, height * 0.1)
  const gap = 0.002
  const panelBottom = y + baseH + gap
  const panelTop = y + height - corniceH - gap
  const panelH = Math.max(0.2, panelTop - panelBottom)
  const panelMidY = (panelBottom + panelTop) / 2

  const placeLocal = (
    u: number,
    wy: number,
    v: number,
    w: number,
    h: number,
    d: number,
    color: number,
    mat: T.Material,
  ) => {
    const [wx, wz] = localPoint(x, z, rotY, u, v)
    b.block(wx, wy, wz, w, h, d, color, mat, rotY)
  }

  // 1. Baseboard (kickplate), proud by 0.012 m on front & back
  if (variant === 'comingSoon') {
    placeLocal(0, y + baseH / 2, 0, length, baseH, depth + 0.024, 0xffffff, pbr.darkCharcoalFrame)
  } else {
    placeLocal(0, y + baseH / 2, 0, length, baseH, depth + 0.024, OSC_PALETTE.daimaruBrown, steel)
  }

  // 2. Main architectural panel core
  const panelMat = variant === 'comingSoon' ? pbr.champagneLimestone : pbr.travertine
  const panelTint = variant === 'comingSoon' ? 0xfaf7f2 : 0xf4efe8
  placeLocal(0, panelMidY, 0, length, panelH, depth, panelTint, panelMat)

  // 3. Top cornice rail, proud by 0.022 m on front & back
  const corniceMat = variant === 'comingSoon' ? pbr.brushedAluminum : pbr.brushedBronze
  placeLocal(0, y + height - corniceH / 2, 0, length, corniceH, depth + 0.044, 0xffffff, corniceMat)

  // 4. Vertical panel seam battens + crisp graphic boards (>= 0.024 m proud of wall)
  const faceDirs: readonly (-1 | 1)[] = opts.sides === 'both' ? [1, -1] : [1]
  const seamSpanH = Math.max(0.1, panelH - 0.016)
  const bayCount = Math.max(1, Math.round(length / 1.25))
  const signOffset = Math.max(0.024, opts.signOffset ?? 0.026)

  // Standardize sign dimensions to clean 0.2 m steps for maximum cache reuse across floors
  const rawW = Math.min(2.6, Math.max(0.8, length - 0.5))
  const signW = Math.max(0.8, Math.round(rawW * 5) / 5)
  const signH = Math.max(0.4, Math.min(1.04, Math.round(Math.min(signW / 2.4, panelH * 0.44) * 25) / 25))
  const showGraphics = length >= 1.2 && panelH >= 0.9
  const graphicMat = showGraphics ? hoardingGraphicMaterial(variant, signW, signH, opts) : null
  const count = opts.signCount ?? Math.max(1, Math.floor(length / 7.2))
  const signY = panelBottom + panelH * 0.54

  for (const dir of faceDirs) {
    // Vertical architectural joint battens (disjoint in Z from wall core and from sign carrier)
    for (let i = 1; i < bayCount; i++) {
      const u = -length / 2 + (i * length) / bayCount
      placeLocal(u, panelMidY, dir * (hd + 0.006), 0.014, seamSpanH, 0.008, OSC_PALETTE.hoardingSeam, steel)
    }

    // Centered hoarding notice graphic board(s)
    if (graphicMat) {
      const faceRot = dir > 0 ? rotY : rotY + Math.PI
      const step = length / count
      for (let i = 0; i < count; i++) {
        const u = -length / 2 + (i + 0.5) * step
        // Thin matte carrier plate behind sign: [hd + 0.012, hd + 0.020] (disjoint from wall & battens)
        placeLocal(
          u,
          signY,
          dir * (hd + 0.016),
          signW + 0.04,
          signH + 0.04,
          0.008,
          variant === 'comingSoon' ? 0xdad3c7 : 0x5c4c40,
          steel,
        )
        // Graphic face strictly FrontSide at >= 0.024 m proud of core wall
        const [gx, gz] = localPoint(x, z, rotY, u, dir * (hd + signOffset))
        b.wall(gx, signY, gz, signW, signH, faceRot, graphicMat)
      }
    }
  }
}
