// AMD FidelityFX FSR 3.1 Upscaler — Passes 4, 5, 6:
//   - FFX_FSR3UPSCALER_PASS_SHADING_CHANGE
//   - FFX_FSR3UPSCALER_PASS_PREPARE_REACTIVITY
//   - FFX_FSR3UPSCALER_PASS_LUMA_INSTABILITY
// Fused cleanly into a single render-resolution compute pass reading the
// completed pyramids, dilated depth/motion, previous depth and 4-frame luma
// history, outputting combined metadata (instability, shadingChange, disocclusion, newLock).

struct Constants {
  reprojection: mat4x4f,
  sizes: vec4f,
  invSizes: vec4f,
  jitterAndCfg: vec4f,
  timingAndExp: vec4f,
  cameraPlanes: vec4f,
  tileInfo: vec4f,
  lumaParams: vec4f,
  prevJitterAndCfg: vec3f,
  hasDynamicVelocity: u32,
}

@group(0) @binding(0) var<uniform> cfg: Constants;
@group(0) @binding(1) var inputColor: texture_2d<f32>;
@group(0) @binding(3) var prevDilatedDepth: texture_2d<f32>;
@group(0) @binding(4) var dilatedData: texture_2d<f32>;
@group(0) @binding(5) var expectedDepths: texture_2d<u32>;
@group(0) @binding(6) var<storage, read> reconstructedPrevDepth: array<u32>;
@group(0) @binding(7) var pyrHalf: texture_2d<u32>;
@group(0) @binding(8) var pyrQuarter: texture_2d<u32>;
@group(0) @binding(9) var prevLumaHistory: texture_2d<f32>;
@group(0) @binding(10) var linearClamp: sampler;
@group(0) @binding(11) var outLumaHistory: texture_storage_2d<rgba8unorm, write>;
@group(0) @binding(12) var outStability: texture_storage_2d<rgba8unorm, write>;

// Integer pyramid levels cannot use filtering samplers. Interpolate the
// unpacked second half in the same normalized clamp-to-edge coordinates.
fn sampleShade(level: texture_2d<u32>, uv: vec2f) -> f32 {
  let dims = vec2i(textureDimensions(level));
  let p = uv * vec2f(dims) - 0.5;
  let f = fract(p);
  let lo = vec2i(floor(p));
  let hi = min(lo + 1, dims - 1);
  let base = max(lo, vec2i(0));
  let a = unpack2x16float(textureLoad(level, base, 0).r).y;
  let b = unpack2x16float(textureLoad(level, vec2i(hi.x, base.y), 0).r).y;
  let c = unpack2x16float(textureLoad(level, vec2i(base.x, hi.y), 0).r).y;
  let d = unpack2x16float(textureLoad(level, hi, 0).r).y;
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

@compute @workgroup_size(8, 8, 1)
fn main(@builtin(global_invocation_id) gid: vec3u) {
  let dims = vec2i(cfg.sizes.xy);
  let coord = vec2i(gid.xy);
  if (coord.x >= dims.x || coord.y >= dims.y) { return; }

  let reset = cfg.jitterAndCfg.z > 0.5;
  let uv = (vec2f(coord) + 0.5) * cfg.invSizes.xy;
  let jitterDelta = cfg.jitterAndCfg.xy - cfg.prevJitterAndCfg.xy;
  let cameraMoved = cfg.prevJitterAndCfg.z;

  let curLuma = textureLoad(inputColor, coord, 0).a;
  let dData = textureLoad(dilatedData, coord, 0);
  let mv = dData.xy;
  let reactive = dData.z;
  let transparency = dData.w;
  let depthPair = textureLoad(expectedDepths, coord, 0).r;
  let hasDepth = (depthPair & 0x8000u) != 0u;
  let expected = unpack2x16float(depthPair & 0x7fff7fffu);
  let expectedPrevDepth = expected.x;
  let dilatedExpectedPrev = expected.y;
  let isDynamic = f32(depthPair >> 31u);
  let motionPx = length(mv * cfg.sizes.zw);

  // --- Pass 4: Shading Change (multi-scale pyramid blend) ---
  let shadingChange = max(sampleShade(pyrHalf, uv), sampleShade(pyrQuarter, uv) * 0.85);

  // --- Pass 5: Matched-Space Depth Disocclusion & New Lock Detection ---
  var disocclusion = 0.0;
  let prevUv = uv + mv;
  let prevJitteredUv = (vec2f(coord) + 0.5 + jitterDelta) * cfg.invSizes.xy + mv;
  let inBounds = all(prevUv > vec2f(0.0)) && all(prevUv < vec2f(1.0));
  if (reset || !inBounds) {
    disocclusion = 1.0;
  } else {
    // Static geometry with zero camera/object motion cannot physically disocclude:
    // any 1-px depth flip is Halton sub-pixel jitter that TAAU must accumulate.
    let motionGate = max(isDynamic, smoothstep(0.15, 1.5, motionPx) * cameraMoved);
    if (hasDepth && motionGate > 0.001) {
      let prevCoord = clamp(vec2i(floor(prevJitteredUv * cfg.sizes.xy)), vec2i(0), dims - 1);
      // Compare against closest depth in 3x3 neighborhood of prevDilatedDepth to absorb
      // subpixel jitter on diagonal thin trusses and vertical mullions during slow pans.
      var minGap = 1e6;
      var matchedPrev = dilatedExpectedPrev;
      for (var dy = -1; dy <= 1; dy++) {
        for (var dx = -1; dx <= 1; dx++) {
          let p = textureLoad(prevDilatedDepth, clamp(prevCoord + vec2i(dx, dy), vec2i(0), dims - 1), 0).r;
          let g = abs(dilatedExpectedPrev - p);
          if (g < minGap) {
            minGap = g;
            matchedPrev = p;
          }
        }
      }
      let depthTol = max(5e-5, max(dilatedExpectedPrev, matchedPrev) * 0.06);
      disocclusion = smoothstep(depthTol, depthTol * 3.5, minGap) * motionGate;

      // Inspect undilated reconstructedPrevDepth for dynamic foreground crossing conflicts
      // (or static parallax disocclusion already corroborated by prevDilatedDepth mismatch),
      // avoiding integer-cell rounding false positives on static 1-px trusses/mullions.
      let reconCoord = clamp(vec2i(floor(prevUv * cfg.sizes.xy)), vec2i(0), dims - 1);
      let reconBits = reconstructedPrevDepth[u32(reconCoord.y * dims.x + reconCoord.x)];
      let reconNearest = bitcast<f32>(reconBits);
      let reconTol = max(5e-5, max(expectedPrevDepth, reconNearest) * 0.06);
      if (reconNearest > expectedPrevDepth + reconTol * 2.5 && (isDynamic > 0.5 || minGap > depthTol * 0.85)) {
        disocclusion = max(disocclusion, 0.85 * motionGate);
      }
    }
  }

  // Thin-feature lock detection (FSR 3.1): lock high-contrast subpixel structures
  // such as mullions, trusses, cables and sign strokes; static glass and unchanged
  // reactive displays (LED boards/clocks) preserve lock until content changes or moves.
  let lN = textureLoad(inputColor, clamp(coord + vec2i(0, -1), vec2i(0), dims - 1), 0).a;
  let lS = textureLoad(inputColor, clamp(coord + vec2i(0, 1), vec2i(0), dims - 1), 0).a;
  let lW = textureLoad(inputColor, clamp(coord + vec2i(-1, 0), vec2i(0), dims - 1), 0).a;
  let lE = textureLoad(inputColor, clamp(coord + vec2i(1, 0), vec2i(0), dims - 1), 0).a;
  let localContrast = max(abs(curLuma - 0.5 * (lN + lS)), abs(curLuma - 0.5 * (lW + lE)));
  let thinEdge = smoothstep(0.05, 0.22, localContrast);
  let transUnlock = transparency * smoothstep(0.6, 2.8, motionPx);
  let reacUnlock = reactive * clamp(max(shadingChange * 2.0, smoothstep(0.25, 2.0, motionPx) * cameraMoved), 0.0, 1.0);
  let newLock = thinEdge * (1.0 - max(reacUnlock, transUnlock)) * (1.0 - disocclusion) * (1.0 - 0.5 * isDynamic);

  // --- Pass 6: FSR 3.1 Luma Instability (4-frame oscillation detector) ---
  var hist = vec4f(curLuma, curLuma, curLuma, curLuma);
  var instability = 0.0;
  if (!reset && inBounds && disocclusion < 0.75) {
    let h = historyFootprint(saturate(prevJitteredUv));
    hist = vec4f(curLuma,
      filterHistory(textureGather(0, prevLumaHistory, linearClamp, h.xy), h.zw),
      filterHistory(textureGather(1, prevLumaHistory, linearClamp, h.xy), h.zw),
      filterHistory(textureGather(2, prevLumaHistory, linearClamp, h.xy), h.zw));
    // Detect temporal alternating flicker (sign flips in first differences).
    let d0 = hist.x - hist.y;
    let d1 = hist.y - hist.z;
    let d2 = hist.z - hist.w;
    let flip01 = select(0.0, min(abs(d0), abs(d1)), d0 * d1 < 0.0);
    let flip12 = select(0.0, min(abs(d1), abs(d2)), d1 * d2 < 0.0);
    let oscillation = max(flip01, flip12) / max(0.05, max(hist.x, max(hist.y, hist.z)));
    instability = smoothstep(0.03, 0.22, oscillation);
  }

  // The fourth value is consumed here, never by the next frame.
  textureStore(outLumaHistory, coord, encodeHistory(hist.xyz));
  // Packed stability output:
  // r = lumaInstability, g = shadingChange, b = disocclusion, a = newLock
  textureStore(outStability, coord, vec4f(instability, shadingChange, disocclusion, newLock));
}
