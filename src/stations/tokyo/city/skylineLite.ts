import * as T from 'three'
import { Batch, canvas, glow, solid, steel } from '../../../core/art.ts'
import type { Pos } from '../../../core/world.ts'

// World-space UV scaling for instanced skyline boxes so floors & mullions stay true to metric scale
// across towers ranging from 31 m podiums to 277 m rising supertalls in a single draw call per facade family.
function tileSkylineMaterial(
  mat: T.MeshStandardMaterial,
  tileU: number,
  tileV: number,
  key: string,
) {
  mat.customProgramCacheKey = () => key
  mat.onBeforeCompile = (shader) => {
    const tu = tileU.toFixed(2)
    const tv = tileV.toFixed(2)
    shader.vertexShader = shader.vertexShader.replace(
      '#include <uv_vertex>',
      `#include <uv_vertex>
      #ifdef USE_INSTANCING
        vec3 s=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
        vec2 scaled=uv*max(vec2(.2),vec2(abs(normal.x)>.7?s.z:s.x,abs(normal.y)>.7?s.z:s.y)/vec2(${tu},${tv}));
        #ifdef USE_MAP
          vMapUv=scaled;
        #endif
        #ifdef USE_EMISSIVEMAP
          vEmissiveMapUv=scaled;
        #endif
      #endif`,
    )
  }
  return mat
}

// =============================================================================
// 1. PROCEDURAL 18:18 EVENING TOKYO SKYSCRAPER FACADE MATERIALS (4 textures total)
// =============================================================================
function createTowerMaterial(
  style: 'cool-glass' | 'warm-stone' | 'pale-louver' | 'torch-mesh',
  seed: number,
) {
  const size = 512

  function paint(c: CanvasRenderingContext2D, emissive: boolean) {
    let s = seed
    const next = () => {
      s = (s * 1664525 + 1013904223) >>> 0
      return s / 4294967296
    }

    if (style === 'torch-mesh') {
      // Torch Tower 2026-12 under-construction state: iconic cyan-blue safety mesh over steel grid + interior work lights
      c.fillStyle = emissive ? '#000000' : '#246f8d'
      c.fillRect(0, 0, size, size)
      for (let row = 0; row < 16; row++) {
        const y = row * 32
        if (!emissive) {
          c.fillStyle = row % 4 === 0 ? '#1b5870' : '#2982a4'
          c.fillRect(0, y, size, 30)
          c.fillStyle = '#153b4d'
          c.fillRect(0, y + 27, size, 5)
        }
        // Bright warm halogen construction deck work lights shining through cyan netting
        const deckActive = next() < 0.45
        for (let col = 0; col < 16; col++) {
          const x = col * 32
          if (!emissive) {
            c.fillStyle = '#1b4b60'
            c.fillRect(x, y, 3, 32)
          }
          if (deckActive && next() < 0.65) {
            c.fillStyle = emissive ? '#f2cf88' : '#7ac2c4'
            c.fillRect(x + 5, y + 7, 22, 15)
          }
        }
      }
      return
    }

    const bg =
      style === 'cool-glass'
        ? '#1d2d44'
        : style === 'warm-stone'
          ? '#3b3733'
          : '#596573'
    const spandrel =
      style === 'cool-glass'
        ? '#2d4059'
        : style === 'warm-stone'
          ? '#6d655b'
          : '#8a95a3'
    const mullion =
      style === 'pale-louver'
        ? '#c7cfd8'
        : style === 'warm-stone'
          ? '#8e8476'
          : '#384c66'

    c.fillStyle = emissive ? '#000000' : bg
    c.fillRect(0, 0, size, size)

    const rows = 16
    const cols = 16
    const rh = size / rows
    const cw = size / cols

    for (let r = 0; r < rows; r++) {
      const y = r * rh
      // Occasional mechanical floor band every 16 floors
      const mech = r === 7
      // Office floor occupancy at 18:18 Tokyo evening rush (dense warm/cool lit offices!)
      const floorLit = mech ? 0.06 : 0.48 + next() * 0.38
      if (!emissive) {
        c.fillStyle = mech ? '#1a222c' : spandrel
        c.fillRect(0, y, size, 9)
      }
      for (let col = 0; col < cols; col++) {
        const x = col * cw
        const lit = next() < floorLit
        const warmOffice = next() < (style === 'warm-stone' ? 0.72 : 0.45)
        if (lit) {
          c.fillStyle = emissive
            ? warmOffice
              ? '#ffd89a'
              : '#d2e6ff'
            : warmOffice
              ? '#f7dca4'
              : '#c9e0fa'
          c.fillRect(x + 3, y + 10, cw - 6, rh - 12)
        } else if (!emissive) {
          c.fillStyle = style === 'cool-glass' ? '#17263b' : '#292d34'
          c.fillRect(x + 3, y + 10, cw - 6, rh - 12)
        }
        // Crisp vertical mullions (especially pronounced white/silver vertical fins for pale-louver towers)
        if (!emissive) {
          c.fillStyle = mullion
          c.fillRect(x, y, style === 'pale-louver' ? 6 : 3, rh)
        }
      }
    }
  }

  const map = canvas(size, size, (c) => paint(c, false))
  const emissiveMap = canvas(size, size, (c) => paint(c, true))
  map.wrapS = map.wrapT = T.RepeatWrapping
  emissiveMap.wrapS = emissiveMap.wrapT = T.RepeatWrapping

  return tileSkylineMaterial(
    new T.MeshStandardMaterial({
      map,
      emissiveMap,
      emissive: new T.Color(style === 'torch-mesh' ? 0xffe0a4 : 0xfff0d4),
      emissiveIntensity: style === 'torch-mesh' ? 0.85 : 0.95,
      roughness: style === 'warm-stone' ? 0.56 : 0.28,
      metalness: style === 'warm-stone' ? 0.18 : 0.52,
    }),
    38,
    56,
    'tokyo-skyline-' + style,
  )
}

// =============================================================================
// 2. TOKYO 2026-12-15 SURROUNDING SKYLINE & EXTENDED URBAN PLAZA BUILDER
// =============================================================================
export function skylineLite(scene: T.Object3D): (pos: Pos) => void {
  const root = new T.Group()
  root.name = 'tokyo-skyline-lite'
  scene.add(root)

  const b = new Batch(root)
  const coolGlass = createTowerMaterial('cool-glass', 2026)
  const warmStone = createTowerMaterial('warm-stone', 1931)
  const paleLouver = createTowerMaterial('pale-louver', 2007)
  const torchMesh = createTowerMaterial('torch-mesh', 2028)

  // ===========================================================================
  // A. DISJOINT NON-WALKABLE OUTER GROUND APRONS (strictly outside ALL 1F walkable areas:
  // Marunouchi Plaza West, KITTE 1F, East Yaesu Crosswalks/Promenade/TOFROM/Midtown, Nihombashi/TOKYO TORCH Park!)
  // Zero overlap with station floors.json or B1 stair cutouts!
  // ===========================================================================
  const groundColor = 0x2a2d34
  const addGroundRect = (x0: number, z0: number, x1: number, z1: number, y = -0.05, col = groundColor, h = 0.08) => {
    if (x1 - x0 <= 0.1 || z1 - z0 <= 0.1) return
    b.block((x0 + x1) * 0.5, y, (z0 + z1) * 0.5, x1 - x0, h, z1 - z0, col, solid)
  }

  // West side (Phase 8): deep west strictly x <= -364.1 (beyond Wadakura Moat shore, tucked below moat water at y = -0.8!),
  // plus clean disjoint non-walkable pockets around Gyoko West, Wadakura Fountain Park, Marunouchi Terrace & Nijubashi Square!
  addGroundRect(-700, -700, -364.1, 700, -0.82, 0x1a2028, 0.12)
  addGroundRect(-364.1, -700, -214.1, -84.1)
  addGroundRect(-364.1, 84.1, -214.1, 700)
  addGroundRect(-317.9, -84.1, -246.1, -19.1)
  addGroundRect(-246.1, -43.9, -214.1, -19.1)
  addGroundRect(-246.1, 19.1, -214.1, 43.9)
  addGroundRect(-317.9, 19.1, -246.1, 84.1)
  // North & South outer flanks of Marunouchi West band x in [-214.1, -68.1] (carved cleanly around 1F Otemachi Forest x:[-194,-142], z:[-222,-184]!)
  addGroundRect(-214.1, -700, -194.1, -184.1)
  addGroundRect(-194.1, -700, -141.9, -222.1)
  addGroundRect(-141.9, -700, -68.1, -184.1)
  addGroundRect(-214.1, 256.1, -68.1, 700)
  addGroundRect(-214.1, 248.1, -193.9, 256.1)
  addGroundRect(-193.9, 236.1, -136.1, 256.1)
  // Non-walkable pockets between OAZO (z<=-130), Shin-Maru (z:[-88,-36]), Maru Bldg (z:[36,88]), KITTE (z:[84,148]) & Brick Sq/Forum (z>=182)!
  addGroundRect(-137.9, -184.1, -68.1, -156.1)
  addGroundRect(-193.9, -129.9, -142.1, -88.1)
  addGroundRect(-142.1, -135.9, -68.1, -78.1)
  addGroundRect(-113.9, -78.1, -68.1, -64.1)
  addGroundRect(-193.9, -35.9, -142.1, -22.1)
  addGroundRect(-193.9, 22.1, -142.1, 35.9)
  addGroundRect(-113.9, 64.1, -68.1, 83.9)
  addGroundRect(-142.1, 78.1, -130.1, 181.9)
  addGroundRect(-193.9, 88.1, -142.1, 181.9)
  // (x:[-130,-68], z:[148,186] is now walkable Tokyo Building TOKIA 1F + open-air B1 Sunken Plaza!)
  // South side: x:[-68.1, 214.1], z:[168.1, 700]
  addGroundRect(-68.1, 168.1, 214.1, 700)

  // North side: split cleanly around Nihombashi & TOKYO TORCH Park x:[193.9, 246.1], z:[-354.1, -134]
  addGroundRect(-68.1, -700, 193.9, -168.1)
  addGroundRect(193.9, -700, 246.1, -354.1)

  // East side: deep east x:[370.1, 700] + north/south of East Yaesu, Daimaru 1F & TOKYO TORCH (carved cleanly around Tokiwabashi Terrace 1F x:[246,290], z:[-328,-280]!)
  addGroundRect(370.1, -700, 700, 700)
  addGroundRect(246.1, -700, 370.1, -328.1)
  addGroundRect(290.1, -328.1, 370.1, -279.9)
  addGroundRect(246.1, -279.9, 370.1, -124.1)
  addGroundRect(276.1, -124.1, 370.1, -108.1)
  addGroundRect(234.1, -242.1, 246.1, -124.1)
  addGroundRect(214.1, 128.1, 370.1, 700)
  // Non-walkable Sotobori-dori asphalt & medians strictly between Daimaru 1F (z<=-76), GranTokyo South 1F (z>=76), and 3 crosswalks
  addGroundRect(276.1, -108.1, 295.9, -75.9, -0.02, 0x25282f, 0.06)
  addGroundRect(276.1, 75.9, 295.9, 128.1, -0.02, 0x25282f, 0.06)
  addGroundRect(214.1, 126.1, 276.1, 128.1, -0.02, 0x25282f, 0.06)
  for (const [zA, zB] of [
    [-75.9, -62.1],
    [-45.9, -10.1],
    [10.1, 45.9],
    [62.1, 75.9],
  ] as const) {
    addGroundRect(214.1, zA, 295.9, zB, -0.02, 0x25282f, 0.06)
    // Crisp road lane dividers strictly inside non-walkable asphalt strips!
    for (let z = Math.ceil((zA + 4) / 14) * 14; z <= zB - 4; z += 14) {
      b.block(259, 0.02, z, 0.35, 0.015, 6.0, 0xcfd5de, solid)
    }
  }
  // Non-walkable infill pockets east of Sotobori Promenade (x:[314.1,370.1]) flanking TOFROM & Midtown
  addGroundRect(314.1, -108.1, 370.1, -78.1)
  addGroundRect(314.1, -25.9, 370.1, 27.9)
  addGroundRect(314.1, 80.1, 370.1, 128.1)

  // Outer Ginkgo trees lining Gyoko-dori west of Nakadori toward Wadakura Fountain Park (strictly outside |z| <= 19!)
  const ginkgoPositions: [number, number][] = []
  for (const gx of [-226, -248, -272, -296]) {
    ginkgoPositions.push([gx, -23.5], [gx, 23.5])
  }
  for (const gx of [-84, -104]) {
    ginkgoPositions.push([gx, -112])
  }
  for (const [tx, tz] of ginkgoPositions) {
    b.pipe(tx, 0, tz, tx, 4.4, tz, 0.34, 0x4b3b2d, solid)
    b.dot(tx, 6.2, tz, 4.2, 4.6, 4.2, 0xb58d38, solid, true)
    b.dot(tx + 0.9, 5.4, tz - 0.8, 3.0, 3.2, 3.0, 0x997832, solid, true)
    b.dot(tx - 0.8, 7.2, tz + 0.6, 2.8, 2.8, 2.8, 0xc79e42, solid, true)
  }

  // Classic Marunouchi bronze street lamps strictly outside walkable Plaza West, OAZO, Nakadori & Gyoko West!
  const marunouchiLamps: [number, number][] = []
  for (const z of [-120, -96, -72, 72]) marunouchiLamps.push([-76, z])
  for (const lx of [-226, -256, -286, -310]) {
    marunouchiLamps.push([lx, -19.8], [lx, 19.8])
  }
  for (const [lx, lz] of marunouchiLamps) {
    b.pipe(lx, 0, lz, lx, 5.8, lz, 0.16, 0x2c3036, steel)
    b.dot(lx, 6.1, lz, 0.56, 0.56, 0.56, 0xffdfa2, glow)
  }

  // --- East Yaesu Outer Sotobori-dori Boulevard Extensions (strictly z > 128.1 or z < -124.1, clear of Daimaru 1F!) ---
  addGroundRect(246.1, -280, 296, -124.1, -0.01, 0x25282f, 0.04)
  addGroundRect(276.1, -124.1, 296, -108.1, -0.01, 0x25282f, 0.04)
  addGroundRect(222, 128.1, 296, 280, -0.01, 0x25282f, 0.04)
  addGroundRect(296, 128.1, 316, 260, 0.0, 0xb6bac2, 0.04)
  addGroundRect(296, -260, 316, -108.1, 0.0, 0xb6bac2, 0.04)
  // Modern Yaesu street lamps along non-walkable Sotobori curb strips (strictly outside Daimaru 1F, GranTokyo South 1F, crosswalks & Nihombashi!)
  for (const z of [-86, -28, 28, 86, 140]) {
    for (const lx of [221.5, 294.5]) {
      if (lx === 221.5 && Math.abs(z) === 86) continue
      b.pipe(lx, 0, z, lx, 6.6, z, 0.15, 0x454d58, steel)
      b.block(lx, 6.75, z, 1.1, 0.16, 0.34, 0xffecc8, glow)
    }
  }

  // ===========================================================================
  // B. LANDMARK SKYSCRAPER SILHOUETTES (strictly outside station & rail tracks!)
  // Note: rail approach tracks occupy x in [4, 185] for |z| < 900, so all towers
  // stay cleanly at x <= -125 (Marunouchi West) or x >= 205 (Yaesu / Tokiwabashi East).
  // ===========================================================================
  function addTower(
    x: number,
    z: number,
    w: number,
    d: number,
    h: number,
    mat: T.MeshStandardMaterial,
    tint: number,
    crownGlow?: number,
    podium?: { w: number; d: number; h: number; color: number; offsetX?: number; offsetZ?: number },
    baseY = 0,
  ) {
    let base = baseY
    if (podium) {
      b.block(
        x + (podium.offsetX ?? 0),
        podium.h / 2,
        z + (podium.offsetZ ?? 0),
        podium.w,
        podium.h,
        podium.d,
        podium.color,
        warmStone,
      )
      // Cornice band crowning historic podium
      b.block(
        x + (podium.offsetX ?? 0),
        podium.h + 0.5,
        z + (podium.offsetZ ?? 0),
        podium.w + 0.8,
        1.0,
        podium.d + 0.8,
        0xe0dad0,
        solid,
      )
      base = podium.h
    }
    const shaftH = h - base
    b.block(x, base + shaftH / 2, z, w, shaftH, d, tint, mat)
    // Parapet mechanical penthouse cap
    b.block(x, h + 1.4, z, w * 0.82, 2.8, d * 0.82, 0x262e3a, steel)
    if (crownGlow !== undefined) {
      b.block(x, h - 1.2, z, w + 0.4, 1.1, d + 0.4, crownGlow, glow)
    }
  }

  // --- 1. WEST MARUNOUCHI LANDMARKS (upper towers rise cleanly above our real walkable Phase 4 podiums & terraces!) ---
  // Marunouchi Building (丸ビル, 180 m, rises from y = 26.5 m west of x = -158 so 5F East Terrace is 100% open sky!)
  addTower(-176, 62, 36, 50, 180, warmStone, 0xdcd6cc, 0xffe4b4, undefined, 26.5)
  // Shin-Marunouchi Building (新丸ビル, 198 m, rises from y = 30.5 m west of x = -158 so 7F Marunouchi House Terrace is 100% open sky!)
  addTower(-176, -62, 36, 50, 198, warmStone, 0x9aa2b0, 0xffdfb0, undefined, 30.5)
  // JP Tower (200 m upper skyscraper rising cleanly behind our real walkable 6-story 1931 KITTE podium!)
  addTower(-168, 152, 46, 50, 200, coolGlass, 0xd8e4f0, 0xdfeeff)
  // Tokyo Building TOKIA (164 m / 33F upper shaft rising cleanly from y = 14 m atop TOKIA West Galleria, keeping Sunken Plaza open sky!)
  addTower(-118, 167, 24, 36, 164, coolGlass, 0xc8d6e6, 0xffe4b8, undefined, 14)
  // Marunouchi OAZO (160 m upper shaft starting cleanly at y = 14 m atop our walkable 1F OO Plaza!)
  addTower(-166, -157, 48, 50, 160, coolGlass, 0xd0dce8, 0xe8f2ff, undefined, 14)
  // Marunouchi Terrace (92 m upper tower seated flush atop the x:[-246.5,-233.8] West Cafe podium at y = 14 m!)
  addTower(-240.15, -64, 12.6, 39.8, 92, coolGlass, 0xc4d2e2, 0xffd8a8, undefined, 14)
  // Marunouchi Nijubashi Building / Nijubashi Square (150 m classic stone tower starting cleanly at y = 14 m!)
  addTower(-230, 64, 30, 38, 150, warmStone, 0xd8d0c4, 0xffe4b8, undefined, 14)

  // --- 2. EAST YAESU LANDMARKS (rising behind the brick building & east of GrandRoof) ---
  // GranTokyo North Tower (205 m, upper shaft rises cleanly from y = 14 m flush atop walkable Daimaru Tokyo B1-2F!)
  addTower(255, -101, 42, 50, 205, paleLouver, 0xdfe7f0, 0xeef5ff, undefined, 14)
  // GranTokyo South Tower (205 m, matching twin rising cleanly from y = 14 m flush atop walkable GranTokyo South 1F-2F!)
  addTower(255, 101, 42, 50, 205, paleLouver, 0xdfe7f0, 0xeef5ff, undefined, 14)
  // Tekko Building (120 m, north-east of GranTokyo North; strictly east of Nihombashi promenade x<=234)
  addTower(268, -162, 40, 42, 120, warmStone, 0xcad0d8)
  // Sapia Tower (166 m, at Nihombashi Exit north-east; strictly east of Nihombashi promenade x<=234!)
  addTower(258, -218, 38, 44, 166, coolGlass, 0xb8c8dc)

  // TOFROM YAESU TOWER (250 m, 51F — upper shaft starts cleanly at y = 12 m atop our walkable 1F/2F interiors!)
  addTower(342, -52, 54, 52, 250, coolGlass, 0xe4eef8, 0xfff0cc, undefined, 12)
  // TOFROM YAESU THE FRONT (10F / 52 m low-rise companion open 2026; strictly east of promenade x<=314)
  addTower(332, -108, 32, 34, 52, coolGlass, 0xd4e2f0, 0xffe4b8)

  // Tokyo Midtown Yaesu (240 m, 45F — upper shaft starts cleanly at y = 12 m atop our walkable 1F/2F interiors!)
  addTower(342, 54, 54, 52, 240, coolGlass, 0xd6e6f6, 0xffe8be, undefined, 12)

  // YAESU CORE (Yaesu 2-Chome Central District — 2026-12 authentic under-construction state!)
  const ycX = 347
  const ycZ = 152
  // White perimeter construction hoarding (y = 0..4.5 m)
  b.block(ycX, 2.25, ycZ, 64, 4.5, 76, 0xe4e6ea, solid)
  // Rising steel frame wrapped in illuminated construction safety netting (y = 4.5..38 m, 0 extra draw calls!)
  b.block(ycX, 21.2, ycZ, 56, 33.5, 66, 0xffffff, torchMesh)
  b.block(ycX - 28.4, 16, ycZ, 0.8, 3.2, 64, 0xdde2e8, solid) // projecting site fascia deck
  b.block(ycX - 28.2, 6.2, ycZ, 0.4, 0.4, 54, 0xffdf9e, glow) // warm site floodlight strip
  // Twin construction tower cranes rising over YAESU CORE
  for (const [cx, cz, jYaw] of [
    [ycX - 14, ycZ - 18, -0.55],
    [ycX + 12, ycZ + 18, 0.65],
  ] as const) {
    b.block(cx, 54, cz, 2.2, 36, 2.2, 0xc83e2b, steel)
    b.block(cx + Math.cos(jYaw) * 14, 72, cz + Math.sin(jYaw) * 14, 34, 1.8, 1.8, 0xe8e4dc, steel, jYaw, 0, 0.25)
    b.dot(cx, 73.5, cz, 1.4, 1.4, 1.4, 0xff4433, glow)
  }

  // --- 3. NORTH TOKIWABASHI: TOKYO TORCH (2026-12 AUTHENTIC REALITY!) ---
  // Tokiwabashi Tower (212 m, 38F, upper silver louver shaft rises cleanly from y = 12.2 m atop walkable 1F-2F TOKYO TORCH Terrace x:[262,294], leaving 2F West Terrace open sky!)
  addTower(278, -304, 32, 48, 212, paleLouver, 0xe6edf4, 0xf2f7ff, undefined, 12.2)

  // Torch Tower (TOKYO TORCH Building B — 2026-12 under-construction state at ~277 m / 50F!)
  // Strictly east of all train approach tracks (x = 232, west face x = 204 > track 19 at x = 183).
  const ttX = 232
  const ttZ = -392
  // Base site perimeter hoarding (y = 0..6 m)
  b.block(ttX, 3, ttZ, 64, 6, 64, 0xe2e5ea, solid)
  // Lower completed blue-silver curtain wall section (y = 6..148 m)
  b.block(ttX, 77, ttZ, 54, 142, 54, 0xc2d8ec, coolGlass)
  // Iconic mid-tower exposed structural steel transfer/diagrid mechanical zone (y = 148..162 m)
  b.block(ttX, 155, ttZ, 55.5, 14, 55.5, 0x2c3642, steel)
  b.block(ttX, 155, ttZ, 56.2, 1.8, 56.2, 0xffd58a, glow) // illuminated mid-tower construction deck
  // Upper rising steel frame wrapped in iconic cyan-blue construction safety netting (y = 162..277 m)
  b.block(ttX, 219.5, ttZ, 56, 115, 56, 0xffffff, torchMesh)
  // Exposed structural steel top erection deck at y = 277 m
  b.block(ttX, 279, ttZ, 48, 4.5, 48, 0x3b4654, steel)
  b.block(ttX, 277.6, ttZ, 56.4, 1.2, 56.4, 0xffe4a8, glow)
  // 4 signature red-and-white luffing-jib tower cranes rising above Torch Tower's 277 m deck!
  const torchCranes: readonly [number, number, number, number][] = [
    [-19, -18, 38, -0.7],
    [19, -18, 44, -2.2],
    [-19, 18, 48, 0.55],
    [19, 18, 40, 2.35],
  ]
  for (const [dx, dz, mastH, yaw] of torchCranes) {
    const cx = ttX + dx
    const cz = ttZ + dz
    const topY = 278 + mastH
    // Red-and-white lattice crane mast
    b.block(cx, 278 + mastH / 2, cz, 2.6, mastH, 2.6, 0xc93828, steel)
    b.block(cx, 278 + mastH * 0.72, cz, 2.9, 6, 2.9, 0xf2f0ea, solid)
    // Steeply luffed crane jib angled upward into the twilight sky
    const jibLen = 42
    const tilt = 0.72
    const jx = cx + Math.cos(yaw) * Math.cos(tilt) * (jibLen * 0.5)
    const jy = topY + Math.sin(tilt) * (jibLen * 0.5)
    const jz = cz + Math.sin(yaw) * Math.cos(tilt) * (jibLen * 0.5)
    b.pipe(cx, topY, cz, cx + (jx - cx) * 2, topY + (jy - topY) * 2, cz + (jz - cz) * 2, 1.4, 0xd84634, steel, true)
    // Red aviation obstruction beacon at crane boom tip
    b.dot(cx + (jx - cx) * 2, topY + (jy - topY) * 2 + 1.2, cz + (jz - cz) * 2, 2.4, 2.4, 2.4, 0xff3b2b, glow)
  }

  // --- 4. DISTANT BACKGROUND TOKYO METROPOLITAN SKYLINE (0 extra draw calls!) ---
  const backdropTowers: readonly [number, number, number, number, number, T.MeshStandardMaterial, number][] = [
    // Otemachi / Marunouchi deep west skyline
    [-268, -190, 48, 48, 195, coolGlass, 0xb6c4d6],
    [-272, -108, 46, 52, 178, paleLouver, 0xc5ceda],
    [-278, 108, 48, 48, 172, warmStone, 0xc2bcb2],
    [-264, 210, 44, 52, 168, coolGlass, 0xb8c6d8],
    [-168, -248, 46, 48, 174, paleLouver, 0xc8d2de],
    [-168, 272, 48, 46, 165, warmStone, 0xc9c2b8],
    // Nihombashi / Kyobashi deep east skyline
    [438, -220, 50, 50, 185, coolGlass, 0xb6c6da],
    [448, -110, 48, 54, 168, warmStone, 0xc2bcb4],
    [452, 6, 48, 52, 176, paleLouver, 0xcad3de],
    [444, 118, 50, 52, 162, coolGlass, 0xb2c2d6],
    [436, 232, 48, 50, 148, warmStone, 0xbcb8b2],
  ]
  for (const [bx, bz, bw, bd, bh, bmat, btint] of backdropTowers) {
    addTower(bx, bz, bw, bd, bh, bmat, btint)
  }

  b.finish()

  return (pos: Pos) => {
    // Hide the distant outdoor skyline while deep underground on B1 to skip unnecessary vertex work.
    root.visible = pos.y > -4.2
  }
}
