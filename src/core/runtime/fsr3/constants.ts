// AMD FidelityFX Super Resolution 3.1 Upscaler — WGSL port constants & LUTs.
// Derived from GPUOpen FidelityFX-SDK (ffx_fsr3upscaler), MIT License.

export const FSR3_LANCZOS_LUT_SIZE = 128

// Reference table for callers comparing kernels. The GPU evaluates a polynomial.
// Exact Lanczos-2 window: sinc(x) * sinc(x / 2) for x in [0, 2].
// Stored in RGBA16F (r = exact Lanczos-2, g = positive-clamped lobe weight).
export function buildLanczos2Lut() {
  const data = new Float32Array(FSR3_LANCZOS_LUT_SIZE * 4)
  for (let i = 0; i < FSR3_LANCZOS_LUT_SIZE; i++) {
    const x = (2.0 * i) / (FSR3_LANCZOS_LUT_SIZE - 1)
    let w = 1.0
    if (x > 1e-5) {
      const pix = Math.PI * x
      const sinc1 = Math.sin(pix) / pix
      const sinc2 = Math.sin(pix * 0.5) / (pix * 0.5)
      w = sinc1 * sinc2
    }
    if (x >= 2.0) w = 0.0
    data[i * 4] = w
    data[i * 4 + 1] = Math.max(0.0, w)
    data[i * 4 + 2] = 0.0
    data[i * 4 + 3] = 1.0
  }
  return data
}

// Convert JS Float32Array to IEEE-754 float16 Uint16Array for rgba16float upload.
export function float32ToFloat16(src: Float32Array) {
  const out = new Uint16Array(src.length)
  const buf = new ArrayBuffer(4)
  const f32 = new Float32Array(buf)
  const u32 = new Uint32Array(buf)
  for (let i = 0; i < src.length; i++) {
    f32[0] = src[i]
    const x = u32[0]
    const sign = (x >>> 16) & 0x8000
    const exp = ((x >>> 23) & 0xff) - 127 + 15
    const mant = x & 0x7fffff
    if (exp <= 0) {
      out[i] = sign
    } else if (exp >= 31) {
      out[i] = sign | 0x7c00
    } else {
      out[i] = sign | (exp << 10) | ((mant + 0x1000) >>> 13)
    }
  }
  return out
}

// 48 words in a 256-byte uniform allocation:
// [0..15]  reprojection : mat4x4f  (prevVP * currInvVP, unjittered)
// [16..19] sizes        : vec4f    (renderW, renderH, displayW, displayH)
// [20..23] invSizes     : vec4f    (1/renderW, 1/renderH, 1/displayW, 1/displayH)
// [24..27] jitterAndCfg : vec4f    (jitterX, jitterY, resetFlag, reversedDepthFlag)
// [28..31] timingAndExp : vec4f    (deltaTimeSec, preExposure, sharpness, toneMappingExposure)
// [32..35] cameraPlanes : vec4f    (nearPlane, farPlane, upscaleRatioX, upscaleRatioY)
// [36..39] tileInfo     : vec4f    (layoutKind: 0=vert/1=horiz/2=split, tileW, tileH, frameIndex)
// [40..43] lumaParams        : vec4f    (mipCount, reactiveScale, transparencyScale, debugMode)
// [44..46] prevJitterAndCfg  : vec3f    (prevJitterX, prevJitterY, cameraMovedFlag)
// [47]     hasDynamicVelocity: u32      (velocity and depth were rendered this frame)
export const FSR3_UNIFORM_FLOATS = 48
export const FSR3_UNIFORM_BYTES = 256

// L is already log2(1 + linear luminance), in [0, 16] for RGB9E5.
// Match the detector's max(0.05, L) denominator: 38 linear steps below
// 0.05, then 26 per octave. A whole step is < 2.71% even in the shadows.
export const lumaHistoryCode = `
fn encodeHistory(l: vec3f) -> vec4f {
  let toe = l * (38.0 / 0.05);
  let logCode = 38.0 + 26.0 * log2(max(l, vec3f(0.05)) / 0.05);
  return vec4f(select(logCode, toe, l <= vec3f(0.05)) / 255.0, 0.0);
}

// Decode before mixing: filtering the nonlinear codes would turn a bright
// subpixel light on a dark background into a false shading change.
fn filterHistory(samples: vec4f, fraction: vec2f) -> f32 {
  let codes = samples * 255.0;
  let toe = codes * (0.05 / 38.0);
  let logLuma = 0.05 * exp2((codes - 38.0) / 26.0);
  let l = select(logLuma, toe, codes <= vec4f(38.0));
  return mix(mix(l.w, l.z, fraction.x), mix(l.x, l.y, fraction.x), fraction.y);
}

fn historyFootprint(uv: vec2f) -> vec4f {
  let p = uv * cfg.sizes.xy - 0.5;
  // Center gather between texels to avoid hardware sub-texel rounding.
  return vec4f((floor(p) + 1.0) * cfg.invSizes.xy, fract(p));
}
`
