import {
  INTRO_DURATION_MS,
  sampleEarthIntro,
  type EarthPose,
} from './earthCamera.ts'
import type { JapanOverlayPaths } from './atlas.ts'

const MAX_PIXELS = 8_500_000
const MAX_DIM = 4096
const SKIP_FADE_MS = 180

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
uniform vec2 uResolution;
uniform float uTime;
uniform float uCamLon;
uniform float uCamLat;
uniform float uDistance;
uniform float uTilt;
uniform float uTanHalfFov;
uniform float uCloudOpacity;
uniform float uJapanGlow;
uniform float uJapanReady;
uniform float uEarthReady;
uniform float uOpacity;

const float PI = 3.14159265359;
const float TWO_PI = 6.28318530718;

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
  float a = 0.52;
  for (int i = 0; i < 4; i++) {
    s += a * noise3(p);
    p = p * 2.04 + vec3(13.7, 7.3, 19.1);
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
  vec3 offset = (rnd - 0.5) * 0.62;
  float d = length(local - offset);
  float core = smoothstep(size, 0.0, d);
  float halo = exp(-d * (6.0 / max(size, 0.02))) * 0.35;
  float twinkle = 0.78 + 0.22 * sin(time * (2.6 + rnd.y * 5.0) + rnd.z * 62.8);
  float brightness = pow((rnd.x - density) / (1.0 - density), 1.6) * twinkle;
  // Realistic blackbody star tint: cool blue-white, crisp white, warm gold.
  vec3 tint = mix(vec3(0.68, 0.84, 1.0), vec3(1.0, 0.90, 0.74), rnd.y);
  return tint * (core * 1.35 + halo) * brightness;
}

vec3 sampleSpace(vec3 dir, float time) {
  // Subtle deep cosmic gradient + diagonal Milky Way galactic dust band.
  vec3 col = mix(vec3(0.008, 0.017, 0.042), vec3(0.020, 0.042, 0.088), clamp(dir.y * 0.5 + 0.5, 0.0, 1.0));
  vec3 galAxis = normalize(vec3(0.42, 0.76, -0.49));
  float galPlane = abs(dot(dir, galAxis));
  float band = exp(-galPlane * galPlane * 14.0);
  float dust = fbm(dir * 4.2 + vec3(1.5, -2.1, 0.7));
  col += vec3(0.065, 0.105, 0.195) * band * smoothstep(0.22, 0.80, dust);
  col += vec3(0.095, 0.135, 0.23) * exp(-galPlane * galPlane * 44.0) * dust * 0.65;

  // Three depth octaves of crisp stars across the celestial sphere.
  col += starLayer(dir, 95.0, 0.905, 0.15, time) * 1.15;
  col += starLayer(dir, 175.0, 0.928, 0.18, time) * 1.45;
  col += starLayer(dir, 295.0, 0.948, 0.21, time) * 0.85;
  return col;
}

void main() {
  float aspect = uResolution.x / max(uResolution.y, 1.0);

  // Camera positioned above (uCamLon, uCamLat) looking at Earth center.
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

  // Rotate starfield subtly in inertial frame (earth spins while stars drift gently with orbital parallax).
  float starYaw = uCamLon * 0.14;
  float cs = cos(starYaw), ss = sin(starYaw);
  vec3 starDir = vec3(rd.x * cs - rd.z * ss, rd.y, rd.x * ss + rd.z * cs);
  vec3 color = sampleSpace(starDir, uTime);

  // Sun positioned for 18:18 JST Dec 15 evening twilight across East Asia & bright daylight over Afro-Eurasia.
  float sunLon = 58.0 * (PI / 180.0);
  float sunLat = -16.0 * (PI / 180.0);
  vec3 sunDir = normalize(vec3(cos(sunLat) * sin(sunLon), sin(sunLat), cos(sunLat) * cos(sunLon)));

  // Analytic ray-sphere intersection (sphere centered at origin, radius = 1.0).
  float b = dot(camPos, rd);
  float c = dot(camPos, camPos) - 1.0;
  float disc = b * b - c;

  // Outer atmospheric Rayleigh scattering halo around Earth's silhouette.
  float tClosest = max(0.0, -b);
  float perpSq = max(0.0, dot(camPos, camPos) - tClosest * tClosest);
  float distToLimb = max(0.0, sqrt(perpSq) - 1.0);
  vec3 closestPt = normalize(camPos + rd * tClosest);
  float sunLimb = smoothstep(-0.35, 0.55, dot(closestPt, sunDir));
  float outerHalo = exp(-distToLimb * 15.5) * (0.42 + 0.72 * sunLimb)
                  + exp(-distToLimb * 4.8) * (0.10 + 0.18 * sunLimb);
  vec3 atmoColor = mix(vec3(0.14, 0.44, 0.88), vec3(0.38, 0.76, 1.0), sunLimb);
  color += atmoColor * outerHalo * smoothstep(1.18, 1.55, uDistance);

  if (disc > 0.0) {
    float tHit = -b - sqrt(disc);
    vec3 N = normalize(camPos + rd * tHit);
    vec3 V = -rd;
    float NdotV = max(0.0, dot(N, V));
    float NdotL = dot(N, sunDir);

    float lon = atan(N.x, N.z);
    float lat = asin(clamp(N.y, -1.0, 1.0));
    float u = lon / TWO_PI + 0.5;
    float v = 0.5 - lat / PI;

    vec3 earthData = uEarthReady > 0.5 ? texture(uEarth, vec2(u, v)).rgb : vec3(0.0);
    float land = earthData.r;
    float blurredLand = earthData.g;
    float cityLights = earthData.b;

    // Seamless high-res Japan vector blend inside [122..146°E, 24..46°N] from japan.bin.
    float lonDeg = lon * (180.0 / PI);
    float latDeg = lat * (180.0 / PI);
    float jpMask = 0.0;
    float jpCoast = 0.0;
    float jpJr = 0.0;
    float jpShinkansen = 0.0;
    if (uJapanReady > 0.5 && lonDeg >= 122.0 && lonDeg <= 146.0 && latDeg >= 24.0 && latDeg <= 46.0) {
      vec2 jUv = vec2((lonDeg - 122.0) / 24.0, (46.0 - latDeg) / 22.0);
      vec4 jp = texture(uJapan, jUv);
      float boxFade = smoothstep(0.0, 0.04, jUv.x) * smoothstep(1.0, 0.96, jUv.x)
                    * smoothstep(0.0, 0.04, jUv.y) * smoothstep(1.0, 0.96, jUv.y);
      float hdBlend = smoothstep(3.0, 1.75, uDistance) * boxFade;
      // Additively sharpen Japan without ever carving continental Asia (Korea/Russia/China) inside the box.
      land = max(land, jp.r * hdBlend);
      jpMask = jp.r * boxFade;
      jpCoast = jp.g * boxFade;
      jpJr = jp.b * boxFade;
      jpShinkansen = jp.a * boxFade;
    }

    // Coastal shelf & terrain variation.
    float shelf = clamp(blurredLand * (1.0 - land) * 1.9, 0.0, 1.0);
    float coastEdge = clamp(smoothstep(0.12, 0.50, land) * (1.0 - smoothstep(0.50, 0.88, land)) * 2.4, 0.0, 1.0);
    float relief = fbm(N * 9.5 + vec3(2.3, -1.7, 4.1));
    float absLat = abs(lat) / (PI * 0.5);
    float polarIce = smoothstep(0.72, 0.87, absLat + (relief - 0.5) * 0.08);

    // Day palette (luminous oceanic blues + natural-stylized continents) vs Night palette (matching #06101e/#142f48 menu atlas).
    vec3 dayOcean = mix(vec3(0.032, 0.125, 0.255), vec3(0.075, 0.275, 0.445), shelf);
    vec3 dayLand = mix(vec3(0.105, 0.245, 0.225), vec3(0.245, 0.305, 0.240), smoothstep(0.28, 0.72, relief));
    dayLand = mix(dayLand, vec3(0.38, 0.35, 0.27), smoothstep(0.12, 0.34, absLat) * (1.0 - smoothstep(0.36, 0.56, absLat)) * smoothstep(0.42, 0.75, relief) * 0.65);
    dayLand = mix(dayLand, vec3(0.72, 0.82, 0.90), polarIce * 0.85);
    vec3 daySurface = mix(dayOcean, dayLand, land);

    vec3 nightOcean = mix(vec3(0.024, 0.063, 0.118), vec3(0.039, 0.098, 0.169), shelf * 0.65);
    vec3 nightLand = mix(vec3(0.068, 0.155, 0.240), vec3(0.082, 0.192, 0.290), clamp(0.4 + relief * 0.5, 0.0, 1.0));
    vec3 nightSurface = mix(nightOcean, nightLand, land);

    // Day-night illumination with soft twilight wrap + golden sunset terminator scatter.
    float dayFactor = smoothstep(-0.18, 0.24, NdotL);
    float diffuse = 0.26 + 0.92 * max(0.0, NdotL);
    vec3 surface = mix(nightSurface, daySurface * diffuse, dayFactor);

    // Subtle specular sun glint on sunlit ocean.
    vec3 H = normalize(sunDir + V);
    float spec = pow(max(0.0, dot(N, H)), 42.0) * (1.0 - land) * smoothstep(-0.02, 0.25, NdotL);
    surface += vec3(0.55, 0.74, 0.94) * spec * 0.42;

    // Warm sunset amber tint right along the 18:18 JST terminator.
    float terminator = exp(-pow((NdotL + 0.02) * 7.5, 2.0));
    surface += vec3(0.42, 0.19, 0.06) * terminator * 0.38;

    // Crisp cartographic cyan shoreline highlight (matches #679fc9 on the national Japan map).
    float rimIntensity = mix(0.28, 0.78, uJapanGlow * jpMask + (1.0 - dayFactor) * 0.35);
    surface += vec3(0.38, 0.63, 0.82) * max(coastEdge * 0.55, jpCoast * 0.95) * rimIntensity;

    // Night-side global city lights (fade out gently on final dive so Japan's razor-sharp vector rails shine cleanly).
    float nightMask = 1.0 - smoothstep(-0.14, 0.12, NdotL);
    float lightFade = 1.0 - smoothstep(0.45, 0.90, uJapanGlow);
    vec3 cityGlow = mix(vec3(1.0, 0.74, 0.32), vec3(1.0, 0.90, 0.62), cityLights);
    surface += cityGlow * cityLights * (nightMask * 0.95 + 0.12) * lightFade;

    if (uJapanGlow > 0.01) {
      // Illuminate Japan's exact national rail network as the camera locks on.
      surface = mix(surface, vec3(0.080, 0.192, 0.290), jpMask * uJapanGlow * 0.62);
      surface += vec3(0.40, 0.63, 0.79) * jpCoast * uJapanGlow * 0.72;
      surface += vec3(0.35, 0.59, 0.68) * jpJr * uJapanGlow * 0.90;
      surface += vec3(1.00, 0.71, 0.51) * jpShinkansen * (0.45 + 0.90 * uJapanGlow);
    }

    // Subtle orbital lat/lon graticule that gently blends with the menu map aesthetic.
    float gridLon = abs(fract(lonDeg / 15.0 + 0.5) - 0.5) * 15.0;
    float gridLat = abs(fract(latDeg / 15.0 + 0.5) - 0.5) * 15.0;
    float graticule = (1.0 - smoothstep(0.0, 0.18, min(gridLon, gridLat))) * 0.075 * (1.0 - smoothstep(2.4, 1.5, uDistance));
    surface += vec3(0.57, 0.78, 1.0) * graticule;

    // Animated drifting multi-layer cloud deck (fades smoothly during final Japan dive).
    if (uCloudOpacity > 0.01) {
      float cloudDrift = uTime * 0.045;
      float cc = cos(cloudDrift), sc = sin(cloudDrift);
      vec3 cP = vec3(N.x * cc - N.z * sc, N.y, N.x * sc + N.z * cc);
      vec3 warp = vec3(fbm(cP * 2.8 + vec3(4.2)), fbm(cP * 2.8 + vec3(-3.1)), 0.0);
      float clouds = fbm(cP * 3.8 + warp * 0.95);
      float cloudMask = smoothstep(0.50, 0.80, clouds) * uCloudOpacity;
      vec3 cloudCol = mix(vec3(0.11, 0.18, 0.28), vec3(0.90, 0.95, 1.0) * (0.38 + 0.72 * max(0.0, NdotL)), dayFactor);
      cloudCol += vec3(0.45, 0.22, 0.09) * terminator * 0.35;
      surface = mix(surface, cloudCol, cloudMask * 0.72);
    }

    // Inner atmospheric Fresnel scatter rim.
    float fresnel = pow(1.0 - NdotV, 3.2);
    vec3 innerAtmo = mix(vec3(0.16, 0.48, 0.88), vec3(0.48, 0.82, 1.0), smoothstep(-0.25, 0.5, NdotL));
    surface += innerAtmo * fresnel * (0.48 + 0.65 * dayFactor) * smoothstep(1.16, 1.60, uDistance);

    // Smooth anti-aliased sphere limb blend against outer space/halo.
    float edgeAA = smoothstep(0.0, 0.012 * uDistance, sqrt(disc));
    color = mix(color, surface, edgeAA);
  }

  // Gentle vignette & tone polish (premultiplied alpha output for fast compositor blending).
  float vig = 1.0 - dot(vNdc * 0.42, vNdc * 0.42) * 0.22;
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

function createJapanTextureCanvas(data: JapanOverlayPaths) {
  const size = 1024
  const c = document.createElement('canvas')
  c.width = size
  c.height = size
  const ctx = c.getContext('2d')!
  ctx.clearRect(0, 0, size, size)
  const sx = size / 216000
  const sy = size / 244200
  ctx.setTransform(sx, 0, 0, sy, 0, 0)
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'

  // Pack channels: R = land fill, G = coastline stroke, B = JR lines, A = Shinkansen (drawn onto separate masks then merged).
  const landC = document.createElement('canvas')
  landC.width = size
  landC.height = size
  const lctx = landC.getContext('2d')!
  lctx.setTransform(sx, 0, 0, sy, 0, 0)
  lctx.lineCap = 'round'
  lctx.lineJoin = 'round'
  if (data.land) {
    const p = new Path2D(data.land)
    lctx.fillStyle = '#ff0000'
    lctx.fill(p)
    lctx.globalCompositeOperation = 'lighter'
    lctx.strokeStyle = '#00ff00'
    lctx.lineWidth = 2.0 / Math.min(sx, sy)
    lctx.stroke(p)
  }

  const railC = document.createElement('canvas')
  railC.width = size
  railC.height = size
  const rctx = railC.getContext('2d')!
  rctx.setTransform(sx, 0, 0, sy, 0, 0)
  rctx.lineCap = 'round'
  rctx.lineJoin = 'round'
  rctx.globalCompositeOperation = 'lighter'
  if (data.jr) {
    rctx.strokeStyle = '#0000ff'
    rctx.lineWidth = 1.6 / Math.min(sx, sy)
    rctx.stroke(new Path2D(data.jr))
  }
  if (data.shinkansen) {
    rctx.strokeStyle = '#ff0000'
    rctx.lineWidth = 3.2 / Math.min(sx, sy)
    rctx.stroke(new Path2D(data.shinkansen))
  }

  const landData = lctx.getImageData(0, 0, size, size).data
  const railData = rctx.getImageData(0, 0, size, size).data
  const out = ctx.createImageData(size, size)
  const dst = out.data
  for (let i = 0; i < dst.length; i += 4) {
    dst[i] = landData[i]        // R: land fill
    dst[i + 1] = landData[i + 1] // G: coastline rim
    dst[i + 2] = railData[i + 2] // B: JR lines
    dst[i + 3] = railData[i]     // A: Shinkansen lines
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.putImageData(out, 0, 0)
  landC.width = 0
  landC.height = 0
  railC.width = 0
  railC.height = 0
  return c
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
  let earthReady = false
  let japanReady = false
  let uniforms: Record<string, WebGLUniformLocation | null> = {}

  // Pre-seeded stars for Canvas 2D fallback (only used if WebGL 2 is unavailable).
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
    if (!active || !gl || !japanTex || japanReady) return
    const jpCanvas = createJapanTextureCanvas(data)
    gl.activeTexture(gl.TEXTURE1)
    gl.bindTexture(gl.TEXTURE_2D, japanTex)
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, jpCanvas)
    jpCanvas.width = 0
    jpCanvas.height = 0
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
        'uEarth', 'uJapan', 'uResolution', 'uTime', 'uCamLon', 'uCamLat',
        'uDistance', 'uTilt', 'uTanHalfFov', 'uCloudOpacity', 'uJapanGlow',
        'uJapanReady', 'uEarthReady', 'uOpacity',
      ]) {
        uniforms[name] = gl.getUniformLocation(program, name)
      }
      earthTex = makeTexture(0)
      japanTex = makeTexture(1)
      gl.uniform1i(uniforms.uEarth, 0)
      gl.uniform1i(uniforms.uJapan, 1)

      const img = new Image()
      img.decoding = 'async'
      img.onload = () => {
        if (!active || !gl || !earthTex) return
        gl.activeTexture(gl.TEXTURE0)
        gl.bindTexture(gl.TEXTURE_2D, earthTex)
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img)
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
      if (program) gl.deleteProgram(program)
      gl.getExtension('WEBGL_lose_context')?.loseContext()
    }
    canvas.width = 0
    canvas.height = 0
    canvas.remove()
    host.classList.remove('intro-active')
    host.style.removeProperty('--intro-hud')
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

  // Allow any user click, scroll, or keypress (including Tab focus) to skip cleanly without blocking the event.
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
    let done = rawProgress >= 1
    if (skipping) {
      const st = Math.min(1, (now - skipStart) / SKIP_FADE_MS)
      opacity = skipOpacity * (1 - st)
      hudOpacity = Math.max(hudOpacity, st)
      if (st >= 1) done = true
    }

    host.style.setProperty('--intro-hud', hudOpacity.toFixed(3))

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
      gl.uniform1f(uniforms.uTilt, pose.tiltRad)
      gl.uniform1f(uniforms.uTanHalfFov, pose.tanHalfFov)
      gl.uniform1f(uniforms.uCloudOpacity, pose.cloudOpacity)
      gl.uniform1f(uniforms.uJapanGlow, pose.japanGlow)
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

  // Paint frame 0 immediately so there is zero white/flat flash before the first rAF.
  frameStep(startTime)

  return {
    skip,
    abort() {
      teardown(false)
    },
    isActive: () => active,
  }
}
