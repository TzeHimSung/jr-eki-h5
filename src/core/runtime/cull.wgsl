struct Task { center:vec3f, id:u32, extent:vec3f, large:u32 }
struct Tile { start:u32, count:u32, batch:u32, first:u32 }
@group(0) @binding(0) var<uniform> vp:mat4x4f;
@group(0) @binding(1) var<storage,read> tasks:array<Task>;
@group(0) @binding(2) var<storage,read> tiles:array<Tile>;
@group(0) @binding(3) var<storage,read_write> flags:array<vec4u>;
@group(0) @binding(4) var z4:texture_2d<f32>;
@group(0) @binding(5) var z16:texture_2d<f32>;
@group(0) @binding(6) var z64:texture_2d<f32>;
override occlusion:bool;
override width:u32=0u;
override height:u32=0u;
// Reversed Z: the farthest covered pixel gives a conservative lower bound.
fn blocked(z:texture_2d<f32>, a:vec2f,b:vec2f,sz:f32,nearest:f32)->bool {
 let lo=vec2i(a/sz);let hi=vec2i(b/sz);
 for(var y=lo.y;y<=hi.y;y++){
  for(var x=lo.x;x<=hi.x;x++){
   if(textureLoad(z,vec2i(x,y),0).r <= nearest){return false;}
  }
 }
 return true;
}
fn hidden(q:vec4f,ext:vec4f)->bool {
 let wmin=q.w-ext.w;let wmax=q.w+ext.w;
 if(wmin<=0.066){return false;}
 let p=vec2f(q.x,-q.y);let l=p-ext.xy;let h=p+ext.xy;
 let s=select(vec2f(textureDimensions(z4))*2.,vec2f(f32(width),f32(height))*.5,width>0u);let mx=s*2.-1.;
 let a=clamp(s*(1.+min(l/wmin,l/wmax))-1.,vec2f(0.),mx);
 let b=clamp(s*(1.+max(h/wmin,h/wmax))+1.,vec2f(0.),mx);
 let span=max(b.x-a.x,b.y-a.y);
 let near=(q.z+ext.z)/wmin+0.0000003;
 if(span<=8.){return blocked(z4,a,b,4.,near);}
 if(span<=32.){return blocked(z16,a,b,16.,near);}
 if(span<=128.){return blocked(z64,a,b,64.,near);}
 return false;
}

var<workgroup> masks:array<atomic<u32>,4>;
@compute @workgroup_size(128)
fn main(@builtin(workgroup_id) g:vec3u,@builtin(local_invocation_index) k:u32){
 let tile=tiles[g.x];
 if(k<tile.count){
  let t=tasks[tile.start+k];let m=vp;let c=m*vec4f(t.center,1.);
  let e=abs(m[0])*t.extent.x+abs(m[1])*t.extent.y+abs(m[2])*t.extent.z;
  if(all(abs(c.xy)<=vec2f(c.w+e.w)+e.xy)&&c.z+e.z>=0.&&c.z-e.z<=c.w+e.w){
   if(!occlusion || t.large!=0u || !hidden(c,e)){atomicOr(&masks[k>>5u],1u<<(k&31u));}
  }
 }
 workgroupBarrier();
 if(k==0u){flags[g.x]=vec4u(atomicLoad(&masks[0]),atomicLoad(&masks[1]),atomicLoad(&masks[2]),atomicLoad(&masks[3]));}
}
