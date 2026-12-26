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
  @location(1) skin: vec3f,
) -> Vertex {
  let a = joints[start + u32(skin.x)];
  let b = joints[start + u32(skin.y)];
  let v = vec4f(position, 1.0);
  let p = mix(b.now * v, a.now * v, skin.z);
  let q = mix(b.old * v, a.old * v, skin.z);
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
