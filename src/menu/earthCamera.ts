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
export const INTRO_DURATION_MS = 2450
export const INTRO_FOV_Y_DEG = 38
export const INTRO_SPIN_DEG = 305
export const INTRO_START_LAT_DEG = 10
export const INTRO_START_TILT_DEG = 16

export interface EarthPose {
  readonly progress: number
  /** Sub-camera longitude in radians (decreases over time so Earth spins realistically west-to-east). */
  readonly camLonRad: number
  /** Sub-camera latitude in radians. */
  readonly camLatRad: number
  /** Distance from Earth center in Earth radii (R = 1). */
  readonly distance: number
  /** Camera axial roll in radians (tilted in space, levels to north-up 0 over Japan). */
  readonly tiltRad: number
  /** Vertical field-of-view half-tangent. */
  readonly tanHalfFov: number
  /** Cloud visibility (1 in space, fades down during final dive so Japan stays crystal clear). */
  readonly cloudOpacity: number
  /** Japan vector/rail spotlight intensity (ramps up smoothly as camera locks onto Japan). */
  readonly japanGlow: number
  /** Overall opacity of the cosmic Earth canvas (1 during flight, cross-fades to 0 at landing). */
  readonly introOpacity: number
  /** Opacity of the menu HUD chrome revealed near landing. */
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

  // Fast initial west-to-east Earth rotation (~350 deg total) decelerating smoothly to lock on Japan.
  const spinT = clamp01(u / 0.88)
  const spinRemain = (1 - spinT) ** 3.2
  const camLonDeg = TARGET_LON_DEG + INTRO_SPIN_DEG * spinRemain

  // Glide latitude from full-hemisphere view (10°N) to Japan center (37.90°N).
  const latT = smoothstep(0.12, 0.85, u)
  const camLatDeg = INTRO_START_LAT_DEG + (TARGET_LAT_DEG - INTRO_START_LAT_DEG) * latT

  // Level Earth's axial tilt from cinematic 16° to exact north-up 0° before handoff.
  const tiltT = smoothstep(0.32, 0.86, u)
  const tiltDeg = INTRO_START_TILT_DEG * (1 - tiltT)

  // Hold near full-globe view briefly, then dive logarithmically (constant perceived zoom speed).
  const diveT = smoothstep(0.16, 0.86, u)
  const hStart = Math.max(0.05, startDistance - 1)
  const hEnd = Math.max(0.05, endDistance - 1)
  const distance = 1 + Math.exp(Math.log(hStart) * (1 - diveT) + Math.log(hEnd) * diveT)

  const cloudOpacity = 1 - smoothstep(0.58, 0.84, u) * 0.92
  const japanGlow = smoothstep(0.46, 0.82, u)
  const introOpacity = 1 - smoothstep(0.81, 1.0, u)
  const hudOpacity = smoothstep(0.83, 1.0, u)

  const aspect = Math.max(1, size.width) / Math.max(1, size.height)
  const tanMinHalf = tanHalfFov * Math.min(1, aspect)
  const globeSpan = distance > 1 ? Math.tan(Math.asin(1 / distance)) / tanMinHalf : 2

  return {
    progress: u,
    camLonRad: camLonDeg * DEG,
    camLatRad: camLatDeg * DEG,
    distance,
    tiltRad: tiltDeg * DEG,
    tanHalfFov,
    cloudOpacity,
    japanGlow,
    introOpacity,
    hudOpacity,
    globeSpan,
  }
}
