@group(0) @binding(0) var<uniform> vp:mat4x4f;
@group(0) @binding(1) var<storage,read> models:array<mat4x4f>;
@group(0) @binding(2) var<storage,read> ids:array<u32>;
@vertex fn vs(@location(0) position:vec3f,@builtin(instance_index) i:u32)->@builtin(position) vec4f {
 return vp*(models[ids[i]]*vec4f(position,1.));
}
