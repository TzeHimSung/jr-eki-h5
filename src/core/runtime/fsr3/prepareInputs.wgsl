// Compiled with unpackAndVelocity.wgsl. The fused entry point only uses
// outColor from the original unpack targets.
@group(0) @binding(10) var outDilatedDepth: texture_storage_2d<r32float, write>;
@group(0) @binding(11) var outDilatedData: texture_storage_2d<rgba16float, write>;
@group(0) @binding(12) var outExpected: texture_storage_2d<r32uint, write>;
@group(0) @binding(13) var<storage, read_write> reconstructedPrevDepth: array<atomic<u32>>;

// Separate scalar depth lanes avoid the 32-byte struct stride on each of
// the nine neighbor reads. Only the center needs its dynamic flag.
var<workgroup> depths: array<f32, 100>;
var<workgroup> predicted: array<f32, 100>;
var<workgroup> maskTile: array<vec2f, 100>;
var<workgroup> velocityTile: array<vec2f, 100>;

fn putSample(i: u32, s: InputSample) {
  depths[i] = s.depth;
  predicted[i] = s.expected;
  maskTile[i] = s.masks;
  velocityTile[i] = s.mv;
}

@compute @workgroup_size(8, 8, 1)
fn prepareInputs(
  @builtin(global_invocation_id) gid: vec3u,
  @builtin(local_invocation_id) lid: vec3u,
  @builtin(local_invocation_index) lane: u32,
) {
  let dims = vec2i(cfg.sizes.xy);
  let coord = vec2i(gid.xy);
  let inside = all(coord < dims);
  let center = (lid.y + 1u) * 10u + lid.x + 1u;
  let s = unpack(min(coord, dims - 1), dims, inside);
  putSample(center, s);

  // 64 interior samples, then 2 full rows and 2 eight-pixel side columns.
  // Even out-of-frame lanes contribute clamped neighbors before the barrier.
  if (lane < 36u) {
    var halo: vec2u;
    if (lane < 20u) {
      halo = vec2u(lane % 10u, (lane / 10u) * 9u);
    } else {
      let side = lane - 20u;
      halo = vec2u((side / 8u) * 9u, 1u + side % 8u);
    }
    let p = coord - vec2i(lid.xy) + vec2i(halo) - 1;
    putSample(halo.y * 10u + halo.x, unpack(clamp(p, vec2i(0), dims - 1), dims, false));
  }
  workgroupBarrier();
  if (!inside) { return; }

  let cutoff = s.depth - max(5e-5, s.depth * 0.04);
  var masks = s.masks;
  var nearest = center;
  var bestDepth = -1.0;
  var maxExpected = 0.0;
  for (var y = 0u; y < 3u; y++) {
    for (var x = 0u; x < 3u; x++) {
      let i = center - 11u + y * 10u + x;
      let depth = depths[i];
      // Strict comparison retains the original row-major tie break.
      if (depth > bestDepth) {
        bestDepth = depth;
        nearest = i;
      }
      maxExpected = max(maxExpected, predicted[i]);
      if (depth >= cutoff) {
        masks = max(masks, maskTile[i] * vec2f(0.75, 0.45));
      }
    }
  }
  textureStore(outDilatedDepth, coord, vec4f(bestDepth, 0.0, 0.0, 0.0));
  textureStore(outDilatedData, coord, vec4f(velocityTile[nearest], masks));

  // Both expected depths are nonnegative. Their sign bits carry the
  // foreground and dynamic flags, avoiding a separate current-depth load.
  let expected = pack2x16float(vec2f(s.expected, maxExpected)) & 0x7fff7fffu;
  let flags = select(0u, 0x8000u, bestDepth > 0.0) | (s.dynamic << 31u);
  textureStore(outExpected, coord, vec4u(expected | flags, 0u, 0u, 0u));

  // Only a moving camera or dynamic foreground can consume the scatter.
  // Reproject the undilated center with the original half-float precision.
  let moving = cfg.prevJitterAndCfg.z > 0.5 || cfg.hasDynamicVelocity != 0u;
  if (moving && cfg.jitterAndCfg.z < 0.5 && s.depth > 0.0) {
    let prevUv = (vec2f(coord) + 0.5 + cfg.jitterAndCfg.xy) * cfg.invSizes.xy + quantizeToF16(s.mv);
    if (all(prevUv >= vec2f(0.0)) && all(prevUv < vec2f(1.0))) {
      let prevPx = min(vec2i(prevUv * cfg.sizes.xy), dims - 1);
      let idx = u32(prevPx.y * dims.x + prevPx.x);
      atomicMax(&reconstructedPrevDepth[idx], bitcast<u32>(unpack2x16float(expected).x));
    }
  }
}
