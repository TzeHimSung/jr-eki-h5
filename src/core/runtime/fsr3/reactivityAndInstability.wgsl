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
}

@group(0) @binding(0) var<uniform> cfg: Constants;
@group(0) @binding(1) var inputColor: texture_2d<f32>;
@group(0) @binding(2) var dilatedDepth: texture_2d<f32>;
@group(0) @binding(3) var prevDilatedDepth: texture_2d<f32>;
@group(0) @binding(4) var dilatedData: texture_2d<f32>;
@group(0) @binding(5) var inputMotion: texture_2d<f32>;
@group(0) @binding(6) var<storage, read> reconstructedPrevDepth: array<u32>;
@group(0) @binding(7) var pyrHalf: texture_2d<f32>;
@group(0) @binding(8) var pyrQuarter: texture_2d<f32>;
@group(0) @binding(9) var prevLumaHistory: texture_2d<f32>;
@group(0) @binding(10) var linearClamp: sampler;
@group(0) @binding(11) var outLumaHistory: texture_storage_2d<rgba16float, write>;
@group(0) @binding(12) var outStability: texture_storage_2d<rgba8unorm, write>;

@compute @workgroup_size(8, 8, 1)
fn main(@builtin(global_invocation_id) gid: vec3u) {
  let dims = vec2i(cfg.sizes.xy);
  let coord = vec2i(gid.xy);
  if (coord.x >= dims.x || coord.y >= dims.y) { return; }

  let reset = cfg.jitterAndCfg.z > 0.5;
  let uv = (vec2f(coord) + 0.5) * cfg.invSizes.xy;

  let curLuma = textureLoad(inputColor, coord, 0).a;
  let curDepth = textureLoad(dilatedDepth, coord, 0).r;
  let dData = textureLoad(dilatedData, coord, 0);
  let mv = dData.xy;
  let reactive = dData.z;
  let transparency = dData.w;
  let motionInfo = textureLoad(inputMotion, coord, 0);
  let expectedPrevDepth = motionInfo.z;
  let isDynamic = motionInfo.w;

  // --- Pass 4: Shading Change (multi-scale pyramid blend) ---
  let halfSample = textureSampleLevel(pyrHalf, linearClamp, uv, 0.0);
  let quarterSample = textureSampleLevel(pyrQuarter, linearClamp, uv, 0.0);
  let shadingChange = clamp(max(halfSample.a, quarterSample.a * 0.85), 0.0, 1.0);

  // --- Pass 5: Depth Disocclusion & New Lock Detection ---
  var disocclusion = 0.0;
  let prevUv = uv + mv;
  let inBounds = all(prevUv > vec2f(0.0)) && all(prevUv < vec2f(1.0));
  if (reset || !inBounds) {
    disocclusion = 1.0;
  } else {
    let prevCoord = clamp(vec2i(floor(prevUv * cfg.sizes.xy)), vec2i(0), dims - 1);
    let prevDepth = textureLoad(prevDilatedDepth, prevCoord, 0).r;
    // Compare expected reprojected proximity depth vs previous frame's dilated depth.
    // Reversed-Z relative threshold scales naturally with world distance.
    let depthGap = abs(expectedPrevDepth - prevDepth);
    let depthTol = max(3e-5, max(expectedPrevDepth, prevDepth) * 0.035);
    disocclusion = smoothstep(depthTol, depthTol * 3.5, depthGap);

    // Also inspect reconstructedPrevNearestDepth for foreground crossing conflicts.
    let reconBits = reconstructedPrevDepth[u32(prevCoord.y * dims.x + prevCoord.x)];
    let reconNearest = bitcast<f32>(reconBits);
    if (reconNearest > expectedPrevDepth + depthTol * 2.5) {
      disocclusion = max(disocclusion, 0.85);
    }
  }

  // Thin-feature lock detection (FSR 3.1): lock high-contrast subpixel structures
  // such as cables, sign strokes and railings when not reactive/transparent/disoccluded.
  let lN = textureLoad(inputColor, clamp(coord + vec2i(0, -1), vec2i(0), dims - 1), 0).a;
  let lS = textureLoad(inputColor, clamp(coord + vec2i(0, 1), vec2i(0), dims - 1), 0).a;
  let lW = textureLoad(inputColor, clamp(coord + vec2i(-1, 0), vec2i(0), dims - 1), 0).a;
  let lE = textureLoad(inputColor, clamp(coord + vec2i(1, 0), vec2i(0), dims - 1), 0).a;
  let localContrast = max(abs(curLuma - 0.5 * (lN + lS)), abs(curLuma - 0.5 * (lW + lE)));
  let thinEdge = smoothstep(0.06, 0.24, localContrast);
  let newLock = thinEdge * (1.0 - max(reactive, transparency)) * (1.0 - disocclusion) * (1.0 - 0.5 * isDynamic);

  // --- Pass 6: FSR 3.1 Luma Instability (4-frame oscillation detector) ---
  var hist = vec4f(curLuma, curLuma, curLuma, curLuma);
  var instability = 0.0;
  if (!reset && inBounds && disocclusion < 0.75) {
    let prevH = textureSampleLevel(prevLumaHistory, linearClamp, prevUv, 0.0);
    hist = vec4f(curLuma, prevH.x, prevH.y, prevH.z);
    // Detect temporal alternating flicker (sign flips in first differences).
    let d0 = hist.x - hist.y;
    let d1 = hist.y - hist.z;
    let d2 = hist.z - hist.w;
    let flip01 = select(0.0, min(abs(d0), abs(d1)), d0 * d1 < 0.0);
    let flip12 = select(0.0, min(abs(d1), abs(d2)), d1 * d2 < 0.0);
    let oscillation = max(flip01, flip12) / max(0.05, max(hist.x, max(hist.y, hist.z)));
    instability = smoothstep(0.04, 0.28, oscillation);
  }

  textureStore(outLumaHistory, coord, hist);
  // Packed stability output:
  // r = lumaInstability, g = shadingChange, b = disocclusion, a = newLock
  textureStore(outStability, coord, vec4f(instability, shadingChange, disocclusion, newLock));
}
