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
  prevJitterAndCfg: vec4f,
}

struct FrameInfo {
  exposure: f32,
  avgLogLuma: f32,
  avgShadingChange: f32,
  reserved: f32,
}

@group(0) @binding(0) var<uniform> cfg: Constants;
@group(0) @binding(1) var srcTex: texture_2d<f32>;
@group(0) @binding(2) var prevColor: texture_2d<f32>;
@group(0) @binding(3) var dilatedData: texture_2d<f32>;
@group(0) @binding(4) var linearClamp: sampler;
@group(0) @binding(5) var outLevel1: texture_storage_2d<rgba16float, write>;
@group(0) @binding(6) var outLevel2: texture_storage_2d<rgba16float, write>;
@group(0) @binding(7) var<storage, read_write> frameInfo: FrameInfo;

var<workgroup> sharedLuma: array<vec4f, 64>;
var<workgroup> reduceAvg: array<vec2f, 64>;

// Step A: Build half-resolution (1/2) & quarter-resolution (1/4) luma + shading change.
// Channels: r = avg logLuma, g = min logLuma, b = max logLuma, a = shading change delta.
@compute @workgroup_size(8, 8, 1)
fn buildHalfAndQuarter(
  @builtin(global_invocation_id) gid: vec3u,
  @builtin(local_invocation_id) lid: vec3u,
  @builtin(workgroup_id) wid: vec3u,
) {
  let dims = vec2i(cfg.sizes.xy);
  let halfDims = max(vec2i(1), (dims + 1) / 2);
  let hc = vec2i(gid.xy);

  var avgL = 0.0;
  var minL = 1e6;
  var maxL = 0.0;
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
        minL = min(minL, l);
        maxL = max(maxL, l);
        if (!reset) {
          let mv = textureLoad(dilatedData, c, 0).xy;
          // Compensate for Halton jitter shift between frame t and frame t-1 before
          // sampling prevColor so stationary thin features do not report false shading change.
          let prevUv = (vec2f(c) + 0.5 + jitterDelta) * cfg.invSizes.xy + mv;
          if (all(prevUv > vec2f(0.0)) && all(prevUv < vec2f(1.0))) {
            prevAvgL += textureSampleLevel(prevColor, linearClamp, prevUv, 0.0).a;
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
    textureStore(outLevel1, hc, vec4f(avgL, minL, maxL, clamp(shadeDelta, 0.0, 1.0)));
  } else {
    minL = 0.0;
  }

  let lidx = lid.y * 8u + lid.x;
  sharedLuma[lidx] = vec4f(avgL, minL, maxL, shadeDelta);
  workgroupBarrier();

  // Reduce 2x2 within workgroup to produce quarter-resolution level.
  if ((lid.x & 1u) == 0u && (lid.y & 1u) == 0u) {
    let qDims = max(vec2i(1), (halfDims + 1) / 2);
    let qc = vec2i(wid.xy * 4u + (lid.xy >> vec2u(1u)));
    if (qc.x < qDims.x && qc.y < qDims.y) {
      let a = sharedLuma[lidx];
      let b = sharedLuma[lidx + 1u];
      let c = sharedLuma[lidx + 8u];
      let d = sharedLuma[lidx + 9u];
      let qAvg = (a.r + b.r + c.r + d.r) * 0.25;
      let qMin = min(min(a.g, b.g), min(c.g, d.g));
      let qMax = max(max(a.b, b.b), max(c.b, d.b));
      let qShade = (a.a + b.a + c.a + d.a) * 0.25;
      textureStore(outLevel2, qc, vec4f(qAvg, qMin, qMax, qShade));
    }
  }
}

// Step B: Generic 2x2 -> 4x4 downsample for coarser pyramid levels (quarter -> 1/8 -> 1/16).
@compute @workgroup_size(8, 8, 1)
fn downsamplePyramid(
  @builtin(global_invocation_id) gid: vec3u,
  @builtin(local_invocation_id) lid: vec3u,
  @builtin(workgroup_id) wid: vec3u,
) {
  let srcDims = vec2i(textureDimensions(srcTex));
  let dst1Dims = vec2i(textureDimensions(outLevel1));
  let dc = vec2i(gid.xy);
  var val = vec4f(0.0);

  if (dc.x < dst1Dims.x && dc.y < dst1Dims.y) {
    let base = dc * 2;
    let a = textureLoad(srcTex, clamp(base, vec2i(0), srcDims - 1), 0);
    let b = textureLoad(srcTex, clamp(base + vec2i(1, 0), vec2i(0), srcDims - 1), 0);
    let c = textureLoad(srcTex, clamp(base + vec2i(0, 1), vec2i(0), srcDims - 1), 0);
    let d = textureLoad(srcTex, clamp(base + vec2i(1, 1), vec2i(0), srcDims - 1), 0);
    val = vec4f(
      (a.r + b.r + c.r + d.r) * 0.25,
      min(min(a.g, b.g), min(c.g, d.g)),
      max(max(a.b, b.b), max(c.b, d.b)),
      (a.a + b.a + c.a + d.a) * 0.25,
    );
    textureStore(outLevel1, dc, val);
  }

  let lidx = lid.y * 8u + lid.x;
  sharedLuma[lidx] = val;
  workgroupBarrier();

  if ((lid.x & 1u) == 0u && (lid.y & 1u) == 0u) {
    let dst2Dims = vec2i(textureDimensions(outLevel2));
    let qc = vec2i(wid.xy * 4u + (lid.xy >> vec2u(1u)));
    if (qc.x < dst2Dims.x && qc.y < dst2Dims.y) {
      let a = sharedLuma[lidx];
      let b = sharedLuma[lidx + 1u];
      let c = sharedLuma[lidx + 8u];
      let d = sharedLuma[lidx + 9u];
      let q = vec4f(
        (a.r + b.r + c.r + d.r) * 0.25,
        min(min(a.g, b.g), min(c.g, d.g)),
        max(max(a.b, b.b), max(c.b, d.b)),
        (a.a + b.a + c.a + d.a) * 0.25,
      );
      textureStore(outLevel2, qc, q);
    }
  }
}

// Step C: Final single-workgroup reduction from coarsest pyramid to 1x1 auto-exposure frameInfo.
@compute @workgroup_size(8, 8, 1)
fn finalizeFrameInfo(@builtin(local_invocation_id) lid: vec3u) {
  let dims = vec2i(textureDimensions(srcTex));
  var sumL = 0.0;
  var sumS = 0.0;
  var count = 0.0;
  for (var y = i32(lid.y); y < dims.y; y += 8) {
    for (var x = i32(lid.x); x < dims.x; x += 8) {
      let v = textureLoad(srcTex, vec2i(x, y), 0);
      sumL += v.r;
      sumS += v.a;
      count += 1.0;
    }
  }
  let idx = lid.y * 8u + lid.x;
  reduceAvg[idx] = vec2f(sumL / max(count, 1.0), sumS / max(count, 1.0));
  workgroupBarrier();

  for (var stride = 32u; stride > 0u; stride >>= 1u) {
    if (idx < stride) {
      reduceAvg[idx] += reduceAvg[idx + stride];
    }
    workgroupBarrier();
  }
  if (idx == 0u) {
    let avgL = reduceAvg[0].x / 64.0;
    let avgS = reduceAvg[0].y / 64.0;
    let linL = max(exp2(avgL) - 1.0, 0.01);
    frameInfo.exposure = clamp(0.18 / linL, 0.25, 4.0);
    frameInfo.avgLogLuma = avgL;
    frameInfo.avgShadingChange = avgS;
    frameInfo.reserved = 1.0;
  }
}
