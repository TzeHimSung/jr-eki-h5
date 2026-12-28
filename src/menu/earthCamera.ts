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
export const INTRO_START_FOV_Y_DEG = 38
export const INTRO_END_FOV_Y_DEG = 14
export const INTRO_FOV_Y_DEG = INTRO_START_FOV_Y_DEG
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
  /** Exact landing camera distance for this viewport (anchors the static zero-deformation Japan chart). */
  readonly refDistance: number
  /** Visual angular span ratio ((distance - 1) * tanHalfFov) / endSpan; reaches 1.0 at landing. */
  readonly spanRatio: number
  /** Camera axial roll in radians (tilted in space, levels to north-up 0 ahead of final settle). */
  readonly tiltRad: number
  /** Vertical field-of-view half-tangent (smoothly narrows from wide space FOV to telephoto landing FOV). */
  readonly tanHalfFov: number
  /** Cloud visibility (1 in space, completely cleared well before Japan close-up). */
  readonly cloudOpacity: number
  /** Visibility of non-Japan continents (1 in space, smoothly fades into #071322 ocean on approach). */
  readonly nonJapanFade: number
  /** Color & style convergence onto the exact calm national atlas palette (0 = 3D lit Earth, 1 = exact atlas colors). */
  readonly atlasMatch: number
  /** Overall opacity of the cosmic Earth canvas (stays 1 until lock-on finishes, then hands off seamlessly). */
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
  const startTanHalfFov = Math.tan((INTRO_START_FOV_Y_DEG * 0.5) * DEG)
  const endTanHalfFov = Math.tan((INTRO_END_FOV_Y_DEG * 0.5) * DEG)
  const aspect = w / h

  // Start: full Earth fills ~56% of the smaller screen axis with deep starry cosmos all around.
  const tanMinHalf = startTanHalfFov * Math.min(1, aspect)
  const startHalfAngle = Math.atan(0.56 * tanMinHalf)
  const startDistance = 1 / Math.sin(startHalfAngle)

  // End: exact telephoto distance where (endDistance - 1) * endTanHalfFov === halfLatRad,
  // guaranteeing 0.000000 px alignment on a pure 3D sphere without any dynamic flatness morph.
  const mapScale = Math.min(w / 177000, h / 181000)
  const halfLatRad = ((h / mapScale) / 11100 * 0.5) * DEG
  const endDistance = 1 + halfLatRad / endTanHalfFov

  return {
    startDistance,
    endDistance,
    startTanHalfFov,
    endTanHalfFov,
    tanHalfFov: startTanHalfFov,
  }
}

export function sampleEarthIntro(progress: number, size: Size): EarthPose {
  const u = clamp01(progress)
  const { startDistance, endDistance, startTanHalfFov, endTanHalfFov } = earthDistanceBounds(size)

  // Phase 1-2: Brisk west-to-east Earth rotation locking strictly onto Japan by u = 0.76
  // so the final deceleration segment is a pure, rigid axis-aligned optical zoom settle.
  const spinT = clamp01(u / 0.76)
  const spinRemain = (1 - spinT) ** 3.1
  const camLonDeg = TARGET_LON_DEG + INTRO_SPIN_DEG * spinRemain

  // Glide latitude from full-hemisphere view (12°N) to Japan center (37.90°N) by u = 0.74.
  const latT = smoothstep(0.08, 0.74, u)
  const camLatDeg = INTRO_START_LAT_DEG + (TARGET_LAT_DEG - INTRO_START_LAT_DEG) * latT

  // Level Earth's axial tilt from 16° to exact north-up 0° by u = 0.66 (zero overshoot or late twist).
  const tiltT = smoothstep(0.18, 0.66, u)
  const tiltDeg = INTRO_START_TILT_DEG * (1 - tiltT)

  // Smooth telephoto optical zoom (38° -> 14°) paired with logarithmic angular-span dive
  // so both camera distance and visible magnification change monotonically without fisheye bulge.
  const fovT = smoothstep(0.16, 0.80, u)
  const tanHalfFov = Math.exp(Math.log(startTanHalfFov) * (1 - fovT) + Math.log(endTanHalfFov) * fovT)
  const diveT = smoothstep(0.12, 0.83, u)
  const spanStart = Math.max(0.05, (startDistance - 1) * startTanHalfFov)
  const spanEnd = Math.max(0.05, (endDistance - 1) * endTanHalfFov)
  const spanNow = Math.exp(Math.log(spanStart) * (1 - diveT) + Math.log(spanEnd) * diveT)
  const distance = 1 + spanNow / tanHalfFov
  const spanRatio = spanNow / spanEnd

  // Phase 3: Smoothly clear clouds, recede neighbouring continents into #071322 ocean,
  // and converge Japan colors to exact atlas colors BEFORE introOpacity starts dropping at u = 0.85.
  const cloudOpacity = 1 - smoothstep(0.38, 0.64, u)
  const nonJapanFade = 1 - smoothstep(0.54, 0.81, u)
  const atlasMatch = smoothstep(0.56, 0.83, u)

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
    refDistance: endDistance,
    spanRatio,
    tiltRad: tiltDeg * DEG,
    tanHalfFov,
    cloudOpacity,
    nonJapanFade,
    atlasMatch,
    introOpacity,
    backdropOpacity,
    hudOpacity,
    globeSpan,
  }
}
