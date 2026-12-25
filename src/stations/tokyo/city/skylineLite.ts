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
  // A. DISJOINT NON-WALKABLE OUTER GROUND APRONS (strictly outside [-68,214] x [-168,168])
  // Zero overlap with station floors.json or B1 stair cutouts!
  // ===========================================================================
  const groundColor = 0x2a2d34
  // West apron: x in [-700, -68.08]
  b.block(-384.04, -0.05, 0, 631.92, 0.08, 1400, groundColor, solid)
  // East apron: x in [214.08, 700]
  b.block(457.04, -0.05, 0, 485.92, 0.08, 1400, groundColor, solid)
  // North apron: x in [-68.08, 214.08], z in [-700, -168.08]
  b.block(73, -0.05, -434.04, 282.16, 0.08, 531.92, groundColor, solid)
  // South apron: x in [-68.08, 214.08], z in [168.08, 700]
  b.block(73, -0.05, 434.04, 282.16, 0.08, 531.92, groundColor, solid)

  // --- West Marunouchi Extended Plaza & Gyoko-dori Central Ceremonial Axis (x < -68.1) ---
  // Broad warm-granite Gyoko-dori promenade continuing west toward the Imperial Palace
  b.block(-190, 0.0, 0, 243.8, 0.04, 44, 0xcabca6, solid)
  // Flanking Marunouchi side granite terraces & traffic plaza curbing
  b.block(-93, 0.0, -96, 49.6, 0.04, 84, 0xbab0a1, solid)
  b.block(-93, 0.0, 96, 49.6, 0.04, 84, 0xbab0a1, solid)
  // Twin manicured green Marunouchi Station Square lawns flanking Gyoko-dori (matching 2017 square design)
  for (const side of [-1, 1] as const) {
    b.block(-95, 0.03, side * 39, 44, 0.06, 26, 0x3b5832, solid)
    b.block(-95, 0.05, side * 26.2, 44.4, 0.1, 0.45, 0xd8d0c2, solid)
    b.block(-95, 0.05, side * 51.8, 44.4, 0.1, 0.45, 0xd8d0c2, solid)
  }
  // Daimyo-Koji cross avenue asphalt & crisp white crosswalk markings (x in [-136, -118])
  b.block(-127, 0.01, 0, 18, 0.03, 520, 0x262930, solid)
  for (let z = -18; z <= 18; z += 3.2) {
    b.block(-127, 0.035, z, 9.5, 0.015, 1.3, 0xd8dce2, solid)
  }

  // Ginkgo trees lining Gyoko-dori & Marunouchi outer lawns (all x <= -82, well clear of camera booms)
  const ginkgoPositions: [number, number][] = []
  for (const gx of [-82, -96, -110, -148, -168, -190, -214, -240]) {
    ginkgoPositions.push([gx, -23.5], [gx, 23.5])
  }
  for (const gx of [-84, -104]) {
    ginkgoPositions.push([gx, -54], [gx, 54], [gx, -112], [gx, 112])
  }
  for (const [tx, tz] of ginkgoPositions) {
    b.pipe(tx, 0, tz, tx, 4.4, tz, 0.34, 0x4b3b2d, solid)
    b.dot(tx, 6.2, tz, 4.2, 4.6, 4.2, 0xb58d38, solid, true)
    b.dot(tx + 0.9, 5.4, tz - 0.8, 3.0, 3.2, 3.0, 0x997832, solid, true)
    b.dot(tx - 0.8, 7.2, tz + 0.6, 2.8, 2.8, 2.8, 0xc79e42, solid, true)
  }

  // Classic Marunouchi bronze street lamps along outer perimeter (x = -76) & down Gyoko-dori
  const marunouchiLamps: [number, number][] = []
  for (let z = -144; z <= 144; z += 24) marunouchiLamps.push([-76, z])
  for (const lx of [-92, -112, -144, -172, -202, -232]) {
    marunouchiLamps.push([lx, -18.5], [lx, 18.5])
  }
  for (const [lx, lz] of marunouchiLamps) {
    b.pipe(lx, 0, lz, lx, 5.8, lz, 0.16, 0x2c3036, steel)
    b.dot(lx, 6.1, lz, 0.56, 0.56, 0.56, 0xffdfa2, glow)
  }

  // --- East Yaesu Sotobori-dori Boulevard & Sidewalk Apron (x > 214.1) ---
  b.block(218.2, 0.01, 0, 8.2, 0.04, 420, 0xbcc0c6, solid) // West sidewalk apron along GrandRoof edge
  b.block(259, 0.0, 0, 74, 0.03, 560, 0x25282f, solid) // Sotobori-dori asphalt boulevard
  b.block(306, 0.01, 0, 20, 0.04, 520, 0xb6bac2, solid) // East sidewalk apron
  // Crisp white road lane dividers & pedestrian crosswalks along Sotobori-dori
  for (let z = -220; z <= 220; z += 14) {
    b.block(259, 0.025, z, 0.35, 0.015, 6.5, 0xcfd5de, solid)
  }
  for (const cz of [-84, 0, 84]) {
    for (let dx = 230; dx <= 288; dx += 4.2) {
      b.block(dx, 0.025, cz, 1.8, 0.015, 7.5, 0xd4dae2, solid)
    }
  }
  // Modern Yaesu street lamps along Sotobori-dori (all x >= 221.5, >= 7.5 m outside walkable edge)
  for (let z = -150; z <= 150; z += 25) {
    for (const lx of [221.5, 298]) {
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
  ) {
    let base = 0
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

  // --- 1. WEST MARUNOUCHI LANDMARKS (behind spawn along Gyoko-dori & Daimyo-Koji) ---
  // Marunouchi Building (丸ビル, 180 m, south of Gyoko-dori)
  addTower(-170, 64, 44, 46, 180, warmStone, 0xdcd6cc, 0xffe4b4, {
    w: 58,
    d: 58,
    h: 31,
    color: 0xe6dfd2,
  })
  // Shin-Marunouchi Building (新丸ビル, 198 m, north of Gyoko-dori, iconic dark ribbed crown)
  addTower(-170, -64, 44, 46, 198, warmStone, 0x9aa2b0, 0xffdfb0, {
    w: 58,
    d: 58,
    h: 31,
    color: 0xd8cfc2,
  })
  // JP Tower / KITTE (200 m tower + iconic white 1931 Tokyo Central Post Office podium!)
  addTower(-176, 156, 42, 46, 200, coolGlass, 0xd8e4f0, 0xdfeeff, {
    w: 62,
    d: 64,
    h: 31,
    color: 0xf4f1ea,
    offsetX: 12,
    offsetZ: -6,
  })
  // Crisp white horizontal window cornice stripes accenting the historic Tokyo Central Post Office facade
  for (const py of [8, 15, 22, 29]) {
    b.block(-132.8, py, 150, 0.6, 0.9, 64.4, 0xf2efe8, solid)
  }
  // Marunouchi OAZO (160 m, north-west of North Dome)
  addTower(-164, -158, 44, 48, 160, coolGlass, 0xd0dce8, 0xe8f2ff, {
    w: 56,
    d: 60,
    h: 26,
    color: 0xd6d2c8,
  })

  // --- 2. EAST YAESU LANDMARKS (rising behind the brick building & east of GrandRoof) ---
  // GranTokyo North Tower (205 m, iconic light silver vertical-fin skyscraper)
  addTower(256, -100, 44, 54, 205, paleLouver, 0xdfe7f0, 0xeef5ff)
  // GranTokyo South Tower (205 m, matching twin south of Yaesu Central axis)
  addTower(256, 100, 44, 54, 205, paleLouver, 0xdfe7f0, 0xeef5ff)
  // Tekko Building (120 m, north-east of GranTokyo North)
  addTower(268, -162, 40, 42, 120, warmStone, 0xcad0d8)
  // Sapia Tower (166 m, at Nihombashi Exit north-east)
  addTower(232, -218, 38, 44, 166, coolGlass, 0xb8c8dc)

  // TOFROM YAESU TOWER (250 m, 51F — newly opened 2026 gleaming lit curtain wall!)
  addTower(346, -50, 52, 56, 250, coolGlass, 0xe4eef8, 0xfff0cc, {
    w: 62,
    d: 66,
    h: 24,
    color: 0xd8dee6,
  })
  // TOFROM YAESU THE FRONT (10F / 52 m low-rise companion open 2026)
  addTower(326, -108, 30, 34, 52, coolGlass, 0xd4e2f0, 0xffe4b8)

  // Tokyo Midtown Yaesu (240 m, 45F — sleek glass skyscraper with iconic glowing crown)
  addTower(346, 54, 54, 58, 240, coolGlass, 0xd6e6f6, 0xffe8be, {
    w: 64,
    d: 68,
    h: 24,
    color: 0xded8ce,
  })

  // YAESU CORE (Yaesu 2-Chome Central District — 2026-12 authentic under-construction state!)
  const ycX = 346
  const ycZ = 152
  // White perimeter construction hoarding (y = 0..4.5 m)
  b.block(ycX, 2.25, ycZ, 64, 4.5, 76, 0xe4e6ea, solid)
  // Rising dark steel frame & construction safety netting bays (y = 4.5..38 m)
  b.block(ycX, 21.2, ycZ, 56, 33.5, 66, 0x3a434e, steel)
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
  // Tokiwabashi Tower (212 m, 38F, completed pale silver vertical louver tower)
  addTower(272, -304, 48, 52, 212, paleLouver, 0xe6edf4, 0xf2f7ff)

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
    [-168, 250, 48, 46, 155, warmStone, 0xc9c2b8],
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
