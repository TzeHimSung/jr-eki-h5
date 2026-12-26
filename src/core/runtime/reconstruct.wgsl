// The GL film pass exported display RGB plus logarithmic depth. Keep the
// history in output pixels, before the final contrast-limited detail pass.
struct View {
  previous: mat4x4f,
  sample: vec4f, // jitter in texture coordinates, history valid, reversed Z
  sizes: vec4f,  // input texel size, output dimensions
}
@group(0) @binding(0) var color: texture_2d<f32>;
@group(0) @binding(1) var history: texture_2d<f32>;
@group(0) @binding(2) var linearClamp: sampler;
@group(0) @binding(3) var<uniform> view: View;
@group(0) @binding(4) var vectors: texture_2d<f32>;

@vertex fn vertex(@builtin(vertex_index) index: u32) -> @builtin(position) vec4f {
  let p = vec2f(f32((index << 1u) & 2u), f32(index & 2u));
  return vec4f(p * 2.0 - 1.0, 0.0, 1.0);
}

struct Result {
  @location(0) display: vec4f,
  @location(1) next: vec4f,
}
fn tap(uv: vec2f) -> vec3f {
  return textureSampleLevel(color, linearClamp, uv, 0.0).rgb;
}

@fragment fn reconstruct(@builtin(position) screen: vec4f) -> Result {
  let uv = screen.xy / view.sizes.zw;
  let px = view.sizes.xy;
  let p = uv - view.sample.xy;
  let c = tap(p);
  let left = tap(p - vec2f(px.x, 0));
  let right = tap(p + vec2f(px.x, 0));
  let top = tap(p - vec2f(0, px.y));
  let bottom = tap(p + vec2f(0, px.y));
  let avg = (top + bottom + left + right) * 0.25;
  let lower = min(c, min(min(left, right), min(top, bottom)));
  let upper = max(c, max(max(left, right), max(top, bottom)));
  let coord = clamp(vec2i(p / px), vec2i(0), vec2i(textureDimensions(color)) - 1);
  let center = textureLoad(color, coord, 0);
  let z = exp2(-16.0 * center.a);
  let reversed = view.sample.w > 0.5;
  let clip = select(1.0 - 2.0*z, z, reversed);
  let prev = view.previous * vec4f(uv*vec2f(2,-2)+vec2f(-1,1), clip, 1.0);
  let ndc = prev.xyz / max(prev.w, 0.00001);
  let field = vec2f(textureDimensions(vectors));
  let flow = textureLoad(vectors, vec2i(uv * field), 0);
  // Thin limbs and a coach behind a column must not drag the foreground.
  // One log-depth bin accounts for quantisation and the half-size field.
  let dynamic = flow.w >= 1.0 && abs(flow.z - center.a) < 0.0045;
  let q = select(ndc.xy * vec2f(0.5,-0.5) + 0.5, uv + flow.xy, dynamic);
  let expected = select(0.5 - 0.5*ndc.z, ndc.z, reversed);
  // Splat the closest jittered sample with a tent weight. Thin lines regain
  // detail as the pattern covers the output grid over successive frames.
  let delta = abs(fract(p / px) - 0.5);
  let confidence = (1.0 - delta.x) * (1.0 - delta.y);
  var rgb = mix(c, center.rgb, 0.46 * confidence);
  if (view.sample.z > 0.5 && prev.w > 0.0 && expected > 0.0 &&
      expected < 1.0 && all(q > vec2f(0)) && all(q < vec2f(1))) {
    let old = textureSampleLevel(history, linearClamp, q, 0.0);
    let previousKey = select(-log2(expected) / 16.0, flow.w - 1.0, dynamic);
    let distanceError = abs(previousKey - old.a);
    let depthMatch = 1.0 - smoothstep(0.003, 0.012, distanceError);
    let motion = length((q - uv) * view.sizes.zw);
    // Retain fast-moving detail only when a surface supplied both poses.
    // Disocclusions still lose history through the depth and colour gates.
    let difference = abs(old.rgb - rgb);
    let contrast = upper - lower;
    let outside = max(max(old.rgb - upper, lower - old.rgb), vec3f(0.0));
    let outlier = max(outside.r, max(outside.g, outside.b));
    let excess = max(difference - contrast * 0.45, vec3f(0.0));
    let reactive = smoothstep(0.045, 0.20, max(outlier, max(excess.r, max(excess.g, excess.b))));
    let limit = min(vec3f(0.20), 0.012 + 0.44 * contrast);
    let clamped = clamp(old.rgb, max(lower - 0.008, rgb - limit), min(upper + 0.008, rgb + limit));
    let weight = (0.94 - 0.34*confidence) * depthMatch * (1.0 - reactive) *
                 (1.0 - smoothstep(select(4.0, 14.0, dynamic), select(58.0, 120.0, dynamic), motion));
    rgb = mix(rgb, clamped, weight);
  }
  let detail = clamp(0.28 * (c - avg), vec3f(-0.035), vec3f(0.035));
  return Result(vec4f(clamp(rgb + detail, lower, upper), 1), vec4f(rgb, center.a));
}
