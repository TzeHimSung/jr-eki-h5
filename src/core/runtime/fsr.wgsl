// AMD FidelityFX Super Resolution 1 — WGSL adaptation, EASU and RCAS.
// https://github.com/GPUOpen-Effects/FidelityFX-FSR/blob/master/ffx-fsr/ffx_fsr1.h
// Copyright (c) 2021 Advanced Micro Devices, Inc. All rights reserved.
// The full MIT notice ships in CREDITS.txt.

@group(0) @binding(0) var inputImage: texture_2d<f32>;
// Output size, first global row of this band (including halo), RCAS strength.
@group(0) @binding(1) var<uniform> band: vec4f;

@vertex fn screen(@builtin(vertex_index) i: u32) -> @builtin(position) vec4f {
  let p = vec2f(f32((i << 1u) & 2u), f32(i & 2u));
  return vec4f(p * 2.0 - 1.0, 0.0, 1.0);
}

fn fetch(p: vec2i) -> vec3f {
  let hi = vec2i(textureDimensions(inputImage)) - 1;
  return textureLoad(inputImage, clamp(p, vec2i(0), hi), 0).rgb;
}
fn luma(v: vec3f) -> f32 {
  return dot(v, vec3f(0.5, 1.0, 0.5));
}

// Central differences and edge strength in the two cardinal directions.
fn gradient(n: f32, w: f32, c: f32, e: f32, s: f32) -> vec3f {
  let a = vec2f(w,n);
  let b = vec2f(e,s);
  let span = max(abs(a-c), abs(b-c));
  let edge = min(abs(b-a) / max(span, vec2f(1e-6)), vec2f(1));
  return vec3f(b-a, dot(edge,edge));
}
// Squared distances in the oriented ellipse form a quadratic. The three
// coefficients are constant across the twelve samples of an output pixel.
fn tap(d2: f32, lobe: f32, rgb: vec3f) -> vec4f {
  let r = min(d2, 1.0/lobe);
  let window = 0.4*r - 1.0;
  let sinc = lobe*r - 1.0;
  let weight = (1.5625*window*window - 0.5625)*sinc*sinc;
  return vec4f(rgb,1.0)*weight;
}

// EASU runs on anti-aliased, tone-mapped colour. The central 2x2 square
// constrains overshoot of the anisotropic 12-sample reconstruction.
@fragment fn easu(@builtin(position) pos: vec4f) -> @location(0) vec4f {
  let y = clamp(pos.y + band.z, 0.5, band.y - 0.5);
  let source = vec2f(pos.x, y) * vec2f(textureDimensions(inputImage)) / band.xy - 0.5;
  let xy = vec2i(floor(source));
  let f = fract(source);
  let b = fetch(xy + vec2i(0,-1));
  let c = fetch(xy + vec2i(1,-1));
  let e = fetch(xy + vec2i(-1,0));
  let center = fetch(xy);
  let g = fetch(xy + vec2i(1,0));
  let h = fetch(xy + vec2i(2,0));
  let i = fetch(xy + vec2i(-1,1));
  let j = fetch(xy + vec2i(0,1));
  let k = fetch(xy + vec2i(1,1));
  let l = fetch(xy + vec2i(2,1));
  let n = fetch(xy + vec2i(0,2));
  let o = fetch(xy + vec2i(1,2));
  let nw = gradient(luma(b),luma(e),luma(center),luma(g),luma(j));
  let ne = gradient(luma(c),luma(center),luma(g),luma(h),luma(k));
  let sw = gradient(luma(center),luma(i),luma(j),luma(k),luma(n));
  let se = gradient(luma(g),luma(j),luma(k),luma(l),luma(o));
  let edge = mix(mix(nw,ne,f.x),mix(sw,se,f.x),f.y);
  let magnitude = dot(edge.xy,edge.xy);
  let dir = select(vec2f(1,0), edge.xy*inverseSqrt(max(magnitude,1e-8)), magnitude >= 1.0/32768.0);
  let strength = 0.25*edge.z*edge.z;
  let stretch = 1.0 / max(abs(dir.x),abs(dir.y));
  let scale = mix(vec2f(1),vec2f(stretch,0.5),strength);
  let lobe = mix(0.5,0.21,strength);
  let inv = scale*scale;
  let diagonal = dir*dir*inv.x + dir.yx*dir.yx*inv.y;
  let xy2 = 2.0*dir.x*dir.y*(inv.x-inv.y);
  let u = vec4f(-1,0,1,2)-f.x;
  let v = vec4f(-1,0,1,2)-f.y;
  let x2 = diagonal.x*u*u;
  let y2 = diagonal.y*v*v;
  let crossTerm = xy2*u;
  let row0 = x2.yz + y2.x + crossTerm.yz*v.x;
  let row1 = x2 + y2.y + crossTerm*v.y;
  let row2 = x2 + y2.z + crossTerm*v.z;
  let row3 = x2.yz + y2.w + crossTerm.yz*v.w;
  let total =
    tap(row0.x,lobe,b) + tap(row0.y,lobe,c) +
    tap(row1.x,lobe,e) + tap(row1.y,lobe,center) +
    tap(row1.z,lobe,g) + tap(row1.w,lobe,h) +
    tap(row2.x,lobe,i) + tap(row2.y,lobe,j) +
    tap(row2.z,lobe,k) + tap(row2.w,lobe,l) +
    tap(row3.x,lobe,n) + tap(row3.y,lobe,o);
  let lo = min(min(center,g),min(j,k));
  let hi = max(max(center,g),max(j,k));
  return vec4f(clamp(total.rgb / max(total.a,1e-6), lo, hi),1);
}

// RCAS with the optional noise limiter. band.w is exp2(-stops).
@fragment fn rcas(@builtin(position) pos: vec4f) -> @location(0) vec4f {
  let p = vec2i(vec2f(pos.x, pos.y - band.z));
  let c = fetch(p);
  let n = fetch(p + vec2i(0,-1));
  let e = fetch(p + vec2i(1,0));
  let w = fetch(p + vec2i(-1,0));
  let s = fetch(p + vec2i(0,1));
  let lo = min(min(n,s),min(e,w));
  let hi = max(max(n,s),max(e,w));
  let min5 = min(lo,c);
  let max5 = max(hi,c);
  let dark = min5 / max(4.0*hi,vec3f(1e-6));
  let bright = (1.0 - max5) / max(4.0*(1.0-lo),vec3f(1e-6));
  // A channel pinned to one endpoint across all five taps cannot clip.
  // Its 0/0 bound must not veto the shared RGB lobe. Keep real edges active.
  let pinned = (max5 == vec3f(0)) | (min5 == vec3f(1));
  let contrast = select(min(dark,bright),vec3f(0.25),pinned);
  let coeff = min(min(contrast.r,contrast.g),min(contrast.b,0.1875));
  let ring = n+s+e+w;
  let lc = luma(c);
  let range = vec4f(luma(n),luma(e),luma(w),luma(s));
  let high = max(lc,max(max(range.x,range.y),max(range.z,range.w)));
  let low = min(lc,min(min(range.x,range.y),min(range.z,range.w)));
  let noise = saturate(abs(luma(ring)*0.25-lc) / max(high-low,1e-6));
  let lobe = -coeff * band.w * (1.0-0.5*noise);
  return vec4f(saturate((c + lobe*ring)/(1.0 + 4.0*lobe)), 1.0);
}
