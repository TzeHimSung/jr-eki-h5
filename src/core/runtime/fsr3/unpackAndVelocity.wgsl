// AMD FidelityFX FSR 3.1 Upscaler — Pass 0: Unpack opaque 3-Tile WebGL2 handoff
// (RGB9E5 linear HDR + bfloat24 depth + dual masks) and fuse full-res dynamic
// object motion vectors with analytic static camera reprojection.

struct Constants {
  reprojection: mat4x4f,
  sizes: vec4f,        // renderW, renderH, displayW, displayH
  invSizes: vec4f,     // 1/renderW, 1/renderH, 1/displayW, 1/displayH
  jitterAndCfg: vec4f, // jitterX, jitterY, reset, reversedDepth
  timingAndExp: vec4f, // dt, preExposure, sharpness, toneMappingExposure
  cameraPlanes: vec4f, // near, far, ratioX, ratioY
  tileInfo: vec4f,         // layoutKind (0=vert, 1=horiz, 2=split), tileW, tileH, frameIndex
  lumaParams: vec4f,       // mipCount, reactiveScale, transparencyScale, debugMode
  prevJitterAndCfg: vec4f, // prevJitterX, prevJitterY, cameraMoved, 0
}

@group(0) @binding(0) var<uniform> cfg: Constants;
@group(0) @binding(1) var packedInput: texture_2d<f32>;
@group(0) @binding(2) var packedTile1: texture_2d<f32>;
@group(0) @binding(3) var packedTile2: texture_2d<f32>;
@group(0) @binding(4) var dynamicVelocity: texture_2d<f32>;
@group(0) @binding(5) var dynamicDepth: texture_depth_2d;
@group(0) @binding(6) var outColor: texture_storage_2d<rgba16float, write>;
@group(0) @binding(7) var outDepth: texture_storage_2d<r32float, write>;
@group(0) @binding(8) var outMasks: texture_storage_2d<rgba8unorm, write>;
@group(0) @binding(9) var outMotion: texture_storage_2d<rgba16float, write>;

fn perceptualLuma(rgb: vec3f) -> f32 {
  let l = max(dot(rgb, vec3f(0.2126, 0.7152, 0.0722)), 0.0);
  return log2(1.0 + l);
}

fn loadTile(tile: i32, coord: vec2i, dims: vec2i) -> vec3u {
  let kind = i32(cfg.tileInfo.x + 0.5);
  var raw: vec3f;
  if (kind == 0) {
    raw = textureLoad(packedInput, vec2i(coord.x, coord.y + tile * dims.y), 0).rgb;
  } else if (kind == 1) {
    raw = textureLoad(packedInput, vec2i(coord.x + tile * dims.x, coord.y), 0).rgb;
  } else {
    if (tile == 0) {
      raw = textureLoad(packedInput, coord, 0).rgb;
    } else if (tile == 1) {
      raw = textureLoad(packedTile1, coord, 0).rgb;
    } else {
      raw = textureLoad(packedTile2, coord, 0).rgb;
    }
  }
  return vec3u(clamp(round(raw * 255.0), vec3f(0.0), vec3f(255.0)));
}

@compute @workgroup_size(8, 8, 1)
fn main(@builtin(global_invocation_id) gid: vec3u) {
  let dims = vec2i(cfg.sizes.xy);
  let coord = vec2i(gid.xy);
  if (coord.x >= dims.x || coord.y >= dims.y) { return; }

  let t0 = loadTile(0, coord, dims);
  let t1 = loadTile(1, coord, dims);
  let t2 = loadTile(2, coord, dims);

  // Reconstruct IEEE RGB9E5 linear HDR exactly.
  let expShared = i32(t1.r >> 3u);
  let rm = (t0.r << 1u) | ((t1.r >> 2u) & 1u);
  let gm = (t0.g << 1u) | ((t1.r >> 1u) & 1u);
  let bm = (t0.b << 1u) | (t1.r & 1u);
  let scale = exp2(f32(expShared - 24));
  let hdr = vec3f(f32(rm), f32(gm), f32(bm)) * scale * cfg.timingAndExp.y;

  // Reconstruct bfloat24 depth (top 24 bits of IEEE-754 float32 scene depth).
  let depthBits = (t2.r << 24u) | (t2.g << 16u) | (t2.b << 8u);
  let rawDepth = bitcast<f32>(depthBits);
  let reversed = cfg.jitterAndCfg.w > 0.5;
  // Normalize proximity depth so larger = closer in [0, 1] for all downstream passes.
  let nearDepth = select(1.0 - rawDepth, rawDepth, reversed);

  let reactive = clamp((f32(t1.g) / 255.0) * cfg.lumaParams.y, 0.0, 1.0);
  let transparency = clamp((f32(t1.b) / 255.0) * cfg.lumaParams.z, 0.0, 1.0);

  // Compute analytic static camera motion vector in unjittered UV space (prevUV - currUV).
  // Texel coord was rasterized at unjittered coordinate (coord + 0.5 + jitter).
  let unjitteredUv = (vec2f(coord) + 0.5 + cfg.jitterAndCfg.xy) * cfg.invSizes.xy;
  let clipZ = select(rawDepth * 2.0 - 1.0, rawDepth, reversed);
  let clip = vec4f(unjitteredUv.x * 2.0 - 1.0, 1.0 - unjitteredUv.y * 2.0, clipZ, 1.0);
  let prev = cfg.reprojection * clip;
  var mv = vec2f(0.0);
  var prevNear = nearDepth;
  if (prev.w > 1e-5) {
    let prevNdc = prev.xyz / prev.w;
    let prevUv = prevNdc.xy * vec2f(0.5, -0.5) + 0.5;
    mv = prevUv - unjitteredUv;
    prevNear = select(0.5 - 0.5 * prevNdc.z, prevNdc.z, reversed);
  }

  // Fuse full-resolution dynamic object velocity when foreground depth matches.
  let dyn = textureLoad(dynamicVelocity, coord, 0);
  let dynDepth = textureLoad(dynamicDepth, coord, 0);
  var isDynamic = 0.0;
  if (dyn.w > 0.5 && dynDepth > 0.0) {
    // Match foreground dynamic depth within relative tolerance without dragging background/sky.
    let tol = max(5e-5, nearDepth * 0.035);
    if (abs(dynDepth - nearDepth) <= tol) {
      mv = dyn.xy;
      isDynamic = 1.0;
    }
  }
  if (cfg.jitterAndCfg.z > 0.5) {
    mv = vec2f(0.0);
  }

  textureStore(outColor, coord, vec4f(hdr, perceptualLuma(hdr)));
  textureStore(outDepth, coord, vec4f(nearDepth, 0.0, 0.0, 0.0));
  textureStore(outMasks, coord, vec4f(reactive, transparency, isDynamic, 1.0));
  textureStore(outMotion, coord, vec4f(mv, clamp(prevNear, 0.0, 1.0), isDynamic));
}
