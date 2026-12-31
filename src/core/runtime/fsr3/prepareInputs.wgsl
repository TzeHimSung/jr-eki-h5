// AMD FidelityFX FSR 3.1 Upscaler — Pass 1: FFX_FSR3UPSCALER_PASS_PREPARE_INPUTS
// 3x3 nearest-foreground depth & motion vector dilation + atomic scattering of
// reconstructed previous nearest depth into a r32uint storage buffer.

struct Constants {
  reprojection: mat4x4f,
  sizes: vec4f,
  invSizes: vec4f,
  jitterAndCfg: vec4f,
  timingAndExp: vec4f,
  cameraPlanes: vec4f,
  tileInfo: vec4f,
  lumaParams: vec4f,
  prevJitterAndCfg: vec4f,
}

@group(0) @binding(0) var<uniform> cfg: Constants;
@group(0) @binding(1) var inputDepth: texture_2d<f32>;
@group(0) @binding(2) var inputMotion: texture_2d<f32>;
@group(0) @binding(3) var inputMasks: texture_2d<f32>;
@group(0) @binding(4) var outDilatedDepth: texture_storage_2d<r32float, write>;
@group(0) @binding(5) var outDilatedData: texture_storage_2d<rgba16float, write>;
@group(0) @binding(6) var<storage, read_write> reconstructedPrevDepth: array<atomic<u32>>;

@compute @workgroup_size(8, 8, 1)
fn main(@builtin(global_invocation_id) gid: vec3u) {
  let dims = vec2i(cfg.sizes.xy);
  let coord = vec2i(gid.xy);
  if (coord.x >= dims.x || coord.y >= dims.y) { return; }

  // Pass A: find nearest foreground depth (larger = closer in reversed-Z).
  var bestDepth = -1.0;
  var bestCoord = coord;
  for (var dy = -1; dy <= 1; dy++) {
    for (var dx = -1; dx <= 1; dx++) {
      let c = clamp(coord + vec2i(dx, dy), vec2i(0), dims - 1);
      let d = textureLoad(inputDepth, c, 0).r;
      if (d > bestDepth) {
        bestDepth = d;
        bestCoord = c;
      }
    }
  }

  // Pass B: depth-aware dilation of reactive & transparency masks so background
  // glazing never bleeds onto closer opaque foreground silhouettes.
  let centerDepth = textureLoad(inputDepth, coord, 0).r;
  let centerMasks = textureLoad(inputMasks, coord, 0);
  var maxReactive = centerMasks.r;
  var maxTransparency = centerMasks.g;
  let depthTol = max(5e-5, centerDepth * 0.04);
  for (var dy = -1; dy <= 1; dy++) {
    for (var dx = -1; dx <= 1; dx++) {
      if (dx == 0 && dy == 0) { continue; }
      let c = clamp(coord + vec2i(dx, dy), vec2i(0), dims - 1);
      let d = textureLoad(inputDepth, c, 0).r;
      if (d >= centerDepth - depthTol) {
        let m = textureLoad(inputMasks, c, 0);
        maxReactive = max(maxReactive, m.r * 0.75);
        maxTransparency = max(maxTransparency, m.g * 0.45);
      }
    }
  }

  let bestMotion = textureLoad(inputMotion, bestCoord, 0);
  let dilatedMv = bestMotion.xy;

  textureStore(outDilatedDepth, coord, vec4f(bestDepth, 0.0, 0.0, 0.0));
  textureStore(outDilatedData, coord, vec4f(dilatedMv, maxReactive, maxTransparency));

  // Scatter UNDILATED expected previous proximity depth into the previous frame grid
  // using atomicMax so thin foreground edges never bleed onto adjacent background cells.
  let centerMotion = textureLoad(inputMotion, coord, 0);
  if (cfg.jitterAndCfg.z < 0.5 && centerDepth > 0.0) {
    let uv = (vec2f(coord) + 0.5 + cfg.jitterAndCfg.xy) * cfg.invSizes.xy;
    let prevUv = uv + centerMotion.xy;
    if (all(prevUv >= vec2f(0.0)) && all(prevUv < vec2f(1.0))) {
      let prevPx = clamp(vec2i(floor(prevUv * cfg.sizes.xy)), vec2i(0), dims - 1);
      let prevDepthBits = bitcast<u32>(max(centerMotion.z, 0.0));
      let idx = u32(prevPx.y * dims.x + prevPx.x);
      atomicMax(&reconstructedPrevDepth[idx], prevDepthBits);
    }
  }
}
