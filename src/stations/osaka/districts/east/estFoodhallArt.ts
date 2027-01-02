import * as T from 'three'
import { Batch, canvas, contact, glow, label, onResetArt, random, steel, warm } from '../../../../core/art.ts'
import { releaseDrawingSurface } from '../../../../core/canvas.ts'
import { localPoint, type Point, type Pos } from '../../../../core/world.ts'
import type { Ink } from '../../signage/index.ts'
import { jrPbr } from '../../station/jrPbrPalette.ts'
import { archPlasterMat } from '../../station/plenumKit.ts'
import {
  drawOscFascia,
  oscFloorVisibility,
  oscRetailPbr,
  OscSignAtlas,
  type OscRetailPbrPalette,
} from '../oscSharedArt.ts'
import {
  EST_CEIL_TOP_Y,
  EST_FLOOR_Y,
  EST_FOODHALL_PORTAL_X,
  EST_FOODHALL_PORTAL_Z,
  EST_INDOOR_OUTLINE,
  EST_RED_BRICK_Y,
  EST_SOFFIT_Y,
  EST_WEST_BOLLARDS_Z,
  EST_WEST_FACADE_X,
  EST_WEST_PORTAL_Z,
  EST_WEST_SIDEWALK_BOX,
  estDividerRails,
  estFoodhallShops,
  estFoodhallTables,
  estTreeColumns,
  type EstShopSpec,
} from './estFoodhallLayout.ts'

// ============================================================================
// Wave 5 — EST Umeda 1F Architectural Art
//   - 2026-03-18 45th Anniversary West Entrance Limestone Facade (strictly NO
//     old pink wave canopy or pink round columns!): pale natural limestone
//     ashlar masonry, continuous warm top wash LED strip, glowing white 3D
//     `EST` channel letters, 8 brushed-brass sconce pilasters, dark bronze
//     glazing & non-coplanar red herringbone brick sidewalk (y = 0.015).
//   - West & Central Under-Viaduct Arcade + minimalist concrete & birch
//     `Standard Products` flagship (`1f_est_standard_products.jpg`).
//   - Vintage marquee-bulb `EST FOODHALL` walnut portal (`1f_est_foodhall_03.jpg`),
//     exposed JR viaduct foil acoustic ducts + warm walnut louver soffit
//     (y = 3.74..3.95, strictly clearing viaduct cross-girders at 3.995 m!),
//     hand-painted white tree-graffiti columns (`GOOD DAY` / `EATING!`),
//     herringbone-wood shared dining tables & all authentic 2026 FOODHALL shops.
//
// Strictly ZERO custom shaders, FrontSide materials only, single packed
// OscSignAtlas, leak-free onResetArt() cleanup.
// ============================================================================

const pi = Math.PI
const halfPi = pi / 2

const ownedGeos: T.BufferGeometry[] = []
function trackGeo<G extends T.BufferGeometry>(geo: G): G {
  ownedGeos.push(geo)
  return geo
}

// ============================================================================
// 1. Lazily-Cached Bespoke EST Procedural PBR Materials (FrontSide Only)
// ============================================================================

interface EstMats {
  readonly limestoneBrick: T.MeshStandardMaterial
  readonly redBrickWalk: T.MeshStandardMaterial
  readonly arcadeConcrete: T.MeshStandardMaterial
  readonly foodhallConcrete: T.MeshStandardMaterial
  readonly viaductFoilDuct: T.MeshStandardMaterial
  readonly acousticDeckDark: T.MeshStandardMaterial
  readonly birchPlywood: T.MeshStandardMaterial
  readonly herringboneTop: T.MeshStandardMaterial
  readonly starbucksGreen: T.MeshStandardMaterial
}

let cachedMats: EstMats | null = null

function makeLimestoneAshlarTex() {
  // Authentic pale natural limestone-brick ashlar courses (1f_est_facade_2026_01.jpg)
  const rng = random(20260318)
  const tones = ['#ebe3d4', '#e4dac8', '#f0e9dc', '#dfd4c1', '#eae1d0']
  const tex = canvas(256, 256, (c) => {
    c.fillStyle = '#e6ddcd'
    c.fillRect(0, 0, 256, 256)
    const rows = 8
    const rh = 256 / rows
    for (let r = 0; r < rows; r++) {
      const y = r * rh
      const offset = (r % 2) * 32
      for (let x = -32; x < 256; x += 64) {
        c.fillStyle = tones[Math.floor(rng() * tones.length)]
        c.fillRect(x + offset + 1.5, y + 1.5, 61, rh - 3)
        // Subtle fossilized stone speckles
        c.fillStyle = 'rgba(130, 120, 106, 0.14)'
        for (let k = 0; k < 6; k++) {
          c.fillRect(x + offset + 4 + rng() * 54, y + 4 + rng() * (rh - 8), 2, 2)
        }
      }
      c.fillStyle = 'rgba(138, 128, 114, 0.36)'
      c.fillRect(0, y, 256, 1.5)
    }
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(2, 1)
  return tex
}

function makeRedBrickSidewalkTex() {
  // Authentic warm terracotta-red herringbone brick sidewalk apron (1f_est_facade_2026_01.jpg)
  const rng = random(3182026)
  const bricks = ['#a64b3b', '#984234', '#b45846', '#8d3c30', '#a95140']
  const tex = canvas(256, 256, (c) => {
    c.fillStyle = '#563c34'
    c.fillRect(0, 0, 256, 256)
    const rw = 32
    const rh = 16
    for (let r = 0; r < 16; r++) {
      const ox = (r % 2) * 16
      for (let col = -1; col < 9; col++) {
        c.fillStyle = bricks[Math.floor(rng() * bricks.length)]
        c.fillRect(col * rw + ox + 1.5, r * rh + 1.5, rw - 3, rh - 3)
      }
    }
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(3, 14)
  return tex
}

function makeHerringboneWoodTex() {
  // Signature warm herringbone-parquet tabletops in EST FOODHALL Share Zone (1f_est_foodhall_02/04.jpg)
  const tones = ['#d29c5c', '#bc8244', '#dfb072', '#a87038', '#c88e4e']
  const tex = canvas(256, 256, (c) => {
    c.fillStyle = '#b47a40'
    c.fillRect(0, 0, 256, 256)
    const step = 32
    for (let row = -2; row < 10; row++) {
      for (let col = -2; col < 10; col++) {
        const cx = col * step
        const cy = row * step
        c.save()
        c.translate(cx, cy)
        c.rotate((col % 2 === 0 ? 1 : -1) * (pi / 4))
        c.fillStyle = tones[(Math.abs(row * 3 + col) % tones.length)]
        c.fillRect(-20, -7, 40, 14)
        c.strokeStyle = 'rgba(72, 42, 18, 0.34)'
        c.lineWidth = 1.4
        c.strokeRect(-20, -7, 40, 14)
        c.restore()
      }
    }
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(2, 1)
  return tex
}

function makeBirchPlyTex() {
  // Light natural birch/pine plywood for Standard Products display tables (1f_est_standard_products.jpg)
  const rng = random(42026)
  const tex = canvas(256, 256, (c) => {
    c.fillStyle = '#dcb982'
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 80; i++) {
      c.strokeStyle = i % 3 === 0 ? 'rgba(154, 108, 52, 0.24)' : 'rgba(246, 224, 178, 0.22)'
      c.lineWidth = 2 + rng() * 3
      const y = (i / 80) * 256
      c.beginPath()
      c.moveTo(0, y)
      c.bezierCurveTo(85, y + (rng() - 0.5) * 16, 170, y - (rng() - 0.5) * 16, 256, y)
      c.stroke()
    }
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  return tex
}

function makeFoilDuctTex() {
  // Crinkled metallic silver-foil acoustic wrap visible above EST FOODHALL walnut louvers (1f_est_foodhall_04.jpg)
  const rng = random(9904)
  const tex = canvas(256, 256, (c) => {
    c.fillStyle = '#9aa0a6'
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 240; i++) {
      c.fillStyle = i % 2 === 0 ? 'rgba(235, 240, 246, 0.26)' : 'rgba(54, 58, 64, 0.22)'
      c.beginPath()
      const x = rng() * 256
      const y = rng() * 256
      c.moveTo(x, y)
      c.lineTo(x + 16 + rng() * 24, y + (rng() - 0.5) * 22)
      c.lineTo(x + (rng() - 0.5) * 20, y + 14 + rng() * 22)
      c.closePath()
      c.fill()
    }
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(3, 1)
  return tex
}

function makeConcreteTex(seed: number, base: string, light: string, dark: string) {
  const rng = random(seed)
  const tex = canvas(256, 256, (c) => {
    c.fillStyle = base
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 360; i++) {
      c.fillStyle = i % 2 === 0 ? light : dark
      c.fillRect(rng() * 256, rng() * 256, 6 + rng() * 18, 4 + rng() * 14)
    }
    c.fillStyle = 'rgba(72, 74, 78, 0.20)'
    c.fillRect(0, 127, 256, 1.5)
    c.fillRect(127, 0, 1.5, 256)
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(1, 1)
  return tex
}

function getMats(): EstMats {
  if (cachedMats) return cachedMats
  cachedMats = {
    limestoneBrick: new T.MeshStandardMaterial({
      name: 'EST 2026 Natural Limestone Ashlar',
      map: makeLimestoneAshlarTex(),
      roughness: 0.68,
      metalness: 0.04,
      emissive: 0x3b352c,
      emissiveIntensity: 0.26,
      side: T.FrontSide,
    }),
    redBrickWalk: new T.MeshStandardMaterial({
      name: 'EST 2026 Red Brick Sidewalk',
      map: makeRedBrickSidewalkTex(),
      roughness: 0.78,
      metalness: 0.04,
      emissive: 0x2c1610,
      emissiveIntensity: 0.24,
      side: T.FrontSide,
    }),
    arcadeConcrete: new T.MeshStandardMaterial({
      name: 'EST Arcade Light Polished Concrete',
      map: makeConcreteTex(5511, '#d2d4d6', 'rgba(248,250,252,0.22)', 'rgba(130,134,140,0.16)'),
      roughness: 0.42,
      metalness: 0.06,
      emissive: 0x343638,
      emissiveIntensity: 0.26,
      side: T.FrontSide,
    }),
    foodhallConcrete: new T.MeshStandardMaterial({
      name: 'EST FOODHALL Warm Polished Concrete',
      map: makeConcreteTex(5512, '#8b8378', 'rgba(196,184,166,0.16)', 'rgba(64,58,52,0.18)'),
      roughness: 0.44,
      metalness: 0.07,
      emissive: 0x2a2620,
      emissiveIntensity: 0.26,
      side: T.FrontSide,
    }),
    viaductFoilDuct: new T.MeshStandardMaterial({
      name: 'EST Viaduct Foil Acoustic Duct',
      map: makeFoilDuctTex(),
      roughness: 0.34,
      metalness: 0.72,
      emissive: 0x282b2e,
      emissiveIntensity: 0.24,
      side: T.FrontSide,
    }),
    acousticDeckDark: new T.MeshStandardMaterial({
      name: 'EST Viaduct Dark Acoustic Backing',
      color: 0x2c2b29,
      roughness: 0.88,
      metalness: 0.08,
      emissive: 0x161514,
      emissiveIntensity: 0.24,
      side: T.FrontSide,
    }),
    birchPlywood: new T.MeshStandardMaterial({
      name: 'EST Standard Products Birch Plywood',
      map: makeBirchPlyTex(),
      roughness: 0.54,
      metalness: 0.03,
      emissive: 0x302618,
      emissiveIntensity: 0.24,
      side: T.FrontSide,
    }),
    herringboneTop: new T.MeshStandardMaterial({
      name: 'EST FOODHALL Herringbone Wood Table',
      map: makeHerringboneWoodTex(),
      roughness: 0.46,
      metalness: 0.05,
      emissive: 0x342414,
      emissiveIntensity: 0.24,
      side: T.FrontSide,
    }),
    starbucksGreen: new T.MeshStandardMaterial({
      name: 'EST FOODHALL Starbucks Deep Green',
      color: 0x1b3d30,
      roughness: 0.44,
      metalness: 0.06,
      emissive: 0x0b1c15,
      emissiveIntensity: 0.24,
      side: T.FrontSide,
    }),
  }
  return cachedMats
}

onResetArt(() => {
  for (const geo of ownedGeos) geo.dispose()
  ownedGeos.length = 0
  if (!cachedMats) return
  for (const mat of Object.values(cachedMats)) {
    if (mat.map instanceof T.CanvasTexture) {
      const surface = mat.map.source?.data ?? mat.map.image
      mat.map.dispose()
      if (surface) releaseDrawingSurface(surface)
    }
    mat.dispose()
  }
  cachedMats = null
})

// ============================================================================
// 2. World Polygon Slab Helper (Strictly Non-Coplanar)
// ============================================================================

function makeWorldSlab(name: string, ring: readonly Point[], yBottom: number, thickness: number, mat: T.Material, uvScale = 0.22): T.Mesh {
  const vecs = ring.map(([x, z]) => new T.Vector2(x, -z))
  const ordered = T.ShapeUtils.isClockWise(vecs) ? [...vecs].reverse() : vecs
  const shape = new T.Shape(ordered)
  const geo = trackGeo(new T.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false }))
  geo.rotateX(-halfPi)
  const pos = geo.attributes.position
  const uv = geo.attributes.uv
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) * uvScale, pos.getZ(i) * uvScale)
  uv.needsUpdate = true
  const mesh = new T.Mesh(geo, mat)
  mesh.name = name
  mesh.position.y = yBottom
  mesh.receiveShadow = true
  mesh.userData.drawDistance = 135
  return mesh
}

// ============================================================================
// 3. Packed 2D Artwork Painters (EST Logo, Vintage Bulbs, Tree Columns, Shops)
// ============================================================================

function drawEstHeroLogo(c: Ink, w: number, h: number) {
  // Crisp glowing white 3D EST sign on warm bronze soffit transom (1f_est_facade_2026_01.jpg)
  c.fillStyle = '#3c3026'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#ffe6b8'
  c.fillRect(0, 0, w, Math.max(3, h * 0.08))
  c.save()
  c.shadowColor = 'rgba(255, 246, 224, 0.92)'
  c.shadowBlur = 18
  label(c, 'E S T', w * 0.5, h * 0.56, h * 0.68, '#ffffff', 760, 'center', w * 0.82)
  c.restore()
}

function drawVintageBulbFoodhall(c: Ink, w: number, h: number) {
  // Vintage marquee incandescent-bulb EST FOODHALL portal sign (1f_est_foodhall_03.jpg)
  c.fillStyle = '#382618'
  c.fillRect(0, 0, w, h)
  // Warm walnut plank lines
  c.fillStyle = 'rgba(84, 56, 34, 0.45)'
  for (let y = 0; y < h; y += 22) c.fillRect(0, y, w, 10)
  // Glowing marquee bulb letters
  c.save()
  c.shadowColor = '#ffbe48'
  c.shadowBlur = 20
  label(c, 'EST  FOODHALL', w * 0.5, h * 0.54, h * 0.62, '#fff2c4', 900, 'center', w * 0.92)
  c.restore()
  // Bright bulb dots running through the letter center band
  const bulbs = 34
  for (let i = 0; i < bulbs; i++) {
    const bx = w * 0.07 + (i / (bulbs - 1)) * (w * 0.86)
    c.fillStyle = '#fffce8'
    c.beginPath()
    c.arc(bx, h * 0.54, Math.max(2, h * 0.042), 0, pi * 2)
    c.fill()
  }
}

function drawTreeGraffitiColumn(c: Ink, w: number, h: number, slogan: string) {
  // Signature EST FOODHALL matte-white column with grey lower dado & bold black hand-painted tree mural (1f_est_foodhall_02/04.jpg)
  c.fillStyle = '#f2ede2'
  c.fillRect(0, 0, w, h)
  // Warm grey lower dado wainscoting
  c.fillStyle = '#9c968b'
  c.fillRect(0, h * 0.68, w, h * 0.32)
  c.fillStyle = '#7c766c'
  c.fillRect(0, h * 0.675, w, 4)

  // Hand-painted black ink tree trunk, branches & playful foliage leaves
  c.strokeStyle = '#1c1a18'
  c.fillStyle = '#1c1a18'
  c.lineCap = 'round'
  c.lineWidth = Math.max(4, w * 0.032)
  // Trunk
  c.beginPath()
  c.moveTo(w * 0.46, h * 0.72)
  c.quadraticCurveTo(w * 0.48, h * 0.52, w * 0.5, h * 0.38)
  c.moveTo(w * 0.54, h * 0.72)
  c.quadraticCurveTo(w * 0.52, h * 0.52, w * 0.5, h * 0.38)
  c.stroke()
  // Spreading branches
  const branches: readonly [number, number, number, number][] = [
    [0.5, 0.46, 0.24, 0.34],
    [0.5, 0.44, 0.76, 0.32],
    [0.5, 0.38, 0.32, 0.2],
    [0.5, 0.38, 0.68, 0.2],
    [0.5, 0.36, 0.5, 0.14],
  ]
  c.lineWidth = Math.max(3, w * 0.022)
  for (const [x0, y0, x1, y1] of branches) {
    c.beginPath()
    c.moveTo(w * x0, h * y0)
    c.lineTo(w * x1, h * y1)
    c.stroke()
    // Stylized leaf cluster clouds
    c.beginPath()
    c.arc(w * x1, h * y1, w * 0.11, 0, pi * 2)
    c.stroke()
  }
  // Scalloped tree crown outline
  c.lineWidth = Math.max(3, w * 0.018)
  c.beginPath()
  c.arc(w * 0.5, h * 0.26, w * 0.34, 0, pi * 2)
  c.stroke()
  // Bold hand-lettered GOOD DAY / EATING! slogan inside the canopy
  c.fillStyle = '#f2ede2'
  c.fillRect(w * 0.2, h * 0.18, w * 0.6, h * 0.15)
  label(c, slogan, w * 0.5, h * 0.255, h * 0.068, '#1a1816', 900, 'center', w * 0.56)
}

function drawStandardProductsPoster(c: Ink, w: number, h: number) {
  // Minimalist white framed vertical board from 1f_est_standard_products.jpg
  c.fillStyle = '#181a1d'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#f8f8f6'
  c.fillRect(w * 0.06, h * 0.04, w * 0.88, h * 0.92)
  label(c, 'Standard', w * 0.5, h * 0.44, h * 0.11, '#1a1c1f', 780, 'center', w * 0.78)
  label(c, 'Products', w * 0.5, h * 0.56, h * 0.11, '#1a1c1f', 780, 'center', w * 0.78)
}

function drawNorenPanel(c: Ink, w: number, h: number, text: string, bg: string, fg: string) {
  c.fillStyle = bg
  c.fillRect(0, 0, w, h)
  // Split noren slits
  c.fillStyle = '#181412'
  for (let i = 1; i < 4; i++) c.fillRect((i / 4) * w - 2, h * 0.18, 4, h * 0.82)
  label(c, text, w * 0.5, h * 0.54, h * 0.44, fg, 820, 'center', w * 0.86)
}

// ============================================================================
// 4. 2026-03-18 West Entrance Limestone Facade & Red-Brick Sidewalk Builder
// ============================================================================

function buildWestLimestoneFacade(
  main: Batch,
  detail: Batch,
  atlas: OscSignAtlas,
  pbr: OscRetailPbrPalette,
  mats: EstMats,
) {
  const fx = EST_WEST_FACADE_X // 381.5
  const zMin = -5.8
  const zMax = 13.0
  const span = zMax - zMin // 18.8 m
  const zMid = (zMin + zMax) * 0.5 // +3.6

  // 1. Non-coplanar Red Herringbone Brick Sidewalk Apron (y = 0.015 top, directly matching 1f_est_facade_2026_01.jpg!)
  const swW = EST_WEST_SIDEWALK_BOX.x1 - EST_WEST_SIDEWALK_BOX.x0
  const swD = EST_WEST_SIDEWALK_BOX.z1 - EST_WEST_SIDEWALK_BOX.z0
  main.block(
    (EST_WEST_SIDEWALK_BOX.x0 + EST_WEST_SIDEWALK_BOX.x1) * 0.5,
    EST_RED_BRICK_Y - 0.004,
    (EST_WEST_SIDEWALK_BOX.z0 + EST_WEST_SIDEWALK_BOX.z1) * 0.5,
    swW,
    0.008,
    swD,
    0xffffff,
    mats.redBrickWalk,
  )
  // Pale granite curb stone edge
  main.block(EST_WEST_SIDEWALK_BOX.x0 - 0.08, 0.02, zMid, 0.16, 0.04, swD, 0xffffff, pbr.champagneLimestone)

  // Dark charcoal cylindrical street bollards along curb
  for (const bz of EST_WEST_BOLLARDS_Z) {
    detail.pipe(378.5, 0, bz, 378.5, 0.86, bz, 0.18, 0x222428, pbr.darkCharcoalFrame)
    detail.block(378.5, 0.87, bz, 0.16, 0.03, 0.16, 0x44484e, pbr.brushedAluminum)
  }

  // 2. Continuous Pale Natural Limestone Upper Cornice Band (y = 3.42..3.94, tucked strictly under JR viaduct girders 3.995!)
  main.block(fx - 0.14, 3.68, zMid, 0.72, 0.52, span + 0.4, 0xffffff, mats.limestoneBrick)
  // Recessed bronze cornice soffit reveal + CONTINUOUS WARM TOP-WASH LED STRIP along the entire 18.8 m facade!
  main.block(fx - 0.36, 3.4, zMid, 0.32, 0.06, span + 0.3, 0xffffff, pbr.darkCharcoalFrame)
  detail.block(fx - 0.46, 3.36, zMid, 0.08, 0.045, span + 0.1, 0xffe4a8, glow)
  // Subtle dark ribbed parapet crown bar tucked just beneath JR viaduct steel cross-girders
  main.block(fx - 0.06, 3.95, zMid, 0.36, 0.04, span + 0.3, 0x282a2e, pbr.darkCharcoalFrame)

  // 3. Flanking Limestone Ashlar Masonry Wall Bays & Tall Dark-Bronze Retail Showcase Windows
  // North wing (z ∈ [-5.8, -0.2]) & South wing (z ∈ [4.8, 13.0])
  const pilastersZ = [-5.4, -3.2, -0.7, 5.3, 7.8, 10.3, 12.6]
  for (const pz of pilastersZ) {
    main.block(fx, 1.72, pz, 0.74, 3.42, 1.05, 0xffffff, mats.limestoneBrick)
    main.block(fx - 0.38, 0.12, pz, 0.06, 0.24, 1.08, 0x6a645a, pbr.darkCharcoalFrame)
  }
  // Recessed showcase windows between pilasters
  const windowBays: readonly [number, number][] = [
    [-4.3, 1.15],
    [-1.95, 1.4],
    [6.55, 1.4],
    [9.05, 1.4],
    [11.45, 1.2],
  ]
  for (const [wz, ww] of windowBays) {
    main.block(fx + 0.06, 1.72, wz, 0.42, 3.38, ww, 0x2e2a26, pbr.darkCharcoalFrame)
    main.block(fx - 0.16, 1.72, wz, 0.06, 3.06, ww - 0.16, 0xffffff, pbr.clearGlass)
    // Warm vertical showcase interior backlight strip
    detail.block(fx - 0.02, 3.16, wz, 0.06, 0.04, ww - 0.24, 0xffe6b6, glow)
  }

  // 4. 8 Brushed-Brass Architectural Sconce Pilasters (matching 1f_est_facade_2026_01.jpg!)
  const sconceZ = [-5.4, -3.2, -0.7, 5.3, 7.8, 10.3, 12.1, 12.8]
  for (const sz of sconceZ) {
    detail.block(fx - 0.4, 2.28, sz, 0.09, 0.72, 0.22, 0xffffff, pbr.brushedBronze)
    detail.block(fx - 0.45, 2.28, sz, 0.04, 0.56, 0.12, 0xffe5aa, glow)
    // Up/down warm sconce light accents on stone
    detail.block(fx - 0.39, 2.68, sz, 0.03, 0.05, 0.18, 0xffe2a2, glow)
    detail.block(fx - 0.39, 1.88, sz, 0.03, 0.05, 0.18, 0xffe2a2, glow)
  }

  // 5. Central Recessed West Portal Arch (z ∈ [-0.2, 4.8], wide open center walkthrough!)
  const portalCenterZ = (EST_WEST_PORTAL_Z.z0 + EST_WEST_PORTAL_Z.z1) * 0.5 // +2.3
  const portalSpan = EST_WEST_PORTAL_Z.z1 - EST_WEST_PORTAL_Z.z0 // 5.0 m
  // Dark bronze-and-walnut recessed transom soffit above doorway
  main.block(fx + 0.12, 3.04, portalCenterZ, 0.96, 0.72, portalSpan, 0xffffff, pbr.walnut)
  // Flanking slim bronze-framed door sidelights tucked strictly inside flanking west wall colliders
  // (est-west-wall-n z <= -0.20, est-west-wall-s z >= 4.80) so the open portal stays 100% clear!
  for (const dz of [EST_WEST_PORTAL_Z.z0 - 0.26, EST_WEST_PORTAL_Z.z1 + 0.26]) {
    main.block(fx, 1.34, dz, 0.14, 2.68, 0.44, 0xffffff, pbr.darkCharcoalFrame)
    main.block(fx - 0.05, 1.34, dz, 0.04, 2.42, 0.32, 0xffffff, pbr.clearGlass)
  }
  // Glowing White 3D `EST` Hero Sign centered above portal arch!
  atlas.addPanel('est-west-hero-logo', 2.4, 0.64, drawEstHeroLogo, { texts: ['EST'] })
  atlas.stamp('est-west-hero-logo', fx - 0.39, 3.04, portalCenterZ, -halfPi)
  // Secondary small white `EST` mark on north end limestone cornice (just like 1f_est_facade_2026_01.jpg!)
  atlas.stamp('est-west-hero-logo', fx - 0.39, 3.16, -4.3, -halfPi, { w: 1.0, h: 0.28 })
}

// ============================================================================
// 5. EST Retail & EST FOODHALL Storefronts, Columns & Dining Tables
// ============================================================================

function buildEstShop(
  main: Batch,
  detail: Batch,
  atlas: OscSignAtlas,
  pbr: OscRetailPbrPalette,
  mats: EstMats,
  s: EstShopSpec,
) {
  const cx = (s.x0 + s.x1) * 0.5
  const cz = (s.z0 + s.z1) * 0.5
  const sx = s.x1 - s.x0
  const sz = s.z1 - s.z0
  const isEW = s.front === 'east' || s.front === 'west'
  const frontW = isEW ? sz : sx
  const frontD = isEW ? sx : sz
  const rotY = s.front === 'south' ? 0 : s.front === 'north' ? pi : s.front === 'east' ? halfPi : -halfPi

  const part = (
    target: Batch,
    lu: number,
    ly: number,
    lv: number,
    w: number,
    h: number,
    d: number,
    color: number,
    mat: T.Material,
  ) => {
    const [wx, wz] = localPoint(cx, cz, rotY, lu, lv)
    target.block(wx, EST_FLOOR_Y + ly, wz, w, h, d, color, mat, rotY)
  }

  // Standard Products flagship (1f_est_standard_products.jpg): minimalist grey concrete + birch plywood tables & niches!
  if (s.theme === 'standardProducts') {
    part(main, 0, s.h * 0.5, -0.06, frontW - 0.04, s.h, frontD - 0.12, 0xffffff, mats.arcadeConcrete)
    // Recessed open-feel display alcove visual frame + glowing white Standard Products header
    const fasciaW = Math.min(6.2, frontW - 2.0)
    atlas.addPanel(
      `f-${s.id}`,
      fasciaW,
      0.56,
      (c, w, h) => {
        c.fillStyle = '#9aa0a6'
        c.fillRect(0, 0, w, h)
        label(c, 'Standard Products', w * 0.5, h * 0.54, h * 0.62, '#ffffff', 760, 'center', w * 0.9)
      },
      { texts: ['Standard Products'] },
    )
    const [fx, fz] = localPoint(cx, cz, rotY, 0, frontD * 0.5 + 0.03)
    atlas.stamp(`f-${s.id}`, fx, 3.22, fz, rotY)

    // Minimalist birch plywood illuminated display niches & nested tables visible across portal
    part(detail, -frontW * 0.3, 1.32, frontD * 0.5 - 0.01, 2.8, 2.5, 0.04, 0xffffff, pbr.clearGlass)
    for (const ny of [0.52, 1.12, 1.72, 2.28]) {
      part(detail, -frontW * 0.3, ny, frontD * 0.5 + 0.03, 2.6, 0.08, 0.24, 0xffffff, mats.birchPlywood)
    }
    // Birch nested display bench centered along front window
    part(detail, 0, 0.44, frontD * 0.5 + 0.06, 4.2, 0.88, 0.22, 0xffffff, mats.birchPlywood)
    part(detail, 0, 0.96, frontD * 0.5 + 0.06, 2.2, 0.14, 0.2, 0xffffff, mats.birchPlywood)
    // Framed white Standard Products vertical poster board on right pier
    atlas.addPanel('std-prod-poster', 1.18, 1.85, drawStandardProductsPoster, { texts: ['Standard Products'] })
    const [px, pz] = localPoint(cx, cz, rotY, frontW * 0.34, frontD * 0.5 + 0.03)
    atlas.stamp('std-prod-poster', px, 1.65, pz, rotY)
    return
  }

  // Standard EST Retail & EST FOODHALL Tenant Bays
  const bodyMat =
    s.theme === 'starbucks'
      ? mats.starbucksGreen
      : s.theme === 'doyama' || s.theme === 'negiyaki' || s.theme === 'motomura' || s.theme === 'sawada'
        ? pbr.walnut
        : s.theme === 'fashionChic' || s.theme === 'kokkio' || s.theme === 'mitaSeimen'
          ? pbr.darkCharcoalFrame
          : s.theme === 'flippers' || s.theme === 'fashionWarm' || s.theme === 'lifestyleBright'
            ? pbr.champagneLimestone
            : pbr.walnut

  if (s.zone === 'foodhall') {
    // Real open waist-high food-hall kitchen pass (y = 0.96..2.32 open across frontW - 1.1 m,
    // back wall recessed 1.25 m behind front so chefs/baristas stand visibly behind the oak counter!)
    const recessD = Math.min(1.25, Math.max(0.9, frontD - 0.5))
    const backD = Math.max(0.4, frontD - recessD)
    const sideW = Math.min(0.55, Math.max(0.32, frontW * 0.08))
    const openW = Math.max(1.4, frontW - sideW * 2)
    const openTopY = 2.34
    const headH = Math.max(0.4, s.h - openTopY)

    // Lit kitchen back wall (recessed behind staff)
    part(main, 0, s.h * 0.5, -frontD * 0.5 + backD * 0.5, frontW - 0.04, s.h, backD, 0xffffff, s.theme === 'starbucks' ? mats.starbucksGreen : pbr.champagneLimestone)
    // Flanking side piers framing the open serving pass
    for (const side of [-1, 1] as const) {
      part(main, side * (frontW * 0.5 - sideW * 0.5), s.h * 0.5, frontD * 0.5 - recessD * 0.5, sideW, s.h, recessD, 0xffffff, bodyMat)
    }
    // Upper kitchen pass soffit header (y = 2.34..s.h)
    part(main, 0, openTopY + headH * 0.5, frontD * 0.5 - recessD * 0.5, openW, headH, recessD, 0xffffff, bodyMat)
    // Waist-high warm oak serving counter (y = 0..0.96) + charcoal counter top
    part(main, 0, 0.48, frontD * 0.5 - 0.14, openW + 0.04, 0.96, 0.28, 0xffffff, pbr.warmOak)
    part(detail, 0, 0.98, frontD * 0.5 - 0.14, openW + 0.08, 0.04, 0.34, 0x1e1c1a, pbr.darkCharcoalFrame)
    // Warm recessed pass light illuminating the chef/barista & counter
    part(detail, 0, openTopY - 0.03, frontD * 0.5 - 0.52, openW - 0.25, 0.035, 0.08, 0xffe4a8, glow)
  } else {
    part(main, 0, s.h * 0.5, -0.05, frontW - 0.04, s.h, Math.max(0.4, frontD - 0.1), 0xffffff, bodyMat)
  }
  part(main, 0, 0.08, frontD * 0.5 - 0.01, frontW, 0.16, 0.06, 0x22201e, pbr.darkCharcoalFrame)

  // Fascia sign panel
  const fasciaW = Math.min(5.6, Math.max(2.0, frontW - 0.6))
  const fasciaH = 0.58
  const fasciaY = s.h - 0.38
  const fid = `f-${s.id}`
  atlas.addPanel(
    fid,
    fasciaW,
    fasciaH,
    (c, w, h) =>
      drawOscFascia(c, w, h, {
        title: s.title,
        sub: s.sub,
        bg: s.fasciaBg,
        fg: s.fasciaFg,
        subColor: s.fasciaSub,
        accent: s.accent,
      }),
    { texts: [s.title, s.sub] },
  )
  part(main, 0, fasciaY, frontD * 0.5, fasciaW + 0.08, fasciaH + 0.06, 0.04, 0x201c1a, pbr.darkCharcoalFrame)
  const [fx, fz] = localPoint(cx, cz, rotY, 0, frontD * 0.5 + 0.03)
  atlas.stamp(fid, fx, fasciaY, fz, rotY)
  part(detail, 0, fasciaY - fasciaH * 0.5 - 0.04, frontD * 0.5 + 0.02, fasciaW, 0.032, 0.035, warm, glow)

  // Foodhall hanging fabric noren & warm izakaya lanterns (mounted along upper transom above open pass!)
  if (s.zone === 'foodhall') {
    if (s.norenText) {
      const nid = `noren-${s.id}`
      const nw = Math.min(3.8, frontW - 1.2)
      atlas.addPanel(nid, nw, 0.54, (c, w, h) => drawNorenPanel(c, w, h, s.norenText!, s.accent ?? '#8c221c', '#fff7ea'), { texts: [s.norenText] })
      const [nx, nz] = localPoint(cx, cz, rotY, 0, frontD * 0.5 + 0.05)
      atlas.stamp(nid, nx, 2.52, nz, rotY)
    }
    if (s.theme === 'maratan' || s.theme === 'doyama' || s.theme === 'kokkio') {
      const lCol = s.theme === 'kokkio' ? 0xff5a8a : 0xffaa44
      for (const lx of [-frontW * 0.34, frontW * 0.34]) {
        detail.block(
          localPoint(cx, cz, rotY, lx, frontD * 0.5 + 0.18)[0],
          2.6,
          localPoint(cx, cz, rotY, lx, frontD * 0.5 + 0.18)[1],
          0.24,
          0.34,
          0.24,
          lCol,
          glow,
          rotY,
        )
      }
    }
  } else {
    // Retail arcade showcase glazing
    part(detail, 0, 1.48, frontD * 0.5 + 0.01, frontW - 0.8, 2.38, 0.03, 0xffffff, pbr.clearGlass)
  }
}

// ============================================================================
// 6. Public Entrypoint — `estFoodhallArt(scene: T.Scene): (p: Pos) => void`
// ============================================================================

export function estFoodhallArt(scene: T.Scene): (p: Pos) => void {
  const pbr = oscRetailPbr()
  const mats = getMats()

  const mainGroup = new T.Group()
  mainGroup.name = 'EST Umeda 1F Main'
  scene.add(mainGroup)

  const detailGroup = new T.Group()
  detailGroup.name = 'EST Umeda 1F Detail'
  scene.add(detailGroup)

  const main = new Batch(mainGroup)
  const detail = new Batch(detailGroup)

  const atlas = new OscSignAtlas({
    name: 'EST Umeda 1F & FOODHALL Sign Atlas',
    atlasWidth: 2048,
    maxAtlasHeight: 2048,
    pxPerMeter: 140,
    lit: true,
    theme: 'lucua',
  })

  // 1. Floor Slabs (West/Central Light Concrete + East Foodhall Warm Concrete, strictly non-coplanar)
  const arcadeRing: Point[] = [
    [381.5, -5.8],
    [445.5, -8.8],
    [445.5, 13.0],
    [381.5, 13.0],
  ]
  const foodhallRing: Point[] = [
    [445.5, -8.8],
    [454.0, -10.8],
    [472.0, -14.6],
    [498.0, -20.2],
    [498.0, 2.6],
    [474.0, 7.6],
    [445.5, 13.0],
  ]
  mainGroup.add(makeWorldSlab('EST West/Central Arcade Floor', arcadeRing, 0.002, 0.008, mats.arcadeConcrete, 0.24))
  mainGroup.add(makeWorldSlab('EST FOODHALL Floor', foodhallRing, 0.002, 0.008, mats.foodhallConcrete, 0.24))

  // Warm wood floor inlay inside the EST FOODHALL entrance vestibule (1f_est_foodhall_03.jpg)
  main.block(EST_FOODHALL_PORTAL_X, 0.014, 0.6, 3.2, 0.005, 5.4, 0xffffff, pbr.warmOak)

  // 2. Ceiling Deck (y = 3.91..3.96 — STRICTLY clearing JR viaduct cross-girders at 3.995 m!)
  mainGroup.add(
    makeWorldSlab('EST Under-Viaduct Acoustic Ceiling', EST_INDOOR_OUTLINE, 3.91, EST_CEIL_TOP_Y - 3.91, mats.acousticDeckDark, 0.14),
  )

  // West/Central Arcade Crisp Architectural Linear Soffit Ribs & Recessed Linear LEDs (y = 3.74..3.91)
  const plasterMat = archPlasterMat()
  for (let x = 384.5; x <= 443.5; x += 3.2) {
    const northEdge = -5.8 - ((x - 381.5) / (445.5 - 381.5)) * 3.0
    const zLo = northEdge + 0.35
    const zHi = 12.65
    const zSpan = zHi - zLo
    const zMidRib = (zLo + zHi) * 0.5
    main.block(x, 3.84, zMidRib, 0.22, 0.14, zSpan, 0xd8dadf, plasterMat)
    if (Math.round(x) % 6 === 0) {
      detail.block(x + 1.6, 3.86, zMidRib, 0.06, 0.035, zSpan - 2.4, 0xfff4de, glow)
    }
  }

  // East EST FOODHALL Exposed Foil-Wrapped JR Viaduct Acoustic Ducts (y = 3.86..3.91)
  // + Authentic Dense Walnut Linear Ceiling Slats (pitch 0.28 m, y = 3.745..3.855, strictly < 3.995 girders!)
  for (const dz of [-11.5, -6.5, -1.5, 3.0]) {
    main.block(472.0, 3.885, dz, 42.0, 0.05, 1.35, 0xffffff, mats.viaductFoilDuct)
  }
  const scanRangeX = (ring: readonly Point[], z: number): [number, number] | null => {
    const xs: number[] = []
    for (let i = 0; i < ring.length; i++) {
      const [x0, z0] = ring[i]
      const [x1, z1] = ring[(i + 1) % ring.length]
      if ((z0 <= z && z1 > z) || (z1 <= z && z0 > z)) {
        xs.push(x0 + ((z - z0) * (x1 - x0)) / (z1 - z0))
      }
    }
    if (xs.length < 2) return null
    xs.sort((a, b) => a - b)
    return [xs[0], xs[xs.length - 1]]
  }
  for (let z = -18.8; z <= 11.6; z += 0.28) {
    const span = scanRangeX(foodhallRing, z)
    if (!span) continue
    const xStart = Math.max(446.6, span[0] + 0.45)
    const xEnd = Math.min(497.4, span[1] - 0.45)
    const len = xEnd - xStart
    if (len < 2.2) continue
    main.block((xStart + xEnd) * 0.5, EST_SOFFIT_Y + 0.06, z, len, 0.11, 0.055, 0xffffff, pbr.walnut)
  }
  // Dark-charcoal transverse ceiling baffle carrier channels tucked cleanly above the walnut slats (y = 3.875)
  for (let cx = 450.5; cx <= 494.5; cx += 4.8) {
    const zNorth = cx <= 454 ? -8.8 - ((cx - 445.5) / 8.5) * 2.0 : -10.8 - ((cx - 454) / 44) * 9.4
    const zSouth = cx <= 474 ? 13.0 - ((cx - 445.5) / 28.5) * 5.4 : 7.6 - ((cx - 474) / 24) * 5.0
    const zSpan = zSouth - zNorth - 0.9
    if (zSpan > 2) {
      main.block(cx, 3.875, (zNorth + zSouth) * 0.5, 0.075, 0.04, zSpan, 0xffffff, pbr.darkCharcoalFrame)
    }
  }
  // Warm subtle recessed spotlight accents tucked cleanly under walnut linear slats
  for (let x = 452; x <= 490; x += 6.2) {
    for (const z of [-8.2, -4.2, -0.4]) {
      detail.block(x, EST_SOFFIT_Y - 0.015, z, 0.18, 0.03, 0.18, 0xffe4a8, glow)
    }
  }

  // 3. 2026-03-18 West Entrance Limestone Facade & Red-Brick Sidewalk
  buildWestLimestoneFacade(main, detail, atlas, pbr, mats)

  // 4. Perimeter Enclosing Walls (strictly offset outward +0.16 m from EST_INDOOR_OUTLINE,
  //    clearing North Mid-Portal x=434 [431.8..436.2], NE Foodhall Portal x=483 [480.7..485.3],
  //    and the north eastLayout sidewalk verge behind est-fh-kokkio [x=487.2..497.0, z=-17.6])
  const perimeterSegs: readonly [number, number, number, number][] = [
    [381.5, -5.8, 430.8, -7.6],
    [437.2, -8.0, 454.0, -10.8],
    [454.0, -10.8, 472.0, -14.6],
    [472.0, -14.6, 479.8, -16.25],
    [498.0, -13.4, 498.0, 2.6],
    [498.0, 2.6, 474.0, 7.6],
    [474.0, 7.6, 446.0, 13.0],
    [446.0, 13.0, 381.5, 13.0],
  ]
  for (const [x0, z0, x1, z1] of perimeterSegs) {
    const dx = x1 - x0
    const dz = z1 - z0
    const len = Math.hypot(dx, dz)
    const yaw = Math.atan2(-dz, dx)
    // Outward normal for clockwise EST_INDOOR_OUTLINE in (x, z) (north edge +x -> -z outward, east edge +z -> +x outward)
    const nx = dz / len
    const nz = -dx / len
    main.block(
      (x0 + x1) * 0.5 + nx * 0.16,
      1.96,
      (z0 + z1) * 0.5 + nz * 0.16,
      len + 0.12,
      3.92,
      0.16,
      0xffffff,
      pbr.champagneLimestone,
      yaw,
    )
  }

  // 5. Iconic Vintage-Bulb `EST FOODHALL` Walnut Portal (x = 445.5, matching 1f_est_foodhall_03.jpg!)
  const px = EST_FOODHALL_PORTAL_X
  const pzMid = (EST_FOODHALL_PORTAL_Z.z0 + EST_FOODHALL_PORTAL_Z.z1) * 0.5 // +0.6
  const pSpan = EST_FOODHALL_PORTAL_Z.z1 - EST_FOODHALL_PORTAL_Z.z0 // 4.8 m
  // Walnut-clad side piers, wood soffit canopy & continuous ceiling-plenum bulkhead (3.744..3.914)
  main.block(px, 1.87, -4.8, 1.4, 3.74, 6.0, 0xffffff, pbr.walnut)
  main.block(px, 1.87, 5.1, 1.4, 3.74, 4.2, 0xffffff, pbr.walnut)
  main.block(px, 3.46, pzMid, 1.6, 0.56, pSpan + 0.4, 0xffffff, pbr.walnut)
  main.block(px, 3.83, -0.3, 1.42, 0.17, 15.0, 0xffffff, pbr.walnut)
  // Matte-black steel portal jamb mullions tucked strictly inside est-fh-pier-n (z <= -1.80) & est-fh-pier-s (z >= 3.00)
  for (const sz of [EST_FOODHALL_PORTAL_Z.z0 - 0.16, EST_FOODHALL_PORTAL_Z.z1 + 0.16]) {
    main.block(px, 1.56, sz, 0.12, 3.12, 0.28, 0x1c1e22, pbr.darkCharcoalFrame)
  }
  atlas.addPanel('est-foodhall-marquee', 4.2, 0.64, drawVintageBulbFoodhall, { texts: ['EST FOODHALL'] })
  atlas.stamp('est-foodhall-marquee', px - 0.83, 3.32, pzMid, -halfPi)
  atlas.stamp('est-foodhall-marquee', px + 0.83, 3.32, pzMid, halfPi)

  // 6. Signature White Square Columns with Dark-Grey Granite Plinths, Tree-Graffiti Murals & Ceiling Capitals
  const { flamedGranite } = jrPbr()
  for (const col of estTreeColumns) {
    // Grounded dark-grey granite plinth [0.01..0.34] + dark charcoal reveal collar [0.342..0.372] (strictly inside collider!)
    main.block(col.x, 0.175, col.z, col.w, 0.33, col.d, 0x5c6066, flamedGranite)
    main.block(col.x, 0.357, col.z, col.w, 0.03, col.d, 0xffffff, pbr.darkCharcoalFrame)
    // Matte painted plaster shaft [0.374..3.74] slightly inset so plinth & mural faces stay non-coplanar
    const bodyH = EST_SOFFIT_Y - 0.374
    main.block(col.x, 0.374 + bodyH * 0.5, col.z, col.w - 0.02, bodyH, col.d - 0.02, 0xf2ede2, plasterMat)
    // Upper dark-charcoal capital collar [3.744..3.914] meeting the 3.91 ceiling deck cleanly
    main.block(col.x, 3.829, col.z, col.w, 0.17, col.d, 0xffffff, pbr.darkCharcoalFrame)
    contact(main, col.x, 0.012, col.z, col.w + 0.45, col.d + 0.45)
    const tid = `tree-${col.id}`
    atlas.addPanel(tid, col.w - 0.02, 3.32, (c, w, h) => drawTreeGraffitiColumn(c, w, h, col.slogan), { texts: [col.slogan] })
    // Stamp tree mural cleanly onto all 4 vertical sides above plinth (+0.012 m proud of shaft, inside collider)
    const muralOffW = (col.w - 0.02) * 0.5 + 0.012
    const muralOffD = (col.d - 0.02) * 0.5 + 0.012
    atlas.stamp(tid, col.x, 2.04, col.z + muralOffD, 0)
    atlas.stamp(tid, col.x, 2.04, col.z - muralOffD, pi)
    atlas.stamp(tid, col.x + muralOffW, 2.04, col.z, halfPi)
    atlas.stamp(tid, col.x - muralOffW, 2.04, col.z, -halfPi)
    // Slim dark steel downpipe accent beside column (just like 1f_est_foodhall_02.jpg!)
    detail.pipe(col.x - col.w * 0.5 - 0.06, 0, col.z - col.d * 0.35, col.x - col.w * 0.5 - 0.06, 3.91, col.z - col.d * 0.35, 0.07, 0x1e2024, steel)
  }

  // 7. Low Walnut-and-Black-Steel Share Zone Divider Railings (1f_est_foodhall_04.jpg)
  for (const r of estDividerRails) {
    const len = r.x1 - r.x0
    const mx = (r.x0 + r.x1) * 0.5
    main.block(mx, 0.42, r.z0, len, 0.72, 0.14, 0xffffff, pbr.walnut)
    main.block(mx, 0.9, r.z0, len + 0.04, 0.06, 0.18, 0x202226, pbr.darkCharcoalFrame)
    for (const pxEnd of [r.x0 + 0.08, r.x1 - 0.08]) {
      main.block(pxEnd, 0.46, r.z0, 0.06, 0.92, 0.18, 0x202226, pbr.darkCharcoalFrame)
    }
  }

  // 8. Shared Herringbone-Wood Dining Tables & Mismatched Mid-Century Chairs (1f_est_foodhall_02/04.jpg)
  const chairPalette = [0xdcb87c, 0xc8743c, 0x423830, 0x766c5c, 0xe2c896]
  for (const [ti, t] of estFoodhallTables.entries()) {
    const topMat = t.style === 'herringbone' ? mats.herringboneTop : pbr.warmOak
    main.block(t.x, 0.74, t.z, t.w, 0.055, t.d, 0xffffff, topMat)
    // Twin matte-black steel pedestal bases
    for (const ox of t.w > 1.6 ? [-t.w * 0.28, t.w * 0.28] : [0]) {
      main.block(t.x + ox, 0.37, t.z, 0.1, 0.7, 0.1, 0x1c1e22, pbr.darkCharcoalFrame)
      main.block(t.x + ox, 0.025, t.z, 0.56, 0.04, 0.56, 0x1c1e22, pbr.darkCharcoalFrame)
    }
    // Tucked interactive chairs
    const sides: readonly (1 | -1)[] = t.seatSide === 'both' ? [1, -1] : t.seatSide === 'front' ? [1] : [-1]
    const perSide = Math.max(1, Math.floor(t.seats / sides.length))
    const usable = Math.max(0.45, t.w - 0.72)
    const pitch = perSide > 1 ? usable / (perSide - 1) : 0
    const seatZ = t.d * 0.5 + 0.25
    for (const side of sides) {
      for (let i = 0; i < perSide; i++) {
        const lx = perSide > 1 ? -usable * 0.5 + i * pitch : 0
        const cCol = chairPalette[(ti + i + (side > 0 ? 1 : 0)) % chairPalette.length]
        detail.block(t.x + lx, 0.44, t.z + side * seatZ, 0.4, 0.05, 0.38, cCol, pbr.matteWhiteCeiling)
        detail.block(t.x + lx, 0.7, t.z + side * (seatZ + 0.17), 0.38, 0.44, 0.05, cCol, pbr.matteWhiteCeiling)
        detail.block(t.x + lx, 0.22, t.z + side * seatZ, 0.06, 0.42, 0.06, 0x1e2024, pbr.darkCharcoalFrame)
      }
    }
  }

  // 9. All Authentic 2026 EST Retail & EST FOODHALL Storefronts
  for (const s of estFoodhallShops) {
    buildEstShop(main, detail, atlas, pbr, mats, s)
  }

  main.finish(145)
  detail.finish(85)
  atlas.flush(mainGroup, 130)

  const vis = oscFloorVisibility({
    floorY: EST_FLOOR_Y,
    x0: 374,
    x1: 502,
    z0: -24,
    z1: 16,
    pad: 90,
    dy: 8.5,
    detailPad: 55,
    detailDy: 6.0,
  })
  return vis.attach(mainGroup, detailGroup)
}
