// AMD FidelityFX FSR 3.1 Upscaler — Pass 7: FFX_FSR3UPSCALER_PASS_ACCUMULATE
// Full display-resolution temporal reconstruction & accumulation in linear HDR:
//   - 5-tap Catmull-Rom bicubic history fetch
//   - 3x3 + outer cross Lanczos-2 reconstruction in squared radius
//   - YCoCg perceptual-space 3x3 variance clipping + luma instability damping
//   - Lock lifetime & reactivity / transparency / disocclusion gating

struct Constants {
  reprojection: mat4x4f,
  sizes: vec4f,        // renderW, renderH, displayW, displayH
  invSizes: vec4f,     // 1/renderW, 1/renderH, 1/displayW, 1/displayH
  jitterAndCfg: vec4f, // jitterX, jitterY, reset, reversedDepth
  timingAndExp: vec4f, // dt, preExposure, sharpness, toneMappingExposure
  cameraPlanes: vec4f, // near, far, ratioX, ratioY
  tileInfo: vec4f,
  lumaParams: vec4f,
  prevJitterAndCfg: vec3f,
  hasDynamicVelocity: u32,
}

struct FrameInfo {
  exposure: f32,
  avgLogLuma: f32,
  avgShadingChange: f32,
  reserved: f32,
}

@group(0) @binding(0) var<uniform> cfg: Constants;
@group(0) @binding(1) var inputColor: texture_2d<f32>;
@group(0) @binding(2) var dilatedData: texture_2d<f32>;
@group(0) @binding(3) var stabilityTex: texture_2d<f32>;
@group(0) @binding(4) var prevUpscaled: texture_2d<f32>;
@group(0) @binding(5) var prevLockStatus: texture_2d<f32>;
@group(0) @binding(6) var<storage, read> frameInfo: FrameInfo;
@group(0) @binding(7) var linearClamp: sampler;

struct Accumulated {
  @location(0) color: vec4f,
  @location(1) lockLife: f32,
}

@vertex fn screen(@builtin(vertex_index) i: u32) -> @builtin(position) vec4f {
  let p = vec2f(f32((i << 1u) & 2u), f32(i & 2u));
  return vec4f(p * 2.0 - 1.0, 0.0, 1.0);
}

// Reversible perceptual compression for artifact-free HDR filtering & clamping.
fn toPerceptual(hdr: vec3f, expScale: f32) -> vec3f {
  let c = max(hdr * expScale, vec3f(0.0));
  return c / (1.0 + max(c.r, max(c.g, c.b)));
}

fn fromPerceptual(p: vec3f, invExpScale: f32) -> vec3f {
  let clamped = clamp(p, vec3f(0.0), vec3f(0.9995));
  let m = max(clamped.r, max(clamped.g, clamped.b));
  return (clamped / max(1.0 - m, 0.0005)) * invExpScale;
}

fn rgbToYCoCg(rgb: vec3f) -> vec3f {
  let y = 0.25 * rgb.r + 0.5 * rgb.g + 0.25 * rgb.b;
  let co = 0.5 * rgb.r - 0.5 * rgb.b;
  let cg = -0.25 * rgb.r + 0.5 * rgb.g - 0.25 * rgb.b;
  return vec3f(y, co, cg);
}

fn yCoCgToRgb(ycc: vec3f) -> vec3f {
  let t = ycc.x - ycc.z;
  return max(vec3f(t + ycc.y, ycc.x + ycc.z, t - ycc.y), vec3f(0.0));
}

// Fit sinc(r) * sinc(r/2) with (1-t)(1-t/4)^2 times a cubic, t=r^2.
// Six FMAs; peak absolute error < 0.00035, with the negative lobe intact.
fn lanczos2(t: f32) -> f32 {
  var w = fma(t, 0.00077310917, -0.014966717);
  w = fma(t, w, 0.125098824);
  w = fma(t, w, -0.577269714);
  w = fma(t, w, 1.51781399);
  w = fma(t, w, -2.05144949);
  return select(0.0, fma(t, w, 1.0), t < 4.0);
}

// 5-tap optimized Catmull-Rom bicubic history sample (preserves sharpness on pans).
fn sampleHistoryCatmullRom(uv: vec2f, texSize: vec2f, invTexSize: vec2f) -> vec4f {
  let samplePos = uv * texSize;
  let tc1 = floor(samplePos - 0.5) + 0.5;
  let f = samplePos - tc1;
  let f2 = f * f;
  let f3 = f2 * f;

  let w0 = f2 - 0.5 * (f3 + f);
  let w1 = 1.5 * f3 - 2.5 * f2 + 1.0;
  let w3 = 0.5 * (f3 - f2);
  let w2 = 1.0 - w0 - w1 - w3;

  let w12 = w1 + w2;
  let tc0 = (tc1 - 1.0) * invTexSize;
  let tc3 = (tc1 + 2.0) * invTexSize;
  let tc12 = (tc1 + w2 / max(w12, vec2f(1e-5))) * invTexSize;

  let s0 = textureSampleLevel(prevUpscaled, linearClamp, vec2f(tc12.x, tc0.y), 0.0);
  let s1 = textureSampleLevel(prevUpscaled, linearClamp, vec2f(tc0.x, tc12.y), 0.0);
  let s2 = textureSampleLevel(prevUpscaled, linearClamp, vec2f(tc12.x, tc12.y), 0.0);
  let s3 = textureSampleLevel(prevUpscaled, linearClamp, vec2f(tc3.x, tc12.y), 0.0);
  let s4 = textureSampleLevel(prevUpscaled, linearClamp, vec2f(tc12.x, tc3.y), 0.0);

  let cw0 = w12.x * w0.y;
  let cw1 = w0.x * w12.y;
  let cw2 = w12.x * w12.y;
  let cw3 = w3.x * w12.y;
  let cw4 = w12.x * w3.y;
  let total = cw0 + cw1 + cw2 + cw3 + cw4;
  var result = (s0 * cw0 + s1 * cw1 + s2 * cw2 + s3 * cw3 + s4 * cw4) / max(total, 1e-5);
  // Prevent bicubic ringing below zero in linear HDR.
  result = vec4f(max(result.rgb, vec3f(0.0)), clamp(result.a, 0.0, 1.0));
  return result;
}

@fragment fn accumulate(@builtin(position) pos: vec4f) -> Accumulated {
  let renderDims = vec2i(cfg.sizes.xy);
  let outUv = pos.xy * cfg.invSizes.zw;
  let expScale = clamp(frameInfo.exposure, 0.25, 4.0);
  let invExpScale = 1.0 / expScale;

  // Map output pixel to unjittered render-space coordinate.
  // Three.js projectionMatrix elements[8]/[9] multiply negative view.z, shifting
  // rendered samples in WebGPU texture space by (-jitter). Thus texel sc samples
  // unjittered scene coordinate (vec2f(sc) + 0.5 + jitter).
  let renderPos = outUv * cfg.sizes.xy;
  let jitter = cfg.jitterAndCfg.xy;
  let baseRender = vec2i(floor(renderPos - jitter));

  // Gather 3x3 perceptual YCoCg statistics + Lanczos-2 spatial reconstruction.
  var m1 = vec3f(0.0);
  var m2 = vec3f(0.0);
  var minYcc = vec3f(1e6);
  var maxYcc = vec3f(-1e6);
  var lanczosRgb = vec3f(0.0);
  var lanczosWeight = 0.0;
  var closestDist2 = 1e6;
  var centerRgb = vec3f(0.0);

  // Upscale factor adjusts kernel radius (tighter at Native AA, broader at 2x/3x).
  let ratio = max(cfg.cameraPlanes.z, cfg.cameraPlanes.w);
  let kernelScale = mix(1.0, 0.85, clamp((ratio - 1.0) * 0.5, 0.0, 1.0));
  let kernelScale2 = kernelScale * kernelScale;

  for (var dy = -1; dy <= 1; dy++) {
    for (var dx = -1; dx <= 1; dx++) {
      let sc = clamp(baseRender + vec2i(dx, dy), vec2i(0), renderDims - 1);
      let hdr = textureLoad(inputColor, sc, 0).rgb;
      let perc = toPerceptual(hdr, expScale);
      let ycc = rgbToYCoCg(perc);
      m1 += ycc;
      m2 += ycc * ycc;
      minYcc = min(minYcc, ycc);
      maxYcc = max(maxYcc, ycc);

      // True unjittered center of sample sc is (sc + 0.5 + jitter).
      let delta = (vec2f(sc) + 0.5 + jitter) - renderPos;
      let d2 = dot(delta, delta);
      if (d2 < closestDist2) {
        closestDist2 = d2;
        centerRgb = perc;
      }
      let w = lanczos2(d2 * kernelScale2);
      lanczosRgb += perc * w;
      lanczosWeight += w;
    }
  }

  // Only load the outer cross taps inside the kernel support.
  let crossOffsets = array<vec2i, 4>(vec2i(0, -2), vec2i(0, 2), vec2i(-2, 0), vec2i(2, 0));
  for (var i = 0; i < 4; i++) {
    let sc = clamp(baseRender + crossOffsets[i], vec2i(0), renderDims - 1);
    let delta = (vec2f(sc) + 0.5 + jitter) - renderPos;
    let dist2 = dot(delta, delta) * kernelScale2;
    if (dist2 < 4.0) {
      let hdr = textureLoad(inputColor, sc, 0).rgb;
      let perc = toPerceptual(hdr, expScale);
      let w = lanczos2(dist2);
      lanczosRgb += perc * w;
      lanczosWeight += w;
    }
  }

  var upsampled = select(centerRgb, lanczosRgb / lanczosWeight, lanczosWeight > 1e-4);
  // Constrain Lanczos negative-lobe ringing to the local 3x3 perceptual box.
  let upsampledYcc = clamp(rgbToYCoCg(upsampled), minYcc, maxYcc);
  upsampled = yCoCgToRgb(upsampledYcc);

  // Sample dilated motion vector, masks and stability aligned to the jittered render grid.
  let renderUv = clamp(outUv - jitter * cfg.invSizes.xy, vec2f(0.0), vec2f(1.0));
  let dData = textureSampleLevel(dilatedData, linearClamp, renderUv, 0.0);
  let mv = dData.xy;
  let reactive = dData.z;
  let transparency = dData.w;
  // Stability aliases tile 0 after unpack. Clamp to its texel centers so
  // bilinear filtering can never cross into a neighboring packed tile.
  let stabPos = clamp(renderUv * cfg.sizes.xy, vec2f(0.5), cfg.sizes.xy - 0.5);
  let stabUv = stabPos / vec2f(textureDimensions(stabilityTex));
  let stab = textureSampleLevel(stabilityTex, linearClamp, stabUv, 0.0);
  let instability = stab.r;
  let shadingChange = stab.g;
  let disocclusion = stab.b;
  let newLock = stab.a;

  // Compute subpixel sample coverage weight (peaks when current jitter lands on this output pixel).
  let sampleCoverage = clamp(1.0 - sqrt(closestDist2) * 0.9, 0.0, 1.0);

  let reset = cfg.jitterAndCfg.z > 0.5;
  let prevUv = outUv + mv;
  let validHistory = !reset && all(prevUv > vec2f(0.0)) && all(prevUv < vec2f(1.0));

  var finalPerc = upsampled;
  var newAccum = 1.0 / (ratio * ratio);
  var lockLife = newLock * 0.5;

  if (validHistory) {
    let rawHist = sampleHistoryCatmullRom(prevUv, cfg.sizes.zw, cfg.invSizes.zw);
    let histPerc = toPerceptual(rawHist.rgb, expScale);
    let prevLife = textureSampleLevel(prevLockStatus, linearClamp, prevUv, 0.0).r;
    let histYcc = rgbToYCoCg(histPerc);
    let cameraMoved = cfg.prevJitterAndCfg.z;

    // Compute motion length in output pixels.
    let motionPx = length(mv * cfg.sizes.zw);
    let motionDamp = 1.0 - smoothstep(14.0, 96.0, motionPx);

    // Change-gated reactivity: LED departure boards, clocks, digital signage and SSR
    // reflections should reject history when their content actually updates (shadingChange
    // or history outside the local neighborhood) or shifts during camera motion, while
    // converging smoothly across all 18 Halton phases when static and unchanged.
    // Alternating stationary Halton jitter (high instability, zero camera/object motion)
    // is damped so thin reactive grids (e.g. distant water curtain) do not self-reset.
    let colorOutsideBox = length(histYcc - clamp(histYcc, minYcc - vec3f(0.015), maxYcc + vec3f(0.015)));
    let jitterOscDamp = 1.0 - 0.85 * instability * (1.0 - cameraMoved) * (1.0 - smoothstep(0.05, 0.4, motionPx));
    let reactiveActivity = clamp(
      max(
        shadingChange * 1.8 * jitterOscDamp,
        max(
          smoothstep(0.05, 0.18, colorOutsideBox) * jitterOscDamp,
          smoothstep(0.35, 2.2, motionPx) * 0.70 * cameraMoved,
        ),
      ),
      0.0,
      1.0,
    );
    let effReactive = reactive * reactiveActivity;
    let staticFactor = (1.0 - disocclusion) * (1.0 - effReactive) * (1.0 - smoothstep(0.4, 3.0, motionPx));
    let pureStatic = (1.0 - cameraMoved) * (1.0 - disocclusion) * (1.0 - effReactive) * (1.0 - smoothstep(0.05, 0.4, motionPx));

    // Variance clipping in YCoCg space.
    let mean = m1 / 9.0;
    let variance = max(m2 / 9.0 - mean * mean, vec3f(0.0));
    let stddev = sqrt(variance);

    // Keep thin-feature lock intact behind stationary/slow-panning glass, and broaden
    // variance clipping on locked/oscillating static thin lines so alternating Halton
    // phases converge smoothly instead of chopping bright strips behind dark mullions.
    let transLockDecay = transparency * smoothstep(0.8, 3.0, motionPx);
    let effectiveLock = max(prevLife * (1.0 - disocclusion) * (1.0 - 0.70 * transLockDecay), newLock);
    let thinOrUnstable = max(effectiveLock, instability);
    let gamma = mix(1.15, 2.35, max(thinOrUnstable, staticFactor * 0.65))
      * (1.0 - 0.45 * effReactive)
      * (1.0 - 0.25 * shadingChange * (1.0 - staticFactor * 0.70));
    let pad = mix(0.008, 0.035, staticFactor * thinOrUnstable);
    let boxLo = max(minYcc - vec3f(pad), mean - gamma * stddev);
    let boxHi = min(maxYcc + vec3f(pad), mean + gamma * stddev);

    let clippedYcc = clamp(histYcc, boxLo, boxHi);
    let clipDist = length(histYcc - clippedYcc);
    let clippedPerc = yCoCgToRgb(clippedYcc);

    // Transparency damps moving parallax overlaps while allowing stationary & slow-pan
    // mullions/lights behind glazing to converge smoothly via Halton TAAU.
    let movingTranspDamp = 1.0 - 0.55 * transparency * smoothstep(0.8, 3.5, motionPx);

    // Accumulation factor: scale-aware steady-state sample count (full Halton cycle convergence).
    let maxAccum = clamp(12.0 * ratio * ratio, 12.0, 72.0);
    let prevAccum = rawHist.a * maxAccum * (1.0 - disocclusion) * (1.0 - 0.85 * effReactive);
    // Gate steady-state sub-pixel stabilization until enough Halton samples have accumulated
    // so initial frames converge rapidly instead of locking frame-0 single-phase bias.
    let accumReady = smoothstep(4.0, 14.0, prevAccum);

    // On purely stationary sub-pixel features (e.g. bright ceiling strips peeking behind
    // dark mullions), gently relax hard box clipping once converged while maintaining a
    // ~5% per-frame refresh so all 18 Halton phases average cleanly without freezing.
    let subpixelRelax = pureStatic * accumReady * clamp(max(instability, effectiveLock * 0.65), 0.0, 1.0) * 0.78;
    let targetHistPerc = mix(clippedPerc, histPerc, subpixelRelax);

    let sampleWeight = mix(0.25, 1.0, sampleCoverage)
      * (1.0 + 2.5 * effReactive)
      * (1.0 + 1.2 * shadingChange * (1.0 - staticFactor * 0.75))
      * (1.0 - 0.55 * instability * accumReady * (1.0 - effReactive));

    let clipPenalty = smoothstep(0.08, 0.28, clipDist) * (1.0 - 0.70 * max(instability, staticFactor));
    let historyFactor = (prevAccum / max(prevAccum + sampleWeight, 1e-4))
      * (1.0 - disocclusion)
      * (1.0 - 0.90 * effReactive)
      * movingTranspDamp
      * mix(0.72, 1.0, motionDamp)
      * (1.0 - clipPenalty);

    // When luma instability is high (flickering mullions/trusses/cables), bias smoothly
    // toward the variance-clipped temporal average so all Halton phases integrate cleanly.
    let maxBlend = mix(0.935, 0.955, staticFactor);
    let stableBlend = clamp(
      historyFactor + instability * 0.20 * accumReady * (1.0 - disocclusion) * (1.0 - effReactive),
      0.0,
      maxBlend,
    );
    finalPerc = mix(upsampled, targetHistPerc, stableBlend);

    newAccum = clamp((prevAccum * (1.0 - 0.5 * effReactive) + sampleWeight) / maxAccum, 1.0 / maxAccum, 1.0);
    lockLife = clamp(effectiveLock * 0.94 + newLock * 0.16 - clipDist * 1.2 * (1.0 - staticFactor * 0.5), 0.0, 1.0);
  }

  let finalHdr = fromPerceptual(finalPerc, invExpScale);
  return Accumulated(vec4f(finalHdr, newAccum), lockLife);
}
