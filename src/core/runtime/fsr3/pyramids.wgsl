// AMD FidelityFX FSR 3.1 Upscaler — Pass 2 & Pass 3:
// Deterministic multi-pass Luma & Shading Change Pyramid reduction.
// Avoids cross-workgroup global atomic counters for 100% WebGPU portability
// across D3D12, Vulkan, and Metal.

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

struct FrameInfo {
  exposure: f32,
  avgLogLuma: f32,
  avgShadingChange: f32,
  reserved: f32,
}

@group(0) @binding(0) var<uniform> cfg: Constants;
@group(0) @binding(1) var srcTex: texture_2d<f32>;
@group(0) @binding(2) var prevLumaHistory: texture_2d<f32>;
@group(0) @binding(3) var dilatedData: texture_2d<f32>;
@group(0) @binding(4) var linearClamp: sampler;
@group(0) @binding(5) var outLevel1: texture_storage_2d<r32uint, write>;
@group(0) @binding(6) var outLevel2: texture_storage_2d<r32uint, write>;
@group(0) @binding(7) var<storage, read_write> frameInfo: FrameInfo;
@group(0) @binding(8) var packedSrc: texture_2d<u32>;

var<workgroup> sharedLuma: array<vec2f, 64>;

fn reduce4(a: vec2f, b: vec2f, c: vec2f, d: vec2f) -> vec2f {
  return vec2f((a.x + b.x + c.x + d.x) * 0.25, max(max(a.y, b.y), max(c.y, d.y)));
}

fn packLevel(v: vec2f) -> vec4u {
  return vec4u(pack2x16float(v), 0u, 0u, 0u);
}

fn loadLevel(p: vec2i) -> vec2f {
  return unpack2x16float(textureLoad(packedSrc, p, 0).r);
}

// Each even lane reduces its 2x2 block; inactive lanes contribute zero.
fn storePair(p: vec2i, lid: vec2u, dims: vec2i, v: vec2f) {
  let idx = lid.y * 8u + lid.x;
  sharedLuma[idx] = v;
  workgroupBarrier();
  if (any(p >= dims)) { return; }
  textureStore(outLevel1, p, packLevel(v));
  if (all((lid & vec2u(1u)) == vec2u(0u))) {
    let q = reduce4(v, sharedLuma[idx + 1u], sharedLuma[idx + 8u], sharedLuma[idx + 9u]);
    textureStore(outLevel2, p / 2, packLevel(q));
  }
}

// Step A: Build half-resolution (1/2) & quarter-resolution (1/4) luma + shading change.
// Low half = average log luma, high half = maximum shading change.
@compute @workgroup_size(8, 8, 1)
fn buildHalfAndQuarter(
  @builtin(global_invocation_id) gid: vec3u,
  @builtin(local_invocation_id) lid: vec3u,
) {
  let dims = vec2i(cfg.sizes.xy);
  let halfDims = max(vec2i(1), (dims + 1) / 2);
  let hc = vec2i(gid.xy);

  var avgL = 0.0;
  var shadeDelta = 0.0;

  if (hc.x < halfDims.x && hc.y < halfDims.y) {
    let base = hc * 2;
    let reset = cfg.jitterAndCfg.z > 0.5;
    let jitterDelta = cfg.jitterAndCfg.xy - cfg.prevJitterAndCfg.xy;
    var prevAvgL = 0.0;
    var validPrev = 0.0;
    for (var dy = 0; dy < 2; dy++) {
      for (var dx = 0; dx < 2; dx++) {
        let c = clamp(base + vec2i(dx, dy), vec2i(0), dims - 1);
        let l = textureLoad(srcTex, c, 0).a;
        avgL += l;
        if (!reset) {
          let mv = textureLoad(dilatedData, c, 0).xy;
          // Compensate for Halton jitter shift between frame t and frame t-1 before
          // sampling the preceding frame's luma to avoid false shading change.
          let prevUv = (vec2f(c) + 0.5 + jitterDelta) * cfg.invSizes.xy + mv;
          if (all(prevUv > vec2f(0.0)) && all(prevUv < vec2f(1.0))) {
            let h = historyFootprint(prevUv);
            prevAvgL += filterHistory(textureGather(0, prevLumaHistory, linearClamp, h.xy), h.zw);
            validPrev += 1.0;
          }
        }
      }
    }
    avgL *= 0.25;
    if (!reset) {
      if (validPrev >= 3.5) {
        let pAvg = prevAvgL / validPrev;
        let denom = max(0.12, max(avgL, pAvg));
        // Subtract AFTER 2x2 spatial averaging (FSR 3.1 low-frequency shading change).
        shadeDelta = smoothstep(0.06, 0.45, abs(avgL - pAvg) / denom);
      } else {
        shadeDelta = 1.0;
      }
    }
  }
  storePair(hc, lid.xy, halfDims, vec2f(avgL, shadeDelta));
}

// Step B: Generic 2x2 -> 4x4 downsample for coarser pyramid levels (quarter -> 1/8 -> 1/16).
@compute @workgroup_size(8, 8, 1)
fn downsamplePyramid(
  @builtin(global_invocation_id) gid: vec3u,
  @builtin(local_invocation_id) lid: vec3u,
) {
  let hi = vec2i(textureDimensions(packedSrc)) - 1;
  let dst1Dims = vec2i(textureDimensions(outLevel1));
  let dc = vec2i(gid.xy);
  var val = vec2f(0.0);

  if (dc.x < dst1Dims.x && dc.y < dst1Dims.y) {
    let base = dc * 2;
    val = reduce4(
      loadLevel(base),
      loadLevel(min(base + vec2i(1, 0), hi)),
      loadLevel(min(base + vec2i(0, 1), hi)),
      loadLevel(min(base + 1, hi)),
    );
  }
  storePair(dc, lid.xy, dst1Dims, val);
}

// Step C: Final single-workgroup reduction from coarsest pyramid to 1x1 auto-exposure frameInfo.
@compute @workgroup_size(8, 8, 1)
fn finalizeFrameInfo(@builtin(local_invocation_id) lid: vec3u) {
  let dims = vec2i(textureDimensions(packedSrc));
  var sum = vec2f(0.0);
  var count = 0.0;
  for (var y = i32(lid.y); y < dims.y; y += 8) {
    for (var x = i32(lid.x); x < dims.x; x += 8) {
      sum += loadLevel(vec2i(x, y));
      count += 1.0;
    }
  }
  let idx = lid.y * 8u + lid.x;
  // Preserve lane-weighted exposure, including partially occupied groups.
  sharedLuma[idx] = sum / max(count, 1.0);
  workgroupBarrier();

  for (var stride = 32u; stride > 0u; stride >>= 1u) {
    if (idx < stride) {
      sharedLuma[idx] += sharedLuma[idx + stride];
    }
    workgroupBarrier();
  }
  if (idx == 0u) {
    let avg = sharedLuma[0] / 64.0;
    let avgL = avg.x;
    let linL = max(exp2(avgL) - 1.0, 0.01);
    frameInfo.exposure = clamp(0.18 / linL, 0.25, 4.0);
    frameInfo.avgLogLuma = avgL;
    frameInfo.avgShadingChange = avg.y;
    frameInfo.reserved = 1.0;
  }
}
