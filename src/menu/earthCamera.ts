import { camera, type Size } from './mapCamera.ts'

const DEG = Math.PI / 180
const clamp01 = (v: number) => Math.max(0, Math.min(1, v))
const smoothstep = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}

// Match the default national landing pose camera() = { x: 137500, y: 89900, zoom: 1 }
// in the atlas equirectangular grid: x = (lon - 122) * 9000, y = (46 - lat) * 11100.
const LANDING = camera()
export const TARGET_LON_DEG = 122 + LANDING.x / 9000
export const TARGET_LAT_DEG = 46 - LANDING.y / 11100
export const INTRO_DURATION_MS = 2850
export const INTRO_FOV_Y_DEG = 38
// Start over sunlit Afro-Eurasia / Indian Ocean (~72°E) and spin briskly west-to-east (~295°) onto Japan.
export const INTRO_SPIN_DEG = 295
export const INTRO_START_LAT_DEG = 12
export const INTRO_START_TILT_DEG = 16

export interface EarthPose {
  readonly progress: number
  /** Sub-camera longitude in radians (decreases over time so Earth spins realistically west-to-east). */
  readonly camLonRad: number
  /** Sub-camera latitude in radians. */
  readonly camLatRad: number
  /** Distance from Earth center in Earth radii (R = 1). */
  readonly distance: number
  /** Altitude ratio (distance - 1) / (endDistance - 1); reaches 1.0 exactly at landing. */
  readonly zoomRatio: number
  /** Camera axial roll in radians (tilted in space, levels to north-up 0 before morph). */
  readonly tiltRad: number
  /** Vertical field-of-view half-tangent. */
  readonly tanHalfFov: number
  /** Sphere-to-flat-atlas projection morph (0 = pure 3D sphere, 1 = exact camera() equirectangular frame). */
  readonly flatness: number
  /** Cloud visibility (1 in space, completely cleared well before Japan close-up). */
  readonly cloudOpacity: number
  /** Visibility of non-Japan continents (1 in space, smoothly fades into #071322 ocean on approach). */
  readonly nonJapanFade: number
  /** Color & style convergence onto the exact calm national atlas palette (0 = 3D lit Earth, 1 = exact atlas colors). */
  readonly atlasMatch: number
  /** Overall opacity of the cosmic Earth canvas (stays 1 until lock-on & morph finish, then hands off seamlessly). */
  readonly introOpacity: number
  /** Opacity of the station scenery backdrop (0 throughout flight, breathes in strictly after lock-on). */
  readonly backdropOpacity: number
  /** Opacity of the city nodes & menu HUD chrome (breathes in strictly after lock-on). */
  readonly hudOpacity: number
  /** Earth silhouette diameter as fraction of min(width, height) at this distance. */
  readonly globeSpan: number
}

export function earthDistanceBounds(size: Size) {
  const w = Math.max(1, size.width)
  const h = Math.max(1, size.height)
  const tanHalfFov = Math.tan((INTRO_FOV_Y_DEG * 0.5) * DEG)
  const aspect = w / h

  // Start: full Earth fills ~56% of the smaller screen axis with deep starry cosmos all around.
  const tanMinHalf = tanHalfFov * Math.min(1, aspect)
  const startHalfAngle = Math.atan(0.56 * tanMinHalf)
  const startDistance = 1 / Math.sin(startHalfAngle)

  // End: match camera() vertical latitude span around TARGET_LAT_DEG.
  const mapScale = Math.min(w / 177000, h / 181000)
  const visibleLatRad = ((h / mapScale) / 11100) * DEG
  const halfLat = visibleLatRad * 0.5
  const endDistance = Math.cos(halfLat) + Math.sin(halfLat) / tanHalfFov

  return { startDistance, endDistance, tanHalfFov }
}

export function sampleEarthIntro(progress: number, size: Size): EarthPose {
  const u = clamp01(progress)
  const { startDistance, endDistance, tanHalfFov } = earthDistanceBounds(size)

  // Phase 1-2: Brisk west-to-east Earth rotation locking strictly onto Japan by u = 0.80.
  const spinT = clamp01(u / 0.80)
  const spinRemain = (1 - spinT) ** 3.1
  const camLonDeg = TARGET_LON_DEG + INTRO_SPIN_DEG * spinRemain

  // Glide latitude from full-hemisphere view (12°N) to Japan center (37.90°N) by u = 0.78.
  const latT = smoothstep(0.10, 0.78, u)
  const camLatDeg = INTRO_START_LAT_DEG + (TARGET_LAT_DEG - INTRO_START_LAT_DEG) * latT

  // Level Earth's axial tilt from 16° to exact north-up 0° by u = 0.74 (ahead of flatten completion).
  const tiltT = smoothstep(0.24, 0.74, u)
  const tiltDeg = INTRO_START_TILT_DEG * (1 - tiltT)

  // Hold near full-globe briefly, then dive logarithmically to exact endDistance by u = 0.82.
  const diveT = smoothstep(0.14, 0.82, u)
  const hStart = Math.max(0.05, startDistance - 1)
  const hEnd = Math.max(0.05, endDistance - 1)
  const hNow = Math.exp(Math.log(hStart) * (1 - diveT) + Math.log(hEnd) * diveT)
  const distance = 1 + hNow
  const zoomRatio = hNow / hEnd

  // Phase 3: Smoothly clear clouds, recede neighbouring continents into #071322 ocean,
  // converge Japan colors to exact atlas colors, and flatten sphere curvature to 0.000 px error
  // BEFORE introOpacity starts dropping at u = 0.85.
  const cloudOpacity = 1 - smoothstep(0.38, 0.64, u)
  const nonJapanFade = 1 - smoothstep(0.54, 0.81, u)
  const atlasMatch = smoothstep(0.56, 0.83, u)
  const flatness = smoothstep(0.62, 0.84, u)

  // Phase 4: Invisible handoff (u = 0.85..0.96) + gentle backdrop & HUD reveal (u = 0.85..1.00).
  const introOpacity = 1 - smoothstep(0.85, 0.96, u)
  const backdropOpacity = smoothstep(0.85, 1.0, u)
  const hudOpacity = smoothstep(0.85, 1.0, u)

  const aspect = Math.max(1, size.width) / Math.max(1, size.height)
  const tanMinHalf = tanHalfFov * Math.min(1, aspect)
  const globeSpan = distance > 1 ? Math.tan(Math.asin(1 / distance)) / tanMinHalf : 2

  return {
    progress: u,
    camLonRad: camLonDeg * DEG,
    camLatRad: camLatDeg * DEG,
    distance,
    zoomRatio,
    tiltRad: tiltDeg * DEG,
    tanHalfFov,
    flatness,
    cloudOpacity,
    nonJapanFade,
    atlasMatch,
    introOpacity,
    backdropOpacity,
    hudOpacity,
    globeSpan,
  }
}
