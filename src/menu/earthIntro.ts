import {
  INTRO_DURATION_MS,
  TARGET_LAT_DEG,
  TARGET_LON_DEG,
  sampleEarthIntro,
  type EarthPose,
} from './earthCamera.ts'
import type { JapanOverlayPaths } from './atlas.ts'

const MAX_PIXELS = 8_500_000
const MAX_DIM = 4096
const SKIP_FADE_MS = 220

const VERT_SRC = `#version 300 es
precision highp float;
const vec2 POS[3] = vec2[3](vec2(-1.0, -1.0), vec2(3.0, -1.0), vec2(-1.0, 3.0));
out vec2 vNdc;
void main() {
  vNdc = POS[gl_VertexID];
  gl_Position = vec4(vNdc, 0.0, 1.0);
}`

const FRAG_SRC = `#version 300 es
precision highp float;

in vec2 vNdc;
out vec4 fragColor;

uniform sampler2D uEarth;
uniform sampler2D uJapan;
uniform sampler2D uJapanAtlas;
uniform vec2 uResolution;
uniform vec2 uTargetDeg;
uniform float uTime;
uniform float uCamLon;
uniform float uCamLat;
uniform float uDistance;
uniform float uRefDistance;
uniform float uSpanRatio;
uniform float uTilt;
uniform float uTanHalfFov;
uniform float uCloudOpacity;
uniform float uNonJapanFade;
uniform float uAtlasMatch;
uniform float uJapanReady;
uniform float uEarthReady;
uniform float uOpacity;

const float PI = 3.14159265359;
const float TWO_PI = 6.28318530718;
const float RAD_TO_DEG = 180.0 / PI;
const float ATLAS_LON_PER_RAD = (11100.0 / 9000.0) * RAD_TO_DEG;
const float ATLAS_LAT_PER_RAD = RAD_TO_DEG;
const vec3 ATLAS_OCEAN = vec3(0.02745, 0.07451, 0.13333);
const vec3 ATLAS_COAST = vec3(0.404, 0.624, 0.788);

float hash31(vec3 p) {
  p = fract(p * 0.1031);
  p += dot(p, p.yzx + 33.33);
  return fract((p.x + p.y) * p.z);
}

vec3 hash33(vec3 p) {
  p = fract(p * vec3(0.1031, 0.1030, 0.0973));
  p += dot(p, p.yxz + 33.33);
  return fract((p.xxy + p.yxx) * p.zyx);
}

float noise3(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float n000 = hash31(i + vec3(0.0, 0.0, 0.0));
  float n100 = hash31(i + vec3(1.0, 0.0, 0.0));
  float n010 = hash31(i + vec3(0.0, 1.0, 0.0));
  float n110 = hash31(i + vec3(1.0, 1.0, 0.0));
  float n001 = hash31(i + vec3(0.0, 0.0, 1.0));
  float n101 = hash31(i + vec3(1.0, 0.0, 1.0));
  float n011 = hash31(i + vec3(0.0, 1.0, 1.0));
  float n111 = hash31(i + vec3(1.0, 1.0, 1.0));
  return mix(
    mix(mix(n000, n100, f.x), mix(n010, n110, f.x), f.y),
    mix(mix(n001, n101, f.x), mix(n011, n111, f.x), f.y),
    f.z
  );
}

float fbm(vec3 p) {
  float s = 0.0;
  float a = 0.50;
  for (int i = 0; i < 5; i++) {
    s += a * noise3(p);
    p = p * 2.06 + vec3(13.7, 7.3, 19.1);
    a *= 0.5;
  }
  return s;
}

vec3 starLayer(vec3 dir, float scale, float density, float size, float time) {
  vec3 p = dir * scale;
  vec3 cell = floor(p);
  vec3 local = fract(p) - 0.5;
  vec3 rnd = hash33(cell);
  if (rnd.x < density) return vec3(0.0);
  vec3 offset = (rnd - 0.5) * 0.64;
  float d = length(local - offset);
  float core = smoothstep(size, 0.0, d);
  float halo = exp(-d * (7.5 / max(size, 0.02))) * 0.28;
  float twinkle = 0.80 + 0.20 * sin(time * (2.4 + rnd.y * 4.5) + rnd.z * 62.8);
  float brightness = pow((rnd.x - density) / (1.0 - density), 1.55) * twinkle;
  vec3 tint = mix(vec3(0.70, 0.86, 1.0), vec3(1.0, 0.93, 0.80), rnd.y);
  return tint * (core * 1.35 + halo) * brightness;
}

vec3 sampleSpace(vec3 dir, float time) {
  vec3 col = mix(vec3(0.007, 0.015, 0.038), vec3(0.018, 0.038, 0.080), clamp(dir.y * 0.5 + 0.5, 0.0, 1.0));
  vec3 galAxis = normalize(vec3(0.42, 0.76, -0.49));
  float galPlane = abs(dot(dir, galAxis));
  float band = exp(-galPlane * galPlane * 15.0);
  float dust = fbm(dir * 3.8 + vec3(1.5, -2.1, 0.7));
  col += vec3(0.058, 0.095, 0.175) * band * smoothstep(0.24, 0.80, dust);
  col += vec3(0.082, 0.120, 0.205) * exp(-galPlane * galPlane * 44.0) * dust * 0.55;

  col += starLayer(dir, 100.0, 0.905, 0.13, time) * 1.15;
  col += starLayer(dir, 185.0, 0.928, 0.16, time) * 1.45;
  col += starLayer(dir, 320.0, 0.948, 0.19, time) * 0.85;
  return col;
}

void main() {
  float aspect = uResolution.x / max(uResolution.y, 1.0);

  vec3 camDir = vec3(
    cos(uCamLat) * sin(uCamLon),
    sin(uCamLat),
    cos(uCamLat) * cos(uCamLon)
  );
  vec3 camPos = camDir * uDistance;
  vec3 fwd = -camDir;
  vec3 right0 = normalize(cross(fwd, vec3(0.0, 1.0, 0.0)));
  vec3 up0 = cross(right0, fwd);
  float cTilt = cos(uTilt);
  float sTilt = sin(uTilt);
  vec3 right = right0 * cTilt + up0 * sTilt;
  vec3 up = -right0 * sTilt + up0 * cTilt;

  vec3 rd = normalize(fwd + right * (vNdc.x * aspect * uTanHalfFov) + up * (vNdc.y * uTanHalfFov));

  // Inertial starfield with gentle orbital parallax.
  float starYaw = uCamLon * 0.14;
  float cs = cos(starYaw), ss = sin(starYaw);
  vec3 starDir = vec3(rd.x * cs - rd.z * ss, rd.y, rd.x * ss + rd.z * cs);
  vec3 color = mix(sampleSpace(starDir, uTime), ATLAS_OCEAN, uAtlasMatch);

  // Clean sunlit hemisphere centered over Afro-Eurasia/Indian Ocean (64°E, 10°N) so the opening
  // full-globe spin showcases vibrant blue oceans, continents and crisp white clouds.
  float sunLon = 64.0 * (PI / 180.0);
  float sunLat = 10.0 * (PI / 180.0);
  vec3 sunDir = normalize(vec3(cos(sunLat) * sin(sunLon), sin(sunLat), cos(sunLat) * cos(sunLon)));

  // Analytic ray-sphere intersection (radius = 1.0).
  float b = dot(camPos, rd);
  float c = dot(camPos, camPos) - 1.0;
  float disc = b * b - c;

  // Crisp cyan-blue outer atmospheric halo (fades cleanly via spanRatio as camera enters atmosphere).
  float atmoFade = smoothstep(1.35, 2.8, uSpanRatio) * (1.0 - uAtlasMatch);
  float tClosest = max(0.0, -b);
  float perpSq = max(0.0, dot(camPos, camPos) - tClosest * tClosest);
  float distToLimb = max(0.0, sqrt(perpSq) - 1.0);
  vec3 closestPt = normalize(camPos + rd * tClosest);
  float sunLimb = smoothstep(-0.35, 0.55, dot(closestPt, sunDir));
  float outerHalo = exp(-distToLimb * 16.0) * (0.45 + 0.70 * sunLimb)
                  + exp(-distToLimb * 5.0) * (0.10 + 0.18 * sunLimb);
  vec3 atmoColor = mix(vec3(0.16, 0.48, 0.90), vec3(0.42, 0.80, 1.0), sunLimb);
  color += atmoColor * outerHalo * atmoFade;

  if (disc > 0.0) {
    float tHit = -b - sqrt(disc);
    vec3 N = normalize(camPos + rd * tHit);
    vec3 V = -rd;
    float NdotV = max(0.0, dot(N, V));
    float NdotL = dot(N, sunDir);
    float edgeAA = smoothstep(0.0, 0.011 * uDistance, sqrt(disc));

    float sLonDeg = atan(N.x, N.z) * RAD_TO_DEG;
    float sLatDeg = asin(clamp(N.y, -1.0, 1.0)) * RAD_TO_DEG;

    // Static landing-exact perspective-tangent chart around Japan (zero time-varying flatness morph):
    // eliminates spherical cos(lat) Hokkaido narrowing & parallel arching and lands at 0.000000 px.
    float lon0 = uTargetDeg.x * (PI / 180.0);
    float lat0 = uTargetDeg.y * (PI / 180.0);
    vec3 C = vec3(cos(lat0) * sin(lon0), sin(lat0), cos(lat0) * cos(lon0));
    vec3 E = vec3(cos(lon0), 0.0, -sin(lon0));
    vec3 U = vec3(-sin(lat0) * sin(lon0), cos(lat0), -sin(lat0) * cos(lon0));
    float tz = dot(N, C);
    float wChart = smoothstep(0.90, 0.968, tz);
    float lonDeg = sLonDeg;
    float latDeg = sLatDeg;
    if (wChart > 0.0001) {
      float kRef = (uRefDistance - 1.0) / max(0.25, uRefDistance - tz);
      float jLonDeg = uTargetDeg.x + (dot(N, E) * kRef) * ATLAS_LON_PER_RAD;
      float jLatDeg = uTargetDeg.y + (dot(N, U) * kRef) * ATLAS_LAT_PER_RAD;
      float dLon = mod(jLonDeg - sLonDeg + 540.0, 360.0) - 180.0;
      lonDeg = sLonDeg + dLon * wChart;
      latDeg = mix(sLatDeg, jLatDeg, wChart);
    }

    float u = fract((lonDeg + 180.0) / 360.0);
    float uShift = fract(lonDeg / 360.0);
    float v = clamp((90.0 - latDeg) / 180.0, 0.0, 1.0);
    vec2 duDx = vec2(abs(dFdx(u)) < abs(dFdx(uShift)) ? dFdx(u) : dFdx(uShift), dFdx(v));
    vec2 duDy = vec2(abs(dFdy(u)) < abs(dFdy(uShift)) ? dFdy(u) : dFdy(uShift), dFdy(v));
    vec3 earthData = uEarthReady > 0.5 ? textureGrad(uEarth, vec2(u, v), duDx, duDy).rgb : vec3(0.0);
    float globalLand = earthData.r;
    float shelfField = earthData.g;
    float interiorDepth = earthData.b;

    // Sample opaque GPU-uploaded Japan mask & exact 1:1 national atlas inside [122..146°E, 24..46°N].
    float jpMask = 0.0;
    float jpCoast = 0.0;
    vec3 jpAtlas = ATLAS_OCEAN;
    if (uJapanReady > 0.5 && lonDeg >= 122.0 && lonDeg <= 146.0 && latDeg >= 24.0 && latDeg <= 46.0) {
      vec2 jUv = vec2((lonDeg - 122.0) / 24.0, (46.0 - latDeg) / 22.0);
      vec2 jp = texture(uJapan, jUv).rg;
      float boxFade = smoothstep(0.0, 0.004, jUv.x) * smoothstep(1.0, 0.996, jUv.x)
                    * smoothstep(0.0, 0.004, jUv.y) * smoothstep(1.0, 0.996, jUv.y);
      jpMask = jp.r * boxFade;
      jpCoast = jp.g * boxFade;
      jpAtlas = mix(ATLAS_OCEAN, texture(uJapanAtlas, jUv).rgb, boxFade);
    }

    // Smoothly dim non-Japan continents (Korea, China, Russia) into ocean during descent,
    // while keeping Japan sharp and intact at full visibility.
    float land = max(globalLand * uNonJapanFade, jpMask);
    float shelf = clamp(shelfField * (1.0 - globalLand) * 1.9, 0.0, 1.0) * uNonJapanFade;
    float coastEdge = clamp(smoothstep(0.14, 0.50, globalLand) * (1.0 - smoothstep(0.50, 0.86, globalLand)) * 2.2, 0.0, 1.0) * uNonJapanFade;

    float relief = fbm(N * 8.5 + vec3(2.3, -1.7, 4.1));
    float absLat = abs(latDeg) / 90.0;
    float polarIce = smoothstep(0.73, 0.87, absLat + (relief - 0.5) * 0.08);

    // Unified deep-navy cartographic Earth palette harmonizing with the landed Japan blueprint atlas
    // (204°–214° sapphire ocean & steel-slate continents; zero green/brown hue jump, zero city lights).
    vec3 dayOcean = mix(vec3(0.042, 0.120, 0.222), vec3(0.082, 0.232, 0.378), shelf);
    vec3 dayLand = mix(vec3(0.118, 0.275, 0.408), vec3(0.184, 0.360, 0.496), smoothstep(0.24, 0.76, relief));
    dayLand = mix(dayLand, vec3(0.232, 0.378, 0.492), smoothstep(0.14, 0.34, absLat) * (1.0 - smoothstep(0.38, 0.58, absLat)) * smoothstep(0.40, 0.74, relief) * 0.48);
    dayLand = mix(dayLand, vec3(0.092, 0.218, 0.336), interiorDepth * 0.24);
    dayLand = mix(dayLand, vec3(0.54, 0.72, 0.87), polarIce * 0.55);
    vec3 daySurface = mix(dayOcean, dayLand, land);

    // Serene twilight/night palette harmonizing directly with the menu atlas (no artificial lights).
    vec3 nightOcean = mix(ATLAS_OCEAN, vec3(0.042, 0.112, 0.195), shelf * 0.45);
    vec3 nightLand = mix(vec3(0.068, 0.166, 0.258), vec3(0.092, 0.214, 0.322), clamp(0.35 + relief * 0.45, 0.0, 1.0));
    vec3 nightSurface = mix(nightOcean, nightLand, land);

    float dayFactor = smoothstep(-0.18, 0.26, NdotL);
    float diffuse = 0.30 + 0.92 * max(0.0, NdotL);
    vec3 surface = mix(nightSurface, daySurface * diffuse, dayFactor);

    // Clean sunlit specular glint on open oceans.
    vec3 H = normalize(sunDir + V);
    float spec = pow(max(0.0, dot(N, H)), 48.0) * (1.0 - land) * smoothstep(0.0, 0.28, NdotL) * (1.0 - uAtlasMatch);
    surface += vec3(0.50, 0.76, 0.98) * spec * 0.36;

    // Subtle cool twilight scatter along the terminator (no brown rust band).
    float terminator = exp(-pow((NdotL + 0.02) * 7.0, 2.0)) * (1.0 - uAtlasMatch);
    surface += vec3(0.08, 0.18, 0.34) * terminator * 0.30;

    // Crisp cartographic coastline accent matching the landed atlas #679fc9 rim.
    surface = mix(surface, ATLAS_COAST, max(coastEdge * 0.56, jpCoast * 0.80) * (0.42 + 0.58 * uAtlasMatch));

    // Delicate orbital lat/lon graticule in space (uses true spherical coordinates so meridians never bend).
    float gridLon = abs(fract(sLonDeg / 15.0 + 0.5) - 0.5) * 15.0;
    float gridLat = abs(fract(sLatDeg / 15.0 + 0.5) - 0.5) * 15.0;
    float graticule = (1.0 - smoothstep(0.0, 0.16, min(gridLon, gridLat))) * 0.065 * smoothstep(2.0, 4.5, uSpanRatio);
    surface += vec3(0.57, 0.78, 1.0) * graticule;

    // Delicate cool-tinted translucent cloud deck (clears completely by u = 0.64 well before Japan close-up).
    if (uCloudOpacity > 0.005) {
      float cloudDrift = uTime * 0.05;
      float cc = cos(cloudDrift), sc = sin(cloudDrift);
      vec3 cP = vec3(N.x * cc - N.z * sc, N.y, N.x * sc + N.z * cc);
      vec3 swirl = vec3(fbm(cP * 3.0 + vec3(4.2, -1.3, 2.1)), fbm(cP * 3.0 + vec3(-3.1, 2.4, -1.7)), 0.0);
      float clouds = fbm(cP * vec3(3.4, 5.8, 3.4) + swirl * 1.05);
      float cloudMask = smoothstep(0.50, 0.76, clouds) * uCloudOpacity;
      vec3 cloudCol = mix(vec3(0.09, 0.17, 0.28), vec3(0.78, 0.89, 0.98) * (0.45 + 0.65 * max(0.0, NdotL)), dayFactor);
      surface = mix(surface, cloudCol, cloudMask * 0.52);
    }

    // Inner Rayleigh atmospheric rim on the 3D sphere.
    float fresnel = pow(1.0 - NdotV, 3.1);
    vec3 innerAtmo = mix(vec3(0.18, 0.52, 0.92), vec3(0.52, 0.86, 1.0), smoothstep(-0.25, 0.5, NdotL));
    surface += innerAtmo * fresnel * (0.44 + 0.68 * dayFactor) * atmoFade;

    // Exact calm national atlas appearance (zero glow/lights; identical Canvas 2D render to atlas.ts).
    if (uAtlasMatch > 0.001) {
      surface = mix(surface, jpAtlas, uAtlasMatch);
    }

    color = mix(color, surface, edgeAA);
  }

  // Subtle cosmic edge vignette that smoothly levels to 1.0 before landing so edges never shift.
  float vig = mix(1.0 - dot(vNdc * 0.42, vNdc * 0.42) * 0.20, 1.0, uAtlasMatch);
  color *= vig;
  fragColor = vec4(color * uOpacity, uOpacity);
}`

function compileShader(gl: WebGL2RenderingContext, type: number, src: string) {
  const shader = gl.createShader(type)
  if (!shader) return null
  gl.shaderSource(shader, src)
  gl.compileShader(shader)
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    console.warn('Earth intro shader error:', gl.getShaderInfoLog(shader))
    gl.deleteShader(shader)
    return null
  }
  return shader
}

function createJapanTextures(data: JapanOverlayPaths, mapScale: number, dpr: number) {
  const pxToAtlas = 1 / Math.max(1e-4, mapScale)
  const landPath = data.land ? new Path2D(data.land) : null

  // Opaque RGB mask (alpha = 1 everywhere so WebGL upload never premultiplies R/G away).
  const maskW = 1024
  const maskH = Math.round(maskW * (244200 / 216000))
  const maskCanvas = document.createElement('canvas')
  maskCanvas.width = maskW
  maskCanvas.height = maskH
  const mctx = maskCanvas.getContext('2d')!
  mctx.fillStyle = '#000000'
  mctx.fillRect(0, 0, maskW, maskH)
  if (landPath) {
    mctx.setTransform(maskW / 216000, 0, 0, maskH / 244200, 0, 0)
    mctx.lineCap = 'round'
    mctx.lineJoin = 'round'
    mctx.fillStyle = '#ff0000'
    mctx.fill(landPath)
    mctx.globalCompositeOperation = 'lighter'
    mctx.strokeStyle = '#00ff00'
    mctx.lineWidth = 1.15 * pxToAtlas
    mctx.stroke(landPath)
  }

  // Exact 1:1 physical-pixel national atlas render matching atlas.ts NATIONAL_STYLES over #071322 ocean.
  const atlasW = Math.min(3072, Math.max(1024, Math.round(216000 * mapScale * dpr)))
  const atlasH = Math.round(atlasW * (244200 / 216000))
  const atlasCanvas = document.createElement('canvas')
  atlasCanvas.width = atlasW
  atlasCanvas.height = atlasH
  const actx = atlasCanvas.getContext('2d')!
  actx.fillStyle = '#071322'
  actx.fillRect(0, 0, atlasW, atlasH)
  actx.setTransform(atlasW / 216000, 0, 0, atlasH / 244200, 0, 0)
  actx.lineCap = 'round'
  actx.lineJoin = 'round'
  if (landPath) {
    actx.fillStyle = '#14314adb'
    actx.fill(landPath)
    actx.strokeStyle = '#679fc9'
    actx.lineWidth = 1.15 * pxToAtlas
    actx.stroke(landPath)
  }
  if (data.jr) {
    actx.strokeStyle = '#5896ad'
    actx.lineWidth = 0.9 * pxToAtlas
    actx.stroke(new Path2D(data.jr))
  }
  if (data.shinkansen) {
    actx.strokeStyle = '#ffb681'
    actx.lineWidth = 2.2 * pxToAtlas
    actx.stroke(new Path2D(data.shinkansen))
  }

  return { maskCanvas, atlasCanvas }
}

interface EarthIntroOptions {
  host: HTMLElement
  getJapanPaths: () => JapanOverlayPaths | undefined
  onJapanReady: (cb: (data: JapanOverlayPaths) => void) => () => void
  onFinish: () => void
}

export interface EarthIntroHandle {
  skip: () => void
  abort: () => void
  isActive: () => boolean
}

export function playEarthIntro(options: EarthIntroOptions): EarthIntroHandle {
  const { host, getJapanPaths, onJapanReady, onFinish } = options
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
  if (reducedMotion.matches) {
    onFinish()
    return { skip() {}, abort() {}, isActive: () => false }
  }

  const canvas = document.createElement('canvas')
  canvas.id = 'earth-intro'
  canvas.className = 'earth-intro'
  canvas.setAttribute('aria-hidden', 'true')
  host.classList.add('intro-active')
  host.style.setProperty('--intro-hud', '0')
  host.style.setProperty('--intro-backdrop', '0')
  host.append(canvas)

  let active = true
  let raf = 0
  let skipping = false
  let skipStart = 0
  let skipOpacity = 1
  const startTime = performance.now()
  let lastPose: EarthPose = sampleEarthIntro(0, host.getBoundingClientRect())

  const gl = canvas.getContext('webgl2', { alpha: true, antialias: false, depth: false, stencil: false, premultipliedAlpha: true })
  const ctx2d = gl ? null : canvas.getContext('2d')

  let program: WebGLProgram | null = null
  let earthTex: WebGLTexture | null = null
  let japanTex: WebGLTexture | null = null
  let japanAtlasTex: WebGLTexture | null = null
  let earthReady = false
  let japanReady = false
  let uniforms: Record<string, WebGLUniformLocation | null> = {}

  const fallbackStars = ctx2d
    ? Array.from({ length: 260 }, (_, i) => {
        const s = Math.sin(i * 12.9898) * 43758.5453
        const x = s - Math.floor(s)
        const t = Math.sin((i + 71) * 78.233) * 43758.5453
        const y = t - Math.floor(t)
        const r = 0.6 + ((i * 17) % 10) * 0.14
        return { x, y, r, a: 0.35 + ((i * 29) % 10) * 0.065 }
      })
    : []

  function syncSize() {
    const rect = host.getBoundingClientRect()
    const w = Math.max(1, rect.width)
    const h = Math.max(1, rect.height)
    const rawDpr = Math.min(window.devicePixelRatio || 1, 2)
    const dpr = Math.max(0.5, Math.min(rawDpr, Math.sqrt(MAX_PIXELS / (w * h)), MAX_DIM / Math.max(w, h)))
    const cw = Math.max(1, Math.round(w * dpr))
    const ch = Math.max(1, Math.round(h * dpr))
    if (canvas.width !== cw || canvas.height !== ch) {
      canvas.width = cw
      canvas.height = ch
    }
    return { w, h, cw, ch }
  }

  function makeTexture(unit: number) {
    if (!gl) return null
    const tex = gl.createTexture()
    gl.activeTexture(gl.TEXTURE0 + unit)
    gl.bindTexture(gl.TEXTURE_2D, tex)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, unit === 0 ? gl.REPEAT : gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 0]))
    return tex
  }

  function uploadJapan(data: JapanOverlayPaths) {
    if (!active || !gl || !japanTex || !japanAtlasTex || japanReady) return
    const { w, h, cw } = syncSize()
    const dpr = cw / w
    const mapScale = Math.min(w / 177000, h / 181000)
    const { maskCanvas, atlasCanvas } = createJapanTextures(data, mapScale, dpr)
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)

    gl.activeTexture(gl.TEXTURE1)
    gl.bindTexture(gl.TEXTURE_2D, japanTex)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, maskCanvas)
    gl.generateMipmap(gl.TEXTURE_2D)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)

    gl.activeTexture(gl.TEXTURE2)
    gl.bindTexture(gl.TEXTURE_2D, japanAtlasTex)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlasCanvas)
    gl.generateMipmap(gl.TEXTURE_2D)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)

    maskCanvas.width = 0
    maskCanvas.height = 0
    atlasCanvas.width = 0
    atlasCanvas.height = 0
    japanReady = true
  }

  if (gl) {
    const vs = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC)
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC)
    if (vs && fs) {
      program = gl.createProgram()
      if (program) {
        gl.attachShader(program, vs)
        gl.attachShader(program, fs)
        gl.linkProgram(program)
        if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
          console.warn('Earth intro program link error:', gl.getProgramInfoLog(program))
          gl.deleteProgram(program)
          program = null
        }
      }
      gl.deleteShader(vs)
      gl.deleteShader(fs)
    }
    if (program) {
      gl.useProgram(program)
      for (const name of [
        'uEarth', 'uJapan', 'uJapanAtlas', 'uResolution', 'uTargetDeg', 'uTime', 'uCamLon', 'uCamLat',
        'uDistance', 'uRefDistance', 'uSpanRatio', 'uTilt', 'uTanHalfFov', 'uCloudOpacity',
        'uNonJapanFade', 'uAtlasMatch', 'uJapanReady', 'uEarthReady', 'uOpacity',
      ]) {
        uniforms[name] = gl.getUniformLocation(program, name)
      }
      earthTex = makeTexture(0)
      japanTex = makeTexture(1)
      japanAtlasTex = makeTexture(2)
      gl.uniform1i(uniforms.uEarth, 0)
      gl.uniform1i(uniforms.uJapan, 1)
      gl.uniform1i(uniforms.uJapanAtlas, 2)
      gl.uniform2f(uniforms.uTargetDeg, TARGET_LON_DEG, TARGET_LAT_DEG)

      const img = new Image()
      img.decoding = 'async'
      img.onload = () => {
        if (!active || !gl || !earthTex) return
        gl.activeTexture(gl.TEXTURE0)
        gl.bindTexture(gl.TEXTURE_2D, earthTex)
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img)
        gl.generateMipmap(gl.TEXTURE_2D)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
        earthReady = true
      }
      img.src = './shared/maps/earth.png'
    }
  }

  const existingJapan = getJapanPaths()
  if (existingJapan) uploadJapan(existingJapan)
  const unsubscribeJapan = onJapanReady(uploadJapan)

  function teardown(notifyFinish: boolean) {
    if (!active) return
    active = false
    if (raf) {
      cancelAnimationFrame(raf)
      raf = 0
    }
    unsubscribeJapan()
    window.removeEventListener('pointerdown', onInteract, true)
    window.removeEventListener('wheel', onInteract, true)
    window.removeEventListener('keydown', onInteract, true)
    if (gl) {
      if (earthTex) gl.deleteTexture(earthTex)
      if (japanTex) gl.deleteTexture(japanTex)
      if (japanAtlasTex) gl.deleteTexture(japanAtlasTex)
      if (program) gl.deleteProgram(program)
      gl.getExtension('WEBGL_lose_context')?.loseContext()
    }
    canvas.width = 0
    canvas.height = 0
    canvas.remove()
    host.classList.remove('intro-active')
    host.style.removeProperty('--intro-hud')
    host.style.removeProperty('--intro-backdrop')
    if (notifyFinish) onFinish()
  }

  function skip() {
    if (!active || skipping) return
    skipping = true
    skipStart = performance.now()
    skipOpacity = lastPose.introOpacity
  }

  function onInteract() {
    skip()
  }

  window.addEventListener('pointerdown', onInteract, { capture: true, passive: true })
  window.addEventListener('wheel', onInteract, { capture: true, passive: true })
  window.addEventListener('keydown', onInteract, { capture: true, passive: true })

  function drawFallback(pose: EarthPose, cw: number, ch: number, opacity: number) {
    if (!ctx2d) return
    ctx2d.clearRect(0, 0, cw, ch)
    ctx2d.globalAlpha = opacity
    const bg = ctx2d.createRadialGradient(cw * 0.5, ch * 0.5, 10, cw * 0.5, ch * 0.5, Math.max(cw, ch) * 0.72)
    bg.addColorStop(0, '#0a1830')
    bg.addColorStop(1, '#02050d')
    ctx2d.fillStyle = bg
    ctx2d.fillRect(0, 0, cw, ch)
    ctx2d.fillStyle = '#dceaff'
    for (let i = 0; i < fallbackStars.length; i++) {
      const s = fallbackStars[i]
      ctx2d.globalAlpha = opacity * s.a
      ctx2d.beginPath()
      ctx2d.arc(((s.x + pose.progress * 0.04) % 1) * cw, s.y * ch, s.r, 0, Math.PI * 2)
      ctx2d.fill()
    }
    const r = Math.min(cw, ch) * 0.5 * Math.min(2.2, pose.globeSpan)
    ctx2d.globalAlpha = opacity
    const halo = ctx2d.createRadialGradient(cw / 2, ch / 2, r * 0.85, cw / 2, ch / 2, r * 1.24)
    halo.addColorStop(0, 'rgba(72, 168, 255, 0.55)')
    halo.addColorStop(1, 'rgba(10, 25, 43, 0)')
    ctx2d.fillStyle = halo
    ctx2d.beginPath()
    ctx2d.arc(cw / 2, ch / 2, r * 1.24, 0, Math.PI * 2)
    ctx2d.fill()
    const globe = ctx2d.createRadialGradient(cw / 2 - r * 0.3, ch / 2 - r * 0.25, r * 0.1, cw / 2, ch / 2, r)
    globe.addColorStop(0, '#1e5078')
    globe.addColorStop(0.65, '#0b223b')
    globe.addColorStop(1, '#05101f')
    ctx2d.fillStyle = globe
    ctx2d.beginPath()
    ctx2d.arc(cw / 2, ch / 2, r, 0, Math.PI * 2)
    ctx2d.fill()
    ctx2d.globalAlpha = 1
  }

  function frameStep(now: number) {
    if (!active) return
    const { w, h, cw, ch } = syncSize()
    const rawProgress = (now - startTime) / INTRO_DURATION_MS
    const pose = sampleEarthIntro(rawProgress, { width: w, height: h })
    lastPose = pose

    let opacity = pose.introOpacity
    let hudOpacity = pose.hudOpacity
    let backdropOpacity = pose.backdropOpacity
    let done = rawProgress >= 1
    if (skipping) {
      const st = Math.min(1, (now - skipStart) / SKIP_FADE_MS)
      const ease = st * st * (3 - 2 * st)
      opacity = skipOpacity * (1 - ease)
      hudOpacity = Math.max(hudOpacity, ease)
      backdropOpacity = Math.max(backdropOpacity, ease)
      if (st >= 1) done = true
    }

    host.style.setProperty('--intro-hud', hudOpacity.toFixed(3))
    host.style.setProperty('--intro-backdrop', backdropOpacity.toFixed(3))

    if (gl && program) {
      gl.viewport(0, 0, cw, ch)
      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.useProgram(program)
      gl.uniform2f(uniforms.uResolution, cw, ch)
      gl.uniform1f(uniforms.uTime, (now - startTime) * 0.001)
      gl.uniform1f(uniforms.uCamLon, pose.camLonRad)
      gl.uniform1f(uniforms.uCamLat, pose.camLatRad)
      gl.uniform1f(uniforms.uDistance, pose.distance)
      gl.uniform1f(uniforms.uRefDistance, pose.refDistance)
      gl.uniform1f(uniforms.uSpanRatio, pose.spanRatio)
      gl.uniform1f(uniforms.uTilt, pose.tiltRad)
      gl.uniform1f(uniforms.uTanHalfFov, pose.tanHalfFov)
      gl.uniform1f(uniforms.uCloudOpacity, pose.cloudOpacity)
      gl.uniform1f(uniforms.uNonJapanFade, pose.nonJapanFade)
      gl.uniform1f(uniforms.uAtlasMatch, pose.atlasMatch)
      gl.uniform1f(uniforms.uJapanReady, japanReady ? 1 : 0)
      gl.uniform1f(uniforms.uEarthReady, earthReady ? 1 : 0)
      gl.uniform1f(uniforms.uOpacity, opacity)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    } else if (ctx2d) {
      drawFallback(pose, cw, ch, opacity)
    } else {
      done = true
    }

    if (done) teardown(true)
    else raf = requestAnimationFrame(frameStep)
  }

  frameStep(startTime)

  return {
    skip,
    abort() {
      teardown(false)
    },
    isActive: () => active,
  }
}
