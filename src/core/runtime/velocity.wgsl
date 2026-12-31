// Project the same vertex with two submitted poses using unjittered camera
// matrices. Full internal render resolution with depth32float occlusion.
struct Joint {
  now: mat4x4f,
  old: mat4x4f,
}
struct Camera {
  now: mat4x4f,
  old: mat4x4f,
  pixel: vec2f,
  reversed: f32,
  jointsPerPose: f32,
}
@group(0) @binding(0) var<uniform> camera: Camera;
@group(0) @binding(1) var<storage, read> joints: array<Joint>;
@group(0) @binding(2) var<storage, read> deltas: array<vec4f>;
@group(0) @binding(3) var<storage, read> poses: array<mat4x4f>;

struct Vertex {
  @builtin(position) position: vec4f,
  @location(0) old: vec4f,
}
fn clip(p: vec4f) -> vec4f {
  // Always map proximity into increasing [0, 1] for depth32float greater-than test.
  return vec4f(p.xy, select(0.5 * (p.w - p.z), p.z, camera.reversed > 0.5), p.w);
}
@vertex fn velocityVertex(
  @location(2) start: u32,
  @location(0) position: vec3f,
  @location(1) skin: vec2u,
  @location(3) weight: f32,
  @location(4) span: u32,
) -> Vertex {
  let a = joints[start + skin.x];
  let b = joints[start + skin.y];
  var now = position;
  var old = position;
  if (span != 0u) {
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

// The baked stride palette is local to the body. Skin the vertex first,
// then apply each instance's world transform once per submitted pose.
fn crowdPosition(row: f32, skin: vec2u, weight: f32, p: vec4f) -> vec4f {
  let base = u32(row) * u32(camera.jointsPerPose);
  return mix(poses[base + skin.y] * p, poses[base + skin.x] * p, weight);
}

@vertex fn crowdVertex(
  @location(0) position: vec3f,
  @location(1) skin: vec2u,
  @location(3) weight: f32,
  @location(5) c0: vec4f, @location(6) c1: vec4f,
  @location(7) c2: vec4f, @location(8) c3: vec4f,
  @location(9) p0: vec4f, @location(10) p1: vec4f,
  @location(11) p2: vec4f, @location(12) p3: vec4f,
  @location(2) rows: vec2f,
) -> Vertex {
  let p = vec4f(position, 1.0);
  let now = mat4x4f(c0, c1, c2, c3) * crowdPosition(rows.x, skin, weight, p);
  let old = mat4x4f(p0, p1, p2, p3) * crowdPosition(rows.y, skin, weight, p);
  return Vertex(clip(camera.now * now), clip(camera.old * old));
}

fn screenVelocity(v: Vertex) -> vec2f {
  if (v.old.w <= 0.00001 || v.old.z <= 0.0 || v.old.z >= v.old.w) { discard; }
  let prev = v.old.xyz / v.old.w;
  let now = v.position.xy * camera.pixel;
  let uv = prev.xy * vec2f(0.5, -0.5) + 0.5;
  return uv - now;
}

@fragment fn velocityRG(v: Vertex) -> @location(0) vec2f {
  // Depth > 0 identifies valid fragments in FSR's velocity attachment.
  return screenVelocity(v);
}

@fragment fn velocityFragment(v: Vertex) -> @location(0) vec4f {
  // Preserve the standalone four-channel readback contract.
  return vec4f(screenVelocity(v), v.position.z, 1.0);
}
