// Project the same vertex with two submitted poses. The camera matrices
// exclude subpixel jitter. A stationary camera must not cancel limb motion.
struct Joint {
  now: mat4x4f,
  old: mat4x4f,
}
struct Camera {
  now: mat4x4f,
  old: mat4x4f,
  pixel: vec2f,
  reversed: f32,
}
@group(0) @binding(0) var<uniform> camera: Camera;
@group(0) @binding(1) var<storage, read> joints: array<Joint>;
@group(0) @binding(2) var<storage, read> deltas: array<vec4f>;

struct Vertex {
  @builtin(position) position: vec4f,
  @location(0) old: vec4f,
}
fn clip(p: vec4f) -> vec4f {
  // Use increasing proximity [0,1] for both GL depth conventions.
  return vec4f(p.xy, select(0.5*(p.w-p.z), p.z, camera.reversed > 0.5), p.w);
}
@vertex fn velocityVertex(
  @location(2) start: u32, @location(0) position: vec3f,
  @location(1) skin: vec2u, @location(3) weight: f32, @location(4) span: u32,
) -> Vertex {
  let a = joints[start + skin.x];
  let b = joints[start + skin.y];
  var now = position;
  var old = position;
  if (span != 0u) {
    // Relative shape keys precede skinning in the colour pass. Weight
    // columns reuse the Joint row immediately before this rig's bones.
    let first = span & 0xffffffu;
    let end = first + (span >> 24u);
    let weights = joints[start - 1u];
    for (var i = first; i < end; i++) {
      let d = deltas[i];
      let channel = u32(d.w);
      now += d.xyz * weights.now[channel / 4u][channel % 4u];
      old += d.xyz * weights.old[channel / 4u][channel % 4u];
    }
  }
  let p = mix(b.now * vec4f(now, 1.0), a.now * vec4f(now, 1.0), weight);
  let q = mix(b.old * vec4f(old, 1.0), a.old * vec4f(old, 1.0), weight);
  return Vertex(clip(camera.now * p), clip(camera.old * q));
}

@fragment fn velocityFragment(v: Vertex) -> @location(0) vec4f {
  if (v.old.w <= 0.00001 || v.old.z <= 0.0 || v.old.z >= v.old.w) { discard; }
  let prev = v.old.xyz / v.old.w;
  let now = v.position.xy * camera.pixel;
  let uv = prev.xy * vec2f(0.5, -0.5) + 0.5;
  let keys = -log2(max(vec2f(v.position.z, prev.z), vec2f(1.0/65536.0))) / 16.0;
  // A zero history key is reserved for the clear value (static scene).
  return vec4f(uv - now, keys.x, 1.0 + keys.y);
}
