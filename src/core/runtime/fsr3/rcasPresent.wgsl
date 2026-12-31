// AMD FidelityFX FSR 3.1 Upscaler — Pass 8: FFX_FSR3UPSCALER_PASS_RCAS +
// Three.js-matched ACES Filmic Tone Mapping & sRGB Transfer OETF directly to Swapchain.
// Samples the full-resolution linear HDR upscaled buffer in 1 pass with zero extra scratch.

struct Constants {
  reprojection: mat4x4f,
  sizes: vec4f,
  invSizes: vec4f,
  jitterAndCfg: vec4f,
  timingAndExp: vec4f, // dt, preExposure, sharpness, toneMappingExposure
  cameraPlanes: vec4f,
  tileInfo: vec4f,
  lumaParams: vec4f,
  prevJitterAndCfg: vec3f,
  hasDynamicVelocity: u32,
}

@group(0) @binding(0) var<uniform> cfg: Constants;
@group(0) @binding(1) var upscaledHdr: texture_2d<f32>;

@vertex fn screen(@builtin(vertex_index) i: u32) -> @builtin(position) vec4f {
  let p = vec2f(f32((i << 1u) & 2u), f32(i & 2u));
  return vec4f(p * 2.0 - 1.0, 0.0, 1.0);
}

fn fetchHdr(p: vec2i) -> vec3f {
  let hi = vec2i(textureDimensions(upscaledHdr)) - 1;
  return max(textureLoad(upscaledHdr, clamp(p, vec2i(0), hi), 0).rgb, vec3f(0.0));
}

fn toRcasDomain(hdr: vec3f) -> vec3f {
  return hdr / (1.0 + max(hdr.r, max(hdr.g, hdr.b)));
}

fn fromRcasDomain(c: vec3f) -> vec3f {
  let s = saturate(c);
  return s / max(1.0 - max(s.r, max(s.g, s.b)), 0.0005);
}

fn luma(v: vec3f) -> f32 {
  return dot(v, vec3f(0.5, 1.0, 0.5));
}

// Exact Three.js r187 ACESFilmicToneMapping (ShaderChunk.tonemapping_pars_fragment).
fn rrtAndOdtFit(v: vec3f) -> vec3f {
  let a = v * (v + 0.0245786) - 0.000090537;
  let b = v * (0.983729 * v + 0.4329510) + 0.238081;
  return a / b;
}

fn acesFilmicToneMapping(hdr: vec3f, exposure: f32) -> vec3f {
  // Column-major mat3x3f matching GLSL mat3 constructors verbatim.
  const acesInput = mat3x3f(
    vec3f(0.59719, 0.07600, 0.02840),
    vec3f(0.35458, 0.90834, 0.13383),
    vec3f(0.04823, 0.01566, 0.83777),
  );
  const acesOutput = mat3x3f(
    vec3f(1.60475, -0.10208, -0.00327),
    vec3f(-0.53108, 1.10813, -0.07276),
    vec3f(-0.07367, -0.00605, 1.07602),
  );
  var c = hdr * (exposure / 0.6);
  c = acesInput * c;
  c = rrtAndOdtFit(c);
  c = acesOutput * c;
  return saturate(c);
}

// Exact Three.js r187 sRGBTransferOETF (ShaderChunk.colorspace_pars_fragment).
fn srgbOetf(c: vec3f) -> vec3f {
  let lo = c * 12.92;
  let hi = pow(max(c, vec3f(0.0)), vec3f(0.41666)) * 1.055 - vec3f(0.055);
  return select(hi, lo, c <= vec3f(0.0031308));
}

@fragment fn present(@builtin(position) pos: vec4f) -> @location(0) vec4f {
  let p = vec2i(pos.xy);
  let sharpness = cfg.timingAndExp.z;
  let exposure = cfg.timingAndExp.w;

  var hdr = fetchHdr(p);
  if (sharpness > 0.001) {
    // FSR 3.1 RCAS in perceptual compressed domain with noise limiter and
    // per-channel endpoint guard so saturated primaries do not veto sharpening.
    let c = toRcasDomain(hdr);
    let n = toRcasDomain(fetchHdr(p + vec2i(0, -1)));
    let e = toRcasDomain(fetchHdr(p + vec2i(1, 0)));
    let w = toRcasDomain(fetchHdr(p + vec2i(-1, 0)));
    let s = toRcasDomain(fetchHdr(p + vec2i(0, 1)));
    let lo = min(min(n, s), min(e, w));
    let hi = max(max(n, s), max(e, w));
    let min5 = min(lo, c);
    let max5 = max(hi, c);
    let dark = min5 / max(4.0 * hi, vec3f(1e-6));
    let bright = (1.0 - max5) / max(4.0 * (1.0 - lo), vec3f(1e-6));
    let pinned = (max5 == vec3f(0.0)) | (min5 == vec3f(1.0));
    let contrast = select(min(dark, bright), vec3f(0.25), pinned);
    let coeff = min(min(contrast.r, contrast.g), min(contrast.b, 0.1875));
    let ring = n + s + e + w;
    let lc = luma(c);
    let range = vec4f(luma(n), luma(e), luma(w), luma(s));
    let high = max(lc, max(max(range.x, range.y), max(range.z, range.w)));
    let low = min(lc, min(min(range.x, range.y), min(range.z, range.w)));
    let contrastSpan = high - low;
    let noise = saturate(abs(luma(ring) * 0.25 - lc) / max(contrastSpan, 1e-6));
    let fireflyDamp = mix(1.0, 0.35, smoothstep(0.32, 0.72, contrastSpan));
    let lobe = -coeff * sharpness * (1.0 - 0.60 * noise) * fireflyDamp;
    let sharpened = saturate((c + lobe * ring) / (1.0 + 4.0 * lobe));
    hdr = fromRcasDomain(sharpened);
  }

  let mapped = acesFilmicToneMapping(hdr, exposure);
  return vec4f(srgbOetf(mapped), 1.0);
}
